---
owner: unassigned
status: draft
lastReviewed: {{DATE}}
reviewDue: {{REVIEW_DUE}}
---

# {{TITLE}}

{{STAMP}}

> **Document type:** Software Requirements Specification · **Version:** 0.1 · **Status:** Draft
> Describes intended behavior. What is built is described in the system documents.
> This is the kit's default structure. If your institution, client, or company gives you its own SRS template, register it instead and keep its headings and order.

## 1. Introduction

### 1.1 Purpose

_What this system is for and what this document covers._

### 1.2 Scope

| In scope | Out of scope |
|---|---|
| _Capability_ | _Explicit exclusion and why_ |

### 1.3 Intended audience

_Who reads this document and what they use it for._

### 1.4 Definitions and references

_Link the glossary. List referenced documents with version or date._

### 1.5 Document conventions

_How requirements are written and identified: FR-NN for functional, NFR-NN for non-functional, priority levels (Must, Should, Could), and status values (Proposed, Approved, Implemented, Verified, Retired). IDs are permanent: a retired requirement keeps its ID._

## 2. Overall description

### 2.1 Product perspective

_Where the system fits: replaced process, neighboring systems, external services. A context diagram helps here._

### 2.2 Product functions

_The main capabilities in one list, each linked to its group of functional requirements in section 3._

### 2.3 User classes and roles

| Role | Goals | Key permissions |
|---|---|---|
| _Role_ | _What they need to accomplish_ | _What they may see and change_ |

### 2.4 Operating environment

_Devices, browsers, operating systems, hosting._

### 2.5 Constraints

_Legal, regulatory, technical, schedule, and budget constraints, each with its source._

### 2.6 Assumptions and dependencies

_What must stay true for these requirements to hold._

### 2.7 User documentation

_Manuals, help pages, or training material delivered with the system._

## 3. Functional requirements

_Group requirements by feature or module. Each group starts with a short description and the use case or business rule it implements._

### 3.1 _Feature or module name_

| ID | Requirement | Priority | Source | Acceptance criterion | Verification | Status |
|---|---|---|---|---|---|---|
| FR-01 | _When <actor> <action> under <condition>, the system <observable result>._ | Must | _Who asked or which document_ | _How a tester confirms it_ | _Test, inspection, demonstration, or analysis_ | Proposed |

## 4. Non-functional requirements

_Quantify every quality requirement so a tester can pass or fail it. Cover each quality that matters to this system; a software-quality model or standard your project uses can name the categories._

| ID | Quality | Requirement (quantified) | Priority | Acceptance criterion | Status |
|---|---|---|---|---|---|
| NFR-01 | Performance | _e.g. 95% of searches return within 2 s with 500 concurrent users_ | Should | _Load-test result_ | Proposed |
| NFR-02 | Security | _e.g. every request to a protected page checks the user's role on the server_ | Must | _Access test per role_ | Proposed |
| NFR-03 | Reliability and availability | _e.g. monthly availability of 99.5%; no data loss on restart_ | Should | _Monitoring report_ | Proposed |
| NFR-04 | Usability and accessibility | _e.g. a new user completes the main task without help in under 5 minutes_ | Should | _Usability test_ | Proposed |
| NFR-05 | Compatibility | _e.g. works on the two latest versions of the listed browsers_ | Should | _Browser test matrix_ | Proposed |
| NFR-06 | Maintainability | _e.g. automated tests cover the business rules_ | Could | _Test report_ | Proposed |

## 5. External interfaces

### 5.1 User interfaces

_Screen conventions, layout, and accessibility needs. Link the screen captures or design files._

### 5.2 Software interfaces

_Databases, libraries, and external services the system calls, each with its purpose. Link the provider inventory._

### 5.3 Hardware interfaces

_Devices the system uses (scanners, printers, sensors), or "None"._

### 5.4 Communication interfaces

_Email, SMS, push notifications, network protocols, and data formats._

## 6. Data requirements

| Entity | Purpose | Key fields | Retention | Personal data |
|---|---|---|---|---|
| _Entity_ | _What it records_ | _Identifiers and required fields_ | _How long it is kept_ | _Yes or No, and which fields_ |

_Data-quality rules, backup, and privacy obligations. Link the data model and the data inventory when they exist._

## 7. Acceptance and verification

_How requirements are verified overall and who signs off. Per-requirement links live in the traceability matrix._

## 8. Open items

| ID | Question | Owner | Due |
|---|---|---|---|
| OI-01 | _Unknown that must be answered, never guessed_ | _Name_ | _Date_ |

## 9. Revision history

| Version | Date | Change | Approved by |
|---|---|---|---|
| 0.1 | {{DATE}} | First draft | _Name_ |

## Appendix A. Analysis models

_Diagrams that explain the requirements: context and data-flow diagrams, use cases, entity relationship diagram, process flowcharts. Link the figure sources._

## Appendix B. Traceability

_Link the traceability matrix: requirement to design to test to change._
