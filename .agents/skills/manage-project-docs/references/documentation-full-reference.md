# Documentation Reference

This index routes documentation work to the smallest relevant guide. The fifteen guides are canonical. Project records are created from templates and checked against `.agent-docs/config.json`.

## Principles

- **The standard is a suggestion.** Folder layout, templates, figure style, and providers are defaults. Ask, record the choice, and follow it.
- **One authority per concern.** Identify one authoritative document for each important topic and link to it from everywhere else.
- **Intended is not actual.** Requirements and Technical Design Documents describe intent; system documents describe what is built.
- **Evidence over assumption.** Tie claims to code, configuration, tests, or authorized operational evidence. Keep unknowns explicit as open items.
- **Permanent history.** Change records, decisions, dated audits, and archives are corrected by new records, never edited.
- **Structure is not proof.** A passing structural audit means the records are well-formed, not that every statement is true.

## Guides

1. System documentation: how the system works now
2. Project governance: commitments, decisions, alignment, presentation, releases
3. Development records: audits, fix plans, roadmaps, implementation reports, onboarding
4. Testing and evidence: QA checklists, page checklists, full-cycle runbooks, fixtures
5. Operations and runbooks: providers, configuration, deployment, recovery, handoffs, change records
6. Future proposals: priorities, findings, specs, revalidation
7. Archive governance: history without competing authority
8. Requirements specification: the SRS
9. Technical design: Technical Design Documents
10. Traceability: requirement to design to test to change
11. Figures and diagrams: naming, sources, styles, screen captures
12. Providers and integrations: OTP by email and SMS, single sign-on, payments, storage, AI, hosting
13. Document alignment: paper, specification, or contract versus the system
14. Documentation conventions: ask-first rules, index, naming, status, evidence
15. Academic papers: chapter papers, IMRAD papers, and the SRS as a deliverable, from evidence

Run `agent-docs list documentation` to see selectors, `agent-docs documentation guide <selector>` to print one guide, `agent-docs template list` to see templates, and `agent-docs prompts` to see ready-made agent prompts. Use `agent-docs audit documentation --strict` to check the configured project record.
