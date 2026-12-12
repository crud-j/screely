---
owner: unassigned
status: current
lastReviewed: {{DATE}}
reviewDue: {{REVIEW_DUE}}
---

# {{TITLE}}

{{STAMP}}

Sources and rendered output for every maintained figure. Keep the editable source beside its `out/` render; never keep only the image.

## Naming

`Figure-<chapter>.<number>[letter]-<Kind>-<Subject>`. Letters (`2.6a`, `2.6b`) are related figures; parts (`-A`, `-B`) are one tall figure split across pages.

## Style

_Standard: `render-config/`. If a required notation or style applies (adviser, client, publisher), name it here._

## Rendering

```bash
npx @mermaid-js/mermaid-cli -i flowcharts/Figure-2.1-Flowchart-Customer.mmd -o flowcharts/out/Figure-2.1-Flowchart-Customer.svg -c render-config/mermaid-config.json -C render-config/figure-style.css
```

## Inventory

| Figure | Source | Represents | Last checked against the system |
|---|---|---|---|
