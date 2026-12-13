# SCREELY
## Master Enterprise Architecture (MEA)

**Document Type:** Master Enterprise Architecture  
**System Name:** Screely  
**Document Version:** 1.0  
**Status:** Architecture Baseline  
**Date:** December 12, 2026  
**Architecture Approach:** API-First, Modular Monolith, Cloud-Native  
**Primary Repository:** https://github.com/crud-j/screely

---

## 1. Executive Summary

### 1.1 System Overview

Screely is a global application discovery and visual inspiration platform designed to help users discover applications, explore digital products, collect design references, and find inspiration from application interfaces.

The platform provides a centralized catalog of applications with their screenshots, descriptions, categories, tags, platform availability, developer information, and related design references.

Screely also introduces a sponsorship ecosystem that allows companies, developers, and brands to promote their applications through paid placements and subscription-based sponsorship plans.

The system will provide a public API and Model Context Protocol (MCP) integration to make Screely's publicly available application information accessible to external tools, AI assistants, and developers.

The architecture prioritizes maintainability, security, scalability, performance, and future extensibility.

### 1.2 Vision

To become a global platform for discovering applications and exploring digital product design inspiration.

### 1.3 Primary Objectives

1. Provide a searchable global application catalog.
2. Allow developers to submit and manage application listings.
3. Display high-quality application screenshots and visual references.
4. Organize applications through categories, tags, and collections.
5. Enable users to save and organize their favorite applications.
6. Provide paid sponsorship and promotional placements.
7. Integrate Polar.sh for subscription and payment processing.
8. Expose public application information through APIs and MCP.
9. Provide content moderation, reporting, and takedown workflows.
10. Provide administrators with tools for managing the platform.
11. Maintain a scalable architecture that can support future growth.

### 1.4 Architectural Principles

| Principle | Description |
|---|---|
| API-First | Core platform capabilities must be accessible through well-defined APIs. |
| Modular Monolith | Begin with a modular backend instead of prematurely introducing microservices. |
| Separation of Concerns | Keep presentation, business logic, data access, and integrations separate. |
| Single Source of Truth | PostgreSQL serves as the primary application data source. |
| Security by Design | Authentication, authorization, validation, and auditing are foundational. |
| Provider-Neutral Storage | Application logic must not depend directly on a specific storage provider. |
| Documentation-Driven | Architecture decisions and implementation changes must be documented. |
| Incremental Scalability | Introduce additional infrastructure only when measurable requirements justify it. |
| Automation | Use CI/CD, automated tests, migrations, and code-quality checks. |
| Accessibility | Design the platform to support accessible interactions and content. |

---

## 2. Business Architecture

### 2.1 Stakeholders

| Stakeholder | Description |
|---|---|
| Visitors | Users who browse and discover publicly available applications. |
| Registered Users | Users who save applications and create personal collections. |
| Developers | Individuals or organizations submitting and managing applications. |
| Sponsors | Companies or developers purchasing promotional placements. |
| Moderators | Personnel responsible for reviewing submissions and reported content. |
| Administrators | Personnel responsible for platform operations and management. |
| Super Administrators | Users with elevated system-wide configuration and access privileges. |
| External Developers | Third-party developers integrating with Screely APIs or MCP. |

### 2.2 User Types and Access Model

Screely must support multiple capabilities without assuming that every account belongs to only one role.

A developer may also become a sponsor. A user may have additional administrative permissions when explicitly authorized.

| User Type | Primary Capabilities |
|---|---|
| Guest | Browse public applications, categories, and collections. |
| Registered User | Manage profile, favorites, and personal collections. |
| Developer | Submit applications and manage authorized application listings. |
| Sponsor | Purchase and manage eligible promotional placements. |
| Moderator | Review submissions, reports, and takedown requests. |
| Administrator | Manage users, content, sponsorships, and platform operations. |
| Super Administrator | Manage system-wide settings, permissions, and privileged operations. |

**Architecture requirement:** Implement role-based access control (RBAC) and permission checks. Do not treat the user roles as mutually exclusive account types.

### 2.3 Core Business Domains

1. Identity and Access Management
2. Developer Management
3. Application Catalog Management
4. Application Submission
5. Screenshot and Media Management
6. Application Discovery
7. Categories and Tags
8. Collections and Favorites
9. Sponsorship Management
10. Subscription and Payment Management
11. MCP and Public API
12. Content Moderation
13. Intellectual Property and Takedown Management
14. Notifications
15. Analytics and Reporting
16. Administration and Auditing

---

## 3. Application Architecture

### 3.1 High-Level Architecture

```mermaid
flowchart TB
    USERS["Platform Users"]
    DEVELOPERS["Developers and Sponsors"]
    ADMINS["Administrators and Moderators"]
    EXTERNAL["External Applications and AI Agents"]

    subgraph PRESENTATION["Presentation Layer"]
        WEB["Next.js Web Application"]
        ADMIN["Admin Interface"]
    end

    subgraph API["Application Layer"]
        FASTAPI["FastAPI Backend"]
        AUTH["Authentication and Authorization"]
        MODULES["Business Modules"]
        MCP["MCP Server"]
        PUBLICAPI["Public API"]
    end

    subgraph DATA["Data Layer"]
        DB["Supabase PostgreSQL"]
        HYPERDRIVE["Cloudflare Hyperdrive"]
        STORAGE["Object Storage Provider"]
    end

    subgraph INFRA["Cloud Infrastructure"]
        CF["Cloudflare Workers"]
        QUEUES["Cloudflare Queues"]
        WORKFLOWS["Cloudflare Workflows"]
        KV["Cloudflare KV (Optional)"]
    end

    subgraph EXTERNAL_SERVICES["External Services"]
        POLAR["Polar.sh"]
        SUPABASEAUTH["Supabase Auth"]
        EMAIL["Email Provider (TBD)"]
    end

    USERS --> WEB
    DEVELOPERS --> WEB
    ADMINS --> ADMIN
    EXTERNAL --> MCP
    EXTERNAL --> PUBLICAPI

    WEB --> CF
    ADMIN --> CF
    CF --> FASTAPI

    FASTAPI --> AUTH
    FASTAPI --> MODULES
    FASTAPI --> MCP
    FASTAPI --> PUBLICAPI

    FASTAPI --> HYPERDRIVE
    HYPERDRIVE --> DB
    FASTAPI --> STORAGE

    AUTH --> SUPABASEAUTH
    MODULES --> POLAR
    MODULES --> EMAIL

    FASTAPI --> QUEUES
    QUEUES --> WORKFLOWS
    FASTAPI --> KV
```

