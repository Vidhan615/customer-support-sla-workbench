import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  LayoutDashboard,
  LifeBuoy,
  Moon,
  MoreHorizontal,
  Package,
  ShieldCheck,
  Sun,
  Ticket,
  Upload,
  X,
} from "lucide-react";
import { datetime, download, label } from "./shared";
export const iconMap: Record<string, typeof Package> = {
  overview: LayoutDashboard,
  orders: Package,
  inventory: Boxes,
  insights: BarChart3,
  case: BookOpen,
  tickets: Ticket,
  policy: ShieldCheck,
};
export function Shell(props: {
  brand: string;
  subtitle: string;
  repo: string;
  nav: { id: string; name: string }[];
  active: string;
  navigate: (id: string) => void;
  now: string;
  busy: boolean;
  persistent: boolean;
  notice: string;
  reload: () => Promise<void>;
  advance: () => void;
  backup: () => string;
  restore: (s: string) => Promise<void>;
  reset: () => Promise<void>;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("ba-theme") ?? "light";
    } catch {
      return "light";
    }
  });
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("ba-theme", theme);
    } catch {
      /* A temporary session still works. */
    }
  }, [theme]);
  const imported = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error("Backup exceeds 1 MB");
      await props.restore(await file.text());
      setMessage("Workspace restored from its validated action history.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Restore failed");
    }
  };
  return (
    <div className={`app ${props.brand === "ServiceScope" ? "support" : ""}`}>
      <a className="skip" href="#main">
        Skip to workspace
      </a>
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            props.navigate("overview");
          }}
        >
          <span className="brand-mark">
            {props.brand === "ServiceScope" ? (
              <LifeBuoy size={23} />
            ) : (
              <Package size={23} />
            )}
          </span>
          <span>
            {props.brand}
            <small>{props.subtitle}</small>
          </span>
        </a>
        <div className="workspace-card">
          <span className="avatar">VD</span>
          <div>
            <b>Portfolio workspace</b>
            <small>Built by Vidhan Doshi</small>
          </div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {props.nav.map((item) => {
            const Icon = iconMap[item.id] ?? BookOpen;
            return (
              <button
                key={item.id}
                className={props.active === item.id ? "active" : ""}
                onClick={() => props.navigate(item.id)}
              >
                <Icon size={18} />
                {item.name}
                {props.active === item.id && <ChevronRight size={15} />}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <BookOpen size={21} />
          <b>Business analysis, in action.</b>
          <p>
            Trace the problem, explore the workflow and inspect the evidence.
          </p>
          <button onClick={() => props.navigate("case")}>
            Open the case study <ArrowUpRight size={14} />
          </button>
        </div>
        <a
          className="repo-link"
          href={`https://github.com/Vidhan615/${props.repo}`}
          target="_blank"
          rel="noreferrer"
        >
          View repository <ExternalLink size={14} />
        </a>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="crumb">
            Workspace <span>/</span>
            <b>{props.nav.find((n) => n.id === props.active)?.name}</b>
          </div>
          <div className="top-actions">
            <span className="save-state">
              <i />
              {props.busy
                ? "Saving…"
                : props.persistent
                  ? "Saved locally"
                  : "Temporary session"}
            </span>
            <button
              className="icon-button"
              title="Switch white / black theme"
              aria-label={`Switch to ${theme === "dark" ? "white" : "black"} theme`}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <details className="workspace-menu">
              <summary aria-label="Workspace backup options">
                <MoreHorizontal size={20} />
              </summary>
              <div>
                <button
                  onClick={() =>
                    download(
                      `${props.repo}-workspace.json`,
                      props.backup(),
                      "application/json",
                    )
                  }
                >
                  <Download size={15} />
                  Download backup
                </button>
                <label>
                  <Upload size={15} />
                  Restore backup
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => {
                      void imported(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button onClick={() => setConfirmReset(true)}>
                  Reset demo workspace
                </button>
              </div>
            </details>
          </div>
        </header>
        <div className="context-bar">
          <span>
            <i className="sample-dot" />
            Synthetic business scenario
          </span>
          <span>
            <Clock3 size={14} />
            {datetime(props.now)} IST{" "}
            <button onClick={props.advance} disabled={props.busy}>
              Advance 1 hour <ChevronRight size={12} />
            </button>
          </span>
        </div>
        {props.notice && (
          <div className="notice" role="status">
            {props.notice}
            <button
              onClick={() =>
                void props
                  .reload()
                  .catch(() => setMessage("Could not reload browser storage."))
              }
            >
              Reload saved data
            </button>
          </div>
        )}
        <main id="main">{props.children}</main>
        <footer>
          <span>{props.brand} · Business Analyst portfolio</span>
          <span>
            Fictional data. Local workspace. No live operational integrations.
          </span>
        </footer>
      </div>
      {message && (
        <div className="toast" role="status">
          {message}
          <button
            aria-label="Dismiss notification"
            onClick={() => setMessage("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {confirmReset && (
        <Modal
          title="Reset this demo workspace?"
          close={() => setConfirmReset(false)}
        >
          <p>
            Your local actions will be replaced by the original sample. Download
            a backup first if you want to restore them.
          </p>
          <div className="modal-actions">
            <button
              className="secondary"
              onClick={() => setConfirmReset(false)}
            >
              Keep workspace
            </button>
            <button
              className="primary"
              onClick={() => {
                void props
                  .reset()
                  .then(() => setConfirmReset(false))
                  .catch((e) => setMessage(e.message));
              }}
            >
              Reset workspace
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
export function Metric({
  title,
  value,
  detail,
  tone,
  icon,
}: {
  title: string;
  value: string | number;
  detail: string;
  tone?: string;
  icon?: ReactNode;
}) {
  return (
    <section className={`card metric ${tone ?? ""}`}>
      <div>
        <span>{title}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </section>
  );
}
export function Card({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
export function Pill({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`pill ${tone}`}>{children}</span>;
}
export function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <CheckCircle2 size={28} />
      <p>{text}</p>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Bars({
  data,
  suffix = "",
  tone = "accent",
}: {
  data: { label: string; value: number; detail?: string }[];
  suffix?: string;
  tone?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className={`bars ${tone}`}>
      {data.map((row) => (
        <div className="bar-row" key={row.label}>
          <div>
            <span>{row.label}</span>
            <b>
              {Number(row.value.toFixed(1))}
              {suffix}
            </b>
          </div>
          <progress
            aria-label={`${row.label}: ${row.value}${suffix}`}
            value={row.value}
            max={max}
          />
          {row.detail && <small>{row.detail}</small>}
        </div>
      ))}
    </div>
  );
}
export function Trend({
  rows,
}: {
  rows: { label: string; total: number; exception: number }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <div
      className="trend"
      role="img"
      aria-label={`Volume by day: ${rows.map((r) => `${r.label}, ${r.total} total, ${r.exception} exceptions`).join("; ")}`}
    >
      <svg viewBox="0 0 650 220" aria-hidden="true">
        {[0, 0.25, 0.5, 0.75, 1].map((n) => (
          <g key={n}>
            <line
              x1="24"
              y1={180 - n * 160}
              x2="625"
              y2={180 - n * 160}
              className="grid-line"
            />
            <text x="5" y={184 - n * 160} className="axis-text">
              {Math.round(max * n)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const slot = 590 / rows.length,
            x = 30 + i * slot;
          return (
            <g key={r.label}>
              <rect
                x={x}
                y={180 - (r.total / max) * 155}
                width={Math.max(3, slot * 0.57)}
                height={(r.total / max) * 155}
                rx="3"
                className="chart-bar"
              />
              <rect
                x={x}
                y={180 - (r.exception / max) * 155}
                width={Math.max(3, slot * 0.57)}
                height={(r.exception / max) * 155}
                rx="3"
                className="chart-exception"
              />
              {(i % Math.ceil(rows.length / 6) === 0 ||
                i === rows.length - 1) && (
                <text
                  x={x + slot * 0.25}
                  y="207"
                  textAnchor="middle"
                  className="axis-text"
                >
                  {r.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
type Requirement = {
  id: string;
  title: string;
  priority: string;
  acceptance: string;
  uat: string[];
  need: string;
};
export type Study = {
  domain: string;
  project: string;
  problem: string;
  opportunity: string;
  scope: string[];
  exclusions: string[];
  stakeholders: { role: string; need: string; responsibility: string }[];
  asIs: string[];
  toBe: string[];
  requirements: Requirement[];
  stories: {
    id: string;
    requirement: string;
    actor: string;
    story: string;
    acceptance: string;
  }[];
  uat: {
    id: string;
    requirement: string;
    scenario: string;
    expected: string;
  }[];
  kpis: { name: string; definition: string; decision: string }[];
  decisions: { id: string; decision: string; rationale: string }[];
  assumptions: string[];
  risks: { risk: string; mitigation: string }[];
};
export function CaseStudy({ study, repo }: { study: Study; repo: string }) {
  const [tab, setTab] = useState("Business case");
  const [evidence, setEvidence] = useState<{
    passed: number;
    uatPassed: number;
    requirements: number;
    sqlReconciled: boolean;
    generatedAt: string;
  } | null>(null);
  useEffect(() => {
    fetch("evidence.json")
      .then((r) => (r.ok ? r.json() : null))
      .then(setEvidence)
      .catch(() => setEvidence(null));
  }, []);
  return (
    <>
      <PageHeader
        eyebrow="THE BUSINESS ANALYST CASE STUDY"
        title="From problem to proof."
        description="Business needs, process choices, testable requirements and reproducible evidence."
      />
      <div className="metrics three">
        <Metric
          title="Defined requirements"
          value={study.requirements.length}
          detail="Prioritised and traced to user stories"
        />
        <Metric
          title="Acceptance scenarios"
          value={study.uat.length}
          detail={
            evidence
              ? `${evidence.uatPassed} automated scenario checks passed`
              : "Run npm run verify to generate evidence"
          }
        />
        <Metric
          title="Verified checks"
          value={evidence?.passed ?? "—"}
          detail={
            evidence?.sqlReconciled
              ? "SQL and application KPIs reconciled"
              : "Evidence generated by the project checks"
          }
        />
      </div>
      <div className="tabs" role="tablist" aria-label="Case study sections">
        {[
          "Business case",
          "Process & roles",
          "Requirements",
          "Stories & UAT",
          "KPIs & decisions",
        ].map((t) => (
          <button
            role="tab"
            aria-selected={tab === t}
            key={t}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Business case" && (
        <>
          <div className="grid two">
            <Card title="The business problem">
              <p className="lead">{study.problem}</p>
              <h3>Proposed opportunity</h3>
              <p>{study.opportunity}</p>
            </Card>
            <Card title="Scope and boundaries">
              <h3>In scope</h3>
              <ul>
                {study.scope.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <h3>Out of scope</h3>
              <ul>
                {study.exclusions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Card>
          </div>
          <Card title="Evidence and provenance" className="space-top">
            <p>
              This is an independent portfolio case study. Stakeholder needs are
              explicit scenario assumptions; no client interviews, business
              adoption or realised savings are claimed. Automated acceptance
              checks support review, but are not external stakeholder UAT
              sign-off.
            </p>
            <a
              className="inline-link"
              href={`https://github.com/Vidhan615/${repo}/tree/main/docs`}
              target="_blank"
              rel="noreferrer"
            >
              Read the complete BA pack <ArrowUpRight size={15} />
            </a>
            {evidence && (
              <p className="muted small">
                Evidence generated {datetime(evidence.generatedAt)} IST ·{" "}
                {evidence.passed} checks passed · {evidence.requirements}{" "}
                requirements traced.
              </p>
            )}
          </Card>
        </>
      )}
      {tab === "Process & roles" && (
        <>
          <Card title="Current state · assumed manual process">
            <div className="process-flow">
              {study.asIs.map((step, i) => (
                <div key={step}>
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  <b>{step}</b>
                </div>
              ))}
            </div>
          </Card>
          <Card
            title="Future state · implemented workflow"
            className="space-top"
          >
            <div className="process-flow future">
              {study.toBe.map((step, i) => (
                <div key={step}>
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  <b>{step}</b>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Stakeholder map · scenario roles" className="space-top">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Need</th>
                    <th>Responsibility</th>
                  </tr>
                </thead>
                <tbody>
                  {study.stakeholders.map((s) => (
                    <tr key={s.role}>
                      <td>
                        <b>{s.role}</b>
                      </td>
                      <td>{s.need}</td>
                      <td>{s.responsibility}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      {tab === "Requirements" && (
        <Card
          title="Prioritised functional requirements"
          subtitle="Every requirement links back to a need and forward to acceptance evidence."
        >
          <div className="requirements">
            {study.requirements.map((r) => (
              <article key={r.id}>
                <div>
                  <Pill>{r.id}</Pill>
                  <Pill tone={r.priority === "Must" ? "blue" : ""}>
                    {r.priority}
                  </Pill>
                  <small>{r.need}</small>
                </div>
                <h3>{r.title}</h3>
                <p>{r.acceptance}</p>
                <small className="muted">
                  Acceptance evidence: {r.uat.join(", ")}
                </small>
              </article>
            ))}
          </div>
        </Card>
      )}
      {tab === "Stories & UAT" && (
        <>
          <Card title="User stories and acceptance criteria">
            <div className="requirements">
              {study.stories.map((s) => (
                <article key={s.id}>
                  <Pill>{s.id}</Pill>
                  <span className="muted small">
                    {" "}
                    {s.requirement} · {s.actor}
                  </span>
                  <h3>{s.story}</h3>
                  <p>{s.acceptance}</p>
                </article>
              ))}
            </div>
          </Card>
          <Card
            title="Acceptance scenarios"
            subtitle="Executable test IDs are linked to requirements; results are generated, not manually declared."
            className="space-top"
          >
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Given / when</th>
                    <th>Expected outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {study.uat.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <b>{u.id}</b>
                        <small>{u.requirement}</small>
                      </td>
                      <td>{u.scenario}</td>
                      <td>{u.expected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      {tab === "KPIs & decisions" && (
        <>
          <Card title="KPI contracts">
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
          <div className="grid two space-top">
            <Card title="Decision log">
              {study.decisions.map((d) => (
                <div className="decision" key={d.id}>
                  <small>{d.id}</small>
                  <h3>{d.decision}</h3>
                  <p>{d.rationale}</p>
                </div>
              ))}
            </Card>
            <Card title="Assumptions and risks">
              <ul>
                {study.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              {study.risks.map((r) => (
                <div className="decision" key={r.risk}>
                  <h3>{r.risk}</h3>
                  <p>{r.mitigation}</p>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
export function Loading({
  notice,
  temporary,
}: {
  notice: string;
  temporary: () => void;
}) {
  return (
    <div className="loading">
      <Package size={36} />
      <h1>Opening your workspace.</h1>
      <p>
        {notice || "Loading the saved demo and validating its action history…"}
      </p>
      {notice && (
        <button className="primary" onClick={temporary}>
          Continue without saving
        </button>
      )}
    </div>
  );
}
