import { describe, expect, test } from "vitest";
import {
  active,
  AGENTS,
  apply,
  DOMAIN,
  facts,
  metrics,
  parseCommand,
  POLICY,
  priority,
  ROUTES,
  seed,
  sla,
  type Action,
  type Command,
  type State,
} from "./engine";
import { addBusinessMinutes, businessMinutes } from "./calendar";
import { addHours, csv, parseBackup } from "./shared";

const START = "2026-11-23T03:30:00.000Z"; // Monday 09:00 IST.
const blank = (): State => ({ now: START, tickets: [] });
const create = (s = blank()) =>
  apply(s, {
    kind: "create",
    subject: "Delivery needs review",
    customer: "Demo customer",
    category: "Delivery",
    impact: 3,
    urgency: 3,
  });
const at = (s: State, minutes: number) => ({
  ...s,
  now: addBusinessMinutes(START, minutes),
});
const act = (
  s: State,
  action: Action,
  value = "Demonstration resolution context",
) =>
  apply(s, {
    kind: "action",
    id: s.tickets[0].id,
    version: s.tickets[0].version,
    action,
    value,
  });
const assigned = () => act(create(), "assign", "AG-01");
const replied = () => act(at(assigned(), 30), "reply");
const resolved = () => act(at(replied(), 120), "resolve");
describe("ServiceScope business acceptance scenarios", () => {
  test("SS-UAT-01 priority matrix and category routing are explicit", () => {
    const matrix = [
      ["low", "normal", "normal"],
      ["normal", "normal", "high"],
      ["normal", "high", "critical"],
    ];
    for (let i = 1; i <= 3; i++)
      for (let u = 1; u <= 3; u++)
        expect(priority(i, u)).toBe(matrix[i - 1][u - 1]);
    for (const [category, team] of Object.entries(ROUTES)) {
      const s = apply(blank(), {
        kind: "create",
        subject: "Test issue",
        customer: "Demo",
        category: category as keyof typeof ROUTES,
        impact: 2,
        urgency: 2,
      });
      expect(s.tickets[0].team).toBe(team);
    }
  });
  test("SS-UAT-02 cross-team assignment is rejected", () => {
    const s = create();
    expect(() => act(s, "assign", "AG-02")).toThrow(/owning team/);
    expect(s.tickets[0].agent).toBeNull();
  });
  test("SS-UAT-03 transfer clears assignee and preserves accumulated allowance", () => {
    const s = at(replied(), 120),
      before = sla(s.tickets[0], s.now);
    const next = act(s, "transfer", "Billing support");
    expect(next.tickets[0].agent).toBeNull();
    expect(next.tickets[0].priority).toBe("critical");
    expect(sla(next.tickets[0], next.now).resolutionMinutes).toBe(
      before.resolutionMinutes,
    );
    expect(next.tickets[0].firstResponseAt).toBe(s.tickets[0].firstResponseAt);
  });
  test("SS-UAT-04 weekend minutes do not consume the service budget", () => {
    const friday = "2026-11-20T12:00:00.000Z",
      monday = "2026-11-23T04:00:00.000Z";
    expect(businessMinutes(friday, monday)).toBe(60);
    expect(addBusinessMinutes(friday, 120)).toBe("2026-11-23T05:00:00.000Z");
  });
  test("SS-UAT-05 exact response deadline is met and one minute later breaches", () => {
    const exact = act(at(assigned(), 60), "reply"),
      late = act(at(assigned(), 61), "reply");
    expect(sla(exact.tickets[0], exact.now).responseBreached).toBe(false);
    expect(sla(late.tickets[0], late.now).responseBreached).toBe(true);
  });
  test("SS-UAT-06 assignment and internal notes do not fulfil response", () => {
    let s = act(at(create(), 20), "note", "Internal investigation only");
    s = act(s, "assign", "AG-01");
    expect(s.tickets[0].firstResponseAt).toBeNull();
    expect(sla(s.tickets[0], s.now).responseMinutes).toBe(20);
  });
  test("SS-UAT-07 only the first public reply controls the response outcome", () => {
    const s = replied(),
      first = s.tickets[0].firstResponseAt;
    const next = act(at(s, 200), "reply", "Additional public update");
    expect(next.tickets[0].firstResponseAt).toBe(first);
    expect(sla(next.tickets[0], next.now).responseMinutes).toBe(30);
  });
  test("SS-UAT-08 customer wait is excluded and a reply resumes resolution", () => {
    let s = act(at(replied(), 60), "wait", "Please provide details");
    s = { ...s, now: "2026-11-24T04:30:00.000Z" };
    expect(sla(s.tickets[0], s.now).resolutionMinutes).toBe(60);
    expect(sla(s.tickets[0], s.now).resolutionDue).toBeNull();
    s = act(s, "reply", "Customer information received");
    s = { ...s, now: "2026-11-24T05:30:00.000Z" };
    s = act(s, "resolve");
    expect(sla(s.tickets[0], s.now).resolutionMinutes).toBe(120);
    expect(s.tickets[0].firstResponseAt).toBe(addBusinessMinutes(START, 30));
  });
  test("SS-UAT-09 unanswered tickets cannot be paused", () => {
    expect(() => act(assigned(), "wait", "Need details")).toThrow(/Reply/);
  });
  test("SS-UAT-10 resolution requires assignment and a public reply", () => {
    expect(() => act(create(), "resolve")).toThrow();
    expect(() => act(assigned(), "resolve")).toThrow();
    expect(() => act(replied(), "resolve", "")).toThrow(/summary/);
  });
  test("SS-UAT-11 resolve and close stop the active resolution clock", () => {
    let s = resolved();
    s = { ...s, now: addHours(s.now, 72) };
    s = act(s, "close");
    expect(s.tickets[0].status).toBe("closed");
    expect(sla(s.tickets[0], s.now).resolutionMinutes).toBe(120);
    expect(active(s.tickets[0])).toBe(false);
  });
  test("SS-UAT-12 reopen preserves accrued minutes and excludes resolved intervals", () => {
    let s = resolved();
    s = { ...s, now: "2026-11-24T03:30:00.000Z" };
    s = act(s, "reopen", "Issue happened again");
    expect(sla(s.tickets[0], s.now).resolutionMinutes).toBe(120);
    s = { ...s, now: "2026-11-24T04:30:00.000Z" };
    expect(sla(s.tickets[0], s.now).resolutionMinutes).toBe(180);
    expect(sla(s.tickets[0], s.now).responseMinutes).toBe(30);
  });
  test("SS-UAT-13 reopen after seven calendar days is rejected", () => {
    const s = resolved();
    expect(() =>
      act({ ...s, now: addHours(s.now, 169) }, "reopen", "Issue repeated"),
    ).toThrow(/expired/);
    expect(
      act({ ...s, now: addHours(s.now, 168) }, "reopen", "Issue repeated")
        .tickets[0].status,
    ).toBe("open");
  });
  test("SS-UAT-14 pausing after a breach cannot erase the escalation", () => {
    const s = act(at(replied(), 481), "wait", "Need more information");
    expect(sla(s.tickets[0], s.now).escalated).toBe(true);
    expect(sla(s.tickets[0], addHours(s.now, 72)).resolutionMinutes).toBe(481);
  });
  test("SS-UAT-15 overdue response retains its original deadline", () => {
    const s = at(assigned(), 200);
    expect(sla(s.tickets[0], s.now).responseDue).toBe(
      addBusinessMinutes(START, 60),
    );
  });
  test("SS-UAT-16 assessable denominators include outstanding breaches", () => {
    const a = resolved().tickets[0];
    let b = act(at(assigned(), 90), "reply");
    b = act(at(b, 120), "resolve");
    const c = create({ ...blank(), now: addBusinessMinutes(START, 210) })
      .tickets[0];
    const d = create({ ...blank(), now: "2026-11-20T03:30:00.000Z" })
      .tickets[0];
    const s: State = {
      now: addBusinessMinutes(START, 240),
      tickets: [
        a,
        { ...b.tickets[0], id: "TKT-2" },
        { ...c, id: "TKT-3" },
        { ...d, id: "TKT-4" },
      ],
    };
    const m = metrics(s);
    expect(m).toMatchObject({
      responseAssessable: 3,
      responseMet: 1,
      resolutionAssessable: 3,
      resolutionMet: 2,
      escalated: 1,
      active: 2,
    });
  });
  test("SS-UAT-17 repeat reopening counts one unique ticket", () => {
    let s = act(at(resolved(), 150), "reopen", "Repeated issue");
    s = act(at(s, 180), "resolve");
    s = act(at(s, 210), "reopen", "Repeated again");
    expect(metrics(s)).toMatchObject({ everResolved: 1, reopened: 1 });
  });
  test("SS-UAT-18 valid journal replay restores the exact support state", () => {
    const commands: Command[] = [
      {
        kind: "create",
        subject: "Backup review",
        customer: "Customer backup",
        category: "Delivery",
        impact: 3,
        urgency: 3,
      },
      {
        kind: "action",
        id: "TKT-2097",
        version: 1,
        action: "assign",
        value: "AG-01",
      },
      { kind: "advance", hours: 1 },
      {
        kind: "action",
        id: "TKT-2097",
        version: 2,
        action: "reply",
        value: "Demonstration public reply",
      },
    ];
    const backup = JSON.stringify({
      schema: 1,
      domain: DOMAIN,
      revision: 4,
      commands,
    });
    expect(
      parseBackup(backup, DOMAIN, seed, parseCommand, apply).state,
    ).toEqual(commands.reduce(apply, seed()));
  });
  test("SS-UAT-19 stale versions cannot overwrite a ticket", () => {
    const s = assigned();
    expect(() =>
      apply(s, {
        kind: "action",
        id: s.tickets[0].id,
        version: 1,
        action: "note",
        value: "Older update",
      }),
    ).toThrow(/changed/);
  });
  test("SS-UAT-20 wrong-domain and invalid histories cannot be restored", () => {
    const b = { schema: 1, domain: DOMAIN, revision: 0, commands: [] };
    expect(() =>
      parseBackup(
        JSON.stringify({ ...b, domain: "orderflow-v1" }),
        DOMAIN,
        seed,
        parseCommand,
        apply,
      ),
    ).toThrow();
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...b,
          commands: [
            {
              kind: "action",
              id: "TKT-2097",
              version: 1,
              action: "resolve",
              value: "Invalid state",
            },
          ],
        }),
        DOMAIN,
        seed,
        parseCommand,
        apply,
      ),
    ).toThrow();
  });
  test("SS-UAT-21 spreadsheet formula text is neutralised", () => {
    const result = csv(
      ["subject", "minutes"],
      [
        ["@SUM(A1)", -15],
        ["=1+1", 30],
      ],
    );
    expect(result).toContain('"\'@SUM(A1)"');
    expect(result).toContain('"-15"');
    expect(result).toContain('"\'=1+1"');
  });
  test("SS-UAT-22 reporting facts retain business minutes and assessment flags", () => {
    const s = resolved();
    expect(facts(s)[0]).toMatchObject({
      response_minutes: 30,
      resolution_minutes: 120,
      response_budget: 60,
      resolution_budget: 480,
      is_response_assessable: 1,
      is_response_met: 1,
      is_resolution_assessable: 1,
      is_resolution_met: 1,
      is_active: 0,
    });
  });
});

