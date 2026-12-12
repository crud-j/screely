# Development Records

Use this area for work that is being planned or has just been finished: audits of a system area with their fix plans, roadmaps, implementation reports, onboarding, and the project's development conventions.

## What belongs here

| Kind of record | Suggested location | Naming |
|---|---|---|
| Audit of a system area with its fix plan (work in progress) | `03-development/audits/` | `TOPIC_YYYY-MM-DD.md` |
| Roadmap index: build order of several plans | `03-development/audits/` | `ROADMAP_YYYY-MM-DD.md` |
| Implementation report for finished work | `03-development/implementation-reports/` | `TOPIC_YYYY-MM-DD.md` |
| Onboarding guide (fresh clone to running system) | `03-development/` | `ONBOARDING.md` |
| Documentation audit reports written by the kit | `03-development/audits/` | `YYYY-MM-DD-documentation.<ext>` |

Change records written during development live in `05-operations/agents/feature-updates/`, because they follow the agent change-record policy.

## Audit and fix plan

An audit reads one area of the system and proposes the smallest set of changes that fixes it. Its header states:

- **Status**, in plain words that stay true: `Plan, not implemented`, `Design confirmed; no code yet`, `Partially built YYYY-MM-DD`, `Code complete; migration or live QA pending`, `Implemented`.
- **Closes:** the defect, QA case, or requirement it answers.

Its body covers the gap stated precisely, scope, the design decisions made with the owner, what it **deliberately does not do**, database or migration impact, verification, and rough sizing. When the work is built, add a section **What was built vs. what was proposed**: an audit that found the plan wrong during implementation is more useful than one that pretends the plan was followed.

## Implementation report

Write one when a batch of work is finished. Organize it by phase, and inside each phase by **scenario**: a concrete situation the work was built for, what the system now does, and **what to click** to see it. Link the test guide that verifies it. Record why an alternative was rejected when a reader would otherwise suggest it.

## Roadmap index

When several plans must be built in order, keep one index that lists them, their order, their status, and the rule for moving to the next (for example, "one plan at a time, each with its own plan document before any code changes").

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-03-01 | Development setup | Makes a clean environment reproducible. | Can a contributor reach a verified local state from documented prerequisites? |
| DOC-03-02 | Repository map | Reduces rediscovery and misplaced changes. | Are important directories, generated files, and ownership boundaries explained? |
| DOC-03-03 | Coding conventions | Records project-specific rules rather than generic advice. | Are non-obvious conventions linked to automated enforcement where possible? |
| DOC-03-04 | Change records | Captures intent, validation, and rollback for significant work. | Does each important change explain scope, risk, tests, and deployment result? |
| DOC-03-05 | Point-in-time reviews | Retains dated findings and recommendations over time. | Are reviews dated, scoped, owned, and linked to follow-up work? |
| DOC-03-06 | Generated-content policy | Prevents manual edits from being overwritten. | Are source files and regeneration commands clear for every generated artifact? |
| DOC-03-07 | Contribution workflow | Makes review expectations predictable. | Are branch, review, test, and merge requirements current and discoverable? |
| DOC-03-08 | Agent instruction policy | Prevents conflicting or undiscoverable coding-agent behavior. | Is one instruction file authoritative, with supported agent discovery and pointer behavior documented? |
| DOC-03-09 | AI data and tool boundary | Makes agent-assisted development assumptions reviewable. | Are provider data-sharing rules, tool permissions, approval boundaries, and prohibited sensitive inputs explicit? |
| DOC-03-10 | Audit and fix plan | Turns a found problem into a bounded plan. | Does the plan state status, what it closes, scope, what it deliberately does not do, migration impact, and verification? |
| DOC-03-11 | Built vs. proposed | Keeps plans honest after implementation. | Does each implemented plan record where the build differed from the plan and why? |
| DOC-03-12 | Implementation report | Shows finished work through the situations it serves. | Is each phase explained by scenarios with the steps to see the result and a linked test guide? |
| DOC-03-13 | Roadmap index | Orders dependent plans. | Is there one index listing plans, order, status, and the rule for starting the next? |
| DOC-03-14 | Onboarding guide | Gets a new contributor running. | Does a verified path lead from a fresh clone to a running system, including data seeding and test accounts? |
