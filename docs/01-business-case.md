# Customer Support SLA and Routing Improvement: business case

> Independent portfolio case study. Synthetic data and assumed stakeholder needs. No client interviews, external UAT sign-off, production rollout or realised business savings are claimed.

## Problem hypothesis

A fictional support operation routes tickets manually and reports SLA percentages without consistently handling weekends, customer waits or reopens. Assignment can be mistaken for a customer response, and unresolved breaches can disappear from the reported denominator.

## Proposed opportunity

Make routing, ownership and SLA clock rules explicit. Use an assessable cohort that includes already-breached outstanding work, preserve clocks across hand-offs, and expose an actionable escalation queue.

## Business needs

| ID    | Need                                                                      |
| ----- | ------------------------------------------------------------------------- |
| BN-01 | Create a clear and traceable operational hand-off.                        |
| BN-02 | Apply consistent business rules without losing quantities or SLA history. |
| BN-03 | Measure performance with explicit denominators and reproducible facts.    |

## In scope

- Impact/urgency priority matrix and category-to-team routing
- Owning-team agent assignment, transfers and an event history
- First public response, customer waits, resolution, closure and reopening
- Monday–Friday business-hours calculation in Asia/Kolkata
- SLA denominators, escalation reporting, SQL reconciliation and validated local backups

## Out of scope

- Live customers, a real support contract, external interviews or realised improvements
- Production roles, SSO, multi-user permissions, email or chat delivery
- Public holidays, follow-the-sun calendars, 24/7 coverage or region-specific policies
- Changing priority/budgets after creation, external ticketing integrations or automated staffing decisions

## Value and evaluation

Expected value is clearer ownership, fewer ambiguous exceptions and more reliable reporting. Actual financial benefit is unmeasured. Evaluate workflow correctness with acceptance evidence and reconcile the fixed baseline with SQL. Any what-if result is a modelled assumption, not an observed improvement.

## Discovery plan

Ask a real process owner how work arrives, who owns each hand-off, which exceptions occur, how deadlines/quantities are defined, and which reports drive decisions. Record source, date, agreement and open questions. These interviews have not been performed for this portfolio version.

## Options considered

| Option                                       | Potential value                                                          | Constraint / risk                                                   | Portfolio decision                        |
| -------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------- | ----------------------------------------- |
| Keep the assumed manual process              | No implementation change                                                 | Existing hand-off and reporting ambiguity remains                   | Baseline hypothesis only                  |
| Introduce a controlled spreadsheet checklist | Clearer ownership and definitions with a familiar interface              | Manual state changes and version conflicts still need controls      | A reasonable discovery-stage alternative  |
| Build a workflow and analytics prototype     | Executable business rules, reporting definitions and acceptance evidence | Greater implementation effort; adoption and value remain unmeasured | Chosen to make this case study reviewable |

No monetary ROI is claimed. Before a real recommendation, collect actual volumes, process times, labour costs, failure costs and implementation/operating costs; compare feasible alternatives with the process owner.
