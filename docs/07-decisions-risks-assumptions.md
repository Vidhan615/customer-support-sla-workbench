# Decision log, assumptions and risks

| Decision | Choice                                                  | Rationale                                                                                      |
| -------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| SS-D01   | Use business minutes rather than wall-clock hours       | A fictional daytime service contract should not consume its budget over weekends.              |
| SS-D02   | Preserve clocks through reassignment and reopening      | Ownership changes must not manufacture SLA compliance.                                         |
| SS-D03   | Include already-breached outstanding work in assessment | Reporting only completed tickets can hide unresolved service failures.                         |
| SS-D04   | Keep priority fixed in this version                     | Changing targets safely needs a versioned reprioritisation policy; silent resets are excluded. |

## Assumptions

- Independent portfolio case study; role needs and current-process problems are assumptions, not stakeholder interview findings.
- One service calendar: Monday–Friday 09:00–18:00 Asia/Kolkata. No public-holiday exclusions or daylight-saving shifts.
- Targets are assumed business-minute budgets, not industry benchmarks or legal commitments.
- Only recorded public agent replies count as first response; no real message is transmitted.
- Pending-customer and resolved intervals pause resolution; first response has no pause before it is fulfilled.
- The seven-day reopen window is elapsed calendar time; the boundary is inclusive.
- The dataset is synthetic, fixed at 30 November 2026, 17:30 IST; time advances only through a simulated action.

## Risks

| Risk                                                            | Mitigation                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| An invented policy is presented as a real service commitment    | Label targets and persona needs as explicit case-study assumptions.                        |
| Compliance looks good because outstanding failures are excluded | Publish assessable denominators and counts beside the headline percentages.                |
| Reassignment or reopening resets the clock                      | Use cumulative event intervals and executable boundary/reopen scenarios.                   |
| Demo assignment constraints are mistaken for access security    | Document that the browser demo has no authentication or production authorisation boundary. |

## Change control

For a proposed policy change, identify affected need/requirement IDs, workflow rules, data fields, KPI definitions and acceptance cases before updating code. Re-run evidence and revise the decision log. Changes to the deterministic seed or policy require an explicit backup-schema/domain migration decision.
