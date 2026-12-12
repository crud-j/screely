# Project Governance

Use this area for what the project has committed to and why: requirements, decisions, delivery status, alignment with external documents, presentation material, and release notes. Keep current commitments separate from proposals and history.

## What belongs here

| Kind of record | Suggested location | Naming |
|---|---|---|
| Software Requirements Specification (see the requirements guide) | `02-project/requirements/` | `SRS.md` (living, versioned) |
| Traceability matrix | `02-project/requirements/` | `TRACEABILITY_MATRIX.md` |
| Decision records | `02-project/decisions/` | `TOPIC_YYYY-MM-DD.md` |
| Alignment audits against an external document (paper, client specification, contract) | `02-project/alignment/` | `<DOC>_CODE_DIVERGENCE_YYYY-MM-DD[_PASSn].md` |
| One-page status sync ("start here") | next to the work it summarizes | `<TOPIC>_STATUS_YYYY-MM-DD.md` |
| Presentation, demonstration, and question preparation | `02-project/presentation/` | `TOPIC_YYYY-MM-DD.md` |
| Figures and diagrams (see the figures guide) | `02-project/figures/` | `Figure-<chapter>.<n>[letter]-<Kind>-<Subject>.<ext>` |
| Release notes for users | `02-project/releases/` | `RELEASE_NOTES_<version>.md` |
| Delivery status and risk register | `02-project/` | `STATUS.md`, `RISKS.md` |

## Decision records

A decision record preserves context the code cannot explain. Write one when a choice is costly to reverse, contradicts an earlier ruling, or will be questioned later.

1. **Decision.** One paragraph stating what was chosen.
2. **Why.** The evidence and constraints that drove it.
3. **How it works.** Enough detail that the decision can be checked against the system.
4. **Safeguards.** What prevents the decision from causing harm.
5. **Related decisions.** Links, including any decision this one **supersedes**.
6. **Known differences (accepted).** Places where the system knowingly differs from a document, with the reason.
7. **Change records.** The records that implemented it.

A new decision never edits the one it supersedes. The earlier record stays as history; the new one names it and states what changed.

## Status sync ("start here")

When a body of work spans several documents (audit passes, change records, plans), write one page that lets a reviewer avoid reading all of them: which files to open, what changed, what is outstanding and who owns it, and what was **verified accurate** so the next review does not redo it. Mark it **Current: start here** in the index.

## What does not belong here

- Descriptions of how the built system works. Those belong in `01-system/`.
- Ideas not yet accepted. Those belong in `06-future-proposals/`.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-02-01 | Current scope | Prevents future ideas from being mistaken for commitments. | Are included outcomes, exclusions, and success criteria explicit? |
| DOC-02-02 | Requirements | Connects implementation to accepted needs. | Can each active requirement be traced to an owner and validation method? |
| DOC-02-03 | Decision records | Preserves context that code cannot explain. | Do material decisions record context, choice, alternatives, and consequences? |
| DOC-02-04 | Delivery status | Gives readers one current project view. | Is the status dated, owned, and separated from historical updates? |
| DOC-02-05 | Risk register | Keeps known uncertainty visible. | Are significant delivery risks assigned an owner and response? |
| DOC-02-06 | Change history | Explains meaningful changes without duplicating Git history. | Are user-visible and operational changes summarized by release? |
| DOC-02-07 | Authority map | Prevents conflicting sources of truth. | Is the authoritative document identified for each major project concern? |
| DOC-02-08 | Superseded decisions | Keeps history without letting it compete with the current rule. | Does each superseding decision name the record it replaces, and is the earlier record left unedited? |
| DOC-02-09 | Accepted differences | Stops known gaps from being rediscovered as defects. | Are deliberate differences between documents and the system listed with their reason and owner? |
| DOC-02-10 | Status sync | Lets a reviewer start in one place. | Does a dated one-page summary list files to open, changes, outstanding work with owners, and verified-accurate items? |
| DOC-02-11 | Presentation preparation | Prepares demonstrations and questions from evidence. | Are the demo script, fallbacks, and likely questions answered from current system behavior? |
| DOC-02-12 | Release notes | Tells users what changed in their terms. | Does each release list user-visible changes separately from technical change records? |
