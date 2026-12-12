---
owner: unassigned
status: draft
lastReviewed: {{DATE}}
reviewDue: {{REVIEW_DUE}}
---

# {{TITLE}}

{{STAMP}}

> **Document type:** Research paper, chapter format (Chapters 1 to 4) · **Status:** Draft
> This is the kit's default outline, not a required format. If your institution gives you its own template, register it instead and keep its headings and order.

## How to use this outline

- **Write from evidence.** Every claim about the system comes from a project record (SRS, Technical Design Document, data model, test evidence) or from the code. The paper evidence map lists which record feeds which section.
- **Never invent research data.** Respondent counts, survey results, statistics, quotations, and references come from real sources only. Where a value is not yet available, write `[DATA NEEDED: what]`.
- **Mark every claim that needs a source** with `[CITATION NEEDED]` until you add a real reference you have read. Never accept a reference you cannot open.
- **Follow your institution's rules** for citation style, page formatting, and the disclosure of AI assistance.
- Delete the guidance lines (in italics) as you replace them. Delete any section your institution does not use; add any section it requires.
- Number tables and figures by chapter: Table 2.1, Figure 2.3.

---

## Preliminary pages

### Title page

_Full title of the study (and the system name, if any) · "A paper presented to the faculty of <college or department>, <institution>" · "In partial fulfillment of the requirements for the degree of <degree>" · researchers' names · adviser · month and year. Use the exact wording your institution prescribes._

### Approval sheet

_Adviser, technical adviser, panel chair and members, and dean or program head, each with a signature line and date. Leave names as `[NAME]` until confirmed._

### Language editing certificate

_Include only if your institution requires one: the editor's name, credentials, and signature._

### Acknowledgement

_The people and offices that helped, in your own words._

### Dedication

_Optional._

### Abstract

_Title · researchers · degree · adviser · year. One paragraph, usually 200 to 300 words: the problem, the objective, the method and development approach, the respondents and instruments, the main quantitative results, and the conclusion. Write it last. Keywords: three to six terms._

### Table of contents

_Generate it from the headings in your word processor. Do not type page numbers by hand._

### List of tables

_Generated. Every table has a number and a caption._

### List of figures

_Generated. Every figure has a number, a caption, and a source file in the project's figures folder._

### List of appendices

_Generated, if your institution lists appendices separately._

### List of abbreviations and acronyms

_Optional. Link or copy the project glossary._

---

## CHAPTER 1: PROJECT RATIONALE

> Sources: system overview, SRS sections 1 and 2, the conceptual framework figure, and your literature notes.

### Introduction

_Background of the study: the setting, the current process, and the problem it causes, with evidence (observation, interview, records, or published data). End with what the study proposes._

### Review of Related Literature and Studies

#### Related literature

_Concepts, standards, frameworks, and technologies the study relies on, each with a citation._

#### Related studies

_Comparable systems and studies: what each did, what it found, and how it differs from this study._

#### Synthesis

_The gap this study fills, in one or two paragraphs. A comparison table of related systems helps here._

### Statement of the Problem

#### General problem

_One sentence._

#### Specific problems

_Numbered questions, each one answered later by a specific objective and a result in Chapter 3._

### Objectives of the Study

#### General objective

_One sentence that answers the general problem._

#### Specific objectives

_Numbered, measurable, one per specific problem. Each objective maps to requirements (FR/NFR IDs) and to a Chapter 3 result._

### Significance of the Study

_Optional, common in many institutions: who benefits and how (users, the institution, future researchers)._

### Scope and Delimitation

#### Scope

_What the system and study cover: users and roles, modules, data, place, and period. Use the in-scope list from the SRS._

#### Delimitations

_What is deliberately excluded and why. Use the out-of-scope list from the SRS._

### Theoretical Framework

_The theories or models the study rests on, each cited, and how each shapes the system or the evaluation._

### Conceptual Framework

_The input-process-output (or input-process-output-feedback) figure and a paragraph explaining each part. Source: the conceptual framework figure._

### Definition of Terms

_Optional, common in many institutions: conceptual and operational definitions. Source: the project glossary._

### Hypothesis of the Study

_Only for quantitative or explanatory studies: the null and alternative hypotheses, stated so Chapter 3 can accept or reject them._

---

## CHAPTER 2: SYSTEM DEVELOPMENT AND METHODOLOGY

