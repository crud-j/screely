# Technical Design Documents

Use this guide to write a **Technical Design Document (TDD)**: how one feature or subsystem will satisfy its requirements. In this kit, "TDD" always means Technical Design Document, not test-driven development.

Write one Technical Design Document per feature or subsystem, before building anything that is costly to change: new data structures, new integrations, security-sensitive flows, or work that spans several roles.

## Location, naming, and status

- Location: `01-system/design/` by default, named `TDD_<TOPIC>_YYYY-MM-DD.md`.
- Status, near the title, is one of:

| Status | Meaning |
|---|---|
| `Proposed` | Written for review; nothing is built. |
| `Accepted` | Approved; implementation may start. |
| `Implemented` | Built, with evidence linked (change records, tests). |
| `Superseded` | Replaced by a newer design; link it. |
| `Rejected` | Not adopted; keep the reasoning. |

A design moves to `Implemented` only when evidence exists. Until then, `01-system/` living documents keep describing the system as it is.

## Ask before drafting

1. Ask whether the user has a required design-document template; if so, keep its structure.
2. Read the requirements the design must satisfy. If there is no SRS, ask the user to state them and record them as open items in the design.
3. Read the current code, data model, and decisions the design touches, and list them.
4. Ask about constraints the code cannot show: budget, hosting plan limits, deadlines, team skills.

## Standard structure

1. **Summary.** What is being built and why, in one paragraph.
2. **Requirements covered.** The `FR-xx` and `NFR-xx` IDs this design satisfies, and any it deliberately does not.
3. **Context and current behavior.** What exists today and what is wrong or missing.
4. **Goals and non-goals.** What success looks like, and what this design will not do.
5. **Design.** Components and responsibilities, data flow, and a diagram where it helps.
6. **Data model and migrations.** New or changed entities, constraints, migration order, and rollback.
7. **Interfaces.** Pages, endpoints, events, or functions added or changed, with inputs, outputs, and errors.
8. **Security and privacy.** Who can do what, where it is enforced, and what personal data is involved.
9. **Failure modes.** What happens when each dependency fails, and what the user sees.
10. **Alternatives considered.** Each credible alternative and why it was rejected.
11. **Rollout and rollback.** Order of deployment, feature switches, and how to undo.
12. **Test plan.** The checks that prove the design works, linked to QA cases.
13. **Open questions.** With owner.
14. **Decision log.** Dated changes to the design after review.

## Review

A reviewer checks the design against the SRS: every covered requirement is actually addressed, no requirement is contradicted, non-goals are acceptable to the owner, and failure modes are handled. Record the review outcome in the decision log.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-09-01 | Requirements covered | Connects design to need. | Does the design list the requirement IDs it satisfies and any it excludes? |
| DOC-09-02 | Goals and non-goals | Bounds the work. | Are success criteria and explicit non-goals stated? |
| DOC-09-03 | Design and data flow | Explains how it works. | Are components, responsibilities, and data flow described, with a diagram where useful? |
| DOC-09-04 | Data and migrations | Makes data changes safe. | Are schema changes, migration order, and rollback described? |
| DOC-09-05 | Interfaces | Defines contracts. | Are added or changed interfaces documented with inputs, outputs, and errors? |
| DOC-09-06 | Security and privacy | Places enforcement deliberately. | Is each permission enforced at a named layer, and is personal data identified? |
| DOC-09-07 | Failure modes | Prepares for dependency failure. | Is the behavior for each failing dependency, and what users see, described? |
| DOC-09-08 | Alternatives | Preserves rejected options. | Is each credible alternative recorded with the reason it was rejected? |
| DOC-09-09 | Rollout and rollback | Makes delivery reversible. | Are deployment order, switches, and the undo path documented? |
| DOC-09-10 | Test plan | Proves the design. | Does the test plan link to QA cases that verify each covered requirement? |
| DOC-09-11 | Status and evidence | Keeps intent separate from fact. | Is the status current, and is Implemented supported by linked change records and tests? |
