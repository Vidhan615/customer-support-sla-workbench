# Prioritised requirements

> Independent portfolio case study. Synthetic data and assumed stakeholder needs. No client interviews, external UAT sign-off, production rollout or realised business savings are claimed.

| ID     | Need  | Priority | Requirement                                        | Acceptance criteria                                                                                                                                                                       |
| ------ | ----- | -------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SS-R01 | BN-01 | Must     | Derive priority and routing at creation            | Impact and urgency are whole values 1–3. Their sum maps to fixed priority; category maps to the owning team. No manual priority reset.                                                    |
| SS-R02 | BN-01 | Must     | Assign and transfer ownership explicitly           | Assign only an agent in the owning team. Transfer active work to a known team, clear the assignee and preserve priority, response and resolution history.                                 |
| SS-R03 | BN-02 | Must     | Apply a business-hours calendar                    | Count only Monday–Friday 09:00–18:00 Asia/Kolkata. Exclude weekends, include public holidays, and treat a reply exactly at the budget as met.                                             |
| SS-R04 | BN-02 | Must     | Distinguish a public response from internal work   | Only an assigned agent’s recorded public reply fulfils first response. Assignment and notes do not. Retain the first reply when later replies occur.                                      |
| SS-R05 | BN-02 | Must     | Pause resolution only while waiting for a customer | Permit customer wait after a first public reply; exclude the waiting interval from resolution time. A recorded public reply resumes work. Do not reset accrued time.                      |
| SS-R06 | BN-02 | Must     | Control resolution and closure                     | Resolution requires an assigned open ticket, first reply and summary. Close only a resolved ticket. Preserve the final outcome and stopped clock.                                         |
| SS-R07 | BN-02 | Must     | Reopen with the original budget                    | Allow reopening within seven calendar days of the latest resolution. Keep first response and accrued active resolution minutes; exclude resolved intervals.                               |
| SS-R08 | BN-03 | Must     | Keep breaches and deadlines visible                | A breach begins after budget exhaustion. Maintain the original first-response deadline and elapsed resolution allowance through waits or transfers. Escalate active unfulfilled breaches. |
| SS-R09 | BN-03 | Must     | Use assessable KPI denominators                    | Response denominator = responded + unresponded breached; resolution denominator = final resolved/closed + active breached. Count unique reopened tickets against ever-resolved tickets.   |
| SS-R10 | BN-01 | Must     | Save and restore a validated local workspace       | Save revisioned action history; validate domain, inputs and replay on restore. Reject stale entity versions and tampered histories before replacement.                                    |
| SS-R11 | BN-03 | Must     | Export and reconcile service analytics             | Export row-level business-minute facts, budgets and outcome flags; neutralise formula text. Reconcile SQL aggregates against the application’s fixed baseline.                            |

## Non-functional boundaries

- Local, browser-only persistence; failed saves do not commit a UI action.
- Compare-and-set storage revision prevents silent overwrites from a stale tab.
- Backup schema/domain/input/history validation with a 1 MB and 1,000-action limit.
- Whole-entity optimistic versions reject stale workflow actions.
- No external customer, payment, carrier or messaging integration.
- Responsive white/black themes and labelled native controls; see verification notes for tested browser scenarios.
