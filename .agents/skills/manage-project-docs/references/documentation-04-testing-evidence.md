# Testing and Evidence

Use this area to connect quality claims to test plans, checklists, results, fixtures, and retained evidence. A claim that something works is only as good as the record that shows how it was checked.

## What belongs here

| Kind of record | Suggested location | Naming |
|---|---|---|
| Full-cycle demonstration and QA runbook ("start here" for testing) | `04-testing/` | `FULL_CYCLE_DEMO_AND_QA_YYYY-MM-DD.md` |
| QA checklist for one batch of work | `04-testing/` | `TOPIC_QA_CHECKLIST_YYYY-MM-DD.md` |
| Per-page checklists with stable case IDs | `04-testing/page-checklists/` | `<PORTAL_OR_AREA>.md` (living) |
| Test fixtures (import files, seed data) with expected outcomes | `04-testing/fixtures/` | `README.md` plus fixture files |
| Evidence (screenshots, logs, exported results) | `04-testing/evidence/<topic>/` | descriptive file names |
| Test evidence record for one claim | `04-testing/evidence/` | `TOPIC_YYYY-MM-DD.md` |

## QA checklists

Write a checklist so that someone who did not build the feature can run it.

- List prerequisites first: migrations applied, data seeded, the build or branch under test.
- List test accounts by role. Use demonstration accounts only; never record real credentials.
- Go step by step, one role per step, saying which account to sign in as.
- Make every item observable: "A Staff account opening `/admin/users` is redirected to the access-denied page", not "permissions work".
- Use one legend: `[ ]` not yet run · `[x]` passed · `[!]` failed, see notes · `[-]` not applicable.
- End with a result section: who ran it, when, against which build, and the failures with their follow-up.

## Per-page checklists

One file per portal or area, one section per page, each with a **stable case ID** (for example `ORD-CART`) and a `Last touched by` line.

1. A change is not done until the affected page sections are written or amended.
2. When a change alters a page that already has a section, **amend that section**; never add a second section for the same page.
3. When a page is retired, strike its section and note what retired it. Do not delete it.
4. Case IDs are permanent. If a page moves, keep the ID and note the new path.
5. A flow that spans several roles is checklisted once, end to end, rather than split into half-tests per role.

## Full-cycle demonstration

One document walks a complete cycle of the system from first setup to the last action a user can take. Tag each stage `DEMO` (shown in a timed demonstration) or `QA only`, give every step a pass/fail box, and include a **coverage table** mapping each requirement or objective to the stages that prove it.

## Fixtures

A fixture file should exercise several outcomes at once: one clean row, rows that already exist, and one row per error the importer refuses. Its README states the expected outcome for every row, which row is the most instructive and why, what the fixture cannot demonstrate, and how to regenerate it when the data it depends on changes.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-04-01 | Test strategy | Explains which risks each test layer addresses. | Are unit, integration, contract, end-to-end, and manual responsibilities explicit? |
| DOC-04-02 | Test plans | Defines scope and expected outcomes before execution. | Does each material test pass name environment, inputs, procedure, and acceptance criteria? |
| DOC-04-03 | Evidence records | Makes results independently understandable. | Can a reviewer connect a claim to dated, reproducible evidence? |
| DOC-04-04 | Review records | Separates generated checklists from verified results. | Are scope, status, evidence, owner, and verification recorded for each review? |
| DOC-04-05 | Known limitations | Prevents incomplete coverage from appearing complete. | Are unavailable environments, skipped checks, and confidence limits explicit? |
| DOC-04-06 | Defect traceability | Connects failures to remediation and retesting. | Can every material failure be traced to an owner and verification result? |
| DOC-04-07 | Retention policy | Preserves useful evidence without retaining sensitive data indefinitely. | Are evidence location, access, redaction, and retention expectations defined? |
| DOC-04-08 | Agent behavior scenarios | Tests instructions as behavior rather than assuming Markdown is enforced. | Do retained scenarios cover instruction discovery, evidence limits, approvals, and continuation for supported agents? |
| DOC-04-09 | Public-claim verification | Catches drift between documentation, websites, and implementation. | Do tests connect important public claims to the source behavior that makes them true? |
| DOC-04-10 | QA checklist | Makes a batch of work checkable by someone else. | Does the checklist list prerequisites, test accounts, role-by-role steps, observable items, a legend, and a result? |
| DOC-04-11 | Page checklists | Keeps per-page expectations current across changes. | Does each page have one section with a permanent case ID and a last-touched line? |
| DOC-04-12 | Full-cycle demonstration | Proves the process, not only the pieces. | Does one runbook cover the full cycle with DEMO/QA tags, pass/fail boxes, and requirement coverage? |
| DOC-04-13 | Fixtures | Makes import and seed behavior demonstrable. | Does each fixture state the expected outcome per row and how to regenerate it? |
| DOC-04-14 | Requirement coverage | Shows which requirements have been verified. | Does every active requirement map to at least one test case or checklist item? |
