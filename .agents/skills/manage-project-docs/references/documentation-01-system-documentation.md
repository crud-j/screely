# System Documentation

Use this area to explain how the system works **now**: its boundaries, users, data, rules, design, and access model. These are living documents. They describe built behavior, not intentions; intended behavior belongs in the requirements specification and Technical Design Documents.

## What belongs here

| Kind of record | Suggested location | Naming |
|---|---|---|
| Overview and scope (users, boundaries, in scope and out of scope, per-role modules) | `01-system/overview/` | `SYSTEM_OVERVIEW.md`, `SYSTEM_SCOPE.md` |
| Data model (entities, ownership, source of truth, migrations) | `01-system/data/` | `DATA_MODEL.md` |
| Business rules (calculations, state machines, validation, thresholds) | `01-system/rules/` | `<TOPIC>_RULES.md` |
| Design system and user journeys | `01-system/design/` | `DESIGN_SYSTEM.md`, `USER_JOURNEYS.md` |
| Technical Design Documents (see the technical-design guide) | `01-system/design/` | `TDD_<TOPIC>_YYYY-MM-DD.md` |
| Role and access map, data inventory and privacy | `01-system/access/` | `ROLE_ACCESS_MAP.md`, `DATA_INVENTORY.md` |
| API reference | `01-system/api/` | `API_REFERENCE.md` |
| User manuals per role | `01-system/user-guides/` | `<ROLE>_GUIDE.md` |
| Glossary of terms and abbreviations | `01-system/` | `GLOSSARY.md` |

These locations are the kit's standard. A project may keep any of these records elsewhere; record the choice in `layout` in `.agent-docs/config.json` and every tool and agent follows it.

## What does not belong here

- Plans, proposals, and designs that are not built yet. Put them in `06-future-proposals/` or in a Technical Design Document marked `Proposed`.
- Point-in-time audits and reports. Put them in `03-development/`.
- Superseded descriptions. Move them to `archive/` and link the replacement.

## Status vocabulary

Every living document carries one status near its title, and the documentation index repeats it.

| Status | Meaning |
|---|---|
| `Current` | Matches the code as of the date shown and is authoritative. |
| `Reference` | Accurate in principle and still useful, but not the primary source. |
| `Needs update` | Still the right place for the topic, but parts are out of date. Name what is stale; until it is fixed, trust the code and migrations. |
| `Archived` | Historical only; lives in `archive/`. |

## Writing rules

- State the authoritative source for each important claim (a file, migration, configuration key, or test). When the document and the code disagree, say which one wins.
- Keep one document per concern. When two documents describe the same thing, choose one authority and link to it from the other.
- Record the version or date the description was checked against.
- Use the project's own vocabulary and define it once in the glossary.
- Describe what the system deliberately does **not** do. Out-of-scope boundaries prevent the most common misreadings.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-01-01 | System overview | Gives new contributors a reliable starting point. | Can a reader identify users, responsibilities, dependencies, and boundaries? |
| DOC-01-02 | Architecture map | Shows major components and information flow. | Does the map match the deployed system and link to authoritative details? |
| DOC-01-03 | Data ownership | Prevents ambiguous sources of truth. | Is each important data domain tied to an owner and authoritative store? |
| DOC-01-04 | External dependencies | Makes operational and security assumptions visible. | Are critical third-party and platform dependencies named with their role? |
| DOC-01-05 | Trust boundaries | Makes identity and data boundaries explicit. | Are identity, network, tenant, and data trust boundaries explicit? |
| DOC-01-06 | Constraints | Preserves the reasons behind non-obvious architecture. | Are regulatory, performance, compatibility, and organizational constraints recorded? |
| DOC-01-07 | Ownership | Gives readers a route to clarification. | Does every major subsystem have an accountable owner or team? |
| DOC-01-08 | Public behavior contract | Prevents documentation from promising behavior the implementation does not provide. | Are public interface, storage, network, and automation claims supported by code, configuration, or tests? |
| DOC-01-09 | Compatibility matrix | Makes supported environments and tools explicit. | Are supported runtimes, operating systems, browsers, devices, and important limitations documented from evidence? |
| DOC-01-10 | Scope boundaries | Stops readers from assuming unbuilt capability. | Does the scope list both in-scope capabilities and explicit out-of-scope boundaries? |
| DOC-01-11 | Business rules | Keeps calculations and state rules checkable. | Is every rule stated with its inputs, thresholds, edge cases, and the code that enforces it? |
| DOC-01-12 | Role and access map | Shows who can see and change what. | Does each role map to the pages, actions, and data it can reach, and is the enforcing layer named? |
| DOC-01-13 | Data inventory and privacy | Makes personal-data handling reviewable. | Are stored personal data, purpose, retention, access, and applicable privacy obligations listed? |
| DOC-01-14 | API reference | Lets clients integrate without reading the code. | Are endpoints, inputs, outputs, errors, authentication, and versioning documented and current? |
| DOC-01-15 | User manuals | Lets each role use the system without the developer. | Does each role have task-based instructions with the navigation path and expected result? |
| DOC-01-16 | Glossary | Removes ambiguity from domain terms. | Is every domain term and abbreviation used in the documents defined once? |