### 3.2 Architectural Style

Screely will initially use a **modular monolithic architecture**.

The backend will be deployed as one primary application with independently organized business modules.

This approach reduces deployment complexity while preserving clear boundaries between business domains.

Separate workers or services may be introduced later when there is a demonstrated need for independent scaling, execution, or deployment.

### 3.3 Application Layers

| Layer | Responsibility |
|---|---|
| Presentation | User interfaces, pages, components, and client-side interactions. |
| API | HTTP endpoints, request validation, response formatting, and API versioning. |
| Application | Use cases, workflows, and orchestration of business operations. |
| Domain | Business rules, entities, and domain-specific policies. |
| Infrastructure | Database access, storage, external services, and cloud integrations. |
| Security | Authentication, authorization, rate limiting, and audit controls. |

---

## 4. Technology Architecture

### 4.1 Approved Technology Baseline

| Component | Technology | Responsibility |
|---|---|---|
| Frontend Framework | Next.js | Web application and server-rendered pages. |
| Frontend Language | TypeScript | Type-safe frontend development. |
| UI Library | React | Component-based user interface. |
| Styling | Tailwind CSS | Utility-first styling. |
| UI Components | shadcn/ui | Reusable interface components. |
| Animation | Motion | Interface animation and transitions. |
| Backend Framework | FastAPI | Backend API and business logic. |
| Backend Language | Python | Backend implementation. |
| Database | Supabase PostgreSQL | Primary relational database. |
| Authentication | Supabase Auth | User authentication and identity. |
| ORM | SQLAlchemy 2.x | Database access and mapping. |
| Database Migrations | Alembic | Version-controlled database changes. |
| Validation | Pydantic | Request and configuration validation. |
| Database Connectivity | Cloudflare Hyperdrive | Database connection management. |
| Backend Hosting | Cloudflare Workers | Serverless backend execution. |
| Frontend Hosting | Cloudflare Workers | Next.js deployment through a compatible adapter. |
| Payments | Polar.sh | Checkout, subscriptions, and payment events. |
| Package Management | pnpm and uv | JavaScript and Python dependency management. |
| Monorepo | Turborepo | Workspace orchestration. |
| Python Linting | Ruff | Python formatting and linting. |
| Python Type Checking | Mypy | Static type checking. |
| Frontend Linting | ESLint | JavaScript and TypeScript linting. |
| Frontend Formatting | Prettier | Consistent code formatting. |
| Backend Testing | Pytest | Backend tests. |
| Frontend Testing | Vitest | Frontend unit tests. |
| End-to-End Testing | Playwright | Browser-based testing. |
| CI/CD | GitHub Actions | Automated verification and deployment. |
| Documentation | Agent Docs & Quality Kit | Project documentation and quality workflows. |
| MCP | Official MCP Python SDK | Model Context Protocol integration. |

**Compatibility requirement:** Cloudflare Workers does not behave exactly like a traditional persistent Python server. Every package, database driver, framework integration, and runtime feature must be verified against the selected Workers runtime before adoption.

Use a supported PostgreSQL driver through Hyperdrive. Start with synchronous SQLAlchemy and a compatible driver such as `pg8000` or a supported `psycopg` configuration. Do not assume asynchronous SQLAlchemy is supported in the Python Workers environment.

Use the supported OpenNext deployment approach for Next.js on Cloudflare Workers. Verify framework and adapter compatibility during implementation.

### 4.2 Storage Architecture Decision

<mark>Decision Pending</mark>

The final object storage provider has not yet been selected.

Candidates:

| Candidate | Potential Responsibility |
|---|---|
| Supabase Storage | Application screenshots and uploaded media. |
| Cloudflare R2 | Object storage with Cloudflare ecosystem integration. |
| Cloudflare Images | Image processing, transformation, and delivery where appropriate. |

#### Required Storage Abstraction

Create a provider-neutral storage interface.

Suggested operations:

- `upload_file()`
- `delete_file()`
- `get_file_metadata()`
- `generate_signed_url()`
- `check_file_exists()`
- `copy_file()`

Store storage keys and metadata in PostgreSQL instead of relying on permanent public URLs.

The final provider must be selected after evaluating cost, image delivery, access control, transformations, and operational requirements.

### 4.3 Background Processing

Use Cloudflare Queues for asynchronous jobs and Cloudflare Workflows for durable multi-step operations where appropriate.

Potential background tasks:

- Screenshot processing
- Image optimization
- Thumbnail generation
- Notification delivery
- Search indexing
- Analytics aggregation
- Webhook processing
- Scheduled maintenance

Do not assume that a conventional persistent Celery worker can run in the Cloudflare Workers environment.

---

## 5. Functional Architecture and System Modules

### 5.1 Module Catalog

