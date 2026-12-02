import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { seed, facts, metrics, DOMAIN } from "../src/engine";
import { csv } from "../src/shared";
const root = resolve(import.meta.dirname, "..");
const state = seed();
const rows = facts(state);
mkdirSync(resolve(root, "data"), { recursive: true });
writeFileSync(
  resolve(root, "data/facts.csv"),
  csv(
    ["as_of", ...Object.keys(rows[0])],
    rows.map((row) => [state.now, ...Object.values(row)]),
  ),
);
writeFileSync(
  resolve(root, "data/benchmark.json"),
  JSON.stringify(
    {
      source: "synthetic",
      domain: DOMAIN,
      asOf: state.now,
      metrics: metrics(state),
    },
    null,
    2,
  ) + "\n",
);
const events = state.tickets.flatMap((entity) =>
  entity.events.map((event) => [
    entity.id,
    event.action,
    event.at,
    event.detail,
  ]),
);
writeFileSync(
  resolve(root, "data/events.csv"),
  csv(["entity_id", "action", "at", "detail"], events),
);
console.log(
  `Generated ${rows.length} synthetic facts and ${events.length} events at ${state.now}`,
);
