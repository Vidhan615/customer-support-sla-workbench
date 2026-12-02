import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import study from "../docs/case-study.json";
import { ensure } from "../src/shared";
const root = resolve(import.meta.dirname, "..");
const tests = JSON.parse(
  readFileSync(resolve(root, "results/test-results.json"), "utf8"),
);
ensure(
  tests.success === true && tests.numFailedTests === 0,
  "The latest test execution did not pass",
);
const assertions = tests.testResults.flatMap(
  (r: { assertionResults: unknown[] }) => r.assertionResults,
) as { title: string; status: string }[];
const sql = JSON.parse(
  readFileSync(resolve(root, "results/sql-verification.json"), "utf8"),
);
ensure(sql.passed === true, "SQL reconciliation must pass");
const needIds = new Set(["BN-01", "BN-02", "BN-03"]);
const requirements = new Set(study.requirements.map((r) => r.id));
const stories = new Set(study.stories.map((s) => s.id));
const scenarios = new Set(study.uat.map((s) => s.id));
ensure(
  requirements.size === study.requirements.length &&
    scenarios.size === study.uat.length &&
    stories.size === study.stories.length,
  "Duplicate traceability IDs",
);
for (const r of study.requirements) {
  ensure(needIds.has(r.need), "Requirement references an unknown need");
  ensure(
    study.stories.some((s) => s.requirement === r.id),
    "Requirement lacks a user story",
  );
  ensure(r.uat.length > 0, "Requirement lacks acceptance evidence");
  for (const id of r.uat)
    ensure(
      scenarios.has(id),
      "Requirement references an unknown acceptance case",
    );
}
for (const s of study.stories)
  ensure(
    requirements.has(s.requirement),
    "Story references an unknown requirement",
  );
for (const u of study.uat) {
  ensure(
    requirements.has(u.requirement),
    "Acceptance case references an unknown requirement",
  );
  const matching = assertions.filter((a) => a.title.startsWith(u.id + " "));
  ensure(
    matching.length === 1 && matching[0].status === "passed",
    `${u.id} does not have exactly one passing executable acceptance case`,
  );
}
for (const story of study.stories)
  ensure(
    study.stakeholders.some((role) => role.role === story.actor),
    "Story actor is not in the stakeholder map",
  );
const trace = readFileSync(resolve(root, "docs/traceability.csv"), "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(","));
ensure(
  trace.length === study.uat.length,
  "Traceability CSV has missing or extra rows",
);
ensure(
  new Set(trace.map((row) => row[3])).size === study.uat.length,
  "Traceability CSV repeats or omits an acceptance scenario",
);
for (const row of trace) {
  ensure(row.length === 6, "Unexpected traceability columns");
  const [need, req, story, uat, implementation, testFile] = row;
  ensure(
    needIds.has(need) &&
      requirements.has(req) &&
      stories.has(story) &&
      scenarios.has(uat),
    "Invalid traceability link",
  );
  ensure(
    study.uat.find((s) => s.id === uat)?.requirement === req,
    "Acceptance/requirement mismatch",
  );
  ensure(
    study.stories.find((s) => s.id === story)?.requirement === req,
    "Story/requirement mismatch",
  );
  for (const file of [
    ...implementation.split(";").map((s) => s.trim()),
    testFile,
  ])
    ensure(
      existsSync(resolve(root, file)),
      `Evidence file is missing: ${file}`,
    );
}
const report = {
  project: study.project,
  generatedAt: new Date().toISOString(),
  source: "Automated acceptance checks; no external stakeholder sign-off",
  passed: tests.numPassedTests,
  uatPassed: study.uat.length,
  requirements: study.requirements.length,
  stories: study.stories.length,
  sqlReconciled: true,
  baselineRows: sql.rows,
  asOf: sql.asOf,
};
writeFileSync(
  resolve(root, "results/verification.json"),
  JSON.stringify(report, null, 2) + "\n",
);
writeFileSync(
  resolve(root, "public/evidence.json"),
  JSON.stringify(report, null, 2) + "\n",
);
writeFileSync(
  resolve(root, "results/uat-results.csv"),
  "scenario_id,requirement_id,status,evidence\n" +
    study.uat
      .map((u) => `${u.id},${u.requirement},PASS,src/engine.test.ts`)
      .join("\n") +
    "\n",
);
console.log(
  `Evidence verified: ${report.passed} tests, ${report.uatPassed} acceptance scenarios, ${report.requirements} requirements and SQL parity.`,
);
