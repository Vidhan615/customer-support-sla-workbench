import { useEffect, useRef, useState } from "react";
import { Backup, ensure, parseBackup } from "./shared";
type Stored = Backup<unknown>;
export async function database(domain: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`ba-workbench-${domain}`, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("workspace");
    request.onerror = () =>
      reject(new Error("Browser storage could not be opened"));
    request.onblocked = () =>
      reject(new Error("Close older workspace tabs and retry"));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}
export async function read(db: IDBDatabase, domain: string): Promise<Stored> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("workspace", "readonly");
    const request = tx.objectStore("workspace").get("main");
    request.onsuccess = () =>
      resolve(
        request.result ?? { schema: 1, domain, revision: 0, commands: [] },
      );
    request.onerror = () => reject(new Error("Could not read saved workspace"));
  });
}
export async function write(
  db: IDBDatabase,
  domain: string,
  expected: number,
  commands: unknown[],
): Promise<Stored> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("workspace", "readwrite");
    const store = tx.objectStore("workspace");
    let conflict = false;
    const next: Stored = {
      schema: 1,
      domain,
      revision: expected + 1,
      commands,
    };
    const request = store.get("main");
    request.onsuccess = () => {
      if ((request.result?.revision ?? 0) !== expected) {
        conflict = true;
        tx.abort();
      } else store.put(next, "main");
    };
    tx.oncomplete = () => resolve(next);
    tx.onabort = () =>
      reject(
        new Error(
          conflict
            ? "Another tab changed this workspace. Reload the saved version before retrying."
            : "Save failed. Your action was not applied.",
        ),
      );
    tx.onerror = () =>
      reject(
        new Error(
          "Storage is unavailable or full. Your action was not applied.",
        ),
      );
  });
}
export function useWorkspace<S, C>(
  domain: string,
  seed: () => S,
  parse: (raw: unknown) => C,
  apply: (s: S, c: C) => S,
) {
  const [state, setState] = useState<S>(seed);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [persistent, setPersistent] = useState(true);
  const current = useRef({
    state: seed(),
    doc: { schema: 1, domain, revision: 0, commands: [] } as Backup<C>,
  });
  const db = useRef<IDBDatabase | null>(null);
  const lock = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const load = async () => {
    ensure(db.current, "Storage is unavailable");
    const doc = await read(db.current, domain);
    const validated = parseBackup(
      JSON.stringify(doc),
      domain,
      seed,
      parse,
      apply,
    );
    current.current = {
      state: validated.state,
      doc: { ...doc, commands: validated.commands },
    };
    setState(validated.state);
    setReady(true);
    setNotice("");
  };
  useEffect(() => {
    let active = true;
    database(domain)
      .then(async (connection) => {
        if (!active) return connection.close();
        db.current = connection;
        await load();
      })
      .catch(() => {
        if (active)
          setNotice(
            "Browser storage is blocked. Enable storage or continue with a temporary session.",
          );
      });
    if ("BroadcastChannel" in window) {
      channel.current = new BroadcastChannel(`ba-${domain}`);
      channel.current.onmessage = () =>
        setNotice(
          "A newer workspace was saved in another tab. Reload saved data before editing.",
        );
    }
    return () => {
      active = false;
      db.current?.close();
      channel.current?.close();
    };
  }, []);
  const save = async (commands: C[], next: S) => {
    ensure(
      new TextEncoder().encode(
        JSON.stringify(
          {
            schema: 1,
            domain,
            revision: current.current.doc.revision + 1,
            commands,
          },
          null,
          2,
        ),
      ).byteLength <= 1_000_000,
      "Workspace backup would exceed 1 MB. Export reports and start a new demo workspace.",
    );
    if (persistent) {
      ensure(db.current, "Storage unavailable");
      const result = await write(
        db.current,
        domain,
        current.current.doc.revision,
        commands,
      );
      current.current.doc = { ...result, commands };
    } else
      current.current.doc = {
        schema: 1,
        domain,
        revision: current.current.doc.revision + 1,
        commands,
      };
    current.current.state = next;
    setState(next);
    setNotice("");
    channel.current?.postMessage("saved");
  };
  const perform = async (work: () => Promise<void>) => {
    ensure(!lock.current, "Wait for the current save");
    lock.current = true;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Action failed");
      throw error;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const commit = (command: C) =>
    perform(async () => {
      ensure(
        current.current.doc.commands.length < 1000,
        "Action limit reached. Export reports and start a new demo workspace.",
      );
      const validated = parse(command);
      const next = apply(current.current.state, validated);
      await save([...current.current.doc.commands, validated], next);
    });
  const restore = (raw: string) =>
    perform(async () => {
      const validated = parseBackup(raw, domain, seed, parse, apply);
      await save(validated.commands, validated.state);
    });
  const reset = () =>
    perform(async () => {
      await save([], seed());
    });
  const temporary = () => {
    setPersistent(false);
    setReady(true);
    setNotice(
      "Temporary session: changes will not survive closing this tab. Export a backup to keep your actions.",
    );
  };
  return {
    state,
    ready,
    busy,
    notice,
    persistent,
    commit,
    restore,
    reset,
    temporary,
    reload: load,
    backup: () => JSON.stringify(current.current.doc, null, 2),
  };
}