| Module ID | Module Name | Primary Responsibility |
|---|---|---|
| MOD-01 | Identity Management | User identity and profile management. |
| MOD-02 | Access Management | Roles, permissions, and authorization. |
| MOD-03 | Developer Management | Developer profiles and team membership. |
| MOD-04 | Application Catalog | Application information and listing management. |
| MOD-05 | Application Submission | Application submission and review workflow. |
| MOD-06 | Screenshot Management | Screenshot uploads and organization. |
| MOD-07 | Media Processing | Image validation, optimization, and transformations. |
| MOD-08 | Category Management | Application categories and classification. |
| MOD-09 | Collections | User-created and curated collections. |
| MOD-10 | Favorites | Saved applications and favorites. |
| MOD-11 | Search and Discovery | Search, filtering, sorting, and recommendations. |
| MOD-12 | Sponsorship Management | Sponsored listings and promotional placements. |
| MOD-13 | Subscription Management | Subscription lifecycle and entitlements. |
| MOD-14 | Payment Integration | Polar checkout, webhooks, and payment records. |
| MOD-15 | MCP Integration | AI-agent access through MCP tools. |
| MOD-16 | Public API | External application data access. |
| MOD-17 | Content Removal | Content removal request management. |
| MOD-18 | IP Management | Intellectual property complaints and evidence. |
| MOD-19 | Moderation | Content review, reporting, and moderation actions. |
| MOD-20 | Notifications | System and transactional notifications. |
| MOD-21 | Analytics | Platform usage and business analytics. |
| MOD-22 | Administration | Administrative operations and configuration. |
| MOD-23 | Audit Logging | Security and administrative activity records. |
| MOD-24 | SEO Management | Search engine metadata and discoverability. |
| MOD-25 | System Monitoring | Application health and operational monitoring. |

### 5.2 Identity Management — MOD-01

Responsibilities:

- User registration and authentication integration.
- User profile creation and updates.
- Profile visibility and preferences.
- Account status management.
- Account deletion and deactivation workflows.
- User session metadata where necessary.

Supabase Auth is the identity provider.

Do not duplicate password storage or authentication credentials in application tables.

### 5.3 Access Management — MOD-02

Responsibilities:

- Role assignment.
- Permission management.
- Resource-level authorization.
- Administrative access controls.
- Developer ownership verification.
- Sponsor account permissions.

Authorization must be enforced on the backend. Frontend visibility controls are not security boundaries.

### 5.4 Developer Management — MOD-03

Responsibilities:

- Developer profile management.
- Organization or team profiles.
- Developer membership.
- Application ownership association.
- Developer verification status.
- Developer activity history.

### 5.5 Application Catalog — MOD-04

Responsibilities:

- Application creation and management.
- Application descriptions and metadata.
- Platform availability.
- Website and application store links.
- Categories and tags.
- Publication status.
- Application ownership.
- Featured and promoted application relationships.

Suggested application statuses:

`DRAFT`, `PENDING_REVIEW`, `APPROVED`, `PUBLISHED`, `REJECTED`, `SUSPENDED`, `ARCHIVED`.

### 5.6 Application Submission — MOD-05

Responsibilities:

- Application submission forms.
- Submission validation.
- Duplicate detection.
- Submission review.
- Approval and rejection.
- Resubmission.
- Submission history.

Only authorized users should be able to modify an application listing.

### 5.7 Screenshot Management — MOD-06

Responsibilities:

- Screenshot uploads.
- Screenshot ordering.
- Screenshot descriptions and alternative text.
- Device and platform metadata.
- Primary screenshot selection.
- Screenshot visibility.
- Screenshot ownership and source information.

### 5.8 Media Processing — MOD-07

Responsibilities:

- File validation.
- MIME type verification.
- File size restrictions.
- Image dimension validation.
- Thumbnail generation.
- Image optimization.
- Metadata extraction.
- Safe file delivery.

Uploaded files must be validated before becoming publicly accessible.

### 5.9 Category and Tag Management — MOD-08

Responsibilities:

- Category creation and management.
- Hierarchical categories if required.
- Application categorization.
- Tag creation and assignment.
- Category and tag search.

### 5.10 Collections — MOD-09

Responsibilities:

- Personal collections.
- Curated collections.
- Collection descriptions.
- Application membership.
- Collection visibility.
- Collection ordering.

### 5.11 Favorites — MOD-10

Responsibilities:

- Save applications.
- Remove favorites.
- Retrieve saved applications.
- Prevent duplicate favorites.
- Track favorite activity where permitted.

### 5.12 Search and Discovery — MOD-11

Responsibilities:

- Application search.
- Category filtering.
- Tag filtering.
- Platform filtering.
- Sorting.
- Featured applications.
- Recently published applications.
- Popular applications.
- Related applications.
- Collection discovery.

#### Initial Search Strategy

Use PostgreSQL search capabilities initially.

Meilisearch remains a future option if search requirements, ranking complexity, or query performance justify introducing a separate search service.

### 5.13 Sponsorship Management — MOD-12

Responsibilities:

- Sponsorship plan association.
- Promotional campaign creation.
- Placement configuration.
- Campaign scheduling.
- Placement eligibility.
- Sponsorship status management.
- Campaign performance reporting.

Separate sponsorship campaign status from payment status.

A successful payment does not automatically mean that a campaign is eligible to be published. Placement approval, scheduling, and moderation rules must also be satisfied.

### 5.14 Subscription Management — MOD-13

Responsibilities:

- Subscription records.
- Subscription status.
- Subscription renewal.
- Subscription cancellation.
- Subscription expiration.
- Entitlement management.
- Plan changes.
- Subscription history.

#### Initial Pricing Baseline

| Plan | Monthly Price |
|---|---:|
| Silver | $19/month |
| Gold | $49/month |
| Diamond | $99/month |

These are the previously selected introductory plan prices. The final entitlements, product configuration, and promotional placement limits must be maintained as explicit business configuration.

### 5.15 Payment Integration — MOD-14

Polar.sh is responsible for hosted checkout and payment processing.

#### Payment Workflow

```mermaid
sequenceDiagram
    actor User
    participant Web as Screely Web
    participant API as FastAPI
    participant Polar as Polar.sh
    participant DB as PostgreSQL

    User->>Web: Select sponsorship plan
    Web->>API: Request checkout
    API->>DB: Validate plan and account
    API->>Polar: Create checkout
    Polar-->>API: Checkout URL
    API-->>Web: Return checkout URL
    Web-->>User: Redirect to checkout
    User->>Polar: Complete payment
    Polar->>API: Send signed webhook
    API->>API: Verify webhook signature
    API->>DB: Process event idempotently
    API->>DB: Update subscription and entitlements
    API-->>Polar: Acknowledge webhook
```

#### Required Payment Controls

