---
owner: Screely business owner
status: proposed
date: 2026-12-13
---

# ADR-014 · Simulated sponsorship payments · 2026-12-13

**Created:** 2026-12-13 21:37 (Asia/Manila) · **Last updated:** 2026-12-13 21:43 (Asia/Manila)

> **Document type:** Decision record · **Date:** 2026-12-13 · **Status:** Proposed successor to ADR-005 for paid catalog placements

## 1. Decision

Use the internal simulator for Phase 3B. Keep hosted checkout and live billing disabled. Leave the choice of provider for paid placements open. The owner approved implementation of the simulation boundary. A permanent change to ADR-005 and selection of a future provider require separate decisions by the business owner.

## 2. Why

Screely offers scheduled, paid exposure in the app catalog. [Polar's Acceptable Use Policy](https://polar.sh/legal/acceptable-use-policy), effective October 1, 2026, lists advertising and sponsorship under Prohibited Products, item 3 of the business categories. The separate provision for reviewing directories does not grant permission to sell sponsored placements. The [earlier sandbox run](../12-change-records/2026-12-13_1853_phase3a-staging.md) verified technical behavior only.

## 3. How it works

The owner of an eligible hold can submit a test payment when enabled. An independent administrator supplies the simulated decision. Signed callbacks and reconciliation use the recorded decision. Each renewal needs a fresh reservation and manual payment. No funds move. Existing hosted orders are visible as history. The API can verify a signed replay against a known result without a provider lookup.

## 4. Safeguards

Before changing any environment, run the [read-only inventory](../../scripts/verification/payment-inventory.sql). Stop on any blocker. Refer discrepancies and outstanding hosted transactions to the business owner. Never manufacture a simulated resolution. Follow the [operating guide](../01-project/development.md#run-sponsorship-pricing-locally) and [QA-B1 in step 1](../08-testing/PHASE_3B_QA_2026-12-13.md).

### Evidence required before any future pilot

Keep every item open until the reviewer records dated evidence. Missing or ambiguous eligibility blocks a pilot.

- [ ] **Business owner** confirms that current terms cover paid app-directory advertising, scheduled placement and the actual Philippines-based merchant. Obtain written clarification for ambiguity. Record registration readiness, identity verification, payout eligibility and settlement account requirements.
- [ ] **Finance** documents USD pricing, fees, conversion, tax and invoice responsibilities, settlement schedule, disputes, exportable reconciliation and full refunds including applicable tax.
- [ ] **Engineering** verifies one-time hosted fixed quotes bound to approved reservations, expiry or session cancellation, correlation and safe retries. Screely must never receive card details.
- [ ] **Engineering and operations** verify signed events, stable event and order IDs, authoritative payment time, payment and refund lookup, replay, scoped credentials, rotation and isolated testing.
- [ ] **Business owner** approves the provider decision and a separate sandbox plan. Live credentials, recurring charges and production release remain outside that approval. Revisit inventory and subscription semantics before considering recurring billing.

## 5. Alternatives considered

| Alternative                      | Reason to decline                                                                      |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| Continue Polar checkout          | The product conflicts with the published restrictions.                                 |
| Select a replacement immediately | Merchant and provider eligibility remain unverified. No signup or pilot is authorized. |
| Enable automatic renewal         | Availability and eligibility must be checked for each term.                            |

## 6. Related decisions

- Proposed to supersede [ADR-005 in the architecture baseline](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md#18-architecture-decision-records) for sponsorships. Preserve the baseline and earlier evidence.
- [Approved Phase 3B plan](../3-architecture/TDD_PHASE_3B_2026-12-13.md) and [Phase 3A scope](../3-architecture/TDD_PHASE_3A_2026-12-13.md).

## 7. Known differences (accepted)

Phase 3B deliberately leaves the hosted integration in architecture §19 open. The historical schema and SQL routines remain at revision `20261213_13`. There is no runtime route for opening or resuming a hosted session. Reverting to pre-B1 Workers could restore provider traffic.

## 8. Change records

See [B1 implementation and verification](../12-change-records/2026-12-13_2143_phase3b-simulation.md) and the [original review](../12-change-records/2026-12-13_2036_phase3b-plan.md).
