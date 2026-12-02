import { useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  LifeBuoy,
  Plus,
  Search,
  ShieldCheck,
  Ticket as TicketIcon,
} from "lucide-react";
import {
  active,
  AGENTS,
  apply,
  CATEGORIES,
  cohort,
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
  type Category,
  type Command,
  type Ticket,
} from "./engine";
import { CALENDAR } from "./calendar";
import { csv, datetime, download, label, number, percent } from "./shared";
import { useWorkspace } from "./storage";
import {
  Bars,
  Card,
  CaseStudy,
  Empty,
  Loading,
  Metric,
  Modal,
  PageHeader,
  Pill,
  Shell,
  Trend,
  type Study,
} from "./ui";
import study from "../docs/case-study.json";

const REPO = "customer-support-sla-workbench";
const NAV = [
  { id: "overview", name: "Overview" },
  { id: "tickets", name: "Ticket workspace" },
  { id: "policy", name: "SLA & routing policy" },
  { id: "insights", name: "Insights & escalations" },
  { id: "case", name: "BA case study" },
];
const priorityTone = (value: string) =>
  value === "critical"
    ? "red"
    : value === "high"
      ? "amber"
      : value === "normal"
        ? "blue"
        : "muted";
export default function App() {
  const workspace = useWorkspace(DOMAIN, seed, parseCommand, apply);
  const { state } = workspace;
  const [page, setPage] = useState("overview"),
    [days, setDays] = useState(30),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("active"),
    [team, setTeam] = useState("all"),
    [selected, setSelected] = useState<string | null>(null),
    [creating, setCreating] = useState(false),
    [notice, setNotice] = useState("");
  const list = useMemo(() => cohort(state, days), [state, days]),
    m = useMemo(() => metrics(state, list), [state, list]);
  const selectedTicket = state.tickets.find((t) => t.id === selected);
  const navigate = (id: string) => {
    setPage(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const perform = async (command: Command) => {
    try {
      await workspace.commit(command);
      setNotice("");
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Action failed");
      return false;
    }
  };
  const exportReport = () => {
    const report = facts(state).filter((t) =>
      list.some((row) => row.id === t.id),
    );
    download(
      "servicescope-tickets.csv",
      csv(
        ["as_of", ...Object.keys(report[0] ?? facts(state)[0])],
        report.map((row) => [state.now, ...Object.values(row)]),
      ),
    );
  };
  if (!workspace.ready)
    return (
      <Loading notice={workspace.notice} temporary={workspace.temporary} />
    );
  const filtered = list.filter(
    (t) =>
      `${t.id} ${t.subject} ${t.customer}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (team === "all" || t.team === team) &&
      (status === "all" ||
        (status === "active" && active(t)) ||
        (status === "escalated" && sla(t, state.now).escalated) ||
        t.status === status),
  );
  const cohortControl = (
    <label className="compact-select">
      Created cohort
      <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
        <option value={7}>Last 7 days</option>
        <option value={30}>Last 30 days</option>
        <option value={90}>Last 90 days</option>
      </select>
    </label>
  );
  const cards = (
    <div className="metrics">
      <Metric
        title="Active backlog"
        value={m.active}
        detail={`${m.pending} waiting for customer details`}
        icon={<TicketIcon size={17} />}
      />
      <Metric
        title="First-response SLA"
        value={percent(m.responseMet, m.responseAssessable)}
        detail={`${m.responseMet} met / ${m.responseAssessable} assessable`}
        tone="positive"
        icon={<CheckCircle2 size={17} />}
      />
      <Metric
        title="Resolution SLA"
        value={percent(m.resolutionMet, m.resolutionAssessable)}
        detail={`${m.resolutionMet} met / ${m.resolutionAssessable} assessable`}
        icon={<ShieldCheck size={17} />}
      />
      <Metric
        title="Escalation queue"
        value={m.escalated}
        detail="Active tickets with an unfulfilled breach"
        icon={<Clock3 size={17} />}
      />
    </div>
  );
  const slaSignal = (t: Ticket) => {
    const s = sla(t, state.now);
    return s.escalated ? (
      <Pill tone="red">Breach · action needed</Pill>
    ) : !active(t) ? (
      <Pill
        tone={s.responseBreached || s.resolutionBreached ? "amber" : "green"}
      >
        {s.responseBreached || s.resolutionBreached
          ? "Closed with breach"
          : "Within SLA"}
      </Pill>
    ) : t.status === "pending_customer" ? (
      <Pill tone="amber">Resolution paused</Pill>
    ) : (
      <Pill tone="blue">
        {number(
          !t.firstResponseAt ? s.responseRemaining : s.resolutionRemaining,
        )}{" "}
        min remaining
      </Pill>
    );
  };
  const ticketTable = (tickets: Ticket[], compact = false) => (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ticket / subject</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Owner</th>
            <th>SLA signal</th>
            {!compact && <th>Created · IST</th>}
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t.id}>
              <td>
                <button
                  className="table-link"
                  onClick={() => setSelected(t.id)}
                >
                  {t.id}
                  <ArrowUpRight size={13} />
                </button>
                <small className="ticket-subject">{t.subject}</small>
              </td>
              <td>
                <Pill tone={priorityTone(t.priority)}>{label(t.priority)}</Pill>
              </td>
              <td>{label(t.status)}</td>
              <td>
                {t.team}
                <small>
                  {AGENTS.find((a) => a.id === t.agent)?.name ?? "Unassigned"}
                </small>
              </td>
              <td>{slaSignal(t)}</td>
              {!compact && <td>{datetime(t.createdAt)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!tickets.length && <Empty text="No tickets match this view." />}
    </div>
  );
  const daily = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(Date.parse(state.now) - (13 - i) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const rows = list.filter((t) => t.createdAt.slice(0, 10) === day);
    return {
      label: new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      total: rows.length,
      exception: rows.filter((t) => sla(t, state.now).responseBreached).length,
    };
  });
  const escalated = list
    .filter((t) => sla(t, state.now).escalated)
    .sort(
      (a, b) =>
        sla(a, state.now).resolutionRemaining -
        sla(b, state.now).resolutionRemaining,
    );
  return (
    <Shell
      brand="ServiceScope"
      subtitle="SUPPORT INTELLIGENCE"
      repo={REPO}
      nav={NAV}
      active={page}
      navigate={navigate}
      now={state.now}
      busy={workspace.busy}
      persistent={workspace.persistent}
      notice={workspace.notice}
      reload={workspace.reload}
      advance={() => void perform({ kind: "advance", hours: 1 })}
      backup={workspace.backup}
      restore={workspace.restore}
      reset={workspace.reset}
    >
      {page === "overview" && (
        <>
          <PageHeader
            eyebrow="SERVICE, WITH CLARITY"
            title="Keep the customer promise."
            description="Route the work, watch the clocks and make the next response count."
          >
            <button className="secondary" onClick={exportReport}>
              <ArrowDownToLine size={15} />
              Export report
            </button>
            <button className="primary" onClick={() => setCreating(true)}>
              <Plus size={16} />
              Create ticket
            </button>
          </PageHeader>
          <div className="section-toolbar">
            <span>SERVICE SNAPSHOT</span>
            {cohortControl}
          </div>
          {cards}
          <div className="grid chart-grid">
            <Card
              title="Support demand"
              subtitle="Daily ticket creation · UTC dates · last 14 days"
              actions={
                <div className="legend">
                  <span>
                    <i />
                    Tickets
                  </span>
                  <span>
                    <i className="warning-dot" />
                    Response breached
                  </span>
                </div>
              }
            >
              <Trend rows={daily} />
            </Card>
            <Card title="Team focus" subtitle="Active tickets by owning team">
              <Bars
                data={Object.values(ROUTES).map((team) => ({
                  label: team,
                  value: list.filter((t) => active(t) && t.team === team)
                    .length,
                }))}
              />
              <div className="mini-note">
                {m.unassigned} active tickets still need an individual owner.
              </div>
            </Card>
          </div>
          <Card
            title="Escalation inbox"
            subtitle="An assignment or internal note does not fulfil the first-response SLA."
            actions={
              <button
                className="text-button"
                onClick={() => navigate("insights")}
              >
                Review all escalations <ArrowUpRight size={14} />
              </button>
            }
            className="space-top"
          >
            {ticketTable(escalated.slice(0, 6), true)}
          </Card>
          <div className="feature-strip">
            <div>
              <LifeBuoy size={30} />
              <div>
                <b>A clock with explicit rules.</b>
                <p>
                  Business hours, customer waits and reopens are part of the
                  policy.
                </p>
              </div>
            </div>
            <button className="secondary" onClick={() => navigate("policy")}>
              Explore the SLA policy <ArrowUpRight size={15} />
            </button>
          </div>
        </>
      )}
      {page === "tickets" && (
        <>
          <PageHeader
            eyebrow="CUSTOMER SUPPORT WORKSPACE"
            title="Give every issue an owner."
            description="Record the hand-offs and responses. All customer messages here are simulations."
          >
            <button className="secondary" onClick={exportReport}>
              <ArrowDownToLine size={15} />
              Export tickets
            </button>
            <button className="primary" onClick={() => setCreating(true)}>
              <Plus size={16} />
              Create ticket
            </button>
          </PageHeader>
          <Card>
            <div className="filters">
              <label className="search">
                <Search size={16} />
                <input
                  aria-label="Search tickets"
                  placeholder="Search ticket, subject or customer…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label>
                Status
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="active">Active backlog</option>
                  <option value="all">All statuses</option>
                  <option value="escalated">Escalated</option>
                  {[
                    "new",
                    "open",
                    "pending_customer",
                    "resolved",
                    "closed",
                  ].map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Team
                <select value={team} onChange={(e) => setTeam(e.target.value)}>
                  <option value="all">All teams</option>
                  {Object.values(ROUTES).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              {cohortControl}
            </div>
            {ticketTable(filtered)}
          </Card>
        </>
      )}
      {page === "policy" && (
        <>
          <PageHeader
            eyebrow="BUSINESS RULES, MADE VISIBLE"
            title="Define the promise first."
            description="This policy is an explicit portfolio assumption, not a universal support contract."
          />
          <div className="grid two">
            <Card title="Business-hours calendar">
              <div className="calendar-tile">
                <Clock3 size={30} />
                <strong>09:00 – 18:00</strong>
                <span>Monday to Friday · Asia/Kolkata</span>
              </div>
              <p>
                Weekends are excluded. Public holidays are not modelled. The
                same calendar applies to all categories and priorities.
              </p>
              <div className="mini-note">
                A response recorded exactly at its deadline meets the SLA. A
                breach begins after the budget is exceeded.
              </div>
            </Card>
            <Card
              title="Priority matrix"
              subtitle="Priority is set at creation and does not reset through reassignment."
            >
              <div className="table-wrap">
                <table className="matrix">
                  <thead>
                    <tr>
                      <th>Impact / urgency</th>
                      <th>Low</th>
                      <th>Medium</th>
                      <th>High</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3].map((impact) => (
                      <tr key={impact}>
                        <th>{["Low", "Medium", "High"][impact - 1]} impact</th>
                        {[1, 2, 3].map((urgency) => (
                          <td key={urgency}>
                            <Pill
                              tone={priorityTone(priority(impact, urgency))}
                            >
                              {label(priority(impact, urgency))}
                            </Pill>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          <Card
            title="SLA targets"
            subtitle="Budgets are business minutes, measured against the calendar above."
            className="space-top"
          >
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>First response</th>
                    <th>Resolution</th>
                    <th>Response clock</th>
                    <th>Resolution clock</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(POLICY).map(([p, r]) => (
                    <tr key={p}>
                      <td>
                        <Pill tone={priorityTone(p)}>{label(p)}</Pill>
                      </td>
                      <td>{r.response} business min</td>
                      <td>{r.resolution} business min</td>
                      <td>Never paused before first public reply</td>
                      <td>Paused while waiting or resolved</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="grid two space-top">
            <Card title="Routing rules">
              {CATEGORIES.map((c) => (
                <div className="routing-row" key={c}>
                  <b>{c}</b>
                  <ArrowRight size={16} />
                  <span>{ROUTES[c]}</span>
                </div>
              ))}
              <p className="small muted">
                A transfer clears the individual assignee and preserves the
                original SLA budgets and elapsed time.
              </p>
            </Card>
            <Card title="Rules that protect the numbers">
              <ul>
                <li>
                  Assignment and internal notes do not count as a public reply.
                </li>
                <li>
                  A customer wait is allowed only after a first public reply.
                </li>
                <li>A public reply resumes a waiting ticket.</li>
                <li>
                  Reopening within seven calendar days resumes the cumulative
                  resolution budget; it never creates a new budget.
                </li>
                <li>
                  Resolved time is excluded when the same ticket is reopened.
                </li>
              </ul>
            </Card>
          </div>
        </>
      )}
      {page === "insights" && (
        <>
          <PageHeader
            eyebrow="SERVICE PERFORMANCE, EXPLAINED"
            title="Find the queue behind the number."
            description="Assessable cohorts include completed outcomes and already-breached outstanding work."
          >
            {cohortControl}
          </PageHeader>
          {cards}
          <div className="grid two">
            <Card
              title="Response breaches by category"
              subtitle="Recorded or outstanding first-response breaches."
            >
              <Bars
                tone="warning"
                data={CATEGORIES.map((c) => ({
                  label: c,
                  value: list.filter(
                    (t) =>
                      t.category === c && sla(t, state.now).responseBreached,
                  ).length,
                }))}
              />
            </Card>
            <Card title="What the headline excludes">
              <div className="attention-row">
                <div>
                  <b>{m.tickets - m.responseAssessable} not yet assessable</b>
                  <small>
                    Awaiting a first reply within the response budget
                  </small>
                </div>
              </div>
              <div className="attention-row">
                <div>
                  <b>{m.tickets - m.resolutionAssessable} not yet assessable</b>
                  <small>
                    Active tickets still within their resolution budget
                  </small>
                </div>
              </div>
              <div className="attention-row">
                <div>
                  <b>
                    {m.resolved
                      ? number(m.averageResolutionMinutes / 60, 1) + " h"
                      : "—"}{" "}
                    average active resolution
                  </b>
                  <small>
                    {m.resolved} currently resolved or closed tickets
                  </small>
                </div>
              </div>
              <div className="attention-row">
                <div>
                  <b>{percent(m.reopened, m.everResolved)} reopen rate</b>
                  <small>
                    {m.reopened} unique tickets / {m.everResolved} ever resolved
                  </small>
                </div>
              </div>
            </Card>
          </div>
          <Card
            title="Escalation queue"
            subtitle="Pausing after a breach does not erase the breach."
            className="space-top"
          >
            {ticketTable(escalated)}
          </Card>
          <Card title="KPI contracts" className="space-top">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>KPI</th>
                    <th>Definition</th>
                    <th>Decision supported</th>
                  </tr>
                </thead>
                <tbody>
                  {study.kpis.map((k) => (
                    <tr key={k.name}>
                      <td>
                        <b>{k.name}</b>
                      </td>
                      <td>{k.definition}</td>
                      <td>{k.decision}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      {page === "case" && <CaseStudy study={study as Study} repo={REPO} />}
      {creating && (
        <CreateTicket
          busy={workspace.busy}
          close={() => setCreating(false)}
          save={async (command) => {
            if (await perform(command)) setCreating(false);
          }}
        />
      )}
      {selectedTicket && (
        <TicketDrawer
          ticket={selectedTicket}
          now={state.now}
          busy={workspace.busy}
          close={() => setSelected(null)}
          act={async (action, value) => {
            await perform({
              kind: "action",
              id: selectedTicket.id,
              version: selectedTicket.version,
              action,
              value,
            });
          }}
        />
      )}
      {notice && (
        <div className="toast error" role="alert">
          {notice}
          <button aria-label="Dismiss error" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
    </Shell>
  );
}
function CreateTicket({
  busy,
  close,
  save,
}: {
  busy: boolean;
  close: () => void;
  save: (c: Command) => Promise<void>;
}) {
  const [category, setCategory] = useState<Category>("Delivery"),
    [impact, setImpact] = useState(2),
    [urgency, setUrgency] = useState(2);
  return (
    <Modal title="Create a demonstration ticket" close={close}>
      <p>
        Use fictional references. Priority and team are calculated from the
        policy, not guessed.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save({
            kind: "create",
            subject: String(f.get("subject")),
            customer: String(f.get("customer")),
            category,
            impact,
            urgency,
          });
        }}
      >
        <label>
          Subject
          <input
            name="subject"
            maxLength={120}
            placeholder="Describe the issue"
            required
          />
        </label>
        <label>
          Customer reference
          <input
            name="customer"
            maxLength={50}
            placeholder="Customer 101"
            required
          />
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Business impact
            <select
              value={impact}
              onChange={(e) => setImpact(Number(e.target.value))}
            >
              <option value={1}>Low · individual inconvenience</option>
              <option value={2}>Medium · a team is affected</option>
              <option value={3}>High · broad service interruption</option>
            </select>
          </label>
          <label>
            Urgency
            <select
              value={urgency}
              onChange={(e) => setUrgency(Number(e.target.value))}
            >
              <option value={1}>Low · workaround available</option>
              <option value={2}>Medium · time sensitive</option>
              <option value={3}>High · no practical workaround</option>
            </select>
          </label>
        </div>
        <div className="mini-note">
          Routes to <b>{ROUTES[category]}</b> with{" "}
          <b>{priority(impact, urgency)}</b> priority. Response target:{" "}
          {POLICY[priority(impact, urgency)].response} business minutes.
        </div>
        <div className="modal-actions">
          <span className="muted small">No customer is contacted.</span>
          <button className="primary" type="submit" disabled={busy}>
            Create & route ticket
          </button>
        </div>
      </form>
    </Modal>
  );
}
function TicketDrawer({
  ticket,
  now,
  busy,
  close,
  act,
}: {
  ticket: Ticket;
  now: string;
  busy: boolean;
  close: () => void;
  act: (a: Action, v: string) => Promise<void>;
}) {
  const [detail, setDetail] = useState(""),
    [agent, setAgent] = useState(""),
    [team, setTeam] = useState("");
  const s = sla(ticket, now);
  const eligibleAgents = AGENTS.filter((a) => a.team === ticket.team);
  return (
    <Modal title={ticket.id} close={close} wide>
      <div className="detail-summary">
        <div>
          <Pill tone={priorityTone(ticket.priority)}>
            {label(ticket.priority)}
          </Pill>
          <h3>{ticket.subject}</h3>
          <p>
            {ticket.customer} · {ticket.category}
          </p>
        </div>
        <Pill
          tone={
            ticket.status === "resolved" || ticket.status === "closed"
              ? "green"
              : "blue"
          }
        >
          {label(ticket.status)}
        </Pill>
      </div>
      <div className="detail-grid">
        <div>
          <small>Owning team</small>
          <b>{ticket.team}</b>
        </div>
        <div>
          <small>Assignee</small>
          <b>
            {AGENTS.find((a) => a.id === ticket.agent)?.name ?? "Unassigned"}
          </b>
        </div>
        <div>
          <small>First response</small>
          <b>
            {number(s.responseMinutes)} / {POLICY[ticket.priority].response}{" "}
            business min
          </b>
          <span className={s.responseBreached ? "negative" : "positive"}>
            {s.responseBreached
              ? "Breached"
              : ticket.firstResponseAt
                ? "Met"
                : "Awaiting reply"}
          </span>
        </div>
        <div>
          <small>Active resolution time</small>
          <b>
            {number(s.resolutionMinutes)} / {POLICY[ticket.priority].resolution}{" "}
            business min
          </b>
          <span className={s.resolutionBreached ? "negative" : "muted"}>
            {s.resolutionBreached
              ? "Breached"
              : ticket.status === "pending_customer"
                ? "Paused for customer"
                : active(ticket)
                  ? "Clock active"
                  : "Clock stopped"}
          </span>
        </div>
        <div>
          <small>Response due · IST</small>
          <b>
            {s.responseDue ? datetime(s.responseDue) : "First reply recorded"}
          </b>
        </div>
        <div>
          <small>Resolution due · IST</small>
          <b>
            {s.resolutionDue
              ? datetime(s.resolutionDue)
              : ticket.status === "pending_customer"
                ? "Paused; resume to forecast"
                : "Completed"}
          </b>
        </div>
      </div>
      {active(ticket) && (
        <div className="assignment">
          <label>
            Assign within owning team
            <select
              aria-label="Assign agent"
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
            >
              <option value="">Choose an agent</option>
              {eligibleAgents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="secondary"
            disabled={!agent || busy}
            onClick={() => void act("assign", agent)}
          >
            Assign agent
          </button>
          <label>
            Transfer team
            <select
              aria-label="Transfer team"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
            >
              <option value="">Choose a team</option>
              {Object.values(ROUTES)
                .filter((t) => t !== ticket.team)
                .map((t) => (
                  <option key={t}>{t}</option>
                ))}
            </select>
          </label>
          <button
            className="secondary"
            disabled={!team || busy}
            onClick={() => void act("transfer", team)}
          >
            Transfer ownership
          </button>
        </div>
      )}
      <label>
        Reply / reason / internal note
        <textarea
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          maxLength={500}
          placeholder="Record context. This demo never sends a real message."
        />
      </label>
      <div className="action-grid">
        {active(ticket) && (
          <>
            <button
              className="primary"
              disabled={busy || !ticket.agent}
              onClick={() => void act("reply", detail)}
            >
              Record public reply
            </button>
            {ticket.status === "open" && ticket.firstResponseAt && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void act("wait", detail)}
              >
                Wait for customer
              </button>
            )}
            {ticket.status === "pending_customer" && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  void act("resume", "Customer information received")
                }
              >
                Resume work
              </button>
            )}
            {ticket.status === "open" &&
              ticket.firstResponseAt &&
              ticket.agent && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void act("resolve", detail)}
                >
                  Resolve ticket
                </button>
              )}
          </>
        )}
        {ticket.status === "resolved" && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => void act("close", "Resolution confirmed")}
          >
            Close ticket
          </button>
        )}
        {!active(ticket) && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void act("reopen", detail)}
          >
            Reopen ticket
          </button>
        )}
        <button
          className="secondary"
          disabled={busy}
          onClick={() => void act("note", detail)}
        >
          Add internal note
        </button>
      </div>
      <p className="small muted">
        Replies count towards first response. Assignments and internal notes do
        not. Reopens keep the original budget.
      </p>
      <h3 className="space-top">Event history</h3>
      <div className="timeline">
        {[...ticket.events].reverse().map((event, i) => (
          <div key={i}>
            <i />
            <div>
              <b>{label(event.action)}</b>
              <small>
                {datetime(event.at)} IST · {label(event.status)}
              </small>
              <p>{event.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
