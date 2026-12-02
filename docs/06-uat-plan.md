# Acceptance test plan

> Independent portfolio case study. Synthetic data and assumed stakeholder needs. No client interviews, external UAT sign-off, production rollout or realised business savings are claimed.

These are BA-authored acceptance scenarios automated against the executable model. Passing them is internal verification, not external user acceptance or production approval.

| Scenario ID | Requirement | Given / when                                        | Expected                                                                        |
| ----------- | ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------- |
| SS-UAT-01   | SS-R01      | All impact/urgency combinations and four categories | Priority and owning team match the declared matrix and routing rules.           |
| SS-UAT-02   | SS-R02      | Assign an agent from the wrong team                 | The assignment is rejected without changing ownership.                          |
| SS-UAT-03   | SS-R02      | Transfer an active assigned ticket                  | Assignee clears; original priority and consumed SLA time remain.                |
| SS-UAT-04   | SS-R03      | A clock crosses Friday evening and a weekend        | Only Friday/ Monday service windows are counted.                                |
| SS-UAT-05   | SS-R03      | A first reply occurs exactly at its deadline        | The response meets the SLA; one minute later breaches.                          |
| SS-UAT-06   | SS-R04      | Assignment and internal note before a reply         | Neither event fulfils first response.                                           |
| SS-UAT-07   | SS-R04      | Record two public replies                           | Only the first timestamp determines the first-response outcome.                 |
| SS-UAT-08   | SS-R05      | Pause after a reply and resume after a wait         | Waiting interval is excluded from active resolution time.                       |
| SS-UAT-09   | SS-R05      | Attempt to wait before a public reply               | The invalid pause is rejected.                                                  |
| SS-UAT-10   | SS-R06      | Resolve an unassigned or unanswered ticket          | Resolution is rejected.                                                         |
| SS-UAT-11   | SS-R06      | Reply, resolve and close a ticket                   | The final outcome is retained and resolution time stops.                        |
| SS-UAT-12   | SS-R07      | Resolve and reopen within seven calendar days       | Consumed allowance and first response are preserved; resolved time is excluded. |
| SS-UAT-13   | SS-R07      | Reopen after the seven-day boundary                 | The late reopen is rejected.                                                    |
| SS-UAT-14   | SS-R08      | A ticket breaches then waits for a customer         | Its historical resolution breach remains in the escalation queue.               |
| SS-UAT-15   | SS-R08      | Inspect an overdue first-response deadline          | The original due timestamp remains visible; it is not replaced by now.          |
| SS-UAT-16   | SS-R09      | Known met, pending and outstanding-breached tickets | The assessable numerator and denominator match a manual reference.              |
| SS-UAT-17   | SS-R09      | A ticket is reopened multiple times                 | Reopen rate counts the unique ticket, not number of reopen events.              |
| SS-UAT-18   | SS-R10      | Export and replay a valid action history            | The materialised support workspace is identical.                                |
| SS-UAT-19   | SS-R10      | Repeat an action with an older ticket version       | The stale update is rejected.                                                   |
| SS-UAT-20   | SS-R10      | Restore a wrong-domain or invalid history           | The backup is rejected before replacement.                                      |
| SS-UAT-21   | SS-R11      | Export a cell beginning with a spreadsheet formula  | Text is neutralised while numeric durations remain numeric.                     |
| SS-UAT-22   | SS-R11      | Export a known support journey                      | Active minutes, budgets and assessable flags match hand calculations.           |

## Execution and exit criteria

Run `npm run verify`, then `npm run build`. Every listed requirement/story/scenario must be linked, every listed scenario must appear in passing test output, and SQL aggregates must reconcile. Evidence is generated in `results/verification.json` and `results/uat-results.csv`. Browser checks are recorded separately in `docs/08-verification.md`. A real rollout still needs stakeholder review and sign-off.