- Verify webhook signatures.
- Process webhook events idempotently.
- Store external event identifiers.
- Maintain payment history.
- Handle failed payments.
- Handle refunds.
- Handle subscription cancellations.
- Handle subscription expiration.
- Handle subscription status changes.
- Reconcile local records against Polar.
- Never activate paid entitlements solely because a browser redirects to a success page.

Important Polar events to account for include:

- `order.paid`
- `order.refunded`
- `subscription.created`
- `subscription.updated`
- `subscription.active`
- `subscription.canceled`
- `subscription.past_due`
- `subscription.revoked`

A subscription creation event must not automatically be interpreted as an active paid entitlement. Follow the actual subscription status.

---

## 6. MCP and Public API Architecture

### 6.1 MCP Integration — MOD-15

Screely will expose selected public application information through the Model Context Protocol.

Proposed endpoint:

`https://api.screely.com/mcp`

The endpoint and transport configuration must be finalized during implementation.

#### Initial MCP Tools

| Tool | Description |
|---|---|
| `search_apps` | Search publicly available applications. |
| `get_app_details` | Retrieve public application information. |
| `get_app_screenshots` | Retrieve public screenshots and metadata. |
| `list_categories` | List available application categories. |
| `get_featured_apps` | Retrieve featured applications. |
| `get_recent_apps` | Retrieve recently published applications. |
| `search_collections` | Search public collections. |
| `get_collection` | Retrieve a public collection. |
| `find_design_references` | Find applications for a design reference query. |
| `get_design_patterns` | Retrieve relevant public design references and patterns. |

#### MCP Security Requirements

- Initially expose read-only tools.
- Return public and approved content only.
- Respect application visibility and takedown status.
- Apply rate limits.
- Validate all tool arguments.
- Exclude private user information.
- Exclude billing and administrative information.
- Avoid exposing internal database records.
- Include source application URLs where appropriate.

### 6.2 Public API — MOD-16

The public API will provide structured access to approved Screely content.

Suggested API groups:

```text
/api/v1/apps
/api/v1/categories
/api/v1/tags
/api/v1/collections
/api/v1/featured
/api/v1/search
/api/v1/developers
```

API requirements:

- Versioned routes.
- Consistent response structures.
- Pagination.
- Filtering and sorting.
- Request validation.
- Rate limiting.
- API usage logging.
- Documentation.
- Clear public/private resource boundaries.

API keys, if introduced, must be stored as secure hashes rather than plaintext.

---

## 7. Trust, Safety, and Content Governance

### 7.1 Content Removal — MOD-17

Screely must provide a process for receiving and managing content removal requests.

The process should record:

- Requester information.
- Contact information.
- Affected application or asset.
- Relevant URLs.
- Explanation for the request.
- Supporting evidence.
- Request status.
- Reviewer.
- Review decision.
- Resolution details.
- Relevant timestamps.

#### Suggested Request Lifecycle

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED
    SUBMITTED --> PENDING
    PENDING --> UNDER_REVIEW
    UNDER_REVIEW --> NEEDS_INFORMATION
    NEEDS_INFORMATION --> UNDER_REVIEW
    UNDER_REVIEW --> APPROVED
    UNDER_REVIEW --> REJECTED
    APPROVED --> RESOLVED
    REJECTED --> APPEALED
    APPEALED --> UNDER_REVIEW
    SUBMITTED --> WITHDRAWN
    RESOLVED --> [*]
    WITHDRAWN --> [*]
```

A removal request must not automatically be treated as proof of infringement.

Formal copyright, trademark, and other intellectual property complaints should have appropriate evidence and review requirements.

### 7.2 IP Management — MOD-18

Responsibilities:

- Copyright complaints.
- Trademark complaints.
- Ownership disputes.
- Evidence management.
- Rights-holder verification.
- Resolution tracking.
- Appeal handling.

### 7.3 Moderation — MOD-19

Responsibilities:

- Application review.
- Screenshot review.
- User-submitted reports.
- Spam detection.
- Suspicious listing detection.
- Moderation actions.
- Appeals.
- Content status history.

---

## 8. Notification Architecture

### 8.1 Notification Management — MOD-20

Notification channels may include:

- Email notifications.
- In-app notifications.
- System announcements.

Potential notification events:

- Account registration.
- Email verification.
- Application submission.
- Application approval.
- Application rejection.
- Content report updates.
- Takedown request updates.
- Payment confirmation.
- Subscription renewal.
- Subscription cancellation.
- Sponsorship activation.
- Sponsorship expiration.

The email service provider remains undecided.

Notifications should be processed asynchronously when appropriate.

---

## 9. Analytics and Administration

### 9.1 Analytics — MOD-21

Potential analytics events:

- Application views.
- Application clicks.
- Screenshot views.
- Search queries.
- Category views.
- Collection views.
- Favorites.
- Sponsorship impressions.
- Sponsorship clicks.
- Subscription conversions.

Analytics collection must respect applicable privacy requirements.

Avoid storing unnecessary personal information in analytics events.

### 9.2 Administration — MOD-22

The administrative interface should support:

- User management.
- Role and permission management.
- Developer management.
- Application management.
- Submission review.
- Category management.
- Tag management.
- Collection management.
- Sponsorship management.
- Subscription inspection.
- Payment event inspection.
- Takedown management.
- IP complaint management.
- Moderation.
- Analytics.
- Platform settings.

Privileged operations must require backend authorization and audit logging.

### 9.3 Audit Logging — MOD-23

Audit events should include:

- Actor.
- Action.
- Target resource.
- Timestamp.
- Relevant metadata.
- Request or correlation identifier.
- Result or outcome.

Audit records should be protected from unauthorized modification and deletion.

---

## 10. SEO and Discoverability Architecture

### 10.1 SEO Management — MOD-24

Responsibilities:

- Application metadata.
- Dynamic page titles.
- Meta descriptions.
- Open Graph metadata.
- Social sharing images.
- Canonical URLs.
- Sitemap generation.
- Robots directives.
- Structured data where appropriate.
- Indexing controls.

Only approved, publicly visible applications should be eligible for public indexing.

### 10.2 Suggested Public Routes

```text
/
 /explore
 /apps
 /apps/[slug]
 /categories
 /categories/[slug]
 /collections
 /collections/[slug]
 /developers/[slug]
 /search
 /pricing
 /about
 /contact
 /submit
 /report
 /takedown
