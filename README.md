# ServiceScope — Customer Support SLA and Routing Improvement

[![Verify and publish](https://github.com/Vidhan615/customer-support-sla-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/Vidhan615/customer-support-sla-workbench/actions/workflows/ci.yml)

**A working operations prototype with a complete, traceable Business Analyst case study.** By [Vidhan Doshi](https://github.com/Vidhan615).

[Open the live workbench](https://vidhan615.github.io/customer-support-sla-workbench/) · [Read the BA evidence pack](docs/README.md) · [Inspect generated verification](results/verification.json) · [SQL KPI definitions](sql/kpis.sql)

## The business question

A fictional support operation routes tickets manually and reports SLA percentages without consistently handling weekends, customer waits or reopens. Assignment can be mistaken for a customer response, and unresolved breaches can disappear from the reported denominator.

Make routing, ownership and SLA clock rules explicit. Use an assessable cohort that includes already-breached outstanding work, preserve clocks across hand-offs, and expose an actionable escalation queue.

This is an independent portfolio case study using **synthetic data and explicitly assumed stakeholder needs**. It does not claim a client implementation, stakeholder interviews, external UAT sign-off or realised business savings. The interactive application is a local browser workspace, not a production operations system.

## Explore the working prototype

- Create tickets with an impact/urgency priority and category-to-team route.
- Assign an owning-team agent, transfer ownership and keep an event history.
- Record a public reply, customer wait, resume, resolution, closure and eligible reopen.
- Calculate first-response and resolution budgets in business minutes, preserving clocks through transfers and reopens.
- Review assessable SLA denominators, active escalations, category breaches and team backlogs.
- Search/filter records and export current-cohort CSV reports.
- Save actions in IndexedDB, download/restore a validated JSON backup, and switch white/black themes.
- Inspect an in-app BA case-study hub with process models, requirements, stories, KPI contracts and generated evidence.

### A useful first walkthrough

1. Create a Delivery ticket with high impact and high urgency; inspect its critical priority and owning team.
2. Assign Mira Shah, add an internal note, then record a public reply. Only the reply fulfils first response.
3. Wait for customer information, advance the simulation clock, and inspect the paused resolution allowance.
4. Resume, resolve, close and reopen the same ticket. The original budget and first response remain.
5. Reload the page and find the same ticket.
6. Open the policy and BA case study to inspect calendar rules and traceable acceptance evidence.

## Business Analyst deliverables

| Artifact                                | Evidence                                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| Business case, scope and discovery plan | [Problem hypotheses, needs, alternatives and value](docs/01-business-case.md)                 |
| Process analysis and stakeholders       | [AS-IS / TO-BE models and hypothetical RACI](docs/02-process-and-stakeholders.md)             |
| Prioritised requirements                | [11 requirements with needs and acceptance criteria](docs/03-requirements.md)                 |
| User stories                            | [11 traceable stories](docs/04-user-stories.md)                                               |
| KPI dictionary                          | [Units, clocks, cohort, denominator and decision use](docs/05-kpi-contracts.md)               |
| Acceptance test plan                    | [22 executable acceptance scenarios](docs/06-uat-plan.md)                                     |
| Traceability matrix                     | [Need → requirement → story → scenario → code/test](docs/traceability.csv)                    |
| Governance                              | [Decision log, assumptions, risks and change control](docs/07-decisions-risks-assumptions.md) |
| Verification                            | [Automated results and browser walkthrough record](docs/08-verification.md)                   |

Acceptance scenarios are internally automated evidence. A real deployment would still require a process owner to review and approve the requirements and outcomes.

## Run locally

Use **Node.js 24.12+** and Python 3.11 or 3.12. Python uses only its standard library; no service credentials or paid APIs are needed.

```bash
git clone https://github.com/Vidhan615/customer-support-sla-workbench.git
cd customer-support-sla-workbench
npm ci
npm run dev
```

```bash
npm run verify   # domain/storage tests, CSV generation, SQLite parity and traceability
npm run build    # strict TypeScript checking and production build
npm run preview  # preview the production build locally
```

`npm run analyse` can be run separately to regenerate the synthetic baseline and SQL reports. In shells where `python` is unavailable, point that command to the installed Python 3 interpreter. A clean clone includes the generated evidence; `npm run verify` refreshes it from actual test results.

## Architecture and evidence boundaries

```mermaid
flowchart LR
  UI[React / TypeScript workbench] --> Command[Validated command]
  Command --> Model[Immutable workflow model]
  Model --> KPI[Defined KPI calculations]
  Command --> Store[Revisioned IndexedDB action history]
  Seed[Deterministic synthetic baseline] --> Model
  Model --> Facts[Canonical CSV facts]
  Facts --> SQL[SQLite aggregates]
  SQL --> Check[Engine / SQL reconciliation]
  Tests[Acceptance and regression tests] --> Trace[Traceability verification]
  Check --> Trace
  Trace --> Evidence[Generated evidence and Pages build]
```

There is no backend, sign-in or production authorisation layer. Assignment and workflow restrictions are business-rule demonstrations, not security access controls. Every action is simulated; no customer is contacted and no money is transferred.

The fixed dataset has **96 records**, as of **30 November 2026, 17:30 IST**. Event storage is UTC. The interface displays event times in Asia/Kolkata; daily volume chart dates are labelled UTC. Creation-cohort filters use trailing elapsed days relative to the simulation clock.

The SQLite example independently aggregates canonical facts and compares every KPI to the application reference. It does not validate real source data or prove business impact. Business-calendar durations are computed and hand-case-tested in TypeScript; SQL does not substitute naive wall-clock subtraction.

## Saving, restore and privacy

- Actions save before the displayed workflow state changes. Failed saves leave the previous state intact.
- IndexedDB compare-and-set revisions reject stale-tab overwrites; entity versions separately reject stale record actions.
- Backups contain a schema/domain plus commands, not trusted mutable state. Restore validates and replays every action against the deterministic seed.
- Backups are limited to 1 MB and 1,000 actions; record counts are capped at 500. Old-policy/seed migrations are not implemented.
- Backups, CSVs and browser data are unencrypted. Use fictional references; do not enter real customer information.
- Clearing site storage, using private browsing or changing origin can remove/separate local workspaces. A blocked-storage session is explicitly labelled temporary.
- The workbench has no analytics tracker or external font dependency. Hosting providers still handle ordinary web requests.

## Verification and limitations

The current checked snapshot has **36 passing tests**, **22 linked acceptance scenarios**, and SQL parity for all baseline aggregates. See [the evidence record](results/verification.json) for the generation timestamp and [the verification notes](docs/08-verification.md) for scope.

GitHub Actions repeats the checks and build before publishing Pages. Automated evidence establishes the documented model's behaviour, not real operational acceptance, production security or achieved savings. The what-if/operating policies are assumptions for analysis.

MIT licensed. Application code, synthetic data and BA artifacts are included. Private CVs, credentials and unrelated reference documents are excluded.
