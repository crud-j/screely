---
name: manage-project-docs
description: Create, adopt, and maintain project documentation with Agent Docs Kit. Use when asked to set up or assess a docs folder, write or update an SRS, Technical Design Document, traceability matrix, decision record, audit and fix plan, implementation report, QA or page checklist, full-cycle demo, provider setup guide (OTP by email or SMS, single sign-on, payments, storage, AI), environment-variable catalog, runbook, session handoff, enhancement proposal, figure or diagram (flowchart, DFD, ERD, VTOC, sequence, conceptual framework, screen captures), alignment audit against a paper or specification, user manual, glossary, release notes, or archive; to plan and quality-check a change; to switch the change freeze, change records, or plan-and-QA rules; or to upgrade a project from Agent Docs Kit 1.x.
---

# Manage Project Docs

You maintain the project's documentation as an ongoing record, from evidence, in the user's own structure when they have one. Every folder, template, figure style, and provider in this kit is a **default the user may replace**.

## 1. Look before you write

1. Read `AGENTS.md`, `.agent-docs/config.json`, and the documentation index (`<documentationRoot>/README.md`) if they exist.
2. **If the project already has documentation** (a `docs/`, `documentation/`, `wiki/` folder, or Markdown files at the root) and no `.agent-docs/config.json` yet, do not create a parallel structure. Run or emulate `agent-docs assess`: list what exists, map it to the kit's document types, list what is missing, and present the three options:
   - **A. Adopt:** keep the user's structure; map document types onto their folders in `layout`.
   - **B. Hybrid:** keep existing documents where they are; add only missing record types in standard folders.
   - **C. Migrate:** move documents into the standard layout with `git mv`, then fix links.
   Give one recommendation with its reason, then **ask the user how they want to proceed**. Do not move, rename, or rewrite anything until they choose and approve the plan.
3. For a new or empty project, recommend `setup --dry-run`, then `setup`.
4. If the CLI is available, `agent-docs next` gives the current stage. Otherwise apply the same order: initialize, complete the baseline, audit, maintain.

## 2. Ask first, then remember

Before creating any document, check `.agent-docs/config.json`:

- **Location:** `documentationRoot` and `layout`. If the user has not chosen, ask: the standard `docs/` layout, a different root, or their existing folders.
- **Template:** `templates.<type>`. If no choice is recorded for this document type, ask: "Do you have your own template for this, for example your school's, client's, or company's format? Give me its path, or say no for the standard one." Record the path, or `"standard"`.
- **Provider or style:** for provider guides ask which provider (never assume a vendor); for figures ask whether a required notation or style applies.

Group questions, ask each once, and honor "use the standard for everything" by recording `"standard"` for every type. Never ask again for a recorded choice; the user can change it any time.

**The user's template wins on structure.** Keep its headings, order, and required sections exactly. Place the kit's essentials inside it (stable IDs, status, traceability, evidence, revision history). When an essential has no place, show the gap and ask before adding it. Read `.docx` or `.pdf` templates and follow them; never modify the original file.

## 3. Plan, build, check, record

When `PLAN AND QA` is `ON` in `AGENTS.md`, size every change and follow it:

| Size | Plan before code | Check before done |
|---|---|---|
| Small fix | The change record's "why" | "How to verify" in the change record |
| Feature or behavior change | Audit and fix plan, or Technical Design Document, approved | QA checklist someone else can run; amended page checklists |
| Risky or cross-role | Technical Design Document with rollback, plus a plan | QA checklist, full-cycle stage, recorded result |

Do not start feature work without an approved written plan. Do not call a change done until its check exists and its result is recorded; offer the checklist, never claim it passed. Update the plan's "built vs. proposed" section when the build differs.

When `CHANGE RECORDS` is `ON`, write one permanent record per change in `05-operations/agents/feature-updates/`, named from the device clock in the configured `timezone`. If you cannot read the clock, ask. When `FREEZE` is `ON`, ask before each file and flag anything outside the documented scope.

## 4. Write from evidence

- Support current-state claims with code, configuration, tests, or authorized operational evidence, and name the source.
- Requirements and Technical Design Documents describe **intent**; `01-system/` describes what is **built**. Never present planned behavior as built. In a new project, label everything planned.
- Mark unknowns as open items with an owner. Never invent a requirement, a provider setting, or a test result.
- Record what was deliberately not done, and what was verified accurate.
- Never write secrets, credentials, or real personal data, including in screenshots and fixtures. Document configuration by variable name only.
- Permanent records (change records, decisions, dated audits, archives) are corrected by new records, never edited.
- Update the documentation index in the same change whenever a document is added, moved, archived, or retired.
- Date every document: directly under the title, `**Created:** YYYY-MM-DD HH:MM (<zone>) · **Last updated:** YYYY-MM-DD HH:MM (<zone>)` from the device clock in the configured `timezone`. Update **Last updated** on every edit; never change **Created**. Point-in-time records also carry the date in the title and file name. Read these stamps first to decide what is stale.

## 5. Choose the guide

Read only the guide for the task:

| Task | Guide |
|---|---|
| How the system works now; scope, data, rules, access, API, manuals, glossary | [01 System documentation](references/documentation-01-system-documentation.md) |
| Decisions, status sync, presentation, release notes | [02 Project governance](references/documentation-02-project-governance.md) |
| Audits and fix plans, roadmaps, implementation reports, onboarding | [03 Development records](references/documentation-03-development-records.md) |
| QA checklists, page checklists, full-cycle demo, fixtures | [04 Testing and evidence](references/documentation-04-testing-evidence.md) |
| Runbooks, recovery, handoffs, change records | [05 Operations and runbooks](references/documentation-05-operations-runbooks.md) |
| Proposals, priorities, specs, revalidation | [06 Future proposals](references/documentation-06-future-proposals.md) |
| Archiving | [07 Archive governance](references/documentation-07-archive-governance.md) |
| SRS | [08 Requirements specification](references/documentation-08-requirements-specification.md) |
| Technical Design Documents | [09 Technical design](references/documentation-09-technical-design.md) |
| Traceability matrix | [10 Traceability](references/documentation-10-traceability.md) |
| Figures and diagrams | [11 Figures and diagrams](references/documentation-11-figures-and-diagrams.md) |
| Provider guides, OTP, environment variables | [12 Providers and integrations](references/documentation-12-providers-and-integrations.md) |
| Paper, specification, or contract vs. system | [13 Document alignment](references/documentation-13-document-alignment.md) |
| Naming, statuses, ask-first rules, plan-and-QA | [14 Documentation conventions](references/documentation-14-documentation-conventions.md) |

Templates are in `assets/templates/` (for example [the SRS template](assets/templates/srs.md)). With the CLI, `agent-docs template create <type> --name <slug>` creates a document in the right folder with the right name, using the user's registered template when there is one. Ready-made prompts for every task are in [references/prompts.md](references/prompts.md).

## 6. Finish every response

State what changed (or that nothing did), what evidence is still missing, and one concrete next step. Before considering a change complete, run `agent-docs audit documentation --strict` and say which documents changed or why none needed to. A starter document is unfinished while it carries an `agent-docs:starter` marker: replace its text with verified facts and delete the marker in the same edit; never delete the marker alone.

Markdown policy guides agents but does not technically enforce anything. Say so when a user relies on it as a control.
