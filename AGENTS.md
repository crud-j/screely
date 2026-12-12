# Screely agent instructions

Read the [master architecture](docs/3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md) and use the [documentation index](docs/README.md) to find relevant requirements, design and verification records.

**CHANGE RECORDS: ON**

**PLAN AND QA: ON**

**FREEZE: OFF**

- Preserve existing changes and inspect dependency manifests and local tooling before installation. Keep dependency changes in the workspace lockfiles.
- Keep the API a modular monolith. Verify runtime dependencies in Pywrangler and Next.js Worker changes in OpenNext. Record verification run results and external dependencies in the matching change record.
- Create change records under `docs/12-change-records/` and update the docs index when you add a document. The Agent Docs Kit layout in `.agent-docs/config.json` maps the documentation types to the project folders. Codex can invoke `$manage-project-docs` from `.agents/skills/`.
- Use the [local development guide](docs/01-project/development.md) for installation and verification commands. Use the [database guide](docs/04-database/development.md) for migration ownership and local database workflows. Keep credentials in the shell, Worker secrets or ignored local files.
- The Kit command `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` checks documentation structure. Include the actual check result in the verification record.
