# KPI contracts

| KPI                             | Definition and denominator                                                                                                                              | Decision supported                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| First-response SLA compliance   | Responded within target / (responded tickets + unanswered tickets already beyond response target). Unanswered within-target work is pending assessment. | Avoid overstating compliance by excluding outstanding breaches.             |
| Resolution SLA compliance       | Final resolved/closed within budget / (final resolved/closed + active tickets already beyond resolution budget).                                        | Compare completed outcomes while retaining overdue outstanding work.        |
| Average active resolution hours | Mean counted resolution minutes / 60 for currently resolved/closed tickets; exclude customer-wait and resolved intervals.                               | Understand active handling duration without customer-wait distortion.       |
| Active escalation queue         | Active tickets with an outstanding first-response breach or a cumulative resolution breach.                                                             | Prioritise breaches that still need an operational action.                  |
| Reopen rate                     | Unique tickets with a reopen event / unique tickets ever resolved.                                                                                      | Investigate repeated issues without double-counting multiple reopen events. |
| Active backlog                  | New, open or pending-customer tickets in the created-date cohort.                                                                                       | Identify current workload and ownership gaps.                               |

## Cohort and time conventions

The dashboard selects records by their creation timestamp over the trailing 7, 30 or 90 elapsed days relative to the simulation clock. Lifecycle outcomes are evaluated at that clock. UTC timestamps are stored; the interface displays event times in Asia/Kolkata. Daily volume chart dates are explicitly UTC. SQL example reports use the complete fixed baseline, not a subsequently edited browser workspace.

## Reproducibility

`npm run analyse` regenerates canonical CSV facts, executes SQLite queries and checks each aggregate against the engine reference. The SQL layer aggregates already-defined facts; business-calendar arithmetic is computed and tested in TypeScript, not reimplemented as naive SQL wall-clock subtraction.
