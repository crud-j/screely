---
owner: unassigned
status: draft
lastReviewed: {{DATE}}
reviewDue: {{REVIEW_DUE}}
---

# {{TITLE}}

{{STAMP}}

> **Document type:** Paper evidence map · **Status:** Draft
> Links each section of the paper to the project records its facts come from, so a change to the system shows which sections must be revised.

## Paper

| Item | Value |
|---|---|
| Format | _Chapters (kit default), IMRAD, SRS, or your institution's template_ |
| Template | _"standard", or the path registered in .agent-docs/config.json_ |
| Working file | _Path to the paper draft or the word-processor file_ |
| Version or date of the paper | _YYYY-MM-DD_ |

## Section to source

Statuses: **Current** (matches the sources as of the date) · **Needs update** (a source changed after the section was written) · **Missing data** (waits for real data or a citation) · **Not used** (your format has no such section).

| Paper section | What it states | Source records | Last checked | Status |
|---|---|---|---|---|
| Abstract | Summary and key results | _All sections below_ | | |
| Chapter 1 · Introduction | Setting and problem | _System overview; interview or observation notes_ | | |
| Chapter 1 · Related literature and studies | Prior work | _Reference list_ | | |
| Chapter 1 · Objectives | Measurable objectives | _SRS requirement IDs_ | | |
| Chapter 1 · Scope and delimitation | In and out of scope | _SRS 1.2 Scope_ | | |
| Chapter 1 · Conceptual framework | Input, process, output | _Conceptual framework figure_ | | |
| Chapter 2 · Subjects and instruments | Respondents, tools | _Real sampling records; instruments in the appendices_ | | |
| Chapter 2 · Requirements | FR and NFR | _SRS; traceability matrix_ | | |
| Chapter 2 · Logical specifications | DFD, use cases, flows, rules | _Figures; business rules_ | | |
| Chapter 2 · Physical specifications | Database, architecture | _Data model; ERD; Technical Design Documents_ | | |
| Chapter 2 · System design | Screens, hierarchy | _Screen captures; hierarchy figure_ | | |
| Chapter 2 · Tools and technologies | Versions | _Dependency manifests; provider inventory_ | | |
| Chapter 2 · Verification and testing | Test approach | _QA checklists; page checklists_ | | |
| Chapter 3 · System testing results | Test results | _Test evidence; QA results with build and date_ | | |
| Chapter 3 · Evaluation results | Survey results | _Collected responses; computation sheet_ | | |
| Chapter 4 · Findings and conclusion | Answers to the problems | _Chapter 3_ | | |
| Appendices · Data dictionary | Tables and fields | _Data model_ | | |
| Appendices · Program output | Screens | _Screen captures_ | | |

For an IMRAD paper, replace the chapter names with Introduction, Methods, and Results and Discussion. For your institution's template, list its own sections.

## Revision log

| Date | Sections revised | Because of (change record, test run, or decision) | By |
|---|---|---|---|
| {{DATE}} | Map created | | _Name_ |
