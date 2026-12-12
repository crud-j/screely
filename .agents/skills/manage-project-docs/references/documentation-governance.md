# Documentation governance

## Purpose

Documentation keeps project intent, implementation facts, decisions, and operating knowledge findable and current for people and agents. It does not, by itself, prevent repository changes.

## Standard layout (a default, not a requirement)

```text
.agent-docs/
  config.json            documentationRoot, layout, templates, timezone, agents
docs/
  README.md              index of every document with its status
  01-system/             how the system works now
  02-project/            requirements, traceability, decisions, alignment, figures, releases
  03-development/        audits with fix plans, roadmaps, implementation reports
  04-testing/            QA checklists, page checklists, fixtures, evidence
  05-operations/         providers, configuration, runbooks, handoffs, change records
  06-future-proposals/   documented, not built
  archive/               history, not authoritative
```

Create folders when the first document needs them. Do not create empty documents to satisfy a tree. A project may keep any document type elsewhere; the `layout` map in `.agent-docs/config.json` records where.

## Assessment sequence for an existing project

1. Find existing documentation and agent instructions.
2. Map each document to a kit document type; list what is missing.
3. Compare claimed behavior with code, configuration, tests, and deployment files.
4. Present adopt, hybrid, and migrate options with one recommendation; ask before changing anything.

## Audit sequence

1. Locate local instructions and the documentation index.
2. Compare claimed behavior with code, configuration, tests, and deployment files.
3. Find broken links, duplicate authorities, stale dates, unresolved placeholders, and undocumented dependencies.
4. Classify each document as `Current`, `Needs update`, `Reference`, or `Archived`.
5. Propose the smallest repair that restores one clear source of truth.

## Continuous change loop

For each material change, inspect behavior, configuration, tests, dependencies, and operating assumptions. Update only the affected documents from evidence, run the documentation audit, and summarize the documents updated or explain why none changed.

`AGENTS.md` directs a compatible coding agent but does not start one. `agent-docs suggest reviews` may run manually, from a Git hook, or in CI to name affected guides; its output is advisory.
