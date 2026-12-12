# Archive Governance

Use this area to keep useful history without letting superseded material compete with current documentation. Everything in `archive/` describes an **earlier state** of the project: plans already carried out, superseded scopes, retired trackers, and rejected proposals.

## Rules

- **Not authoritative.** Do not treat archived files as a description of the current system, and do not audit the code or an external document against them.
- **Never edit archived files to "fix" them.** If a topic needs a current document, write it in the right active folder.
- **Links inside archived files may point to old paths.** Leave them as they were.
- **Move, do not copy.** Use `git mv` so history is kept, then update the index and any links from current documents.
- **Remove sensitive data before archiving.** Secrets, credentials, and personal data do not become acceptable because a file is old.

## Folder structure

Group archived material by **era** or by **kind**:

| Folder | Holds |
|---|---|
| `archive/YYYY-MM_<era-name>/` | Everything from one superseded phase of the project, for example an earlier prototype or an old specification version |
| `archive/YYYY-MM-DD_<event>/` | Material tied to one dated event, such as an audit and its working drafts |
| `archive/completed-plans/` | Implementation plans that have been carried out |
| `archive/rejected/` | Proposals that were not adopted, with their reasoning |
| `archive/changelogs/` | Retired trackers and old update reports |

## Archive index

`archive/README.md` lists every folder with what it holds and what superseded it:

| Folder | What it holds | Superseded by |
|---|---|---|
| `2026-05_prototype-era/` | Earlier design and changelog | `01-system/overview/SYSTEM_SCOPE.md` |

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-07-01 | Archive criteria | Makes retirement consistent. | Is material archived only when it is superseded, obsolete, or retained for traceability? |
| DOC-07-02 | Archive metadata | Explains why an old record remains. | Does each archived item or folder identify archive date, reason, and responsible owner? |
| DOC-07-03 | Replacement links | Routes readers back to current authority. | Does the archive index name what superseded each folder when a replacement exists? |
| DOC-07-04 | Search separation | Prevents stale guidance from dominating discovery. | Are archives clearly separated and labeled in navigation and search? |
| DOC-07-05 | Decision retention | Preserves context for consequential choices. | Are material decisions retained according to legal and project needs? |
| DOC-07-06 | Sensitive-data review | Prevents archives from becoming unmanaged exposure. | Are secrets, personal data, and unnecessary operational details removed or access-controlled? |
| DOC-07-07 | Periodic review | Avoids permanent accumulation without purpose. | Are retention obligations and deletion candidates reviewed on a defined cadence? |
| DOC-07-08 | Archive index | Explains every archived folder. | Does `archive/README.md` list each folder, its contents, and what superseded it? |
| DOC-07-09 | Unedited history | Keeps archived records trustworthy. | Are archived files left as they were, with corrections written in current documents instead? |
