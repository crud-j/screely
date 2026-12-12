# Future Proposals

Use this area for improvements that are **documented but not built**. A proposal is not a commitment until it is accepted through the project's decision process. This area is also the source for a "recommendations" or "future work" section in a paper or report.

## What belongs here

- Improvements to flows the system already has: scale, performance, reliability, maintainability, and user experience.
- Each proposal explains the problem, the proposed design, its priority, and how it will be tested.

## What does not belong here

- **Changes already made.** Those are change records.
- **Bugs being fixed now.** Fix them through the normal change process. A problem that can lose or misreport data is written here only so the fix is designed carefully, and it is marked `P0`.
- **Items the owner tracks elsewhere.** If the owner has deliberately deferred something and tracks it outside the repository, do not list it here.

## Priority scale

| Priority | Meaning |
|---|---|
| `P0` | Fix before wide rollout. Data can be lost or misread, or a page can fail at realistic size. |
| `P1` | Needed for many simultaneous users or a larger deployment. |
| `P2` | Polish: speed, cost, privacy hygiene, maintainability. |
| `P3` | Verification and capacity planning before a full launch. |

## Status legend

| Status | Meaning |
|---|---|
| `Proposed` | Documented; not scheduled. |
| `Planned` | Approved for a future work cycle. |
| `In progress` | Being implemented; a change record exists. |
| `Done` | Implemented; link the change record. |
| `Rejected` | Decided against; keep the reasoning. |
| `Superseded` | Replaced by another proposal or made unnecessary by a change; link it. |

## Overview, findings, and implementation specs

A large proposal has two layers:

1. **Overview** (`TOPIC_YYYY-MM-DD.md`): how the system behaves today, numbered findings (`F-01`, `F-02`, …), the target design, and a roadmap of enhancements (`E-01`, `E-02`, …) with priorities and acceptance tests.
2. **Implementation specs** (`specs/E-NN_<TITLE>.md`), one per roadmap item: goal, current behavior, changes to existing files, new files, data changes with rollback, order of work, risks, test plan, and impact on external documents.

Keep an index (`specs/README.md`) with ID, priority, spec, findings fixed, migration needed, effort, and status.

## Revalidate before implementing

Specs go out of date as the system changes. Before implementing any spec, whether a person or an agent does it:

1. Read the spec and the findings it fixes.
2. List the change records dated after the spec (or after its last revalidation) and check whether any touched a file, table, or flow the spec relies on.
3. Audit the current code read-only: every referenced file and function still exists and behaves as described; search again for call sites.
4. Check the spec against current decisions and the documented scope.
5. Record the result at the top of the spec: `Last revalidated: YYYY-MM-DD` and continue; or update the spec first; or mark it `Rejected` or `Superseded` with the reason.
6. Report the findings before changing code.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-06-01 | Problem statement | Keeps proposals grounded in a real need. | Is the affected user, problem, and supporting evidence clear? |
| DOC-06-02 | Proposed outcome | Describes value without prematurely fixing implementation. | Is the desired outcome measurable and distinct from a chosen solution? |
| DOC-06-03 | Options | Preserves alternatives and tradeoffs. | Are credible alternatives, including doing nothing, compared fairly? |
| DOC-06-04 | Dependencies | Exposes prerequisites and external decisions. | Are technical, organizational, data, and vendor dependencies named? |
| DOC-06-05 | Risks and cost | Prevents benefits from hiding lifecycle costs. | Are delivery, operational, security, migration, and maintenance costs considered? |
| DOC-06-06 | Decision state | Stops unapproved work from appearing committed. | Is the proposal clearly marked with a status from the legend? |
| DOC-06-07 | Promotion path | Defines how an accepted idea becomes current scope. | Does acceptance identify the decision record, owner, milestone, and documents to update? |
| DOC-06-08 | Priority | Orders proposals by consequence. | Does each proposal carry a P0–P3 priority with its reason? |
| DOC-06-09 | Findings and roadmap | Connects proposals to observed problems. | Are findings numbered and each roadmap item linked to the findings it fixes? |
| DOC-06-10 | Implementation specs | Makes a proposal buildable. | Does each spec cover files, data changes with rollback, order, risks, and tests? |
| DOC-06-11 | Revalidation | Prevents implementing a stale spec. | Does each spec record its last revalidation date or a reason it was superseded? |
