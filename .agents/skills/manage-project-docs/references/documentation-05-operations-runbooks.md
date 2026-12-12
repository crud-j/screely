# Operations and Runbooks

Use this area for the procedures and context needed to set up, deploy, operate, recover, and hand over the system, including every external provider it depends on and the agent process used to change it.

## What belongs here

| Kind of record | Suggested location | Naming |
|---|---|---|
| Provider setup guides (see the providers guide) | `05-operations/providers/<category>/` | `<PROVIDER_PURPOSE>.md` |
| Environment-variable catalog (names only, never values) | `05-operations/configuration/` | `ENVIRONMENT_VARIABLES.md` |
| Deployment runbook | `05-operations/deployment/` | `DEPLOYMENT_RUNBOOK.md` |
| Database backup, restore, reset, and seed | `05-operations/database/` | `BACKUP_AND_RESTORE.md`, `RESET_AND_SEED.md` |
| Other runbooks | `05-operations/<topic>/` | `TOPIC.md` |
| Incident reviews | `05-operations/incidents/` | `TOPIC_YYYY-MM-DD.md` |
| Session handoff | `05-operations/agents/` | `SESSION_HANDOFF_YYYY-MM-DD.md` |
| Change freeze guide and change records | `05-operations/agents/` | `CHANGE_FREEZE_GUIDE.md`, `feature-updates/YYYY-MM-DD_HHMM_topic.md` |

## Runbooks

Every runbook answers, in order: purpose and scope, preconditions and access, numbered steps with a check after each, verification of the end state, rollback, and escalation. A runbook for a destructive operation (restore, reset, data repair) also states:

- what the operation deliberately leaves out and why;
- what it does to user accounts and sessions;
- its failure modes and how to recover from each;
- size, time, or plan limits that change the procedure.

## Session handoff

Write a handoff when work pauses and someone (or a new agent session) must resume cold:

- **Agreed order of work** and any caution about that order.
- **State of the system:** migrations applied, tables or services, build and test results.
- **What was built this session.**
- **Open decisions** with their owner.
- **Accepted debt:** known shortcuts that were deliberately left.
- **Traps worth remembering:** things that cost time and will again.
- **Not started.**

## Change records

When the change-record switch in `AGENTS.md` is on, every material change gets one permanent record in `05-operations/agents/feature-updates/`, named `YYYY-MM-DD_HHMM_short-topic.md` from the device clock in the configured time zone. A correction is a new record that references the earlier one; records are never edited or deleted.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-05-01 | Deployment procedure | Makes releases repeatable and reviewable. | Are prerequisites, promotion, verification, rollback, and ownership documented? |
| DOC-05-02 | Configuration guide | Prevents hidden environment assumptions. | Are required settings described without publishing secret values? |
| DOC-05-03 | Observability guide | Helps operators connect signals to user impact. | Are dashboards, alerts, logs, traces, and known gaps discoverable? |
| DOC-05-04 | Operational runbooks | Turns alerts and recurring tasks into safe procedures. | Does each runbook include access, steps, verification, rollback, and escalation? |
| DOC-05-05 | Incident response | Establishes roles and communication before failure. | Are severity, command, escalation, evidence preservation, and review practices clear? |
| DOC-05-06 | Recovery procedure | Converts backup claims into tested recovery capability. | Are recovery objectives, restore steps, dependencies, and test results current? |
| DOC-05-07 | Support ownership | Avoids dead ends during urgent work. | Are service ownership, on-call expectations, and escalation contacts maintained safely? |
| DOC-05-08 | Hosted-control evidence | Separates repository claims from settings held by external providers. | Are provider dashboard settings, permissions, and deployment configuration retained as dated evidence? |
| DOC-05-09 | Support and dependency lifecycle | Prevents unsupported platforms and providers from becoming silent risk. | Are support periods, upgrade paths, dependency ownership, and provider exit expectations current? |
| DOC-05-10 | Provider setup guides | Makes every external service reproducible. | Does each provider used by the system have a guide covering configuration names, setup checks, failure behavior, limits, and verification date? |
| DOC-05-11 | Environment-variable catalog | Lets a new environment be configured completely. | Is every variable listed with purpose, where it is set, and whether it is required, with no values recorded? |
| DOC-05-12 | Destructive-operation runbooks | Prevents data loss during restore, reset, and repair. | Do they state what is excluded and why, effects on accounts, failure modes, and limits? |
| DOC-05-13 | Session handoff | Lets work resume without rediscovery. | Does the latest handoff list order of work, system state, open decisions, accepted debt, and traps? |
| DOC-05-14 | Change records | Makes every material change traceable. | Does each change have a permanent, timestamped record with files, authorization, intent, and validation? |
