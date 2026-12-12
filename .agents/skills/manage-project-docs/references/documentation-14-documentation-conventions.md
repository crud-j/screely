# Documentation Conventions

These conventions apply to every area. They are the kit's **standard**, and every one of them is a suggestion: a project may keep its own structure, templates, and providers. What matters is that the choice is made once, recorded, and followed.

## Ask first, then remember

Before an agent creates a document it checks `.agent-docs/config.json`:

1. **Where documentation lives.** `documentationRoot` and the `layout` map. If the user has not chosen, ask: use the standard `docs/` layout, use a different root, or map the kit's document types onto an existing folder structure.
2. **Which template to use.** `templates.<type>`. If no choice is recorded for this document type, ask: "Do you have your own template for this, for example your school's, client's, or company's format? Give me its path, or say no for the standard one." Record a path, or `"standard"`.
3. **Which provider or style applies**, for provider guides and figures. Ask and record the answer in the document itself.

Ask once per question, group questions together, and honor "use the standard for everything". Never ask again for something already recorded; the user can change any answer later.

```json
{
  "documentationRoot": "docs",
  "layout": { "requirements": "docs/02-project/requirements", "figures": "thesis/figures" },
  "templates": { "srs": ".agent-docs/templates/SRS_University_Format.md", "technical-design": "standard" }
}
```

## Using the user's template

- The user's template wins on structure: keep its headings, their order, and its required sections exactly.
- Place the kit's essentials inside it where they fit: stable IDs, status, traceability links, evidence, and revision history.
- When an essential has no place, show the gap and ask before adding it, for example as an appendix.
- Templates in word-processor or PDF formats are read and followed; the original file is never modified.

## The index

`docs/README.md` (or the configured root's index) lists every document with its status. Update it in the same change whenever a document is added, moved, archived, or retired. Mark the one document a reader should open first in a busy area as **Current: start here**.

## Naming

| Kind | Pattern | Example |
|---|---|---|
| Living document | `TOPIC.md` | `DATA_MODEL.md` |
| Point-in-time record | `TOPIC_YYYY-MM-DD.md` | `CHECKOUT_AUDIT_2026-11-22.md` |
| Same-day follow-up passes | `TOPIC_YYYY-MM-DD_PASSn.md` | `SPEC_CODE_DIVERGENCE_2026-11-30_PASS2.md` |
| Change record | `YYYY-MM-DD_HHMM_short-topic.md` | `2026-11-28_1430_checkout-rebuild.md` |
| Figure | `Figure-<chapter>.<n>[letter]-<Kind>-<Subject>` | `Figure-2.6a-DFD-Level1-Customer` |
| Implementation spec | `E-NN_TITLE.md` | `E-01_PAGED_ORDER_LIST.md` |

## Every document is dated

Agents work across many sessions and cannot remember what changed when. Every document therefore carries its own dates, in the same place and format, so an agent can tell at a glance what is fresh and what to re-check:

```markdown
# Checkout audit and fix plan — 2026-11-22

**Created:** 2026-11-22 09:15 (UTC) · **Last updated:** 2026-11-24 16:40 (UTC)
```

- The stamp sits directly under the title of every document, living or point-in-time. Figure sources carry it in their header comment.
- Times come from the device clock in the configured time zone (`timezone` in `.agent-docs/config.json`). If the clock cannot be read, ask; never guess.
- **Created** never changes. **Last updated** changes on every edit.
- Point-in-time records also put the date in their title and file name. Living documents keep a stable title so links do not break; their stamp shows freshness.
- Set `"requireTimestamps": true` in `.agent-docs/config.json` to make the strict audit fail on documents without the stamp.

## Status lines

Write status in plain words that stay true until someone changes them, and include the date when it matters: `Current`, `Needs update`, `Plan, not implemented`, `Design confirmed; no code yet`, `Code complete; live QA pending`, `Implemented`, `Superseded by <link>`.

## Evidence and honesty

- Support current-state claims with code, configuration, tests, or authorized operational evidence, and name the source.
- Label inference as inference. Label planned behavior as planned.
- Record what was **deliberately not done** and why. It prevents the same suggestion from returning.
- Record what was **verified accurate**, so later reviews do not redo it.
- Never record secrets, credentials, or real personal data, including in screenshots and fixtures.

## Every change: plan, build, check, record

When the `PLAN AND QA` switch in `AGENTS.md` is `ON`, every change follows the same lifecycle, scaled to its size so a one-line fix does not need three documents:

| Change size | Plan (before code) | Quality check (before "done") | Record (after) |
|---|---|---|---|
| Small fix: one file, no behavior change for users | The "why" line of the change record | "How to verify" steps in the same record | Change record |
| Feature or behavior change | An audit and fix plan or a Technical Design Document, approved by the owner | A QA checklist someone else can run, and amended page checklists | Change record and implementation report |
| Risky or cross-role work: data migrations, permissions, payments, anything hard to undo | Technical Design Document with rollback, plus a plan | QA checklist, a full-cycle stage, and a recorded result | All of the above, plus the traceability matrix |

Rules:

1. No feature work starts without a plan the owner approved. A plan in conversation is not enough; it is written down first.
2. A change is not done until its quality check exists **and** its result is recorded: who ran it, against which build, and what failed.
3. When the build differs from the plan, update the plan's "built vs. proposed" section instead of leaving the plan wrong.
4. When unsure of a change's size, treat it as the larger one.

With `PLAN AND QA: OFF`, plans and checklists are still recommended but the agent does not block on them.

## Permanent and correctable records

Change records, decision records, dated audits, and archived files are not edited after the fact. A correction is a new record that names the one it corrects.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-14-01 | Recorded location | Makes every tool write to the same place. | Are the documentation root and any custom layout recorded in configuration? |
| DOC-14-02 | Recorded templates | Respects the user's formats. | Is each document type's template choice recorded as a path or "standard"? |
| DOC-14-03 | Index | Makes every document discoverable. | Does the index list every document with a current status? |
| DOC-14-04 | Naming | Makes records sortable and predictable. | Do files follow the naming patterns for their kind? |
| DOC-14-05 | Status lines | Keeps readers from trusting stale text. | Does every document state a status that is still true? |
| DOC-14-06 | Evidence | Keeps claims checkable. | Are important claims tied to a named source? |
| DOC-14-07 | Permanent records | Keeps history trustworthy. | Are corrections written as new records rather than edits to permanent ones? |
| DOC-14-08 | Sensitive data | Keeps records safe to share. | Are documents, screenshots, and fixtures free of secrets and real personal data? |
| DOC-14-09 | Plan before change | Prevents unplanned features. | Does every feature or risky change have a written plan approved before code changed? |
| DOC-14-10 | Check before done | Lets someone other than the builder confirm quality. | Does every completed change have a quality check sized to it, with a recorded result? |
| DOC-14-11 | Built vs. proposed | Keeps plans honest. | Does each completed plan record where the build differed from it? |
| DOC-14-12 | Document dates | Lets agents track freshness across sessions. | Does every document carry Created and Last updated under its title, with point-in-time records dated in the title too? |
