import {
  addHours,
  ensure,
  hours,
  instant,
  integer,
  keys,
  record,
  text,
} from "./shared";
import { addBusinessMinutes, businessMinutes } from "./calendar";

export const DOMAIN = "servicescope-v1";
export const AS_OF = "2026-11-30T12:00:00.000Z";
export const CATEGORIES = ["Delivery", "Billing", "Access", "Product"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Priority = "critical" | "high" | "normal" | "low";
export type Status =
  "new" | "open" | "pending_customer" | "resolved" | "closed";
export const POLICY: Record<
  Priority,
  { response: number; resolution: number }
> = {
  critical: { response: 60, resolution: 480 },
  high: { response: 120, resolution: 960 },
  normal: { response: 240, resolution: 1440 },
  low: { response: 480, resolution: 2880 },
};
export const ROUTES: Record<Category, string> = {
  Delivery: "Order support",
  Billing: "Billing support",
  Access: "Identity support",
  Product: "Technical support",
};
export const AGENTS = [
  { id: "AG-01", name: "Mira Shah", team: "Order support" },
  { id: "AG-02", name: "Arjun Mehta", team: "Billing support" },
  { id: "AG-03", name: "Nia Rao", team: "Identity support" },
  { id: "AG-04", name: "Dev Patel", team: "Technical support" },
];
export type Event = {
  action: string;
  at: string;
  detail: string;
  status: Status;
};
export type Ticket = {
  id: string;
  subject: string;
  customer: string;
  category: Category;
  impact: number;
  urgency: number;
  priority: Priority;
  team: string;
  agent: string | null;
  status: Status;
  createdAt: string;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  version: number;
  events: Event[];
};
export type State = { now: string; tickets: Ticket[] };
export type Action =
  | "assign"
  | "reply"
  | "wait"
  | "resume"
  | "resolve"
  | "close"
  | "reopen"
  | "transfer"
  | "note";
export type Command =
  | { kind: "advance"; hours: number }
  | {
      kind: "create";
      subject: string;
      customer: string;
      category: Category;
      impact: number;
      urgency: number;
    }
  | {
      kind: "action";
      id: string;
      version: number;
      action: Action;
      value: string;
    };
export function priority(impact: number, urgency: number): Priority {
  integer(impact, "Impact", 1, 3);
  integer(urgency, "Urgency", 1, 3);
  const score = impact + urgency;
  return score === 6
    ? "critical"
    : score >= 5
      ? "high"
      : score >= 3
        ? "normal"
        : "low";
}
export function parseCommand(raw: unknown): Command {
  const input = record(raw);
  if (input.kind === "advance") {
    keys(input, ["kind", "hours"]);
    return { kind: "advance", hours: integer(input.hours, "Hours", 1, 168) };
  }
  if (input.kind === "create") {
    keys(input, [
      "kind",
      "subject",
      "customer",
      "category",
      "impact",
      "urgency",
    ]);
    ensure(
      typeof input.category === "string" &&
        CATEGORIES.includes(input.category as Category),
      "Choose a supported category",
    );
    return {
      kind: "create",
      subject: text(input.subject, "Subject", 120),
      customer: text(input.customer, "Customer reference", 50),
      category: input.category as Category,
      impact: integer(input.impact, "Impact", 1, 3),
      urgency: integer(input.urgency, "Urgency", 1, 3),
    };
  }
  ensure(input.kind === "action", "Unknown support command");
  keys(input, ["kind", "id", "version", "action", "value"]);
  ensure(
    typeof input.action === "string" &&
      [
        "assign",
        "reply",
        "wait",
        "resume",
        "resolve",
        "close",
        "reopen",
        "transfer",
        "note",
      ].includes(input.action),
    "Unknown ticket action",
  );
  ensure(
    typeof input.value === "string" && input.value.length <= 500,
    "Action text must be at most 500 characters",
  );
  return {
    kind: "action",
    id: text(input.id, "Ticket ID", 24),
    version: integer(input.version, "Ticket version"),
    action: input.action as Action,
    value: input.value.trim(),
  };
}
export function active(ticket: Ticket) {
  return !["resolved", "closed"].includes(ticket.status);
}
export function resolutionMinutes(ticket: Ticket, asOf: string) {
  let total = 0;
  for (let i = 0; i < ticket.events.length; i++) {
    const event = ticket.events[i];
    const end = ticket.events[i + 1]?.at ?? asOf;
    if (event.at > asOf) break;
    if (["new", "open"].includes(event.status))
      total += businessMinutes(event.at, end > asOf ? asOf : end);
  }
  return total;
}
export function sla(ticket: Ticket, now: string) {
  const policy = POLICY[ticket.priority];
  const responseMinutes = businessMinutes(
    ticket.createdAt,
    ticket.firstResponseAt ?? now,
  );
  const resolution = resolutionMinutes(ticket, now);
  const responseBreached = responseMinutes > policy.response,
    resolutionBreached = resolution > policy.resolution;
  let resolutionDue: string | null = null;
  if (active(ticket)) {
    let consumed = 0;
    for (let i = 0; i < ticket.events.length; i++) {
      const event = ticket.events[i],
        end = ticket.events[i + 1]?.at ?? now;
      if (!["new", "open"].includes(event.status)) continue;
      const minutes = businessMinutes(event.at, end);
      if (consumed + minutes >= policy.resolution) {
        resolutionDue = addBusinessMinutes(
          event.at,
          policy.resolution - consumed,
        );
        break;
      }
      consumed += minutes;
    }
    if (!resolutionDue && ticket.status !== "pending_customer")
      resolutionDue = addBusinessMinutes(
        now,
        Math.max(0, policy.resolution - consumed),
      );
  }
  if (ticket.status === "pending_customer" && !resolutionBreached)
    resolutionDue = null;
  return {
    responseMinutes,
    resolutionMinutes: resolution,
    responseBreached,
    resolutionBreached,
    responseRemaining: Math.max(0, policy.response - responseMinutes),
    resolutionRemaining: Math.max(0, policy.resolution - resolution),
    responseDue: ticket.firstResponseAt
      ? null
      : addBusinessMinutes(ticket.createdAt, policy.response),
    resolutionDue,
    escalated:
      active(ticket) &&
      ((!ticket.firstResponseAt && responseBreached) || resolutionBreached),
  };
}
export function apply(previous: State, raw: Command): State {
  const command = parseCommand(raw);
  const state = structuredClone(previous);
  if (command.kind === "advance") {
    state.now = instant(addHours(state.now, command.hours));
    return state;
  }
  if (command.kind === "create") {
    ensure(
      state.tickets.length < 500,
      "This portfolio workspace supports up to 500 tickets",
    );
    const id = `TKT-${Math.max(2000, ...state.tickets.map((t) => Number(t.id.slice(4)))) + 1}`;
    state.tickets.unshift({
      id,
      subject: command.subject,
      customer: command.customer,
      category: command.category,
      impact: command.impact,
      urgency: command.urgency,
      priority: priority(command.impact, command.urgency),
      team: ROUTES[command.category],
      agent: null,
      status: "new",
      createdAt: state.now,
      firstResponseAt: null,
      resolvedAt: null,
      version: 1,
      events: [
        {
          action: "created",
          at: state.now,
          detail: "Routed by category; priority set by impact and urgency.",
          status: "new",
        },
      ],
    });
    return state;
  }
  const ticket = state.tickets.find((t) => t.id === command.id);
  ensure(ticket, "Ticket not found");
  ensure(
    ticket.version === command.version,
    "This ticket changed. Refresh its current version before retrying.",
  );
  if (command.action === "assign") {
    ensure(active(ticket), "Resolved tickets cannot be assigned");
    const agent = AGENTS.find((a) => a.id === command.value);
    ensure(
      agent && agent.team === ticket.team,
      "Choose an agent in the owning team",
    );
    ticket.agent = agent.id;
    if (ticket.status === "new") ticket.status = "open";
  } else if (command.action === "transfer") {
    ensure(active(ticket), "Only an active ticket can be transferred");
    ensure(
      Object.values(ROUTES).includes(command.value),
      "Choose a supported team",
    );
    ensure(
      ticket.team !== command.value,
      "The ticket is already owned by this team",
    );
    ticket.team = command.value;
    ticket.agent = null;
  } else if (command.action === "reply") {
    ensure(
      active(ticket) && ticket.agent,
      "Assign an active ticket before recording a public reply",
    );
    ensure(
      command.value.length >= 5,
      "Record a reply of at least five characters",
    );
    if (ticket.firstResponseAt === null) ticket.firstResponseAt = state.now;
    ticket.status = "open";
  } else if (command.action === "wait") {
    ensure(
      ticket.status === "open" && ticket.firstResponseAt,
      "Reply to the customer before pausing resolution",
    );
    ensure(command.value.length >= 5, "Record what information is needed");
    ticket.status = "pending_customer";
  } else if (command.action === "resume") {
    ensure(
      ticket.status === "pending_customer",
      "Only a waiting ticket can be resumed",
    );
    ticket.status = "open";
  } else if (command.action === "resolve") {
    ensure(
      ticket.status === "open" && ticket.firstResponseAt && ticket.agent,
      "An assigned open ticket needs a public reply before resolution",
    );
    ensure(command.value.length >= 5, "Record a resolution summary");
    ticket.status = "resolved";
    ticket.resolvedAt = state.now;
  } else if (command.action === "close") {
    ensure(ticket.status === "resolved", "Only resolved tickets can be closed");
    ticket.status = "closed";
  } else if (command.action === "reopen") {
    ensure(
      ticket.status === "resolved" || ticket.status === "closed",
      "Only resolved or closed tickets can be reopened",
    );
    ensure(
      ticket.resolvedAt && hours(ticket.resolvedAt, state.now) <= 7 * 24,
      "The seven-calendar-day reopen window expired",
    );
    ensure(command.value.length >= 5, "Give a reopening reason");
    ticket.status = "open";
    ticket.resolvedAt = null;
  } else if (command.action === "note") {
    ensure(
      command.value.length >= 5,
      "Record an internal note of at least five characters",
    );
  }
  ticket.version++;
  ticket.events.push({
    action: command.action,
    at: state.now,
    detail: command.value || `${command.action} recorded`,
    status: ticket.status,
  });
  return state;
}

export function seed(): State {
  const tickets: Ticket[] = [];
  const subjects = [
    "Package arrived later than promised",
    "Invoice amount needs clarification",
    "Unable to access workspace",
    "Product setup needs assistance",
  ];
  for (let i = 0; i < 96; i++) {
    const category = CATEGORIES[i % 4],
      impact = 1 + (i % 3),
      urgency = 1 + (Math.floor(i / 3) % 3),
      level = priority(impact, urgency),
      policy = POLICY[level];
    const createdAt = addHours(AS_OF, -((i % 24) + 1) * 24 - (i % 6) * 2);
    const choice = i % 8;
    const ticket: Ticket = {
      id: `TKT-${2001 + i}`,
      subject: subjects[i % 4],
      customer: `Customer ${String(i + 1).padStart(3, "0")}`,
      category,
      impact,
      urgency,
      priority: level,
      team: ROUTES[category],
      agent: null,
      status: "new",
      createdAt,
      firstResponseAt: null,
      resolvedAt: null,
      version: 1,
      events: [
        {
          action: "created",
          at: createdAt,
          detail: "Synthetic case; no real customer data.",
          status: "new",
        },
      ],
    };
    const event = (
      action: string,
      at: string,
      status: Status,
      detail: string,
    ) => {
      if (at > AS_OF) return false;
      ensure(
        at >= ticket.events.at(-1)!.at,
        "Seed events must be chronological",
      );
      ticket.status = status;
      ticket.version++;
      ticket.events.push({ action, at, status, detail });
      return true;
    };
    if (
      choice !== 0 &&
      event(
        "assign",
        addBusinessMinutes(createdAt, 15),
        "open",
        "Assigned to a category specialist",
      )
    ) {
      ticket.agent = AGENTS.find((a) => a.team === ticket.team)!.id;
      if (choice !== 1) {
        const responseAt = addBusinessMinutes(
          createdAt,
          Math.round(policy.response * (i % 3 === 0 ? 1.4 : 0.5)),
        );
        if (
          event(
            "reply",
            responseAt,
            "open",
            "Recorded demonstration public reply",
          )
        ) {
          ticket.firstResponseAt = responseAt;
          if (choice === 2)
            event(
              "wait",
              addBusinessMinutes(responseAt, 20),
              "pending_customer",
              "Waiting for customer details",
            );
          else if (choice >= 3) {
            const resolved = addBusinessMinutes(
              createdAt,
              Math.max(
                Math.round(policy.resolution * (i % 4 === 0 ? 1.25 : 0.65)),
                Math.round(policy.response * 1.4) + 30,
              ),
            );
            if (
              event("resolve", resolved, "resolved", "Resolution documented")
            ) {
              ticket.resolvedAt = resolved;
              if (
                choice === 4 &&
                event(
                  "reopen",
                  addHours(resolved, 36),
                  "open",
                  "Issue repeated within seven calendar days",
                )
              )
                ticket.resolvedAt = null;
              else if (choice >= 5)
                event(
                  "close",
                  addHours(resolved, 24),
                  "closed",
                  "Closed after resolution",
                );
            }
          }
        }
      }
    }
    tickets.push(ticket);
  }
  return {
    now: AS_OF,
    tickets: tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}
export function cohort(state: State, days = 30) {
  const start = Date.parse(state.now) - days * 86_400_000;
  return state.tickets.filter(
    (t) => Date.parse(t.createdAt) >= start && t.createdAt <= state.now,
  );
}
export function metrics(state: State, list = state.tickets) {
  let responseAssessable = 0,
    responseMet = 0,
    resolutionAssessable = 0,
    resolutionMet = 0,
    escalated = 0;
  let resolvedMinutes = 0,
    resolved = 0;
  for (const ticket of list) {
    const s = sla(ticket, state.now);
    if (ticket.firstResponseAt || s.responseBreached) {
      responseAssessable++;
      if (ticket.firstResponseAt && !s.responseBreached) responseMet++;
    }
    if (!active(ticket) || s.resolutionBreached) {
      resolutionAssessable++;
      if (!active(ticket) && !s.resolutionBreached) resolutionMet++;
    }
    if (s.escalated) escalated++;
    if (!active(ticket)) {
      resolved++;
      resolvedMinutes += s.resolutionMinutes;
    }
  }
  const everResolved = list.filter((t) =>
    t.events.some((e) => e.action === "resolve"),
  );
  return {
    tickets: list.length,
    active: list.filter(active).length,
    pending: list.filter((t) => t.status === "pending_customer").length,
    unassigned: list.filter((t) => active(t) && !t.agent).length,
    responseAssessable,
    responseMet,
    resolutionAssessable,
    resolutionMet,
    escalated,
    resolved,
    averageResolutionMinutes: resolved ? resolvedMinutes / resolved : 0,
    everResolved: everResolved.length,
    reopened: everResolved.filter((t) =>
      t.events.some((e) => e.action === "reopen"),
    ).length,
  };
}
export function facts(state: State) {
  return state.tickets.map((t) => {
    const s = sla(t, state.now);
    return {
      id: t.id,
      category: t.category,
      priority: t.priority,
      team: t.team,
      agent: t.agent,
      status: t.status,
      created_at: t.createdAt,
      first_response_at: t.firstResponseAt,
      resolved_at: t.resolvedAt,
      response_minutes: s.responseMinutes,
      resolution_minutes: s.resolutionMinutes,
      response_budget: POLICY[t.priority].response,
      resolution_budget: POLICY[t.priority].resolution,
      is_active: active(t) ? 1 : 0,
      is_response_assessable: t.firstResponseAt || s.responseBreached ? 1 : 0,
      is_response_met: t.firstResponseAt && !s.responseBreached ? 1 : 0,
      is_resolution_assessable: !active(t) || s.resolutionBreached ? 1 : 0,
      is_resolution_met: !active(t) && !s.resolutionBreached ? 1 : 0,
      is_escalated: s.escalated ? 1 : 0,
      ever_resolved: t.events.some((e) => e.action === "resolve") ? 1 : 0,
      reopened: t.events.some((e) => e.action === "reopen") ? 1 : 0,
    };
  });
}
