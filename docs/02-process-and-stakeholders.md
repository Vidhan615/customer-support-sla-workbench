# Process models and scenario stakeholders

> Independent portfolio case study. Synthetic data and assumed stakeholder needs. No client interviews, external UAT sign-off, production rollout or realised business savings are claimed.

| Role             | Need                                                           | Responsibility                                                    |
| ---------------- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| Support lead     | See breaches and unassigned work with trustworthy denominators | Scenario policy owner; would approve SLA definitions and routes   |
| Support agent    | Know the next action and remaining business-time allowance     | Record replies, waits, resolutions and internal notes             |
| Specialist team  | Receive the correct category and a traceable hand-off          | Own assigned work and preserve the original clock on transfer     |
| Customer persona | Receive a response and a clear resolution path                 | Provide requested information; fictional role only                |
| Business analyst | Trace service needs to policy, requirements and evidence       | Define the process, clocks, acceptance criteria and KPI contracts |

## Assumed current state

```mermaid
flowchart LR
  A0["Capture support request"] --> A1
  A1["Manually choose team"] --> A2
  A2["Record mixed response events"] --> A3
  A3["Pause or reopen inconsistently"] --> A4
  A4["Report resolved tickets only"]
```

## Implemented future state

```mermaid
flowchart LR
  B0["Create and classify"] --> B1
  B1["Route and assign owner"] --> B2
  B2["Record public reply"] --> B3
  B3["Resolve or pause for customer"] --> B4
  B4["Escalate / close / reopen with original budget"]
```

## RACI for a hypothetical rollout

The operations/support lead would be accountable for policy approval. Operators would be responsible for executing their workflow; the BA would maintain requirements, models and evidence; specialist teams would be consulted on exceptions. No actual approval is recorded.

| Activity                      | Process lead | Operator | Specialist | Business analyst |
| ----------------------------- | ------------ | -------- | ---------- | ---------------- |
| Define the business problem   | A            | C        | C          | R                |
| Specify workflow requirements | A            | C        | C          | R                |
| Execute operational workflow  | A            | R        | C          | I                |
| Prepare acceptance scenarios  | A            | C        | C          | R                |
| Review operational readiness  | A            | R        | C          | R                |

A = accountable; R = responsible; C = consulted; I = informed. This is a proposed responsibility model, not evidence that these people participated or approved a rollout.
