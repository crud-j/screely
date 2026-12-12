# Document Alignment

Use this guide when the system must match a document outside the repository's living records: a research paper or thesis, a client specification, a contract, a regulator's requirements, or a published manual. Alignment work finds where the document and the system disagree and decides, for each difference, which one changes.

## Three passes

One pass in one direction misses whole categories of difference. Run three, each recorded as its own dated audit in `02-project/alignment/`:

1. **Document to system.** Read the document section by section and check every claim against the code. Finds claims that are wrong or out of date.
2. **System to document.** Walk the system (every route, page, function, table, scheduled job, storage area) and check whether the document mentions it. Finds features the document never describes.
3. **Claim by claim.** Verify every number, table, list, and named rule in the document exactly. Finds small errors the first two passes read past.

Name them `<DOC>_CODE_DIVERGENCE_YYYY-MM-DD.md`, `..._PASS2.md`, `..._PASS3.md`.

## Classify every difference

| Class | Meaning | Who acts |
|---|---|---|
| Decision needed | Either side could be right; the owner must choose. | Owner, then a decision record |
| Document correction | The system is right; the document is wrong. | Document author |
| System correction | The document is right; the system is wrong. | Developer, with a change record |
| Accepted difference | Both stay as they are, for a stated reason. | Record in the decision or scope document |

Keep decisions needed separate from factual corrections, so the owner sees the few choices that are theirs without reading every correction.

## Record what was verified accurate

Every pass ends with a list of claims checked and found **accurate**. The next review starts from that list instead of re-deriving it.

## Status sync

When the passes and their follow-up changes are done, write a one-page status sync: which version of the document to open, what changed in one list, what is outstanding and who owns it, and what was verified accurate. Mark it **Current: start here**.

## Working with document files

- Never overwrite the original. Keep it untouched, produce a revised copy, and keep a backup of any file you change.
- When the document is a word-processor file, prefer a tracked-changes copy for the reviewer, plus an "updates only" extract when the document is long.
- Pictures replaced in a document do not show as tracked changes in most editors. List replaced figures explicitly.

## Presentation and question preparation

When the document will be defended or presented, prepare from the alignment results: a demonstration script with fallbacks, the questions most likely to be asked, and evidence-based answers. Record panel or client rulings as decisions; a later decision that reverses a ruling names it and leaves the ruling's record unedited.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-13-01 | External document identified | Fixes what is being aligned. | Is the exact document, version, and owner named? |
| DOC-13-02 | Document-to-system pass | Finds wrong claims. | Was every section checked against code, with each difference recorded? |
| DOC-13-03 | System-to-document pass | Finds undocumented features. | Was every route, function, table, and storage area checked for mention in the document? |
| DOC-13-04 | Claim-by-claim pass | Finds exact errors. | Were all numbers, tables, and named rules verified exactly? |
| DOC-13-05 | Difference classification | Puts each difference with the right owner. | Is each difference classified as decision needed, document correction, system correction, or accepted? |
| DOC-13-06 | Verified-accurate list | Avoids repeated work. | Does each pass list the claims confirmed accurate? |
| DOC-13-07 | Status sync | Gives one starting point. | Is there a one-page summary of files, changes, outstanding items with owners, and verified items? |
| DOC-13-08 | Original preserved | Prevents loss of the source document. | Is the original document kept unchanged with revised copies and backups beside it? |