> Sources: SRS, Technical Design Documents, data model, business rules, role and access map, figures (flowcharts, DFD, ERD, use case, hierarchy), provider inventory, and the project's dependency manifests.

### Research Subjects

_Who participated, how many, and how they were chosen (sampling technique and its justification). Use a table of respondents by group._

### Research Instruments

_Each questionnaire, interview guide, or evaluation tool: what it measures, its scale, its source or adaptation, and how it was validated. Put the instruments in the appendices._

### Research Design

_The design (for example descriptive, developmental, quasi-experimental) and why it fits the problem._

### Data Gathering Procedure

_Step by step, from permission letters to the collection of responses._

### Data Analysis and Statistical Treatment

_Each statistic used (for example weighted mean, percentage, a test of significance), its formula, and the interpretation scale._

### Ethical Considerations

_Informed consent, privacy and data protection, anonymity of respondents, and handling of personal data. Source: the data inventory._

### System Development Methodology

_The development model (for example agile, iterative, waterfall), a figure of its phases, and what was done in each phase._

### Requirements Specifications and Analysis

#### Requirements specifications

_Functional and non-functional requirements with their IDs. Summarize here and place the full SRS in an appendix if your institution allows._

#### Requirements analysis

_How the requirements were gathered and analyzed: interviews, document analysis, current-process analysis._

### Logical Specifications

_How the system works in principle: context diagram and data-flow diagrams, use cases, process flowcharts, and business rules._

### Physical Specifications

_How the system is built: the database design (ERD and data dictionary), the architecture, and the deployment environment._

### System Design

_User interface design, the hierarchy (visual table of contents), and the key screens. Source: figures and screen captures._

### System Implementation

_How the system was built and deployed: modules, integrations, and notable algorithms or rules._

### Tools and Technologies Used

#### Hardware development tools

_A table: item, specification, purpose._

#### Software development tools

_A table: tool, version, purpose. Take versions from the project's manifests, never from memory._

### Schedule Timeline

_A Gantt chart or table of activities and dates._

### Responsibilities

_Who did what, by researcher._

### Implementation Plan

_How the system will be introduced to users: training, data migration, rollout, and support._

### Verification, Validation and Testing

_The test approach: unit and integration tests, functional test cases, non-functional evaluation (for example a software-quality standard), and user acceptance. Source: QA checklists and page checklists._

---

## CHAPTER 3: RESULTS, DISCUSSION, AND INTERPRETATION OF DATA

> Sources: test evidence, QA checklist results, the full-cycle demonstration, implementation reports, and the real responses you collected. Every number here must trace to one of them.

### System Testing Results

#### Functional testing

_Results by test case or module: passed, failed, and fixed. State the build and date tested._

#### Non-functional testing

_Performance, security, usability, and compatibility results, each against its NFR and acceptance criterion._

### System Evaluation Results

#### Profile of the respondents

_The table of respondents by group, from the collected data._

#### Evaluation criteria

_The instrument's criteria and the interpretation scale._

#### Results and discussion

_One table per criterion or respondent group, followed by its interpretation: what the result means, why it came out this way, and how it compares with related studies. Answer each specific problem from Chapter 1 in order._

#### Hypothesis testing results

_Optional: the test used, the computed value, the decision (reject or fail to reject), and its meaning._

---

## CHAPTER 4: CONCLUSION AND RECOMMENDATIONS

### Summary of Findings

_The main results, one per specific problem, with the key numbers from Chapter 3._

### Conclusion

_What the findings mean for the general problem. Draw no conclusion that Chapter 3 does not support._

### Recommendations

_For users, the institution, and future researchers. Link known limitations and future proposals._

---

## REFERENCES

_Every work cited in the text, in your institution's citation style. Only sources you have read. No reference without a citation in the text, and no citation without a reference._

---

## APPENDICES

_Letter them in the order they are first mentioned. Common appendices, keep only those you use:_

- _Request and permission letters_
- _Approval or endorsement letters_
- _Language editing certificate_
- _Evaluation instruments (for example a software-quality or technology-acceptance questionnaire)_
- _Survey questionnaire and interview guides_
- _Data dictionary_
- _Program output and screen captures_
- _Source code excerpts or a repository reference_
- _User manual_
- _Curriculum vitae of the researchers_
