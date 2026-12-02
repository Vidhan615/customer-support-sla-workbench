import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { database, read, write } from "./storage";
let index = 0;
const unique = () => `test-${Date.now()}-${index++}`;
test("Concurrent tabs cannot silently overwrite the same revision", async () => {
  const domain = unique(),
    a = await database(domain),
    b = await database(domain);
  try {
    const results = await Promise.allSettled([
      write(a, domain, 0, [{ kind: "a" }]),
      write(b, domain, 0, [{ kind: "b" }]),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    const saved = await read(a, domain);
    expect(saved.revision).toBe(1);
    expect(saved.commands).toHaveLength(1);
  } finally {
    a.close();
    b.close();
  }
});
test("A failed stale save preserves the already committed workspace", async () => {
  const domain = unique(),
    db = await database(domain);
  try {
    await write(db, domain, 0, [{ kind: "kept" }]);
    await expect(write(db, domain, 0, [{ kind: "overwrite" }])).rejects.toThrow(
      /Another tab/,
    );
    expect((await read(db, domain)).commands).toEqual([{ kind: "kept" }]);
  } finally {
    db.close();
  }
});
test("Reset-like replacement increments storage revision even when history is empty", async () => {
  const domain = unique(),
    db = await database(domain);
  try {
    await write(db, domain, 0, [{ kind: "first" }]);
    await write(db, domain, 1, []);
    expect((await read(db, domain)).revision).toBe(2);
    await expect(write(db, domain, 0, [{ kind: "stale" }])).rejects.toThrow();
    expect((await read(db, domain)).commands).toEqual([]);
  } finally {
    db.close();
  }
});
test("Independent projects retain separate same-origin workspaces", async () => {
  const left = unique(),
    right = unique(),
    a = await database(left),
    b = await database(right);
  try {
    await write(a, left, 0, [{ kind: "only-left" }]);
    expect((await read(b, right)).commands).toEqual([]);
    expect((await read(a, left)).commands).toHaveLength(1);
  } finally {
    a.close();
    b.close();
  }
});