```

Authenticated routes:

```text
/dashboard
/dashboard/profile
/dashboard/favorites
/dashboard/collections
/dashboard/developer
/dashboard/developer/apps
/dashboard/sponsorships
/dashboard/subscriptions
/dashboard/settings
```

Administrative routes:

```text
/admin
/admin/users
/admin/apps
/admin/submissions
/admin/developers
/admin/sponsorships
/admin/payments
/admin/moderation
/admin/takedowns
/admin/analytics
/admin/settings
```

Route authorization must be enforced on the server.

---

## 11. Database Architecture

### 11.1 Database Strategy

Supabase PostgreSQL will be the primary database and source of truth.

The application will use:

- SQLAlchemy 2.x.
- Alembic migrations.
- Pydantic validation.
- Cloudflare Hyperdrive for supported database connectivity.
- PostgreSQL constraints and indexes.
- Supabase Row Level Security where applicable.

### 11.2 Proposed Database Domains

#### Identity and Access

| Table | Purpose |
|---|---|
| `profiles` | Application user profiles. |
| `user_roles` | User-to-role assignments. |
| `developer_profiles` | Developer information. |
| `developer_members` | Developer organization membership. |
| `user_preferences` | User preferences. |
| `user_favorites` | Saved applications. |
| `user_sessions_metadata` | Limited application session metadata, if needed. |

Supabase Auth's identity records remain the authentication source of truth.

#### Application Catalog

| Table | Purpose |
|---|---|
| `apps` | Main application records. |
| `app_platforms` | Supported platforms. |
| `app_store_links` | Store and external links. |
| `categories` | Application categories. |
| `app_categories` | Application-category relationships. |
| `tags` | Application tags. |
| `app_tags` | Application-tag relationships. |
| `screenshots` | Application screenshots. |
| `app_submissions` | Submission records. |
| `app_status_history` | Application status changes. |

#### Discovery and Collections

| Table | Purpose |
|---|---|
| `collections` | User and curated collections. |
| `collection_apps` | Collection membership. |
| `collection_categories` | Collection-category relationships, if needed. |
| `featured_apps` | Featured application placements. |
| `search_events` | Search activity. |
| `app_view_events` | Application views. |
| `app_click_events` | Application click events. |

#### Monetization

| Table | Purpose |
|---|---|
| `pricing_plans` | Screely pricing plans. |
| `plan_features` | Plan entitlements. |
| `sponsorship_slots` | Available promotional inventory. |
| `sponsorship_orders` | Sponsorship purchase records. |
| `sponsorships` | Sponsorship campaigns. |
| `sponsorship_placements` | Campaign placement records. |
| `subscriptions` | Local subscription records. |
| `payments` | Payment records. |
| `payment_events` | External payment events. |
| `refunds` | Refund records. |
| `invoices` | Invoice metadata. |
| `entitlements` | Access and plan entitlements. |

Polar product and price identifiers should be stored where needed to map local plans to provider records.

#### API and MCP

| Table | Purpose |
|---|---|
| `api_clients` | Registered API clients. |
| `api_keys` | Hashed API key records. |
| `api_usage_logs` | API usage records. |
| `mcp_usage_logs` | MCP tool usage records. |
| `rate_limit_events` | Rate-limit activity. |

#### Moderation and Takedown

| Table | Purpose |
|---|---|
| `takedown_requests` | Removal requests. |
| `takedown_request_items` | Affected resources. |
| `takedown_evidence` | Supporting evidence metadata. |
| `ip_complaints` | Intellectual property complaints. |
| `content_reports` | User-submitted reports. |
| `moderation_actions` | Moderator actions. |
| `content_status_history` | Content status history. |
| `appeals` | Appeals and review records. |

#### Notifications and Administration

| Table | Purpose |
|---|---|
| `notifications` | In-app notification records. |
| `email_logs` | Email delivery records. |
| `admin_settings` | Administrative settings. |
| `audit_logs` | Security and administrative audit records. |
| `system_events` | Important system events. |

### 11.3 Database Standards

1. Use UUID primary keys for application entities.
2. Store timestamps in UTC.
3. Use foreign keys for relational integrity.
4. Add unique constraints where appropriate.
5. Index frequently queried and joined columns.
6. Use migrations for all schema changes.
7. Preserve immutable payment event and audit history.
8. Apply soft deletion where business requirements justify it.
9. Implement Row Level Security where appropriate.
10. Never expose service-role credentials to the frontend.
11. Keep payment state and sponsorship state separate.
12. Use transaction boundaries for multi-record business operations.

### 11.4 Entity Relationship Overview

```mermaid
erDiagram
    PROFILES ||--o{ USER_ROLES : has
    PROFILES ||--o| DEVELOPER_PROFILES : owns
    DEVELOPER_PROFILES ||--o{ DEVELOPER_MEMBERS : includes
    DEVELOPER_PROFILES ||--o{ APPS : manages

    APPS ||--o{ SCREENSHOTS : contains
    APPS ||--o{ APP_SUBMISSIONS : has
    APPS }o--o{ CATEGORIES : classified_by
    APPS }o--o{ TAGS : tagged_with

    PROFILES ||--o{ USER_FAVORITES : saves
    APPS ||--o{ USER_FAVORITES : favorited

    PROFILES ||--o{ COLLECTIONS : creates
    COLLECTIONS ||--o{ COLLECTION_APPS : contains
    APPS ||--o{ COLLECTION_APPS : included_in

    PRICING_PLANS ||--o{ SUBSCRIPTIONS : defines
    PROFILES ||--o{ SUBSCRIPTIONS : owns
    SUBSCRIPTIONS ||--o{ PAYMENTS : generates
    PAYMENTS ||--o{ PAYMENT_EVENTS : records

    PROFILES ||--o{ SPONSORSHIPS : purchases
    SPONSORSHIPS ||--o{ SPONSORSHIP_PLACEMENTS : includes

    PROFILES ||--o{ TAKEDOWN_REQUESTS : submits
    TAKEDOWN_REQUESTS ||--o{ TAKEDOWN_EVIDENCE : contains
    PROFILES ||--o{ MODERATION_ACTIONS : performs
```

This is a conceptual relationship overview. Final cardinalities, constraints, and ownership rules must be confirmed in the database design.

---

## 12. Security Architecture

### 12.1 Authentication

Supabase Auth will provide identity and authentication services.

Supported authentication methods may include:

- Email and password.
- Email verification.
- Password recovery.
- OAuth providers, if enabled.
- Session management.

### 12.2 Authorization

Use a combination of:

- Role-Based Access Control (RBAC).
- Permission-based authorization.
- Resource ownership checks.
- PostgreSQL Row Level Security.
- Server-side access enforcement.

### 12.3 Application Security Requirements

- Validate all incoming requests.
- Enforce authentication on protected endpoints.
- Apply authorization at the service or policy layer.
- Rate-limit sensitive endpoints.
- Protect against SQL injection.
- Protect against cross-site scripting.
- Configure appropriate CORS policies.
- Use secure cookie and session configurations.
- Protect secrets through environment bindings.
- Avoid logging sensitive credentials.
- Verify all external webhooks.
- Validate uploaded files.
- Apply appropriate security headers.
- Record privileged actions.
- Keep dependencies updated.

### 12.4 Secrets Management

Secrets must never be committed to Git.

Examples of environment variables:

```env
# Frontend
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Backend
APP_ENV=
APP_SECRET_KEY=
DATABASE_URL=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Polar
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=

# Storage
STORAGE_PROVIDER=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=

# Monitoring
ERROR_TRACKING_DSN=
```

These are placeholders only. Actual names and bindings must match the selected deployment configuration. Server-side credentials must never use a `NEXT_PUBLIC_` prefix.

---

## 13. Deployment and Infrastructure Architecture

### 13.1 Deployment Strategy

| Component | Deployment Target |
|---|---|
| Next.js Frontend | Cloudflare Workers using a compatible OpenNext adapter. |
| FastAPI Backend | Cloudflare Python Workers. |
| PostgreSQL | Supabase. |
| Database Connectivity | Cloudflare Hyperdrive. |
| Background Jobs | Cloudflare Queues. |
| Durable Workflows | Cloudflare Workflows. |
| Optional Cache | Cloudflare KV or another selected cache provider. |
| Payment Processing | Polar.sh. |
| Source Control | GitHub. |
| CI/CD | GitHub Actions. |

### 13.2 Environments

Maintain separate environments:

| Environment | Purpose |
|---|---|
| Local | Developer machines and local testing. |
| Development | Shared integration environment. |
| Staging | Pre-production verification. |
| Production | Live platform. |

Production secrets and database credentials must not be reused in local development.

### 13.3 Deployment Workflow

```mermaid
flowchart TD
    DEV["Developer Changes"]
    PR["GitHub Pull Request"]
    CHECKS["Automated Quality Checks"]
    TESTS["Automated Tests"]
    BUILD["Build and Compatibility Checks"]
    STAGING["Deploy to Staging"]
    VERIFY["Staging Verification"]
    APPROVAL["Production Approval"]
    PROD["Production Deployment"]
    MONITOR["Monitoring and Health Checks"]

    DEV --> PR
    PR --> CHECKS
    CHECKS --> TESTS
    TESTS --> BUILD
    BUILD --> STAGING
    STAGING --> VERIFY
    VERIFY --> APPROVAL
    APPROVAL --> PROD
    PROD --> MONITOR
```

### 13.4 CI/CD Requirements

Automated pipelines should verify:

- Dependency installation.
- Lockfile consistency.
- Linting.
- Formatting.
- Type checking.
- Unit tests.
- Integration tests where available.
- Database migration validation.
- Frontend build.
- Backend compatibility checks.
- Security and dependency checks.

Deployment must not proceed when mandatory checks fail.

---

## 14. Repository and Project Structure

### 14.1 Proposed Monorepo

```text
screely/
│
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── styles/
│   │   ├── public/
│   │   ├── tests/
│   │   ├── open-next.config.ts
│   │   └── wrangler.jsonc
│   │
│   ├── api/
│   │   ├── src/
│   │   │   ├── main.py
│   │   │   ├── worker.py
│   │   │   ├── core/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   ├── middleware/
│   │   │   ├── dependencies/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── users/
│   │   │   │   ├── developers/
│   │   │   │   ├── apps/
│   │   │   │   ├── submissions/
│   │   │   │   ├── screenshots/
│   │   │   │   ├── media/
│   │   │   │   ├── categories/
│   │   │   │   ├── collections/
│   │   │   │   ├── favorites/
│   │   │   │   ├── search/
│   │   │   │   ├── sponsorships/
│   │   │   │   ├── subscriptions/
│   │   │   │   ├── payments/
│   │   │   │   ├── mcp/
│   │   │   │   ├── takedowns/
│   │   │   │   ├── moderation/
│   │   │   │   ├── notifications/
│   │   │   │   ├── analytics/
│   │   │   │   └── admin/
│   │   │   ├── integrations/
│   │   │   │   ├── supabase/
│   │   │   │   ├── polar/
│   │   │   │   └── storage/
│   │   │   └── utils/
│   ├── workers/
│   │   └── README.md
│   │
│   └── README.md
│
├── packages/
│   ├── ui/
│   ├── types/
│   ├── config/
│   └── api-client/
│
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   ├── config.toml
│   └── tests/
│
├── infrastructure/
│   ├── cloudflare/
│   │   ├── frontend/
│   │   ├── backend/
│   │   ├── queues/
│   │   └── workflows/
│   ├── environments/
│   └── scripts/
│
├── docs/
│   ├── 01-project/
│   ├── 02-requirements/
│   ├── 03-architecture/
│   ├── 04-database/
│   ├── 05-api/
│   ├── 06-integrations/
│   ├── 07-security/
│   ├── 08-testing/
│   ├── 09-deployment/
│   ├── 10-operations/
│   ├── 11-decisions/
│   ├── 12-change-records/
│   └── figures/
│
├── scripts/
│   ├── setup/
│   ├── database/
│   ├── verification/
│   └── development/
│
├── .github/
│   └── workflows/
│
├── .agents/
├── .agent-docs/
├── AGENTS.md
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── .gitignore
├── .env.example
└── README.md
```

The structure is a proposed baseline, not a requirement to create every directory immediately. Avoid empty modules and unnecessary worker applications.

Each backend module should own its routes, schemas, services, repositories, and tests as appropriate.

The actual Agent Docs & Quality Kit output must be inspected before creating competing documentation directories or files.

---

## 15. Non-Functional Requirements

The following are proposed initial engineering targets. They are not claims about current system performance.

| Category | Requirement |
|---|---|
| Performance | Target p95 below 500 ms for ordinary uncached read endpoints under agreed test conditions. |
| Availability | Initial monthly availability target of 99.9%. |
| Scalability | Support horizontal growth through stateless application execution and managed services. |
| Security | No unresolved critical or high-severity release blockers. |
| Reliability | Payment webhooks and background jobs must support retry-safe processing. |
| Maintainability | Modular code, documented interfaces, and automated tests. |
| Accessibility | Target WCAG 2.2 AA. |
| Responsiveness | Support mobile, tablet, and desktop layouts. |
| SEO | Indexable public pages with appropriate metadata and canonical URLs. |
| Data Integrity | Database constraints, migrations, and transaction controls. |
| Observability | Structured logs, health checks, and error monitoring. |
| Recovery | Documented backup, restore, and recovery procedures. |
| Media Delivery | Optimized image sizes and efficient delivery. |
| API | Versioned endpoints with pagination and rate limiting. |

Performance and availability targets must be validated through monitoring and load testing.

---

## 16. Monitoring and Operations Architecture

### 16.1 System Monitoring — MOD-25

Monitor:

- Frontend availability.
- Backend availability.
- API response time.
- HTTP error rates.
- Database connectivity.
- Database query performance.
- Queue processing failures.
- Workflow execution failures.
- Payment webhook failures.
- Storage failures.
- Authentication errors.
- Application exceptions.

### 16.2 Health Endpoints

Suggested endpoints:

```text
GET /health
GET /health/live
GET /health/ready
```

The endpoints must expose only appropriate operational information and must not leak secrets or sensitive infrastructure details.

### 16.3 Logging

Use structured logs with:

- Timestamp.
- Severity.
- Service name.
- Environment.
- Request ID.
- Correlation ID.
- Event name.
- Relevant non-sensitive metadata.

Do not log passwords, authentication tokens, full payment credentials, or other sensitive information.

### 16.4 Recovery Planning

Establish:

- Database backup strategy.
- Database restoration procedures.
- Migration rollback or forward-fix procedures.
- Storage recovery procedures.
- Webhook replay procedures.
- Incident response procedures.
- Operational ownership.

Recovery objectives must be defined before production launch.

---

## 17. External Integrations

| Integration | Purpose | Status |
|---|---|---|
| Supabase Auth | Authentication and identity | Selected |
| Supabase PostgreSQL | Primary database | Selected |
| Cloudflare Hyperdrive | PostgreSQL connectivity | Selected |
| Polar.sh | Payments and subscriptions | Selected |
| Cloudflare Workers | Application deployment | Selected |
| Cloudflare Queues | Background processing | Selected |
| Cloudflare Workflows | Durable workflows | Selected |
| Object Storage | Screenshot and media storage | Pending decision |
| Email Provider | Transactional email | Pending decision |
| Error Monitoring | Error tracking | Pending decision |
| Meilisearch | Optional advanced search | Future evaluation |

### 17.1 Integration Standards

Every external integration should:

1. Have a dedicated integration module.
2. Keep credentials outside source code.
3. Implement request validation.
4. Handle timeouts and errors.
5. Support retries where safe.
6. Log relevant operational events.
7. Avoid exposing provider-specific logic throughout business modules.
8. Document configuration and operational requirements.

---

## 18. Architecture Decision Records

Maintain Architecture Decision Records (ADRs) for important technical choices.

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Use Next.js and TypeScript for the frontend. | Accepted |
| ADR-002 | Use FastAPI and Python for the backend. | Accepted |
| ADR-003 | Use Supabase PostgreSQL as the primary database. | Accepted |
| ADR-004 | Deploy application workloads using Cloudflare Workers. | Accepted |
| ADR-005 | Use Polar.sh for payment processing. | Accepted |
| ADR-006 | Use Cloudflare Hyperdrive for supported database connectivity. | Accepted |
| ADR-007 | Start with a modular monolith. | Accepted |
| ADR-008 | Use provider-neutral object storage abstractions. | Accepted |
| ADR-009 | Select the final object storage provider. | Pending |
| ADR-010 | Select the email delivery provider. | Pending |
| ADR-011 | Evaluate PostgreSQL search before adopting Meilisearch. | Accepted |
| ADR-012 | Use MCP as a read-only public data integration initially. | Accepted |
| ADR-013 | Use Cloudflare Queues and Workflows for suitable background tasks. | Accepted |

Each ADR should include:

- Context.
- Problem.
- Options considered.
- Decision.
- Consequences.
- Status.
- Date.
- Related documents.

---

## 19. Implementation Roadmap

### Phase 0 — Repository and Architecture Foundation

**Objective:** Prepare the repository and development environment.

Deliverables:

- Repository assessment.
- Dependency and tooling verification.
- Monorepo initialization.
- Frontend application scaffold.
- Backend application scaffold.
- Cloudflare configuration.
- Supabase configuration.
- Agent Docs integration.
- Environment variable templates.
- Initial documentation.
- CI quality checks.

Acceptance criteria:

- Existing repository files and user changes are preserved.
- Existing dependencies are inspected before installation.
- Frontend and backend scaffolds pass basic verification.
- Development instructions are documented.
- No business functionality is falsely marked as complete.

### Phase 1 — Identity and Platform Foundation

**Objective:** Establish the application's core infrastructure.

Deliverables:

- Supabase Auth integration.
- User profiles.
- Role and permission model.
- Database migrations.
- API conventions.
- Security middleware.
- Health endpoints.
- Initial test infrastructure.

### Phase 2 — Core Application Discovery

**Objective:** Build the main discovery experience.

Deliverables:

- Application catalog.
- Developer profiles.
- Application submissions.
- Categories and tags.
- Screenshot management.
- Media storage integration.
- Search and filtering.
- Collections.
- Favorites.
- Public application pages.
- SEO metadata.

### Phase 3 — Sponsorship and Monetization

**Objective:** Introduce the platform's paid promotional ecosystem.

Deliverables:

- Pricing plans.
- Polar checkout integration.
- Webhook verification.
- Payment event records.
- Subscription lifecycle.
- Entitlements.
- Sponsorship campaigns.
- Placement management.
- Sponsor dashboard.
- Payment reconciliation.

### Phase 4 — Developer Ecosystem and MCP

**Objective:** Make Screely accessible to external developers and AI tools.

Deliverables:

- Public API.
- API documentation.
- MCP endpoint.
- Read-only MCP tools.
- API client management if needed.
- Rate limiting.
- Usage tracking.
- Integration tests.

### Phase 5 — Trust and Safety

**Objective:** Establish content governance and platform integrity.

Deliverables:

- Content reporting.
- Takedown requests.
- IP complaints.
- Evidence management.
- Moderation workflows.
- Appeals.
- Audit logs.
- Administrative review tools.

### Phase 6 — Analytics and Optimization

**Objective:** Improve platform insights and operational efficiency.

Deliverables:

- Application analytics.
- Search analytics.
- Sponsorship analytics.
- Performance monitoring.
- Search optimization.
- Media optimization.
- Notification automation.

### Phase 7 — Production Readiness

**Objective:** Prepare Screely for public launch and continued growth.

Deliverables:

- Production infrastructure.
- Security assessment.
- Load testing.
- Backup and recovery verification.
- Deployment procedures.
- Monitoring and alerting.
- Incident response documentation.
- User documentation.
- Production acceptance testing.

---

## 20. Development Governance

### 20.1 Development Standards

All implementation work must follow:

- Modular architecture.
- Consistent naming conventions.
- Type-safe interfaces where applicable.
- Reusable components.
- Explicit validation.
- Secure data handling.
- Automated testing.
- Documented configuration.
- Database migration discipline.
- Clear error handling.

### 20.2 Change Management

Significant changes to the architecture must be documented.

Examples include:

- Changing database providers.
- Introducing a new external service.
- Changing authentication architecture.
- Introducing microservices.
- Changing payment providers.
- Changing storage providers.
- Changing deployment platforms.
- Introducing new data domains.

### 20.3 AI-Assisted Development Governance

AI coding agents working on Screely must:

1. Read `AGENTS.md` and applicable project instructions.
2. Review relevant architecture documentation before implementation.
3. Inspect existing code before creating new files.
4. Avoid duplicating installed dependencies and tooling.
5. Preserve existing user work.
6. Follow the module boundaries.
7. Update documentation when architecture changes.
8. Run relevant tests and verification commands.
9. Report incomplete work honestly.
10. Never claim that an integration works without verifying it.

Agent Docs & Quality Kit should be used as the project's documentation and quality workflow, while preserving existing project documentation.

---

## 21. Outstanding Architecture Decisions

The following decisions remain open and must not be silently assumed during implementation.

| Area | Outstanding Decision | Evaluation Criteria |
|---|---|---|
| Object Storage | Supabase Storage vs Cloudflare R2 | Cost, access control, delivery, image processing. |
| Image Processing | Cloudflare Images vs other processing approach | Transformations, performance, cost. |
| Search | PostgreSQL vs Meilisearch | Search relevance, scale, operational complexity. |
| Email | Email delivery provider | Deliverability, pricing, developer experience. |
| Monitoring | Error and performance monitoring provider | Cloudflare compatibility, alerts, observability. |
| Authentication | Final enabled login methods | Security, usability, provider support. |
| Analytics | Internal analytics vs external analytics service | Privacy, reporting, cost. |
| Sponsorship Rules | Final placement inventory and eligibility | Business requirements and fairness. |
| MCP Transport | Final transport and authentication configuration | MCP compatibility and deployment support. |

---

## 22. Architecture Acceptance Criteria

The Master Enterprise Architecture is considered ready to guide implementation when:

- The business scope and primary user types are understood.
- The approved technology baseline is documented.
- Core system modules are defined.
- Database domains and relationships are identified.
- Security and access-control requirements are documented.
- Payment and subscription workflows are defined.
- Storage and external integration boundaries are established.
- Deployment environments are documented.
- Repository organization is agreed upon.
- Outstanding architecture decisions are tracked.
- Implementation phases and acceptance criteria are established.

The architecture is a living document. It must evolve as Screely's requirements, implementation constraints, integrations, and operational needs become clearer.

---

## 23. Conclusion

Screely will be developed as a modular, API-first, cloud-native application discovery platform.

The initial architecture combines Next.js, TypeScript, FastAPI, Python, Supabase PostgreSQL, Cloudflare Workers, and Polar.sh. This technology baseline provides a foundation for application discovery, developer participation, paid sponsorship, external API access, and AI-assisted discovery through MCP.

The system will prioritize a modular monolithic backend, strong database integrity, secure payment processing, provider-neutral storage, automated testing, and documentation-driven development.

The architecture intentionally avoids premature infrastructure complexity. Additional services, search engines, and independently deployed workers will be introduced only when actual requirements justify them.

**The Master Enterprise Architecture serves as the primary architectural reference for all future Screely development, technical decisions, implementation plans, and system documentation.**

---

**Document Control**

| Field | Value |
|---|---|
| Document | Screely Master Enterprise Architecture |
| Version | 1.0 |
| Status | Architecture Baseline |
| Owner | Screely Project |
| Last Updated | December 12, 2026 |
| Repository | https://github.com/crud-j/screely |
