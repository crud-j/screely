# Requirements Specification

Use this guide to write and maintain a **Software Requirements Specification (SRS)**: the record of what the system must do, for whom, and under which constraints. The SRS describes **intended** behavior. What the built system actually does is described in `01-system/`.

The standard structure below follows the organization commonly used with ISO/IEC/IEEE 29148 (purpose, scope, overall description, specific requirements, verification). The wording is the kit's own; adapt section names to a template your school, client, or company requires.

## One living document

Keep one `SRS.md` per system in `02-project/requirements/`. It is versioned, not copied: change it in place, raise its version, and add a row to its revision history. A large system may split specific requirements into one file per area (`SRS_<AREA>.md`) linked from the main SRS.

## Ask before drafting

An SRS written from guesses is worse than none, because it looks authoritative. Before writing:

1. Ask whether the user has a required SRS template. If so, keep its headings and order, and place the essentials below inside it.
2. Interview the user for: purpose, intended users and roles, what is in and out of scope, external systems, constraints (legal, technical, schedule, budget), and how success will be measured.
3. For an existing system, read the code, configuration, and tests first, and ask the user to confirm which current behavior is intended and which is accidental.
4. Mark every unknown as an **open item** with an owner. Never invent a requirement to fill a gap.

## Standard structure

1. **Introduction.** Purpose, scope, intended audience, definitions (or a link to the glossary), references.
2. **Overall description.** Product perspective, user classes and roles, operating environment, design and implementation constraints, assumptions and dependencies.
3. **Functional requirements.** Grouped by feature or role.
4. **Non-functional requirements.** Performance, availability, security, privacy, usability, accessibility, compatibility, maintainability, and legal or regulatory obligations.
5. **External interfaces.** User interface, hardware, software, and communication interfaces.
6. **Data requirements.** Main entities, retention, and data quality rules.
7. **Acceptance and verification.** How each requirement will be verified.
8. **Open items.** Questions still to answer, with owner and due date.
9. **Revision history.**

## Writing requirements

- One requirement per row, with a **stable ID**: `FR-01`, `FR-02` for functional; `NFR-01` for non-functional. IDs are never reused or renumbered; a removed requirement is marked `Withdrawn`.
- Write each one so it can be tested: actor, action, condition, and observable result. Prefer "When a Customer submits an order with an expired card, the system rejects it and shows the reason" over "Payments are handled properly".
- Use **must** for mandatory, **should** for desirable, **may** for optional, and use them consistently.
- Give each requirement: priority (`Must`, `Should`, `Could`), source (who asked, or which document), acceptance criterion, and status (`Proposed`, `Accepted`, `Implemented`, `Verified`, `Withdrawn`).
- Quantify non-functional requirements: "95% of searches return within 2 seconds with 500 concurrent users", not "fast".
- Keep design out of requirements. "Store data in a relational database" is a design decision unless a stakeholder genuinely requires it.

## Changing a requirement

Edit the row, raise the SRS version, add a revision-history row naming the change and who approved it, and update the traceability matrix. If the change reverses an earlier decision, write a decision record.

## Reverse-engineering an SRS from an existing system

When a system exists without an SRS, derive one from evidence: routes and pages per role, validation rules, permissions, scheduled jobs, and tests. Mark every derived requirement `Implemented` with its evidence, then ask the owner to confirm which ones are intended. Behavior the owner does not confirm becomes an open item, not a requirement.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-08-01 | Purpose and scope | States what the system is for. | Are purpose, audience, in-scope capabilities, and exclusions explicit? |
| DOC-08-02 | User classes and roles | Names who the requirements serve. | Is every role described with its goals and permissions? |
| DOC-08-03 | Functional requirements | Defines required behavior. | Does each functional requirement have a stable ID, priority, source, acceptance criterion, and status? |
| DOC-08-04 | Non-functional requirements | Defines required qualities. | Is each non-functional requirement quantified and verifiable? |
| DOC-08-05 | Constraints and assumptions | Records limits outside the team's control. | Are legal, technical, schedule, and dependency constraints listed with their source? |
| DOC-08-06 | External interfaces | Defines boundaries with other systems. | Are user, software, hardware, and communication interfaces described? |
| DOC-08-07 | Acceptance and verification | Makes requirements testable. | Does every accepted requirement name how it will be verified? |
| DOC-08-08 | Open items | Keeps unknowns visible. | Is every unresolved question listed with an owner and due date instead of being guessed? |
| DOC-08-09 | Revision history | Makes change traceable. | Does each version record what changed, why, and who approved it? |
| DOC-08-10 | Requirement status | Separates intent from delivery. | Is the status of each requirement current and supported by evidence when marked Implemented or Verified? |
