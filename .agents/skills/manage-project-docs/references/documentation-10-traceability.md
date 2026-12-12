# Traceability

Traceability connects each requirement to the design that satisfies it, the tests that verify it, and the changes that implemented it. It turns a set of documents into a system someone can follow from "why does this exist" to "proof that it works".

```text
Requirement (FR-07) → Technical Design Document → QA case (ORD-CHECKOUT) → change record → implementation report
```

## The matrix

Keep `TRACEABILITY_MATRIX.md` beside the SRS. One row per requirement:

| Requirement | Summary | Design | QA cases | Change records | Status |
|---|---|---|---|---|---|
| FR-07 | Customer can pay by card | `TDD_CHECKOUT_2026-11-20.md` | `ORD-CHECKOUT`, `ORD-PAYFAIL` | `2026-11-28_1430_checkout-rebuild.md` | Verified |

Status is the requirement's own status: `Proposed`, `Accepted`, `Implemented`, `Verified`, or `Withdrawn`.

## Keeping it current

- When a requirement is added or changed, add or update its row in the same change.
- When a design is accepted, fill the Design column for every requirement it covers.
- When a QA case is written, add its stable case ID to every requirement it verifies.
- When a change record implements part of a requirement, add it.
- A requirement is `Verified` only when at least one QA case passed against the current build and the result is recorded.

## Gaps to look for

| Gap | Meaning |
|---|---|
| Requirement with no design | Built without a plan, or not built. |
| Requirement with no QA case | Claimed but unproven. |
| QA case with no requirement | Testing something nobody asked for, or a missing requirement. |
| Change record touching a requirement not in its row | The matrix is behind. |
| `Implemented` without a change record | Status not supported by evidence. |

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-10-01 | Requirement rows | Gives every requirement a place. | Does every active SRS requirement have exactly one row? |
| DOC-10-02 | Design links | Shows how each requirement is satisfied. | Does each accepted requirement link to a design or state why none is needed? |
| DOC-10-03 | Test links | Shows how each requirement is proven. | Does each implemented requirement link to at least one QA case ID? |
| DOC-10-04 | Change links | Shows how each requirement was delivered. | Does each implemented requirement link to the change records that built it? |
| DOC-10-05 | Verified status | Keeps verification honest. | Is Verified used only when a recorded test passed against the current build? |
| DOC-10-06 | Gap review | Finds missing links. | Are rows without design, tests, or changes, and tests without requirements, reviewed and resolved? |