describe("Calendar and policy regression cases", () => {
  test("After-hours creation starts counting at the next service opening", () => {
    expect(addBusinessMinutes("2026-11-20T14:30:00.000Z", 60)).toBe(
      "2026-11-23T04:30:00.000Z",
    );
    expect(
      businessMinutes("2026-11-21T00:00:00.000Z", "2026-11-22T23:59:59.000Z"),
    ).toBe(0);
  });
  test("A full service day contains 540 minutes", () => {
    expect(businessMinutes(START, "2026-11-23T12:30:00.000Z")).toBe(540);
    expect(addBusinessMinutes(START, 540)).toBe("2026-11-23T12:30:00.000Z");
  });
  test("Calendar addition and measurement agree across weekends", () => {
    for (const minutes of [1, 59, 60, 540, 541, 1000, 2880])
      expect(businessMinutes(START, addBusinessMinutes(START, minutes))).toBe(
        minutes,
      );
  });
  test("Invalid dates, backwards clocks and negative budgets are rejected", () => {
    expect(() => businessMinutes("invalid", START)).toThrow();
    expect(() => businessMinutes(addHours(START, 1), START)).toThrow();
    expect(() => addBusinessMinutes(START, -1)).toThrow();
  });
  test("Invalid priority inputs and unknown fields are rejected", () => {
    expect(() => priority(0, 2)).toThrow();
    expect(() => priority(1.5, 2)).toThrow();
    expect(() =>
      parseCommand({ kind: "advance", hours: 1, injected: "x" }),
    ).toThrow();
  });
  test("Resolving or closing cannot precede a first response", () => {
    expect(() => act(create(), "close")).toThrow();
    expect(() => act(create(), "reply", "No assignee")).toThrow();
  });
  test("Every seed event is chronological and no later than the snapshot", () => {
    const s = seed();
    for (const t of s.tickets) {
      expect(t.events.map((e) => e.at)).toEqual(
        t.events.map((e) => e.at).sort(),
      );
      expect(t.events.every((e) => e.at <= s.now)).toBe(true);
      expect(sla(t, s.now).resolutionMinutes).toBeGreaterThanOrEqual(0);
    }
  });
  test("A transfer rejects a resolved case and a non-existent team", () => {
    expect(() => act(resolved(), "transfer", "Billing support")).toThrow();
    expect(() => act(create(), "transfer", "Unknown")).toThrow();
  });
  test("No initial response is counted merely because an agent is assigned", () => {
    for (const agent of AGENTS) {
      expect(agent.id).toMatch(/^AG-/);
    }
    expect(metrics(assigned()).responseAssessable).toBe(0);
  });
  test("Backup size and action count limits are enforced", () => {
    expect(() =>
      parseBackup("x".repeat(1_000_001), DOMAIN, seed, parseCommand, apply),
    ).toThrow(/1 MB/);
    expect(() =>
      parseBackup(
        JSON.stringify({
          schema: 1,
          domain: DOMAIN,
          revision: 0,
          commands: Array(1001).fill({ kind: "advance", hours: 1 }),
        }),
        DOMAIN,
        seed,
        parseCommand,
        apply,
      ),
    ).toThrow(/1,000/);
  });
});
