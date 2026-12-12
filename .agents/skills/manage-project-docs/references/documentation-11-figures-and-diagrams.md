# Figures and Diagrams

Use this guide for every figure the project maintains: flowcharts, data-flow diagrams, entity-relationship diagrams, hierarchy charts, sequence diagrams, conceptual frameworks, wireframes, and screen captures. A figure is documentation: it must match the system, and it must be possible to regenerate it when the system changes.

## Ask before drawing

1. Ask whether the user has a required figure style or notation (for example, an adviser's data-flow notation, grayscale-only printing, or a company diagram standard). If so, follow it.
2. Ask whether the figures belong to a paper or report with its own numbering. If so, use that numbering.
3. Read the code, schema, and documents the figure represents. A figure drawn from memory goes stale on day one.

## Location and naming

Default location: `02-project/figures/`, one folder per kind, each with an `out/` folder for rendered files.

```text
figures/
  README.md                    naming rules, how to re-render
  render-config/               shared style
  flowcharts/  Figure-2.1-Flowchart-Customer.mmd   out/Figure-2.1-Flowchart-Customer.svg
  dfd/         Figure-2.5-DFD-Context.mmd
               Figure-2.6-DFD-Level1-Customer-A.mmd   tall diagram, part A
               Figure-2.6-DFD-Level1-Customer-B.mmd   tall diagram, part B
  erd/         Figure-2.10-ERD-Orders.mmd
  vtoc/        Figure-2.12-VTOC.mmd
  screen-captures/  SCREEN_CAPTURE_GUIDE_YYYY-MM-DD.md, Figure-2.20-Customer-Checkout.png
```

- **Name:** `Figure-<chapter>.<number>[letter]-<Kind>-<Subject>`. Kinds: `Flowchart`, `DFD-Context`, `DFD-Level0`, `DFD-Level1`, `ERD`, `VTOC`, `Sequence`, `UseCase`, `Conceptual-Framework`, `Wireframe`, `Screen`.
- **Letters** (`2.6a`, `2.6b`) are separate figures that belong together, such as one per role.
- **Parts** (`-A`, `-B`) are one figure split because it is too tall for a page.
- **Source beside output.** Keep the editable source (`.mmd`, `.py`, `.drawio`) next to its `out/` render. Never keep only the image.

## Standard tools

- **Mermaid** (`.mmd`) is the kit's standard: text-based, reviewable in a diff, rendered with the Mermaid CLI (`npx @mermaid-js/mermaid-cli -i in.mmd -o out.svg`).
- **Python helpers** are optional, for figures Mermaid draws poorly (generated ERDs from a schema, split tall diagrams). Each helper states its requirements at the top. The kit copies them; it never runs them.
- A project may use any other tool. Record the choice in the figures README.

## Kinds of figures and what each must show

| Figure | Must show | Source of truth |
|---|---|---|
| Role flowchart | Each role's main path through the system, decisions, and end states | Routes, pages, and permissions |
| DFD context (Level 0) | The system as one process, every external entity, and the data exchanged | Integrations and roles |
| DFD Level 1 | Main processes, data stores, and flows per role | Modules, tables, and functions |
| ERD | Entities, keys, relationships, and cardinality | Migrations or schema, never memory |
| VTOC / hierarchy | Module structure as users navigate it | Navigation configuration |
| Sequence | Message order between components for one flow | The code path |
| Conceptual framework | Inputs, processes, outputs, and feedback of the study or system | The paper's objectives |
| Screen capture | One screen per figure with its navigation path and caption | The running system |

## Keeping figures current

- When a change alters a flow, table, or navigation that a figure shows, update the figure source and re-render it in the same change.
- Record the date each figure was last checked against the system in the figures README.
- When renumbering figures, update every reference in documents and captions in the same change.
- Screen captures use demonstration data only. Remove names, emails, and identifiers of real people.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-11-01 | Figure inventory | Lists every maintained figure. | Does the figures README list each figure, its source file, and its last check date? |
| DOC-11-02 | Naming | Makes figures findable and sortable. | Do figure files follow one naming rule with chapter, number, kind, and subject? |
| DOC-11-03 | Editable source | Makes figures regenerable. | Does every rendered figure have its editable source beside it? |
| DOC-11-04 | Accuracy | Keeps figures true to the system. | Was each figure drawn from code, schema, or navigation, and checked after the last relevant change? |
| DOC-11-05 | Style | Keeps figures consistent. | Is one shared style or the user's required notation applied to all figures? |
| DOC-11-06 | Screen captures | Keeps captures reproducible and safe. | Does each capture have a navigation path and caption, and use demonstration data only? |
| DOC-11-07 | References | Keeps numbering consistent. | Do all document references and captions match current figure numbers? |
