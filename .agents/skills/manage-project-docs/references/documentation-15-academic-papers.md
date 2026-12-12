# Academic Papers

Use this guide when the project is described in a formal paper: a thesis or capstone paper in chapters, an IMRAD research paper, or a Software Requirements Specification submitted as a deliverable. The kit gives each a complete default outline. None is required. An institution's own template always wins.

## Choose a format, then remember it

Ask once, before creating the paper, and record the answer in `.agent-docs/config.json`:

| Choice | Document type | What it gives |
|---|---|---|
| Chapters (default) | `paper-chapters` | Preliminary pages, Chapters 1 to 4, references, and appendices |
| IMRAD | `paper-imrad` | Title, authors, abstract, Introduction, Methods, Results and Discussion, Conclusion, references |
| SRS | `srs` | The Software Requirements Specification as a stand-alone deliverable |
| My institution's template | any of the above | The institution's headings and order, with the kit's evidence rules inside |
| None | | No paper; skip this guide |

A project can use more than one, for example the chapter paper and an IMRAD version of it, plus the SRS.

- **Standard outline:** record `"templates": { "paper-chapters": "standard" }` (or `paper-imrad`, `srs`).
- **Institution template:** save it in the project and record its path, for example `"templates": { "paper-chapters": "thesis/templates/institution-outline.md" }`. A Markdown template is copied by the CLI. A word-processor file is followed by the agent: read its headings, keep their wording and order, and write into a copy, never the original.
- **A different number of chapters:** many institutions use three or five chapters. Do not force the default. Map its sections onto the institution's chapters (table below), confirm the mapping with the author, and record the result as the project's own template.

## Where the paper is saved

The standard folder is `<documentation root>/02-project/paper/`. Ask where the author wants it and record the answer under `layout`: `"layout": { "paper": "thesis" }` moves every paper type, or set one type, for example `"layout": { "paper-imrad": "thesis/imrad" }`.

Configured folders stay inside the project, so the paper is versioned with the system it describes. If the author wants the paper outside the project (a shared drive or a separate folder), the agent writes there only on that explicit request, names the full path first, and records in the evidence map where the working file lives.

## Mapping a different chapter count

| Default section | Three-chapter papers often put it in | Five-chapter papers often put it in |
|---|---|---|
| Chapter 1: introduction, problem, objectives, scope, frameworks | Chapter 1 | Chapter 1 |
| Chapter 1: review of related literature and studies | Chapter 1 | Chapter 2 |
| Chapter 2: methodology, development, requirements, design, testing approach | Chapter 2 | Chapter 3 |
| Chapter 3: results and discussion | Chapter 3 | Chapter 4 |
| Chapter 4: summary, conclusion, recommendations | Chapter 3 | Chapter 5 |

These are common patterns, not rules. Use the institution's actual outline whenever one exists.

## Write from evidence

The paper describes the system, so its facts come from the project record:

| Paper part | Comes from |
|---|---|
| Scope and delimitation, objectives | SRS scope and requirement IDs |
| Conceptual framework | The conceptual framework figure |
| Requirements, logical and physical specifications | SRS, business rules, data model, Technical Design Documents, figures |
| Tools and technologies | Dependency manifests and the provider inventory, never memory |
| Testing approach and results | QA checklists, page checklists, test evidence with build and date |
| Data dictionary, program output | Data model, screen captures |

Keep a paper evidence map (`paper-evidence-map`) that lists each section with its sources. When a change record, test run, or decision touches a source, mark the sections that depend on it **Needs update** and revise them in the same change or name the owner.

## Integrity rules

These protect the author. They are not optional.

- **Never invent research data.** Respondent counts, survey results, scores, statistics, interview quotations, and dates come from real collected data. A missing value is written `[DATA NEEDED: what]`, never estimated.
- **Never invent references.** Mark claims that need support `[CITATION NEEDED]`. Add a reference only when the author confirms it exists and has been read. Every citation has a reference and every reference a citation.
- **Never present planned behavior as built.** A requirement that is not implemented is described as planned, or removed from the results.
- **The author writes the paper.** The agent drafts, restructures, checks, and aligns; the author reviews every section and answers for it. Follow the institution's policy on disclosing AI assistance.
- **Keep the original.** Never overwrite a submitted or reviewed file. Work in a revised copy, as in the document alignment guide.

## Converting chapters into IMRAD

An IMRAD paper is usually a condensed form of the full chapter paper. Convert section by section and cut, do not add:

| IMRAD section | From the chapter paper |
|---|---|
| Introduction | Chapter 1: background, related work and gap, objectives, frameworks |
| Methods | Chapter 2: design, development methodology, system description, participants, instruments, analysis |
| Results and Discussion | Chapter 3, with comparison against related studies |
| Conclusion and Recommendations | Chapter 4 |

Check the target's word or page limit, abstract length, and citation style first. Every number in the IMRAD version must match the chapter paper exactly; check them claim by claim.

## Keeping the paper aligned

After the system changes, or before a defense or submission, run the three alignment passes from the document alignment guide against the paper, then write a status sync. Refresh the lists of tables and figures, and confirm every figure still matches its source.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-15-01 | Paper format recorded | Uses the author's required structure. | Is the format, standard or the institution's template, recorded in the configuration? |
| DOC-15-02 | Paper location recorded | Saves the paper where the author wants it. | Is the folder recorded under `layout`, or the outside location named in the evidence map? |
| DOC-15-03 | Paper evidence map | Ties each section to its sources. | Does every section list the records its facts come from, with a status and date? |
| DOC-15-04 | No invented data | Protects research integrity. | Is every respondent count, result, and statistic traced to collected data, with missing values marked? |
| DOC-15-05 | No invented references | Protects academic integrity. | Is every reference confirmed by the author, and every unsupported claim marked? |
| DOC-15-06 | Built versus planned | Keeps results truthful. | Are unimplemented features described as planned, not as results? |
| DOC-15-07 | Derived versions consistent | Keeps an IMRAD or short version true to the full paper. | Does every number in the derived version match the full paper? |
| DOC-15-08 | Alignment before submission | Catches drift before review. | Were the alignment passes and status sync done for this version of the paper? |
