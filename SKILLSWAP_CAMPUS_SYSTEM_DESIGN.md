# SkillSwap Campus --- System Design & Developer Implementation Specification

> **Document type:** Principal software architecture and implementation
> plan\
> **Status:** Proposed implementation baseline\
> **Audience:** Solo developer, AI coding agents, engineering reviewers,
> institution stakeholders\
> **Version:** 1.0\
> **Product decisions:** Product definition and hard rules in the
> supplied brief are treated as fixed. Defaults and unresolved items are
> explicitly labelled.

------------------------------------------------------------------------

## Document conventions

-   **DECIDED** --- explicitly fixed by the product brief. Do not change
    without product-owner approval.
-   **DEFAULT** --- recommended implementation choice to make the system
    buildable. It can be changed after review.
-   **REVIEW** --- requires a product, institution, security, or
    qualified legal decision.
-   **MUST / MUST NOT** --- implementation requirement.
-   **Tenant** --- one institution and its isolated SkillSwap data.
-   **Seat** --- one enrolled roster record counted for the
    institution's contracted tier, whether or not that person actively
    uses SkillSwap.
-   **Member** --- an authenticated student, teacher, or faculty account
    linked to a roster record.

This document uses the supplied `LEAFLET_SYSTEM_AND_FEATURES.md` as a
reference for technical-document organization and implementation
specificity only. Leaflet's domain, features, and database entities are
not part of SkillSwap Campus.

# 1. Summary

## 1.1 What is being built

**SkillSwap Campus** is a peer-learning add-on for schools, colleges,
and universities. It helps members discover other members who can teach
a skill they want to learn, exchange time credits, arrange sessions, and
confirm that sessions took place.

It works alongside the institution's existing learning management system
(LMS), student information system (SIS/ERP), and video meeting tools. It
does not replace those systems and does not provide video calling.

The platform is institution-only. Every member, request, session, credit
entry, report, and administrative record belongs to exactly one
institution. A member from one institution must never read or change
another institution's tenant data.

## 1.2 First release

**DEFAULT --- pilot release:** one institution, one tenant, CSV roster
import, verified email authentication, member profiles, skill discovery,
matching, requests, scheduling, session completion, two-sided
confirmation, credit release, reviews, reporting/blocking, and basic
admin reports.

Use an institution's existing SSO when it can be configured without
delaying the pilot. Verified email is the fallback and must be enabled
only under the institution's approved account policy.

The first release should prove this loop:

1.  An institution is configured and its roster is imported.
2.  A roster member activates an account.
3.  Members publish teach and learn skills.
4.  A learner discovers a suitable teacher and sends a request.
5.  The teacher accepts and both agree on a session time.
6.  Both participants confirm that the session happened.
7.  The credit ledger records the spend and earning.
8.  Members can review and report one another.
9.  An institution administrator can inspect seats, members, sessions,
    reports, and basic activity.

## 1.3 Top three risks

  -----------------------------------------------------------------------
  Risk                    Why it matters          Initial mitigation
  ----------------------- ----------------------- -----------------------
  Safeguarding,           An unsafe               Enforce age-aware
  especially minors       adult-to-minor          messaging and session
                          interaction can cause   rules in server-side
                          serious harm and        policy checks; default
                          institutional liability teacher-to-student
                                                  sessions to group or
                                                  supervised; audit
                                                  exceptions

  Roster, identity, and   Incorrect roster links  Separate roster records
  tenant correctness      or tenant leaks can     from accounts; enforce
                          expose student data and tenant scope in
                          corrupt billing         services and PostgreSQL
                                                  row-level security;
                                                  test cross-tenant
                                                  access

  Credit and session      Duplicate, premature,   Append-only ledger,
  integrity               or negative credit      idempotent confirmation
                          movements undermine     endpoint, database
                          trust in the exchange   transaction and
                                                  locking, invariant
                                                  tests
  -----------------------------------------------------------------------

## 1.4 Architecture recommendation

**DEFAULT:** Start with a modular monolith: one Next.js web application,
one NestJS API, one PostgreSQL database, one Redis-compatible cache, one
managed background-job queue, and one object store. A modular monolith
is one deployable backend organized into strict feature modules rather
than many independently deployed services.

Recommended implementation stack:

  -----------------------------------------------------------------------
  Layer                               Default
  ----------------------------------- -----------------------------------
  Monorepo                            pnpm workspaces + Turborepo

  Member and admin web                Next.js App Router, React,
                                      TypeScript

  API                                 NestJS REST API, TypeScript

  Database                            Managed PostgreSQL; Prisma for
                                      schema/client, SQL migrations for
                                      row-level security and advanced
                                      constraints

  Cache                               Managed Redis

  Jobs                                Managed queue backed by Redis, with
                                      retries and dead-letter handling

  File storage                        S3-compatible managed object
                                      storage

  Authentication                      OIDC/SAML integration through a
                                      server-side identity layer; secure
                                      cookie sessions

  Validation                          DTO/schema validation at API
                                      boundaries

  API documentation                   OpenAPI

  Testing                             Jest or Vitest for unit tests,
                                      integration tests against
                                      PostgreSQL, Playwright for browser
                                      flows

  Hosting                             Managed application hosting and
                                      managed data services
  -----------------------------------------------------------------------

The specific provider is **OPEN / engineering decision**. The
architecture must not depend on a provider-specific feature unless it is
isolated behind an adapter.

# 2. Scope and non-goals

## 2.1 In scope

-   Institution application, verification, setup, and pilot agreement
    acceptance.
-   Institution domain verification and administrator invitation.
-   CSV-first roster import, roster reconciliation, and seat counting.
-   Google Workspace, Microsoft Entra ID, and SAML/OIDC SSO; verified
    email fallback.
-   Member profiles, teach/learn skills, course and department context,
    availability, discovery, and matching.
-   Requests, accept/decline/cancel flows, session scheduling,
    notes/resources, and reviews.
-   Time-credit ledger and two-sided session confirmation.
-   Notifications, settings, reporting, blocking, and moderation.
-   Institution admin console, analytics, reports, invoices, billing
    tier state, and audit log.
-   Platform support console with time-limited, audited, visibly
    disclosed support access.
-   Public SEO pages and utility endpoints.
-   Data export/deletion workflows and consent records, subject to legal
    review.

## 2.2 Explicit non-goals

-   Replacing the LMS, SIS/ERP, or institutional video platform.
-   Building video calling, recording, camera monitoring, screen
    monitoring, or video-content scanning.
-   Selling, buying, transferring, or cashing out time credits.
-   Individual, corporate, or bootcamp customer accounts.
-   Per-active-user pricing.
-   Cross-institution credit transfers or member matching.
-   AI diagnosis, automated content surveillance, public social feeds,
    or features not listed in the product brief.
-   Kubernetes, Kafka, or multi-region deployment at launch.

## 2.3 Product rules that must remain invariant

1.  Customers are educational institutions only.
2.  Pricing is based on enrolled seat count from the roster, not monthly
    active users.
3.  Tier prices are configuration data, not constants embedded in
    application code.
4.  Invoice currency is INR and GST is displayed. Tax calculation and
    invoice wording require qualified review.
5.  A pilot becomes paid only after a signed agreement; usage alone must
    not silently convert a pilot.
6.  Teaching a confirmed session earns credits; learning spends credits.
7.  Both participants must confirm the session before credit release.
8.  Credits are non-monetary, non-transferable, and institution-scoped.
9.  Tenant-owned records carry an `institution_id`.
10. Adults cannot start direct private chats with minors; minors cannot
    receive direct private messages from adults.
11. Teacher-to-student sessions are group or school-supervised by
    default.
12. No video monitoring, recording, or video-content scanning.

## 2.4 Requirement conflicts and resolutions

  -----------------------------------------------------------------------
  Conflict or ambiguity   Recommended resolution  Owner
  ----------------------- ----------------------- -----------------------
  "Show a match where the A learner with          Product
  learner can pay with    insufficient credits    
  credits" versus         may still see a         
  "teaching earns         candidate, but the UI   
  credits"                must clearly label the  
                          exchange as unavailable 
                          until the learner earns 
                          credits or a permitted  
                          reverse exchange is     
                          agreed. Do not permit a 
                          negative balance.       

  "Reverse exchange is    Treat reverse exchange  Product
  possible" versus no     as a separate           
  credit transfer         reciprocal              
                          session/request, not a  
                          transfer of credits     
                          between people. The     
                          ledger still records    
                          only completed          
                          teaching/learning       
                          sessions.               

  Two-sided confirmation  Keep credits pending.   Product / Legal
  versus a participant    Provide a               
  who never confirms      dispute/report path and 
                          admin review; never     
                          auto-release credits    
                          merely because a        
                          timeout elapsed.        

  Same-institution hard   Support staff do not    Engineering
  filter versus platform  become members of a     
  support staff access    tenant. Their access is 
                          a separate, temporary,  
                          audited support grant.  

  Public SEO pages versus Index only public       Engineering
  institution-specific    marketing/resources     
  pages                   pages. Do not index     
                          member, institution     
                          admin, support, invite, 
                          or authenticated        
                          routes.                 

  Roster seat count       Count distinct eligible Product / Institution
  versus                  roster records          
  duplicate/inactive      according to the        
  accounts                institution's approved  
                          roster policy, not      
                          account count or        
                          activity. Define        
                          treatment of            
                          withdrawn/deactivated   
                          enrolments before       
                          billing.                

  Minor safeguarding      Matching can surface    Product / Legal
  versus adult            eligible learning       
  teacher/student         opportunities, but      
  matching                request, chat, and      
                          scheduling policy must  
                          enforce                 
                          group/supervised        
                          session requirements    
                          before acceptance.      
  -----------------------------------------------------------------------

# 3. Architecture

## 3.1 Logical architecture

``` mermaid
flowchart TB
    Browser[Member / Teacher / Institution Admin Browser]
    Public[Public SEO Pages]
    Web[Next.js Web App]
    API[NestJS REST API]
    Auth[Identity & Session Module]
    Policy[Authorization & Safeguarding Policy]
    Match[Matching Module]
    Credit[Session & Credit Ledger Module]
    Admin[Institution Admin Module]
    Support[Platform Support Module]
    PG[(PostgreSQL)]
    Redis[(Redis Cache)]
    Queue[Managed Job Queue]
    Worker[Background Worker]
    Store[(Object Storage)]
    IdP[Google / Microsoft / SAML-OIDC IdP]
    Mail[Email Provider]
    Calendar[Calendar Feed / External Calendar]

    Browser --> Public
    Browser --> Web
    Web --> API
    API --> Auth
    Auth <--> IdP
    API --> Policy
    API --> Match
    API --> Credit
    API --> Admin
    API --> Support
    API <--> PG
    API <--> Redis
    API --> Queue
    Queue --> Worker
    Worker <--> PG
    Worker <--> Redis
    Worker --> Mail
    Worker --> Store
    API --> Store
    API --> Calendar
```

## 3.2 Component responsibilities

  -----------------------------------------------------------------------
  Component               Responsibility          Must not own
  ----------------------- ----------------------- -----------------------
  Next.js web app         Public pages, member    Business-rule
                          UI, teacher UI,         enforcement
                          institution admin UI,   
                          support UI              

  NestJS API              Authentication          Browser rendering
                          callbacks,              
                          authorization,          
                          validation, business    
                          workflows, REST         
                          endpoints               

  Identity module         OIDC/SAML integration,  Tenant-specific
                          verified email, session business data
                          creation/revocation     

  Policy module           Tenant access, role     UI-only checks
                          permissions, age rules, 
                          block rules,            
                          supervised-session      
                          requirements            

  Institution module      Institution setup,      Platform support global
                          domains, roster, seats, access
                          agreement and           
                          configuration           

  Matching module         Candidate filtering,    Credit mutations
                          scoring, explanation,   
                          cache refresh           

  Request/session module  Request lifecycle,      Direct ledger writes
                          scheduling, attendance  outside credit service
                          confirmations           

  Credit module           Append-only ledger and  Monetary payments
                          balance invariants      

  Moderation module       Reports, blocks,        Video scanning or
                          moderation actions,     surveillance
                          evidence references     

  Billing module          Configured tiers, seat  Per-active-user billing
                          snapshots, invoices,    
                          payment state, grace    
                          period                  

  Support module          Institution operations  Unlogged impersonation
                          and temporary access    
                          grants                  

  Worker                  Roster jobs, match      Unbounded retries
                          precomputation,         
                          notifications, exports, 
                          invoice jobs, retention 
                          jobs                    

  PostgreSQL              Source of truth for     Cache-only derived
                          tenant and              state
                          transactional data      

  Redis                   Cache, rate limits, job Authoritative credit
                          coordination            balance

  Object store            Private evidence,       Public-by-default
                          roster source files if  storage
                          retained, exports,      
                          attachments             
  -----------------------------------------------------------------------

## 3.3 Monorepo structure

**DEFAULT --- adapt the Leaflet reference's monorepo organization, not
its product stack choices.**

``` text
skillswap-campus/
├── apps/
│   ├── web/                     # Next.js public, member and institution admin UI
│   ├── api/                     # NestJS REST API
│   └── worker/                  # Background job process
├── packages/
│   ├── database/                # Prisma schema, migrations, RLS SQL, seed scripts
│   ├── contracts/               # Shared API schemas and generated OpenAPI types
│   ├── auth/                    # Shared auth/session types and policy interfaces
│   ├── policy/                  # Role, tenant and safeguarding policy definitions
│   ├── matching/                # Pure scoring functions and matching types
│   ├── ui/                      # Shared accessible design system
│   ├── config/                  # Validated environment/configuration schemas
│   ├── eslint-config/
│   └── typescript-config/
├── infra/
│   ├── environments/
│   └── scripts/
├── docs/
│   ├── architecture/
│   ├── decisions/
│   └── runbooks/
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
```

Keep matching score calculation and credit invariants in pure/testable
domain services. The API and worker should call the same domain
functions.

## 3.4 Request lifecycle

1.  Browser sends a same-site HTTPS request with the session cookie.
2.  API session guard resolves the user and session from server-side
    session storage.
3.  Tenant guard resolves the active institution membership and sets
    transaction tenant context.
4.  Role authorization checks the endpoint permission.
5.  Safeguarding policy checks age, relationship, block state, and
    session type when relevant.
6.  DTO validation rejects unknown or malformed fields.
7.  Service executes a tenant-scoped transaction.
8.  API returns a documented response or RFC 7807 Problem Details error.
9.  Side effects such as email, calendar updates, and matching refreshes
    are queued using an outbox/job pattern.

## 3.5 Tenant isolation

**MUST:** Every tenant-owned table includes `institution_id NOT NULL`.

Use three layers:

-   API authorization verifies the active institution membership.
-   Every repository query includes `institution_id`.
-   PostgreSQL row-level security (RLS) provides a database safety net.

At the start of each database transaction, set a transaction-local
tenant variable, for example `app.institution_id`. RLS policies compare
row `institution_id` to that variable. Use transaction-local settings,
not connection-global state, so pooled connections cannot leak tenant
context.

Background jobs must carry an explicit institution ID and establish
tenant context before accessing tenant tables. Platform support jobs use
narrowly scoped privileged procedures and must not bypass RLS casually.

**Important implementation note:** Prisma does not automatically make
all queries tenant-safe. Centralize tenant-scoped repositories and add
integration tests that attempt cross-tenant reads, updates, deletes, and
nested relation access.

# 4. Route map

All authenticated pages must send `noindex` metadata and must not appear
in the public sitemap. Public marketing pages are server-rendered for
search engine optimization (SEO).

Legend: `Public` = no login required; `Auth` = signed-in session
required; `SSR/SEO` = server-rendered and indexable; `SSR/noindex` =
server-rendered or dynamically rendered but excluded from indexing;
`App` = authenticated application route.

## 4.1 Public marketing

  ---------------------------------------------------------------------------------------
  Route                 Role           Access         Render / SEO   Notes
  --------------------- -------------- -------------- -------------- --------------------
  `/`                   Public visitor Public         SSR/SEO        Product overview and
                                                                     institution CTA

  `/for-schools`        Public visitor Public         SSR/SEO        School use cases

  `/for-colleges`       Public visitor Public         SSR/SEO        College/university
                                                                     use cases

  `/pricing`            Public visitor Public         SSR/SEO        Configured tier
                                                                     descriptions; no
                                                                     invented prices

  `/safety`             Public visitor Public         SSR/SEO        Safeguarding policy
                                                                     summary

  `/privacy`            Public visitor Public         SSR/SEO        Public privacy
                                                                     notice

  `/terms`              Public visitor Public         SSR/SEO        Terms; lawyer review
                                                                     required

  `/contact`            Public visitor Public         SSR/SEO        Institution enquiry
                                                                     form

  `/resources`          Public visitor Public         SSR/SEO        Resource listing if
                                                                     maintained

  `/resources/[slug]`   Public visitor Public         SSR/SEO        Resource article;
                                                                     optional in first
                                                                     release

  `/blog`               Public visitor Public         SSR/SEO        Optional; do not
                                                                     launch empty

  `/blog/[slug]`        Public visitor Public         SSR/SEO        Optional
  ---------------------------------------------------------------------------------------

## 4.2 Institution onboarding

  -----------------------------------------------------------------------------------------------------------
  Route                                 Role             Access         Render / SEO   Notes
  ------------------------------------- ---------------- -------------- -------------- ----------------------
  `/institutions/apply`                 Institution      Public         SSR/noindex    Submit institution
                                        representative                                 setup request

  `/institutions/application/success`   Applicant        Public, opaque SSR/noindex    No sensitive
                                                         token                         application data in
                                                                                       URL

  `/setup/domain`                       Institution      Auth           App            Verify institution
                                        owner/admin                                    email domain

  `/setup/admin-invite/[token]`         Invited admin    Public,        SSR/noindex    Token expiry and
                                                         single-use                    one-time use
                                                         token                         

  `/setup/roster`                       Institution      Auth           App            CSV upload and preview
                                        admin                                          

  `/setup/sso`                          Institution      Auth           App            OIDC/SAML
                                        admin                                          configuration

  `/setup/agreement`                    Institution      Auth           App            Pilot agreement
                                        authorized                                     acceptance/signature
                                        signer                                         integration decision
                                                                                       pending

  `/setup/complete`                     Institution      Auth           App            Setup checklist
                                        admin                                          
  -----------------------------------------------------------------------------------------------------------

## 4.3 Authentication

  ------------------------------------------------------------------------------------------------
  Route                    Role             Access              Render / SEO   Notes
  ------------------------ ---------------- ------------------- -------------- -------------------
  `/login`                 All eligible     Public              SSR/noindex    Institution-aware
                           users                                               sign-in

  `/auth/callback`         Authenticating   Public, protocol    SSR/noindex    OIDC/SAML callback
                           user             state                              

  `/verify-email`          Email fallback   Public, one-time    SSR/noindex    Verify email
                           user             token                              

  `/verify-email/resend`   Email fallback   Public with rate    SSR/noindex    Resend verification
                           user             limit                              

  `/logout`                Signed-in user   Auth                noindex        Revoke current
                                                                               session

  `/sessions`              Signed-in user   Auth                App            View active
                                                                               sessions

  `/sessions/revoke-all`   Signed-in user   Auth +              App/API action Logout everywhere
                                            re-authentication                  
  ------------------------------------------------------------------------------------------------

## 4.4 Member and teacher app

  -------------------------------------------------------------------------------------------------
  Route                         Role              Access         Render / SEO   Notes
  ----------------------------- ----------------- -------------- -------------- -------------------
  `/app`                        Student,          Auth           App            Dashboard
                                teacher/faculty                                 

  `/app/profile/setup`          Student,          Auth           App            Initial profile
                                teacher/faculty                                 

  `/app/profile`                Student,          Auth           App            View/edit profile
                                teacher/faculty                                 

  `/app/skills`                 Student,          Auth           App            Teach/learn skills,
                                teacher/faculty                                 level, course,
                                                                                department

  `/app/discover`               Student,          Auth           App            Ranked match list
                                teacher/faculty                                 

  `/app/matches/[matchId]`      Student,          Auth           App            Match explanation
                                teacher/faculty                                 and profile-safe
                                                                                details

  `/app/requests`               Student,          Auth           App            Incoming/outgoing
                                teacher/faculty                                 requests

  `/app/requests/[requestId]`   Request           Auth           App            Request state and
                                participants                                    actions

  `/app/sessions`               Student,          Auth           App            Upcoming and past
                                teacher/faculty                                 sessions

  `/app/sessions/[sessionId]`   Session           Auth           App            Schedule,
                                participants                                    notes/resources,
                                                                                confirmation

  `/app/credits`                Student,          Auth           App            Balance and ledger
                                teacher/faculty                                 history

  `/app/reviews`                Student,          Auth           App            Reviews
                                teacher/faculty                                 received/given

  `/app/notifications`          Student,          Auth           App            Notification inbox
                                teacher/faculty                                 

  `/app/settings`               Student,          Auth           App            Preferences and
                                teacher/faculty                                 privacy controls

  `/app/blocked`                Student,          Auth           App            Manage blocked
                                teacher/faculty                                 members
  -------------------------------------------------------------------------------------------------

## 4.5 Institution admin console

  -------------------------------------------------------------------------------------------------
  Route                            Role              Access         Render / SEO   Notes
  -------------------------------- ----------------- -------------- -------------- ----------------
  `/admin`                         Institution admin Auth           App            Overview

  `/admin/roster`                  Institution admin Auth           App            Roster and seat
                                                                                   count

  `/admin/roster/imports`          Institution admin Auth           App            CSV import
                                                                                   history/errors

  `/admin/users`                   Institution admin Auth           App            Member
                                                                                   administration

  `/admin/users/[userId]`          Institution admin Auth           App            Tenant-scoped
                                                                                   member detail

  `/admin/skills`                  Institution admin Auth           App            Skills taxonomy

  `/admin/sessions`                Institution admin Auth           App            Session overview

  `/admin/reports`                 Institution       Auth           App            Reports and
                                   admin/moderator                                 moderation queue

  `/admin/reports/[reportId]`      Institution       Auth           App            Evidence and
                                   admin/moderator                                 actions

  `/admin/analytics`               Institution admin Auth           App            Aggregated
                                                                                   activity

  `/admin/reports/export`          Institution admin Auth           App/API        Downloadable
                                                                                   reports

  `/admin/billing`                 Institution       Auth           App            Tier, seat
                                   billing admin                                   snapshots,
                                                                                   payment status

  `/admin/invoices`                Institution       Auth           App            INR invoices and
                                   billing admin                                   GST display

  `/admin/audit`                   Institution admin Auth           App            Immutable audit
                                   with audit                                      events
                                   permission                                      

  `/admin/settings`                Institution       Auth           App            Institution
                                   owner/admin                                     settings

  `/admin/settings/safeguarding`   Institution       Auth           App            Safe-minimum
                                   safeguarding                                    policy settings
                                   admin                                           
  -------------------------------------------------------------------------------------------------

## 4.6 Platform support console

  ---------------------------------------------------------------------------------------------------------
  Route                                     Role               Access         Render / SEO   Notes
  ----------------------------------------- ------------------ -------------- -------------- --------------
  `/support`                                Platform support   Auth +         App            Support
                                                               platform role                 overview

  `/support/institutions`                   Platform support   Auth +         App            Institution
                                                               platform role                 management

  `/support/institutions/[institutionId]`   Platform support   Auth +         App            Institution
                                                               platform role                 status and
                                                                                             pilot tracking

  `/support/access-grants`                  Authorized support Auth +         App            Time-limited
                                            lead               elevated                      access grants
                                                               permission                    

  `/support/audit`                          Platform           Auth +         App            Support access
                                            security/support   elevated                      audit
                                            lead               permission                    
  ---------------------------------------------------------------------------------------------------------

Support access must show a persistent banner to the affected institution
context and must display who is accessing, why, and when access expires.
Grant creation, use, extension, and revocation are audited.

## 4.7 Utility routes

  ----------------------------------------------------------------------------------------------------------
  Route                        Role                   Access           Render / SEO   Notes
  ---------------------------- ---------------------- ---------------- -------------- ----------------------
  `/unsubscribe/[token]`       Notification recipient Public, signed   SSR/noindex    Unsubscribe only from
                                                      token                           permitted email
                                                                                      categories

  `/calendar/[token].ics`      Session participant    Public, signed   Non-indexed    Revocable feed token;
                                                      opaque token     file response  expose minimum event
                                                                                      details

  `/files/[fileId]/download`   Authorized file        Auth or signed   Non-indexed    Check tenant, role,
                               recipient              short-lived URL                 relationship, and
                                                                                      object access

  `/health/live`               Hosting/orchestrator   Public or        API            Process liveness only
                                                      network                         
                                                      restricted                      

  `/health/ready`              Hosting/orchestrator   Network          API            Database/cache/queue
                                                      restricted                      readiness without
                                                                                      secrets

  `/api/docs`                  Developer/admin        Non-production   noindex        OpenAPI documentation
                                                      or protected                    
  ----------------------------------------------------------------------------------------------------------

# 5. Matching algorithm

## 5.1 Goal

Rank eligible people who can teach a skill that the requesting member
wants to learn. Results should be useful, explainable, reasonably fair,
and constrained by availability, institution membership, safety,
pending-request load, and credit reachability.

The algorithm is a recommendation mechanism. It must not make
safeguarding or authorization decisions on behalf of the policy engine.

## 5.2 Inputs

For requesting member `u`:

-   `learnSkills`: skill ID, desired level, course and department
    context.
-   `teachSkills`: skill ID, teaching level, course and department
    context.
-   `availability`: recurring windows and dated exceptions, stored with
    timezone.
-   `recentActivity`: last active timestamp and recent matching/request
    activity.
-   `reputation`: completed-session reviews and moderation/reliability
    signals.
-   `pendingRequestCount`: current incoming pending requests.
-   `creditBalance`: available non-negative balance.

For candidate `v`, use the corresponding fields plus their current
visibility and account status.

## 5.3 Hard filters

A candidate is excluded if any condition fails:

1.  `u.institution_id == v.institution_id`.
2.  Both accounts are active and eligible for discovery.
3.  Neither person has blocked the other.
4.  Candidate `v` has a teach skill that matches one of `u`'s learn
    skills.
5.  Candidate is below the configured pending-request limit.
6.  No active request already exists for the same requester, candidate,
    and skill intent.
7.  Candidate is not hidden by a safeguarding restriction or institution
    policy.
8.  The candidate is not the requester.

A block is bidirectional for discovery and interaction: either side
blocking the other excludes the pair.

**DEFAULT:** Pending-request limit = 5 incoming requests per member.
Make it institution-configurable within a safe platform maximum. Recheck
the limit inside the request-creation transaction because cached
candidate results can become stale.

## 5.4 Skill match quality

Use an institution-managed skill taxonomy with explicit relationships.
Do not infer semantic similarity from arbitrary text in the first
release.

  ------------------------------------------------------------------------
  Match type                              Base value Definition
  --------------------- ---------------------------- ---------------------
  Exact                                         1.00 Same canonical skill
                                                     ID

  Related                                       0.75 Explicit parent/child
                                                     or approved
                                                     related-skill edge in
                                                     taxonomy

  Same course                                   0.45 No direct skill
                                                     relationship, but
                                                     both skills are
                                                     explicitly mapped to
                                                     the same course

  No match                                  Excluded No approved
                                                     relationship
  ------------------------------------------------------------------------

If more than one relationship applies, take the highest value. A
same-course match is weaker than an exact or related skill match and
should be labelled as such in the UI.

## 5.5 Level fit

Use a normalized level scale configured by the product, for example:

`BEGINNER = 1`, `FOUNDATION = 2`, `INTERMEDIATE = 3`, `ADVANCED = 4`,
`EXPERT = 5`.

The teacher must be at least one level above the learner's requested
current level. If the institution uses a different vocabulary, map it to
this ordered scale.

Default fit score:

-   Teacher at least two levels above learner: `1.00`.
-   Teacher exactly one level above learner: `0.90`.
-   Teacher level equals learner level: `0.40` only if product
    explicitly permits peer practice; otherwise exclude.
-   Teacher below learner: exclude.

**DEFAULT:** Enforce the stated one-level-above rule for teaching
matches. Same-level peer practice is not part of the initial matching
path.

## 5.6 Availability overlap

Calculate overlap between both members' availability windows in the next
seven days, using each member's stored timezone and converting to UTC
for comparison.

Normalize total overlapping minutes:

  Overlap in next 7 days     Score
  ------------------------ -------
  180 minutes or more         1.00
  90--179 minutes             0.75
  30--89 minutes              0.50
  1--29 minutes               0.20
  No overlap                  0.00

**DEFAULT:** No overlap is not a hard filter for discovery; show the
candidate with a clear "no availability overlap found this week" reason
only if the product wants users to propose another time. It receives
zero availability points. The request flow must require both people to
agree to a concrete time before session confirmation.

## 5.7 Course and department context

-   Same course: `1.00`.
-   Same department but different/no same course: `0.60`.
-   Different department: `0.00`.

Use the strongest applicable context score.

## 5.8 Reputation and minimum-sample smoothing

Do not rank a new member as a poor teacher simply because they have no
reviews.

Use a smoothed rating:

`smoothedRating = (n * observedMean + m * priorMean) / (n + m)`

Where:

-   `n` = number of eligible completed-session reviews.
-   `observedMean` = member's mean normalized review score in `[0, 1]`.
-   `priorMean` = neutral prior, default `0.70`.
-   `m` = prior strength, default `5`.

Then convert to a `[0,1]` reputation score. Members with fewer than
three reviews should display "New --- not enough reviews" rather than a
numeric public rating. Reputation must not use protected or sensitive
personal characteristics.

**DEFAULT:** Exclude reviews that were removed after a substantiated
moderation decision. Keep review eligibility and moderation reason
auditable.

## 5.9 Fairness / exposure term

The goal is to prevent a small set of already popular teachers from
receiving nearly all discovery exposure.

Use a bounded boost based on recent match impressions and recent
accepted requests:

-   `exposure` = normalized number of match impressions in the previous
    7 days.
-   `recentLoad` = normalized number of accepted/upcoming teaching
    requests.
-   `fairness = clamp(1 - 0.6 * exposure - 0.4 * recentLoad, 0, 1)`.

Apply a small baseline so fairness does not dominate relevance. Do not
use age, gender, caste, religion, disability, or other
sensitive/protected attributes as fairness features. The fairness term
is an exposure/load balancing mechanism, not demographic profiling.

**DEFAULT:** Use only aggregate counters with short retention and no
per-user browsing history beyond what is required to compute the
counter. Review fairness outcomes by institution and score band.

## 5.10 Final score and default weights

  Signal                            Weight
  ----------------------------- ----------
  Skill match quality                 0.30
  Level fit                           0.20
  Availability overlap                0.20
  Course/department context           0.10
  Smoothed reputation                 0.10
  Fairness / exposure balance         0.10
  **Total**                       **1.00**

`score = 100 * (0.30*skill + 0.20*level + 0.20*availability + 0.10*context + 0.10*reputation + 0.10*fairness)`

Weights are initial defaults, not proven optimal values. The team must
evaluate outcomes before tuning.

## 5.11 Time-credit reachability

Credit balance is not a substitute for authorization and must never
become negative.

For a proposed learning session with cost `C`:

-   If learner balance `B >= C`, label `Can book with current credits`.
-   If `0 < B < C`, label `Needs X more credits`.
-   If `B == 0`, label `Earn credits by teaching first`.
-   If a reciprocal exchange can be arranged, show
    `Reverse exchange possible` only when the other member has a learn
    skill the requester can teach and the members explicitly create a
    separate reciprocal request/session.
-   Never create a credit transfer or a negative-balance promise.
-   The final credit check occurs atomically when a session is confirmed
    for completion and the ledger transaction is applied.

**DEFAULT:** One confirmed teaching hour earns one credit and one
learning hour costs one credit. The credit unit and session duration
conversion are product configuration and must be visible before request
acceptance. No money value is assigned to a credit.

## 5.12 Human-readable match reasons

Return up to three grounded reason codes and render them as plain
language. Examples:

-   "Teaches the exact skill you want to learn."
-   "Their listed level is above your current level."
-   "You have 2 hours of overlapping availability this week."
-   "You are in the same course."
-   "New member --- this match helps broaden discovery."
-   "You can cover this session with your current credit balance."
-   "A reciprocal exchange may be possible if both of you want to teach
    and learn from each other."

Never generate a reason that is not supported by the fields used in the
score.

## 5.13 Pseudocode

``` text
function buildMatches(requester, now):
    assert requester.active
    candidates = findSameInstitutionMembers(requester.institutionId)

    results = []

    for candidate in candidates:
        if candidate.id == requester.id: continue
        if not candidate.active: continue
        if blockedEitherWay(requester.id, candidate.id): continue
        if candidate.pendingIncomingCount >= institution.pendingLimit: continue
        if hasActiveRequest(requester.id, candidate.id): continue
        if safeguardingPolicy.excludesDiscovery(requester, candidate): continue

        skillPair = bestApprovedSkillRelationship(
            requester.learnSkills,
            candidate.teachSkills,
            institution.skillTaxonomy
        )
        if skillPair is NONE: continue

        level = levelFit(skillPair.requestedLevel, skillPair.teacherLevel)
        if level.isIneligible: continue

        availability = overlapScore(
            requester.availability,
            candidate.availability,
            from=now,
            to=now + 7 days
        )

        context = courseDepartmentScore(requester, candidate, skillPair)
        reputation = smoothedReputation(candidate.reviews, priorMean=0.70, priorStrength=5)
        fairness = exposureFairness(candidate, lookback=7 days)

        score = 100 * (
            0.30 * skillPair.quality +
            0.20 * level.score +
            0.20 * availability.score +
            0.10 * context +
            0.10 * reputation +
            0.10 * fairness
        )

        creditState = calculateCreditReachability(requester.creditBalance, configuredCost)
        reasons = explain(scoreComponents, skillPair, availability, context, creditState)

        results.append({
            candidateId: candidate.id,
            skillId: skillPair.skillId,
            score: score,
            reasons: reasons,
            creditState: creditState
        })

    return sort(results, score DESC, stableCandidateId ASC)
```

The request-creation endpoint MUST repeat all hard filters and
current-state checks in a database transaction. A cached match is not
permission to create a request.

## 5.14 Precomputation and scale

**DEFAULT:** Precompute each member's top 50 eligible candidates
whenever their skills, level, availability, department/course, block
state, or account eligibility changes. Also refresh candidates when
relevant members change. A periodic reconciliation job catches missed
invalidations.

Store:

-   `institution_id`
-   `requester_user_id`
-   `candidate_user_id`
-   `skill_id`
-   `score`
-   `score_components` (non-sensitive numeric fields)
-   `reason_codes`
-   `credit_reachability_snapshot`
-   `computed_at`
-   `expires_at`
-   `algorithm_version`

Use a cursor over `(score DESC, candidate_user_id ASC)` with an opaque
signed cursor. Revalidate hard filters and current credit state before
returning or creating a request.

  -----------------------------------------------------------------------
  Tenant size             Approach                Expected query shape
  ----------------------- ----------------------- -----------------------
  5,000 members           Indexed tenant-scoped   Candidate lookup is
                          candidate selection;    bounded by institution
                          background top-50       and skill indexes. A
                          materialization; cache  live fallback may
                          first pages             inspect a relevant
                                                  skill subset, not scan
                                                  all tenants.

  50,000 members          Same approach;          Avoid full all-member
                          partition candidate     recomputation on each
                          work by institution and profile edit. Recompute
                          skill; batch refresh    affected
                          jobs; cache popular     requester/candidate
                          taxonomy lookups        neighborhoods and use
                                                  cursor pagination.
  -----------------------------------------------------------------------

These are architecture expectations, not measured latency claims.
Benchmark with representative synthetic data before launch. The
200,000-seat total is spread across up to 50 institutions; each
institution remains the matching boundary.

For a live fallback, use indexes on `(institution_id, status)`, skill
join tables `(institution_id, skill_id, user_id)`, availability windows,
and pending request state. Do not run an unbounded cross-tenant query.

## 5.15 Match evaluation and tuning

Measure:

-   Request-send rate by score band.
-   Request-accept rate by score band.
-   Session-scheduled rate by score band.
-   Session-completion rate by score band.
-   Two-sided confirmation rate.
-   Median time from discovery to accepted request.
-   Candidate exposure concentration (share of impressions/requests
    received by the most-exposed members).
-   New-member time to first accepted request.

Compare score bands, for example 0--49, 50--64, 65--79, and 80--100. Do
not declare success based on click-through rate alone.

Tune weights by versioned offline replay and controlled
institution-approved experiments. Use only operational fields needed for
matching and aggregate outcomes. Do not use message content, sensitive
traits, or unrelated browsing data. Keep the algorithm version and
evaluation window with each precomputed result.

# 6. Data model

## 6.1 Database conventions

-   PostgreSQL is the source of truth.
-   UUID primary keys by default.
-   All timestamps stored as `timestamptz` in UTC.
-   Store the member's IANA timezone separately for display and
    availability interpretation.
-   All tenant-owned tables have `institution_id NOT NULL`.
-   Use soft deletion only where restoration/audit is required;
    otherwise follow retention and deletion workflows.
-   Use database constraints for invariants, not only application
    checks.
-   Use migrations for all schema changes.
-   Sensitive evidence and exports live in private object storage;
    database stores metadata and object key.
-   RLS is enabled for tenant-owned tables.

## 6.2 Core entities and relationships

``` mermaid
erDiagram
    Institution ||--o{ InstitutionDomain : verifies
    Institution ||--o{ RosterRecord : enrolls
    Institution ||--o{ Membership : grants
    User ||--o{ Membership : has
    Institution ||--o{ Course : defines
    Institution ||--o{ Department : defines
    Institution ||--o{ Skill : defines
    Skill ||--o{ SkillRelation : relates
    User ||--o{ UserSkill : lists
    Skill ||--o{ UserSkill : classifies
    User ||--o{ AvailabilityWindow : sets
    User ||--o{ MatchCandidate : receives
    User ||--o{ SkillRequest : sends
    SkillRequest ||--o| Session : creates
    Session ||--o{ SessionConfirmation : requires
    Session ||--o{ CreditLedgerEntry : produces
    User ||--o{ CreditLedgerEntry : owns
    Session ||--o{ Review : receives
    User ||--o{ Block : blocks
    User ||--o{ Report : files
    Institution ||--o{ Report : scopes
    Institution ||--o{ AuditLog : records
    Institution ||--o{ Invoice : bills
```

## 6.3 Table specification

The following is the logical schema. Exact Prisma syntax and enum naming
are implementation details. Unless stated otherwise, tenant-owned tables
include `institution_id`, `created_at`, and `updated_at`.

### Institution and identity

  -------------------------------------------------------------------------------------------------------------------------------------------------------
  Table                   Important columns               Keys /             Indexes and constraints                             Retention
                                                          relationships                                                          
  ----------------------- ------------------------------- ------------------ --------------------------------------------------- ------------------------
  `institutions`          `id`, `name`, `slug`, `status`, PK `id`            Unique `slug`; status index                         Contract + required
                          `timezone`, `country_code`,                                                                            legal/accounting period;
                          `created_at`                                                                                           review

  `institution_domains`   `id`, `institution_id`,         FK institution     Unique `(institution_id, domain)`; unique verified  While configured + audit
                          `domain`, `verified_at`,                           domain policy                                       retention
                          `verification_method`, `status`                                                                        

  `users`                 `id`, `email_normalized`,       PK `id`            Unique normalized email where policy allows; status Account lifecycle;
                          `display_name`, `date_of_birth`                    index                                               deletion/anonymization
                          or age-band policy field,                                                                              subject to legal review
                          `account_status`,                                                                                      
                          `last_active_at`                                                                                       

  `memberships`           `id`, `institution_id`,         FK                 Unique `(institution_id, user_id)`;                 Membership + audit
                          `user_id`, `role`, `status`,    institution/user   `(institution_id, role, status)`                    period
                          `joined_at`                                                                                            

  `identity_links`        `id`, `user_id`, `provider`,    FK user            Unique `(provider, provider_subject)`               While linked + security
                          `provider_subject`,                                                                                    retention
                          `institution_id` nullable only                                                                         
                          for platform identity                                                                                  

  `sessions_auth`         `id`, `user_id`,                FK user/membership Index `(user_id, revoked_at)`; expiry index         Until
                          `institution_id`,                                                                                      expiry/revocation +
                          `session_hash`, `created_at`,                                                                          short security window
                          `expires_at`, `revoked_at`,                                                                            
                          `last_seen_at`, `device_label`                                                                         

  `consent_records`       `id`, `institution_id`,         FK                 `(institution_id, user_id, purpose, captured_at)`   Retain evidence as
                          `user_id`, `purpose`,           institution/user                                                       legally required; lawyer
                          `notice_version`, `status`,                                                                            review
                          `captured_at`, `withdrawn_at`,                                                                         
                          `guardian_reference_id`                                                                                

  `guardian_records`      `id`, `institution_id`,         FK                 `(institution_id, user_id)`                         Minimum required; lawyer
                          `user_id`,                      institution/user                                                       review
                          `guardian_contact_reference`,                                                                          
                          `verification_status`,                                                                                 
                          `verified_at`, `method`                                                                                

  `roster_records`        `id`, `institution_id`,         FK institution;    Unique `(institution_id, external_roster_id)`;      Per institution
                          `external_roster_id`,           optional linked    `(institution_id, enrolment_status)`; email lookup  retention policy;
                          `email_normalized`,             `user_id`                                                              historical seat
                          `full_name`, `member_type`,                                                                            snapshots may be
                          `course_id`, `department_id`,                                                                          required for billing
                          `enrolment_status`,                                                                                    
                          `effective_from`,                                                                                      
                          `effective_to`,                                                                                        
                          `last_synced_at`                                                                                       

  `admin_invites`         `id`, `institution_id`,         FK institution     Unique token hash; expiry index                     Delete token after
                          `email_normalized`, `role`,                                                                            expiry/acceptance;
                          `token_hash`, `expires_at`,                                                                            retain invite audit
                          `accepted_at`, `created_by`                                                                            event
  -------------------------------------------------------------------------------------------------------------------------------------------------------

### Institution academic structure and skills

  ----------------------------------------------------------------------------------------------------------------------------------------
  Table               Important columns    Keys / relationships           Indexes and constraints                           Retention
  ------------------- -------------------- ------------------------------ ------------------------------------------------- --------------
  `courses`           `id`,                FK institution                 Unique `(institution_id, external_id)` where      While
                      `institution_id`,                                   external ID exists                                referenced;
                      `external_id`,                                                                                        archive
                      `name`, `status`                                                                                      

  `departments`       `id`,                FK institution                 Unique `(institution_id, external_id)`            While
                      `institution_id`,                                                                                     referenced;
                      `external_id`,                                                                                        archive
                      `name`, `status`                                                                                      

  `skills`            `id`,                FK institution                 Unique `(institution_id, canonical_key)`; name    While
                      `institution_id`,                                   search index                                      referenced;
                      `canonical_key`,                                                                                      archive
                      `name`,                                                                                               
                      `description`,                                                                                        
                      `status`                                                                                              

  `skill_relations`   `id`,                FKs skills                     Unique                                            Retain while
                      `institution_id`,                                   `(institution_id, from_skill_id, to_skill_id)`;   taxonomy
                      `from_skill_id`,                                    no self relation                                  history
                      `to_skill_id`,                                                                                        matters
                      `relation_type`,                                                                                      
                      `approved_by`                                                                                         

  `user_skills`       `id`,                FKs                            `(institution_id, intent, skill_id, level)`;      Until removed;
                      `institution_id`,    user/skill/course/department   unique user/skill/intent/context                  retain minimal
                      `user_id`,                                                                                            audit of
                      `skill_id`, `intent`                                                                                  changes
                      (`TEACH`/`LEARN`),                                                                                    
                      `level`,                                                                                              
                      `course_id`,                                                                                          
                      `department_id`,                                                                                      
                      `visibility`                                                                                          
  ----------------------------------------------------------------------------------------------------------------------------------------

### Discovery, requests, sessions, and credits

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Table                       Important columns              Keys / relationships   Indexes and constraints                                                Retention
  --------------------------- ------------------------------ ---------------------- ---------------------------------------------------------------------- ----------------
  `availability_windows`      `id`, `institution_id`,        FK user                `(institution_id, user_id, weekday)`; validate start \< end            Current +
                              `user_id`, `weekday`,                                                                                                        limited history
                              `start_minute`, `end_minute`,                                                                                                
                              `timezone`, `valid_from`,                                                                                                    
                              `valid_until`                                                                                                                

  `availability_exceptions`   `id`, `institution_id`,        FK user                `(institution_id, user_id, starts_at)`                                 Expire old
                              `user_id`, `starts_at`,                                                                                                      exceptions after
                              `ends_at`, `availability_type`                                                                                               defined period

  `match_candidates`          `id`, `institution_id`,        FKs users/skill        Unique requester/candidate/skill/version;                              Short-lived
                              `requester_user_id`,                                  `(institution_id, requester_user_id, score DESC, candidate_user_id)`   cache; default
                              `candidate_user_id`,                                                                                                         14 days
                              `skill_id`, `score`,                                                                                                         
                              `score_components`,                                                                                                          
                              `reason_codes`,                                                                                                              
                              `credit_state`,                                                                                                              
                              `algorithm_version`,                                                                                                         
                              `computed_at`, `expires_at`                                                                                                  

  `skill_requests`            `id`, `institution_id`,        FKs users/skill        `(institution_id, candidate_user_id, status)`;                         Retain according
                              `requester_user_id`,                                  `(institution_id, requester_user_id, status)`; active-pair uniqueness  to dispute/audit
                              `candidate_user_id`,                                  enforced transactionally                                               policy
                              `skill_id`, `message`,                                                                                                       
                              `status`,                                                                                                                    
                              `proposed_duration_minutes`,                                                                                                 
                              `credit_cost_snapshot`,                                                                                                      
                              `expires_at`, `accepted_at`                                                                                                  

  `sessions`                  `id`, `institution_id`,        FK request/users       `(institution_id, starts_at, status)`; participant indexes; unique     Retain
                              `request_id`,                                         request if one session per request                                     transaction
                              `teacher_user_id`,                                                                                                           evidence per
                              `learner_user_id`,                                                                                                           policy
                              `session_type`, `starts_at`,                                                                                                 
                              `ends_at`, `timezone`,                                                                                                       
                              `status`, `credit_amount`,                                                                                                   
                              `completed_at`, `cancelled_at`                                                                                               

  `session_confirmations`     `id`, `institution_id`,        FK session/user        Unique `(session_id, user_id)`; `(institution_id, session_id)`         Retain as
                              `session_id`, `user_id`,                                                                                                     credit/dispute
                              `confirmation`,                                                                                                              evidence
                              `confirmed_at`, `note`                                                                                                       

  `credit_accounts`           `id`, `institution_id`,        FK user                Unique `(institution_id, user_id)`; balance \>= 0                      Account
                              `user_id`, `cached_balance`,                                                                                                 lifetime;
                              `version`                                                                                                                    derived from
                                                                                                                                                           ledger

  `credit_ledger_entries`     `id`, `institution_id`,        FK                     Unique idempotency key; `(institution_id, user_id, created_at)`;       Financial-like
                              `credit_account_id`,           account/user/session   `session_id` required for earned/spent entries                         transaction
                              `user_id`, `session_id`,                                                                                                     record; legal
                              `entry_type`, `amount`,                                                                                                      retention review
                              `idempotency_key`,                                                                                                           
                              `created_at`,                                                                                                                
                              `reversal_of_entry_id`                                                                                                       

  `reviews`                   `id`, `institution_id`,        FK session/users       Unique `(session_id, reviewer_user_id)`;                               Retain or
                              `session_id`,                                         `(institution_id, reviewee_user_id, created_at)`                       anonymize under
                              `reviewer_user_id`,                                                                                                          approved policy
                              `reviewee_user_id`, `rating`,                                                                                                
                              `comment`, `visibility`,                                                                                                     
                              `moderation_status`                                                                                                          
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------

### Safety, moderation, notification, billing, and audit

  -------------------------------------------------------------------------------------------------------------------------------------------------------------
  Table                         Important columns            Keys / relationships   Indexes and constraints                                 Retention
  ----------------------------- ---------------------------- ---------------------- ------------------------------------------------------- -------------------
  `blocks`                      `id`, `institution_id`,      FKs users              Unique                                                  While block active;
                                `blocker_user_id`,                                  `(institution_id, blocker_user_id, blocked_user_id)`;   minimal audit after
                                `blocked_user_id`,                                  no self-block                                           removal
                                `created_at`                                                                                                

  `reports`                     `id`, `institution_id`,      FKs users/session      `(institution_id, status, created_at DESC)`             Default
                                `reporter_user_id`,                                                                                         evidence/report
                                `reported_user_id`,                                                                                         retention 12 months
                                `session_id`, `category`,                                                                                   after closure;
                                `description`, `status`,                                                                                    REVIEW
                                `assigned_to`, `resolved_at`                                                                                

  `evidence_objects`            `id`, `institution_id`,      FK report              `(institution_id, report_id)`                           Default 90 days
                                `report_id`, `object_key`,                                                                                  after closure
                                `content_type`,                                                                                             unless hold; REVIEW
                                `size_bytes`, `checksum`,                                                                                   
                                `uploaded_by`, `expires_at`,                                                                                
                                `deleted_at`                                                                                                

  `moderation_actions`          `id`, `institution_id`,      FK report              `(institution_id, report_id, created_at)`               Retain with audit
                                `report_id`,                                                                                                schedule
                                `actor_user_id`, `action`,                                                                                  
                                `reason`, `created_at`                                                                                      

  `notifications`               `id`, `institution_id`,      FK user                `(institution_id, user_id, read_at, created_at DESC)`   Default 12 months;
                                `user_id`, `type`,                                                                                          REVIEW
                                `payload`, `read_at`,                                                                                       
                                `created_at`,                                                                                               
                                `delivery_status`                                                                                           

  `notification_preferences`    `id`, `institution_id`,      FK user                Unique `(institution_id, user_id, category, channel)`   While account
                                `user_id`, `category`,                                                                                      active
                                `channel`, `enabled`                                                                                        

  `file_objects`                `id`, `institution_id`,      FK user                `(institution_id, owner_user_id)`; expiry index         Purpose-specific;
                                `owner_user_id`,                                                                                            expire by policy
                                `object_key`, `purpose`,                                                                                    
                                `access_scope`, `expires_at`                                                                                

  `billing_tiers`               `id`, `code`, `name`,        Platform               Unique code/version                                     Retain historical
                                `min_seats`, `max_seats`,    configuration; not                                                             versions
                                `price_inr`,                 tenant table                                                                   
                                `billing_period`,                                                                                           
                                `gst_configuration`,                                                                                        
                                `active_from`,                                                                                              
                                `active_until`                                                                                              

  `seat_snapshots`              `id`, `institution_id`,      FK institution/tier    `(institution_id, captured_at DESC)`                    Retain for
                                `roster_count`,                                                                                             invoice/dispute
                                `eligible_count`, `tier_id`,                                                                                period; REVIEW
                                `captured_at`,                                                                                              
                                `source_import_id`                                                                                          

  `institution_subscriptions`   `id`, `institution_id`,      FK institution/tier    Unique active subscription policy                       Contract + billing
                                `tier_id`, `status`,                                                                                        retention; REVIEW
                                `pilot_started_at`,                                                                                         
                                `pilot_ends_at`,                                                                                            
                                `agreement_id`,                                                                                             
                                `grace_ends_at`                                                                                             

  `invoices`                    `id`, `institution_id`,      FK                     Unique invoice number;                                  Statutory
                                `invoice_number`, `tier_id`, institution/snapshot   `(institution_id, issued_at DESC)`                      accounting
                                `seat_snapshot_id`,                                                                                         retention;
                                `subtotal_inr`,                                                                                             lawyer/accountant
                                `gst_amount_inr`,                                                                                           review
                                `total_inr`, `currency`,                                                                                    
                                `status`, `issued_at`,                                                                                      
                                `due_at`, `paid_at`                                                                                         

  `audit_logs`                  `id`, `institution_id`       Tenant FK where        `(institution_id, created_at DESC)`;                    Default 2 years;
                                nullable only for            applicable             `(actor_id, created_at DESC)`                           REVIEW
                                platform-wide actions,                                                                                      
                                `actor_type`, `actor_id`,                                                                                   
                                `action`, `target_type`,                                                                                    
                                `target_id`, `reason`,                                                                                      
                                `request_id`,                                                                                               
                                `ip_hash_or_minimized_ip`,                                                                                  
                                `metadata`, `created_at`                                                                                    

  `support_access_grants`       `id`, `institution_id`,      FK institution;        `(institution_id, expires_at)`                          Retain grant and
                                `support_actor_id`,          platform actor                                                                 access audit per
                                `reason`, `approved_by`,                                                                                    security policy
                                `starts_at`, `expires_at`,                                                                                  
                                `revoked_at`                                                                                                

  `roster_imports`              `id`, `institution_id`,      FK institution         `(institution_id, created_at DESC)`                     Delete source file
                                `uploaded_by`,                                                                                              after processing
                                `file_object_id`, `status`,                                                                                 window; retain
                                `row_count`, `error_count`,                                                                                 summary
                                `started_at`, `completed_at`                                                                                
  -------------------------------------------------------------------------------------------------------------------------------------------------------------

Retention durations above are **engineering defaults for review**, not
legal conclusions. Institution contracts, statutory requirements,
safeguarding needs, and deletion rights may require different schedules.
See Section 9.

## 6.4 Credit ledger invariants

**DECIDED:** Credits are non-monetary, institution-scoped, cannot be
bought/sold/transferred between institutions, and are released only
after both session participants confirm.

Rules:

1.  `credit_ledger_entries` is append-only. Application roles cannot
    update or delete entries.
2.  Every earned/spent entry references exactly one `session_id`.
3.  No ledger entry may represent a transfer to another user.
4.  A session creates at most one learner debit and one teacher credit
    for the same completion event.
5.  The ledger is authoritative. `credit_accounts.cached_balance` is a
    transactionally maintained projection, not the only source of truth.
6.  Balance must never be negative.
7.  A correction uses a compensating reversal entry referencing the
    original entry; do not edit history.
8.  Credit release is one database transaction after both confirmations
    are present.
9.  Use an idempotency key such as `session:{sessionId}:release:v1`.
10. Lock the two affected credit account rows in stable user-ID order to
    prevent deadlocks.

Example release transaction:

``` text
BEGIN;

SELECT session FOR UPDATE;
ASSERT session.status = 'AWAITING_CONFIRMATION';

ASSERT both required session_confirmations are CONFIRMED;
ASSERT no ledger release exists for this session;

SELECT learner and teacher credit_accounts
  FOR UPDATE
  ORDER BY user_id;

ASSERT learner.cached_balance >= session.credit_amount;

INSERT learner ledger entry (amount = -credit_amount, session_id = session.id);
INSERT teacher ledger entry (amount = +credit_amount, session_id = session.id);

UPDATE both cached balances;
UPDATE session SET status = 'COMPLETED', completed_at = now();

INSERT audit/outbox event;

COMMIT;
```

If the learner cannot cover the debit, do not release the teacher
credit. The session should not have been allowed to proceed as a
credit-funded session without a valid reservation/hold policy. Decide
whether credits are reserved at booking or checked only at completion.
**DEFAULT:** reserve the learner's credits when the session is
scheduled, then consume on dual confirmation; release the reservation on
valid cancellation. This requires a reservation model or a separate
`HELD` ledger/accounting state and must be implemented before accepting
bookings. Never let concurrent bookings spend the same balance.

## 6.5 Session states and transitions

  ----------------------------------------------------------------------------------
  State                     Meaning                 Allowed next states
  ------------------------- ----------------------- --------------------------------
  `REQUESTED`               Learner sent request    `ACCEPTED`, `DECLINED`,
                                                    `CANCELLED`, `EXPIRED`

  `ACCEPTED`                Teacher accepted        `SCHEDULED`, `CANCELLED`
                            request                 

  `SCHEDULED`               Both agreed on time and `IN_PROGRESS`, `CANCELLED`,
                            required supervision    `NO_SHOW_REVIEW`
                            mode                    

  `IN_PROGRESS`             Session time has begun  `AWAITING_CONFIRMATION`,
                            / session underway      `NO_SHOW_REVIEW`

  `AWAITING_CONFIRMATION`   Session ended;          `COMPLETED`, `DISPUTED`
                            confirmations pending   

  `COMPLETED`               Both confirmed and      Terminal
                            credit release          
                            committed               

  `CANCELLED`               Valid cancellation      Terminal

  `DECLINED`                Request declined        Terminal

  `EXPIRED`                 Request expired before  Terminal
                            acceptance              

  `DISPUTED`                One side disputes or    `COMPLETED` only after approved
                            does not confirm under  resolution, or
                            policy                  `CANCELLED`/`CLOSED_NO_CREDIT`

  `NO_SHOW_REVIEW`          Attendance disagreement `COMPLETED` only after review,
                            or no-show              or `CLOSED_NO_CREDIT`

  `CLOSED_NO_CREDIT`        Closed without credit   Terminal
                            release                 
  ----------------------------------------------------------------------------------

**MUST:** Only the credit service can transition `AWAITING_CONFIRMATION`
to `COMPLETED`, and only inside the same transaction that writes both
ledger entries. A timeout alone cannot release credits.

## 6.6 Roster and seat-count rules

Roster records are separate from user accounts.

-   A roster record represents an enrolled seat, whether or not the
    person has activated an account.
-   Multiple accounts must not inflate seat count for one roster
    identity.
-   Duplicate CSV rows are rejected or merged according to a
    deterministic institution-approved identity key.
-   The seat count is computed from eligible roster records at a defined
    snapshot time.
-   Deactivated/withdrawn records follow an institution-approved
    effective-date policy.
-   Seat snapshots are immutable and linked to billing calculations.
-   A CSV re-import must be idempotent using institution ID plus
    external roster ID when available.
-   Never delete a roster record just because its user account is
    deleted; preserve the minimum billing/audit evidence required by the
    approved retention policy.

# 7. Core flows

## 7.1 Institution onboarding to first live member

1.  Institution representative submits `/institutions/apply`.
2.  Platform operations reviews the institution request and creates an
    institution in `PENDING_VERIFICATION`.
3.  Institution domain ownership is verified using a DNS TXT token or
    another approved method.
4.  Platform operator invites the institution's first administrator with
    a single-use, expiring token.
5.  Administrator accepts the invite and configures institution name,
    timezone, and initial settings.
6.  Administrator uploads a CSV roster and maps columns to required
    roster fields.
7.  System previews row counts, duplicates, missing identifiers, and
    invalid values before import.
8.  Administrator confirms import; worker processes rows idempotently
    and records errors.
9.  Seat snapshot is created from eligible roster records.
10. Administrator configures SSO, or enables verified-email fallback
    according to institution policy.
11. Authorized institution representative accepts the pilot agreement.
12. Institution status becomes `PILOT_ACTIVE`.
13. A roster member signs in, is matched to a roster record, accepts
    required notices/consents, and completes their profile.
14. Institution admin sees the first active member and onboarding
    completion state.

## 7.2 Roster sync and seat-count change to billing tier change

1.  Institution admin uploads a new CSV or triggers a roster sync.
2.  System validates schema and maps external IDs.
3.  Worker calculates creates, updates, unchanged rows, and
    deactivations.
4.  Admin reviews the import summary and confirms changes.
5.  Worker applies the roster delta in a transaction or bounded batches
    with an import ID.
6.  System calculates eligible enrolled seats according to the
    institution's policy.
7.  A new immutable seat snapshot is recorded.
8.  Billing service resolves the configured tier for that seat count.
9.  If the tier changes, the system creates a proposed tier change and
    effective date; it does not silently alter a signed commercial
    agreement.
10. Institution billing admin reviews the change and any
    proration/renewal terms.
11. Authorized agreement change is recorded.
12. Invoice is generated using the applicable INR tier configuration and
    GST presentation.
13. Audit event records the roster import, seat snapshot, tier decision,
    and approval.

## 7.3 Discovery to credit release

1.  Member completes teach/learn profile and availability.
2.  API validates skill IDs, levels, course/department references, and
    visibility.
3.  Worker invalidates and recomputes the member's candidate list.
4.  Member opens discovery; API serves cached top results or a bounded
    live fallback.
5.  Each result includes score, reason codes, availability summary, and
    credit reachability.
6.  Member opens a match and sends a request.
7.  API rechecks tenant, block state, pending limit, duplicate active
    request, candidate eligibility, and safeguarding rules.
8.  Candidate receives a notification and sees the incoming request.
9.  Candidate accepts or declines. Acceptance does not itself create a
    scheduled session.
10. Participants agree on date/time, duration, location/meeting method,
    and any group/supervision requirements.
11. System verifies the session mode satisfies institution safeguarding
    policy.
12. System reserves the required learner credits atomically, if the
    reservation model is enabled.
13. Session transitions to `SCHEDULED`; calendar feed and notifications
    are made available.
14. After the session, each participant independently confirms
    completion.
15. First confirmation leaves the session in `AWAITING_CONFIRMATION`; no
    credits are released.
16. Second confirmation triggers one atomic credit transaction.
17. Learner debit and teacher credit are appended to the ledger;
    balances update; session becomes `COMPLETED`.
18. Both participants can submit reviews. Reviews are tied to the
    completed session.

## 7.4 Report to moderation to action to audit log to notification

1.  Member submits a report against a member, session, review, or other
    supported object.
2.  API validates that the reporter can access the referenced object and
    that the report belongs to the same institution.
3.  Evidence upload uses a short-lived signed upload URL and private
    object storage.
4.  Report enters `OPEN` moderation queue; reporter receives
    confirmation.
5.  Authorized moderator reviews the report and evidence.
6.  Moderator chooses an allowed action: dismiss, warn, restrict,
    suspend, or escalate, subject to institution policy and available
    product scope.
7.  Moderator records a reason; action and actor are written to audit
    log.
8.  Any block or restriction is enforced immediately by the policy
    service.
9.  Affected user receives a policy-appropriate notification without
    disclosing reporter identity unless required by approved process.
10. Evidence follows its retention schedule; deletion or legal hold is
    audited.

## 7.5 Failed payment to grace period to read-only mode

1.  Billing provider or finance administrator records a failed/overdue
    payment state.
2.  Billing service records failure reason and timestamp; no payment
    credentials are stored by SkillSwap.
3.  Institution billing admin is notified.
4.  Subscription enters `PAYMENT_PAST_DUE`.
5.  Grace period begins using the configured contract setting.
6.  During grace period, existing sessions and member safety functions
    remain available; new activity policy must be explicitly approved.
7.  If payment is resolved, subscription returns to `ACTIVE`.
8.  If grace period expires, institution enters `READ_ONLY`.
9.  In read-only mode, members may access permitted historical records
    and export options; creating new requests/sessions is disabled.
10. Admins retain access to invoices, payment instructions, roster, and
    support contact.
11. Institution data is not deleted automatically because of failed
    payment.
12. Every billing state transition is audited.

**DEFAULT:** Do not disable reporting, blocking, safeguarding, data
export, or access to already scheduled session safety information during
read-only mode.

## 7.6 Pilot to paid conversion

1.  Institution operates under a time-limited pilot agreement.
2.  Admin console displays pilot start/end dates and seat snapshot.
3.  Platform and institution review usage and operational outcomes.
4.  Platform issues a paid-tier proposal based on enrolled seat count
    and configured pricing.
5.  Institution reviews tier, price, GST presentation, renewal, and
    applicable terms.
6.  Authorized representative signs the paid agreement.
7.  Billing admin records agreement ID and effective date.
8.  Subscription transitions from `PILOT_ACTIVE` to `ACTIVE_PAID`.
9.  Invoice is issued according to the signed terms.
10. No paid conversion occurs solely because the pilot date expires;
    follow the signed pilot agreement and approved access policy.

# 8. API outline

## 8.1 API conventions

-   Base path: `/api/v1`.
-   JSON request/response bodies.
-   Cookie-based session authentication; no access tokens in local
    storage.
-   CSRF protection for state-changing cookie-authenticated requests.
-   All tenant endpoints derive `institution_id` from the authenticated
    membership, not a client-supplied body field.
-   Admin endpoints verify granular permissions.
-   Pagination uses opaque cursor tokens.
-   Mutating operations accept an `Idempotency-Key` where retries could
    duplicate effects.
-   Return RFC 7807 Problem Details (`application/problem+json`) for
    errors.
-   Use consistent status codes: `400` invalid input, `401`
    unauthenticated, `403` unauthorized/policy denied, `404` missing or
    intentionally concealed resource, `409` state conflict, `422` valid
    syntax but invalid domain state, `429` rate limited, `500`
    unexpected error.
-   Never expose stack traces, secrets, internal object keys, or
    cross-tenant existence information.

## 8.2 Authentication and identity

  -------------------------------------------------------------------------------------
  Method + endpoint                     Allowed role            Purpose
  ------------------------------------- ----------------------- -----------------------
  `POST /auth/email/start`              Public, rate-limited    Start verified-email
                                                                flow

  `POST /auth/email/verify`             Public, one-time token  Verify email and create
                                                                session

  `GET /auth/providers`                 Public                  List
                                                                institution-enabled
                                                                identity providers

  `GET /auth/oidc/:provider/start`      Public                  Start OIDC flow

  `GET /auth/oidc/:provider/callback`   Public protocol         Complete OIDC flow
                                        callback                

  `POST /auth/logout`                   Authenticated user      Revoke current session

  `POST /auth/logout-all`               Authenticated user +    Revoke all sessions
                                        re-auth                 

  `GET /auth/sessions`                  Authenticated user      List active sessions

  `DELETE /auth/sessions/:id`           Session owner           Revoke one session
  -------------------------------------------------------------------------------------

## 8.3 Institution onboarding and roster

  -----------------------------------------------------------------------------------------------------------
  Method + endpoint                                           Allowed role            Purpose
  ----------------------------------------------------------- ----------------------- -----------------------
  `POST /institution-applications`                            Public                  Submit institution
                                                                                      request

  `POST /institutions/:id/domains/verification`               Institution owner/admin Start domain
                                                                                      verification

  `POST /institutions/:id/domains/verification/confirm`       Institution owner/admin Confirm domain

  `POST /institutions/:id/admin-invites`                      Institution owner/admin Invite admin

  `POST /institutions/:id/roster-imports`                     Institution admin       Create CSV import

  `GET /institutions/:id/roster-imports/:importId`            Institution admin       Read import status

  `POST /institutions/:id/roster-imports/:importId/confirm`   Institution admin       Confirm preview

  `GET /institutions/:id/roster`                              Institution admin       List roster

  `GET /institutions/:id/seats`                               Institution             Current seat count and
                                                              admin/billing admin     snapshot
  -----------------------------------------------------------------------------------------------------------

## 8.4 Member profile, taxonomy, discovery

  ---------------------------------------------------------------------------------------
  Method + endpoint                       Allowed role            Purpose
  --------------------------------------- ----------------------- -----------------------
  `GET /me`                               Authenticated member    Current profile

  `PATCH /me/profile`                     Authenticated member    Update profile

  `GET /skills`                           Authenticated member    Search institution
                                                                  taxonomy

  `POST /me/skills`                       Authenticated member    Add teach/learn skill

  `PATCH /me/skills/:id`                  Skill owner             Update skill
                                                                  level/context

  `DELETE /me/skills/:id`                 Skill owner             Remove skill

  `GET /me/availability`                  Authenticated member    Read availability

  `PUT /me/availability`                  Authenticated member    Replace availability

  `GET /discovery/matches`                Eligible member         Cursor-paginated
                                                                  matches

  `GET /discovery/matches/:candidateId`   Eligible member         Match detail and
                                                                  reasons
  ---------------------------------------------------------------------------------------

## 8.5 Requests and sessions

  ------------------------------------------------------------------------------------
  Method + endpoint                    Allowed role            Purpose
  ------------------------------------ ----------------------- -----------------------
  `POST /requests`                     Eligible member         Create request

  `GET /requests`                      Request participant     List incoming/outgoing
                                                               requests

  `GET /requests/:id`                  Request participant     Read request

  `POST /requests/:id/accept`          Candidate               Accept request

  `POST /requests/:id/decline`         Candidate               Decline request

  `POST /requests/:id/cancel`          Request participant     Cancel request

  `POST /requests/:id/proposals`       Request participants    Propose time/session
                                                               details

  `POST /sessions/:id/confirmations`   Session participant     Confirm completion

  `POST /sessions/:id/dispute`         Session participant     Dispute completion

  `GET /sessions`                      Session participant     List sessions

  `GET /sessions/:id`                  Session participant or  Session detail
                                       authorized moderator    

  `POST /sessions/:id/resources`       Session participant     Attach permitted
                                                               resource

  `GET /sessions/:id/resources`        Session participant     List resources
  ------------------------------------------------------------------------------------

## 8.6 Credits, reviews, notifications

  -----------------------------------------------------------------------------------
  Method + endpoint                   Allowed role            Purpose
  ----------------------------------- ----------------------- -----------------------
  `GET /credits/balance`              Authenticated member    Read current balance

  `GET /credits/ledger`               Authenticated member    Read own ledger

  `POST /sessions/:id/reviews`        Completed-session       Submit one review
                                      participant             

  `GET /reviews/received`             Authenticated member    Read visible received
                                                              reviews

  `GET /notifications`                Authenticated member    List notifications

  `POST /notifications/:id/read`      Notification owner      Mark read

  `PATCH /notification-preferences`   Authenticated member    Update preferences

  `POST /blocks`                      Authenticated member    Block member

  `DELETE /blocks/:userId`            Block owner             Remove block

  `POST /reports`                     Authenticated member    Submit report
  -----------------------------------------------------------------------------------

## 8.7 Institution administration

  --------------------------------------------------------------------------------------
  Method + endpoint                      Allowed role            Purpose
  -------------------------------------- ----------------------- -----------------------
  `GET /admin/overview`                  Institution admin       Dashboard aggregates

  `GET /admin/users`                     Institution admin       Search tenant members

  `PATCH /admin/users/:id/status`        Institution admin with  Change account status
                                         permission              

  `GET /admin/sessions`                  Institution admin       Session overview

  `GET /admin/reports`                   Moderator/institution   Moderation queue
                                         admin                   

  `POST /admin/reports/:id/actions`      Moderator with          Apply moderation action
                                         permission              

  `GET /admin/analytics`                 Institution admin       Aggregated metrics

  `POST /admin/exports`                  Institution admin with  Start report export
                                         export permission       

  `GET /admin/audit`                     Audit permission        Search audit log

  `PATCH /admin/settings`                Institution owner/admin Update allowed settings

  `PATCH /admin/settings/safeguarding`   Safeguarding admin      Update institution
                                                                 policy within platform
                                                                 minimum
  --------------------------------------------------------------------------------------

## 8.8 Billing and platform support

  ------------------------------------------------------------------------------------------
  Method + endpoint                          Allowed role            Purpose
  ------------------------------------------ ----------------------- -----------------------
  `GET /admin/billing`                       Billing admin           Subscription and tier

  `GET /admin/invoices`                      Billing admin           Invoice list

  `GET /admin/invoices/:id/download`         Billing admin           Download invoice

  `POST /support/institutions`               Platform support        Create/manage
                                                                     institution

  `GET /support/institutions`                Platform support        Institution list

  `GET /support/institutions/:id`            Platform support        Institution detail

  `POST /support/access-grants`              Authorized support lead Create temporary grant

  `POST /support/access-grants/:id/revoke`   Authorized support lead Revoke grant

  `GET /support/audit`                       Platform                Review support activity
                                             security/support lead   
  ------------------------------------------------------------------------------------------

## 8.9 Utility endpoints

  ----------------------------------------------------------------------------
  Method + endpoint            Allowed role            Purpose
  ---------------------------- ----------------------- -----------------------
  `GET /health/live`           Hosting/network         Liveness

  `GET /health/ready`          Hosting/network         Readiness

  `GET /calendar/:token.ics`   Holder of valid feed    Calendar feed
                               token                   

  `GET /files/:id/download`    Authorized file         Access-checked download
                               recipient               

  `POST /privacy/export`       Authenticated data      Request export
                               subject or authorized   
                               guardian flow           

  `POST /privacy/deletion`     Authenticated data      Request deletion/review
                               subject or authorized   
                               guardian flow           

  `GET /unsubscribe/:token`    Valid email token       Manage email
                                                       subscription
  ----------------------------------------------------------------------------

The endpoint list is a starting contract. Generate OpenAPI from the
implementation and require review for any endpoint that changes
permissions, tenant scope, credit state, session state, or personal
data.

# 9. Safety, minors, privacy, and compliance

## 9.1 Safeguarding policy engine

Safeguarding checks must run on the server for every relevant action.
Hiding a button in the UI is not enforcement.

Required policy inputs:

-   Member age status: minor, adult, or unknown.
-   Member roles: student, teacher/faculty, institution admin.
-   Institution-specific safeguarding settings.
-   Relationship between participants.
-   Block status and account restrictions.
-   Session type: one-to-one, group, or school-supervised.
-   Whether the session has required institutional approval.

**Hard rules:**

1.  An adult cannot start a direct private chat with a minor.
2.  A minor cannot receive direct private messages from an adult.
3.  A teacher-to-student session is group or school-supervised by
    default.
4.  Any exception requires an explicit institution administrator toggle
    and an audit record.
5.  Institution settings cannot weaken the platform's safe minimum.
6.  If age is unknown, apply the safer policy until age status is
    resolved.
7.  A member cannot bypass the rule by creating a request, resource, or
    session note that functions as a private chat channel.
8.  Blocking immediately prevents new discovery, requests, and direct
    interaction in both directions.

**DEFAULT:** Do not build free-form direct messaging in the first pilot
unless it is explicitly required for the request workflow. Use
structured request fields and session logistics. If messaging is
introduced, implement age-aware conversation authorization before
enabling it.

## 9.2 Session safeguards

-   The session must record its type and supervision mode.
-   Teacher/student pairings default to group or supervised.
-   A school-supervised exception is represented explicitly, with
    supervising staff reference and approval.
-   An administrator exception toggle must be logged with actor, reason,
    timestamp, and affected policy.
-   Calendar feeds expose only minimum details and must not disclose a
    minor's private information unnecessarily.
-   Session notes/resources must be visible only to authorized
    participants and approved institutional roles.
-   No recording, camera monitoring, screen monitoring, or video content
    scanning is permitted.

## 9.3 Reporting and moderation

Provide:

-   Report categories with plain-language descriptions.
-   Block action accessible from profile, match, request, and session
    views.
-   Institution-scoped moderation queue.
-   Evidence uploads to private storage with content type/size
    validation and signed access.
-   Moderator assignment, status, action, reason, and timestamps.
-   Notifications to affected users using carefully scoped templates.
-   Escalation path for serious safeguarding reports.
-   Evidence retention and deletion jobs, with legal hold capability
    only after qualified review.

Do not expose the reporter's identity to the reported member by default.
Do not let ordinary moderators download evidence unless they have the
explicit permission.

## 9.4 India DPDP Act, 2023 design considerations

This section is an engineering design checklist, **not legal advice or a
statement that the product is compliant**. The Act's applicability,
commencement, rules, roles, notices, consent, children's data,
exemptions, cross-border handling, and retention obligations must be
reviewed by qualified Indian privacy counsel before launch. Every item
marked **LEGAL REVIEW** must be signed off by counsel and the
institution as appropriate.

  -----------------------------------------------------------------------
  Design area             Engineering             Review
                          implementation          
  ----------------------- ----------------------- -----------------------
  Notice and purpose      Maintain versioned      **LEGAL REVIEW:**
  limitation              privacy notices; record lawful basis, notice
                          which notice version    content,
                          was shown for each      institution/platform
                          purpose                 role split

  Consent records         Store purpose, notice   **LEGAL REVIEW:** where
                          version, status,        consent is the correct
                          timestamp, collection   basis and how
                          channel, and withdrawal withdrawal operates
                          timestamp               

  Data minimization       Collect only fields     **LEGAL REVIEW:**
                          required for roster     field-by-field
                          identity, matching,     necessity
                          safeguarding, billing,  
                          and support             

  Children's data         Determine age status    **LEGAL REVIEW:** child
                          using                   definition, verifiable
                          institution-approved    parental consent,
                          roster or verification  exceptions, institution
                          process; provide        responsibilities
                          guardian consent        
                          workflow where required 

  Parental consent        Store guardian          **LEGAL REVIEW:**
                          reference, verification verification standard
                          method, status,         and record retention
                          timestamps, and         
                          evidence pointer; do    
                          not expose guardian     
                          details to other        
                          members                 

  Purpose separation      Separate operational    **LEGAL REVIEW:**
                          notifications,          consent/opt-out
                          marketing               requirements by
                          communications, safety  category
                          notices, and billing    
                          notices                 

  Retention               Enforce                 **LEGAL REVIEW:**
                          purpose-specific        statutory, contractual,
                          retention schedules     safeguarding, and
                          with deletion jobs and  accounting periods
                          legal holds             

  Access and correction   Provide verified        **LEGAL REVIEW:**
                          request workflow and    response periods,
                          auditable data          identity checks,
                          export/correction       exceptions

  Erasure/deletion        Deactivate access       **LEGAL REVIEW:**
                          promptly; delete or     exceptions and
                          anonymize eligible data treatment of
                          while preserving        ledger/audit records
                          legally required        
                          records                 

  Processor/vendor        Maintain inventory of   **LEGAL REVIEW:**
  controls                hosting, email,         processor terms,
                          storage, identity, and  transfer and security
                          payment vendors;        obligations
                          document data flows     

  Breach response         Security incident       **LEGAL REVIEW:**
                          process, evidence       statutory notification
                          preservation,           triggers and timelines
                          escalation, and         
                          notification workflow   

  Institutional roles     Define who determines   **LEGAL REVIEW:** roles
                          purposes and means for  of institution and
                          each data flow          SkillSwap in each
                                                  context
  -----------------------------------------------------------------------

### Privacy request workflow

1.  User or authorized guardian submits export/deletion request.
2.  Verify identity and authority without collecting unnecessary
    additional data.
3.  Create a case with request scope, timestamp, and deadline configured
    after legal review.
4.  Gather data from tenant-scoped systems and object storage.
5.  Review third-party data and legal/safeguarding exceptions.
6.  Provide export through a short-lived authenticated download.
7.  For deletion, delete or irreversibly anonymize eligible data;
    preserve only records that counsel confirms may/must be retained.
8.  Record completion and notify requester.
9.  Audit the workflow without copying the full personal data payload
    into the audit log.

### Suggested initial retention defaults --- pending legal approval

  -----------------------------------------------------------------------
  Data category           Engineering default     Important caveat
  ----------------------- ----------------------- -----------------------
  Expired                 Delete within 24 hours  Keep minimal security
  login/verification      after expiry            event only if needed
  tokens                                          

  Match candidate cache   14 days                 Recompute; not an
                                                  authoritative record

  Availability exceptions Delete/expire 30 days   Retain no longer than
                          after end               needed

  Notification payloads   12 months               Minimize payload; legal
                                                  review

  Moderation evidence     90 days after case      Extend only under
                          closure                 approved hold; legal
                                                  review

  Moderation case         12 months after closure Legal review
  metadata                                        

  Audit logs              2 years                 Legal/security review

  Billing invoices and    Statutory/contractual   Accountant and lawyer
  seat snapshots          period                  must confirm

  Credit ledger and       Contractual dispute     Legal review; avoid
  session confirmation    period                  deleting transaction
                                                  integrity

  Roster records          Current enrolment plus  Institution and legal
                          approved historical     review
                          window                  

  Deleted account         Delete/anonymize after  Some ledger/audit
  personal data           approved workflow       records may need
                                                  limited retention
  -----------------------------------------------------------------------

## 9.5 Security baseline

-   HTTPS everywhere; secure, HttpOnly, SameSite cookies.
-   No session/access tokens in `localStorage` or `sessionStorage`.
-   Rotate session identifiers after authentication and privilege
    changes.
-   CSRF defenses for cookie-authenticated state-changing requests.
-   Rate limit login, email verification, roster import, report
    submission, and any messaging endpoint.
-   Use passwordless verified email or institutional SSO; if passwords
    are added later, use a modern password hashing scheme and
    breached-password controls.
-   Validate all inputs; reject unknown DTO properties.
-   Parameterized database access only.
-   Store secrets in managed secret storage; never commit secrets.
-   Validate required configuration at process startup and fail fast
    when missing.
-   Encrypt sensitive data in transit and at rest using managed service
    capabilities.
-   Private object storage; signed URLs short-lived and scoped.
-   Audit admin/support access and sensitive changes.
-   Least-privilege database and service credentials.
-   Dependency scanning, secret scanning, and regular patching.
-   Security review before public launch.

## 9.6 Support access controls

1.  Support actor authenticates with a platform account and strong
    authentication.
2.  Support actor requests a tenant access grant with reason and
    duration.
3.  An authorized approver approves when policy requires separation of
    duties.
4.  Grant expires automatically; default maximum 60 minutes.
5.  UI shows persistent "Platform support access is active" banner with
    actor and expiry.
6.  Every read/write operation under the grant is audited.
7.  Sensitive fields are masked unless necessary for the support task.
8.  Support cannot perform credit adjustments, delete audit records, or
    weaken safeguarding policy through ordinary access.
9.  Grant can be revoked immediately.
10. Institution can inspect support-access history.

# 10. Non-functional requirements and scaling

## 10.1 Scale targets

  -----------------------------------------------------------------------
  Target                              Requirement
  ----------------------------------- -----------------------------------
  Institutions                        Up to 50 in first two years

  Enrolled seats                      Up to 200,000 total

  Peak load                           500 requests/second

  Growth headroom                     Design for 10x without a full
                                      rewrite

  Common read API                     p95 under 300 ms

  Availability                        Define service objective before
                                      paid launch; no unsupported uptime
                                      promise in this design

  SEO                                 SSR public pages, metadata,
                                      sitemap, structured organization
                                      data, good Core Web Vitals

  Accessibility                       WCAG 2.2 AA

  Security                            Secure cookie sessions, no
                                      local-storage tokens, rate limits,
                                      RFC 7807, fail-fast config

  Reliability                         Tested backups/restore, retried
                                      jobs, dead-letter queue, graceful
                                      external-service degradation
  -----------------------------------------------------------------------

## 10.2 Performance approach

-   Add tenant-leading indexes to tenant-owned query paths.
-   Avoid N+1 database queries; use explicit joins or batched loading.
-   Cursor pagination for member lists, requests, ledger entries,
    sessions, and reports.
-   Cache taxonomy, public configuration, and precomputed match pages.
-   Do not cache authorization decisions or credit balances without a
    safe freshness/invalidation design.
-   Use database connection pooling and bounded API concurrency.
-   Move roster imports, match computation, exports, email, and
    retention jobs off request threads.
-   Use query plans and production-like load tests before claiming p95
    compliance.

## 10.3 SEO and web quality

-   Server-render public marketing pages.
-   Unique title, description, canonical URL, Open Graph metadata, and
    semantic heading structure per public page.
-   XML sitemap includes only approved public routes.
-   `robots.txt` and `noindex` on all authenticated, invite, support,
    and utility pages.
-   Organization structured data only for verified public organization
    information.
-   Optimize images, font loading, caching, and JavaScript bundles.
-   Measure Core Web Vitals with real-user monitoring after launch.
-   Authenticated data must never be embedded in public HTML or public
    cache entries.

## 10.4 Accessibility

Target WCAG 2.2 AA:

-   Full keyboard navigation and visible focus.
-   Correct labels, accessible names, and error announcements.
-   Semantic HTML landmarks and heading order.
-   Sufficient text and UI contrast.
-   Do not communicate status by color alone.
-   Accessible tables, dialogs, dropdowns, and calendar controls.
-   Respect reduced-motion preferences.
-   Screen-reader announcements for asynchronous form, request, and
    session state changes.
-   Test with automated checks plus manual keyboard and screen-reader
    review.

## 10.5 Reliability and operations

-   Managed PostgreSQL automated backups and point-in-time recovery
    where available.
-   Perform and document restore tests at least quarterly before
    scaling; define a tighter cadence after risk review.
-   Background jobs use bounded retries with exponential backoff and
    jitter.
-   Failed jobs enter a dead-letter queue with alerting and a safe
    replay process.
-   Use an outbox table for database changes that must trigger
    notifications/jobs.
-   Email failure must not block request/session/credit transactions;
    queue and retry delivery.
-   Calendar feed failure must not block scheduling; users can still see
    sessions in-app.
-   Object storage failure must not silently mark evidence upload as
    complete.
-   Health endpoints distinguish liveness from readiness.
-   Structured logs include request ID and institution ID where safe,
    never raw sensitive payloads.
-   Monitor API latency, database pool saturation, job lag, dead-letter
    count, auth failures, import failures, and credit transaction
    conflicts.

## 10.6 Minimal infrastructure at launch

  -----------------------------------------------------------------------
  Component               Launch choice           Why
  ----------------------- ----------------------- -----------------------
  Application hosting     Managed web/API/worker  Low operational burden
                          hosting                 

  Relational database     One managed PostgreSQL  Transactions,
                          cluster                 constraints, RLS,
                                                  relational data

  Cache                   One managed Redis       Match cache, rate
                          instance/service        limiting, job
                                                  coordination

  Job queue               One managed queue       Background work and
                          backed by Redis or      retries
                          managed service         

  Object storage          One private             Evidence, exports,
                          S3-compatible           permitted resources
                          bucket/service          

  Email                   Managed transactional   Verification and
                          email provider          notifications

  Monitoring              Managed logs, metrics,  Operational visibility
                          error tracking          
  -----------------------------------------------------------------------

Do not add Kubernetes, Kafka, or multi-region deployment at launch.

## 10.7 Triggers for adding infrastructure

  -----------------------------------------------------------------------
  Addition                            Add only when
  ----------------------------------- -----------------------------------
  Read replica                        Read load measurably competes with
                                      transactional workload and query
                                      optimization/cache are insufficient

  Dedicated search engine             PostgreSQL text/index search no
                                      longer meets measured
                                      discovery/search latency or
                                      relevance needs

  Separate matching service           Matching compute materially impacts
                                      API/worker capacity or requires
                                      independent deployment/scaling

  Dedicated queue service             Redis queue throughput/reliability
                                      or isolation is insufficient at
                                      measured load

  Object CDN                          Public/static asset delivery
                                      requires it; private evidence
                                      remains access-controlled

  Kubernetes                          Multiple services and
                                      deployment/placement needs exceed
                                      managed app hosting; requires a
                                      real operations owner

  Kafka/event streaming               Durable high-volume event
                                      fan-out/replay is required beyond
                                      ordinary background jobs

  Multi-region                        Contractual
                                      latency/residency/availability
                                      requirements justify added
                                      consistency and operational
                                      complexity

  Data warehouse                      Institution reporting workload
                                      materially affects transactional
                                      database or analytics requirements
                                      grow
  -----------------------------------------------------------------------

## 10.8 Ten-times growth plan

At approximately ten times the initial target, retain the domain model
and API contracts but consider:

-   Partitioning large event/ledger/session tables by institution or
    time after measured query and maintenance pressure.
-   Read replicas for analytics and reporting.
-   Separate worker pools for matching, roster imports, notifications,
    exports, and retention.
-   Dedicated search/matching infrastructure if PostgreSQL no longer
    meets measured requirements.
-   Event outbox consumers for independently scalable integrations.
-   Stronger per-tenant quotas and noisy-neighbor controls.
-   Regional hosting only when legal and institutional requirements are
    established.

A modular monolith should make these extractions possible without
changing the user-facing product contract.

# 11. Build plan

## Phase 0 --- Foundation and decisions

**Deliverables**

-   Confirm institution identity and roster key rules.
-   Confirm minor age-status source and guardian-consent workflow with
    counsel/institution.
-   Confirm session duration-to-credit conversion and credit reservation
    behavior.
-   Confirm billing tier boundaries, pilot agreement, GST/invoice
    requirements.
-   Create monorepo, CI, formatting, linting, type checks, environment
    validation.
-   Create PostgreSQL schema baseline, tenant context, RLS, seed
    institution.
-   Implement session authentication foundation and role/policy checks.
-   Add OpenAPI generation and error response standard.

**Definition of done**

-   App and API run locally from documented commands.
-   CI passes lint, typecheck, unit tests, and migration validation.
-   Missing required secrets/config cause startup failure.
-   Tenant isolation integration test proves cross-tenant access is
    denied.
-   Architecture decisions are recorded.

## Phase 1 --- Working single-institution pilot

**Deliverables**

-   One institution tenant and first institution admin.
-   Domain verification and admin invite.
-   CSV roster import, preview, validation, import history, and seat
    count.
-   Verified email authentication; one SSO provider if ready and
    institution requires it.
-   Member profile and teach/learn skill setup with
    level/course/department.
-   Availability setup.
-   Skill taxonomy administration.
-   Matching with hard filters, default score, reason codes, and top-N
    cache.
-   Request create/accept/decline/cancel.
-   Session scheduling and session state machine.
-   Safeguarding policy checks and group/supervised session mode.
-   Credit reservation/release implementation and append-only ledger.
-   Two-sided confirmation; no credit release on one confirmation.
-   Reviews.
-   Reporting and blocking; basic moderation queue.
-   Basic institution admin dashboard and session/member reports.
-   Notifications by email and in-app.
-   Audit log for administrator actions.

**Definition of done**

-   One institution can onboard, import roster, activate members, and
    complete the core peer-learning loop.
-   A learner can discover, request, schedule, complete, and confirm a
    session.
-   Both confirmations are required before credits release.
-   Concurrent booking/confirmation tests cannot create negative
    balances or duplicate credits.
-   Adult-to-minor direct chat creation is denied by server policy.
-   Cross-tenant tests fail closed.
-   Admin can see roster seats, members, sessions, reports, and basic
    usage.
-   Critical accessibility flows pass keyboard review.
-   Backup restore has been tested.
-   Pilot safeguarding and privacy workflows are approved by institution
    and qualified counsel.

## Phase 2 --- Institution readiness and paid operations

**Deliverables**

-   Google Workspace and Microsoft Entra ID SSO, plus SAML/OIDC
    configuration hardening.
-   Roster re-import/reconciliation and scheduled sync option.
-   Billing tiers in configuration, seat snapshots, invoice generation,
    INR and GST presentation.
-   Signed pilot-to-paid agreement recording.
-   Failed payment, grace period, and read-only mode.
-   Downloadable analytics and reports.
-   Institution settings and audit log improvements.
-   Data export/deletion workflow.
-   Support console and time-limited access grants with visible banner.
-   Calendar feed and signed, access-checked file download.
-   Operational dashboards and incident runbooks.

**Definition of done**

-   Billing uses roster-derived seats and historical seat snapshots.
-   No pilot converts without signed agreement.
-   Read-only mode preserves safety, export, and historical access
    rules.
-   Support access is time-limited, visibly disclosed, and audited.
-   Export/deletion process is tested against approved legal policy.
-   SSO and roster sync failures degrade safely and are observable.

## Phase 3 --- Scale and quality improvements

**Deliverables**

-   Load testing at target request rate and representative tenant sizes.
-   Match-quality reporting by score band and algorithm version.
-   Fairness/exposure evaluation and controlled weight tuning.
-   Query/index optimization based on production-like plans.
-   Queue isolation and worker autoscaling if metrics justify it.
-   Accessibility audit against WCAG 2.2 AA.
-   Security review and penetration testing.
-   Restore and disaster-recovery exercise.
-   Public SEO improvements and optional resources/blog publishing
    workflow.

**Definition of done**

-   Common read API p95 target is met under a documented representative
    load test.
-   50,000-member tenant matching benchmark is documented.
-   500 requests/second test has defined pass/fail thresholds and no
    data-integrity failures.
-   No unresolved critical/high security findings.
-   WCAG 2.2 AA audit findings have an approved remediation plan and
    critical blockers are fixed.

## Explicitly deferred

-   Video calling, recording, camera/screen monitoring, and video
    scanning.
-   Native mobile apps.
-   Cross-institution discovery or credit transfer.
-   Credit purchase, sale, or monetary redemption.
-   Advanced LMS/ERP bidirectional integrations beyond CSV and selected
    identity/roster integrations.
-   AI-based skill inference or matching.
-   Real-time chat unless product explicitly approves it and
    safeguarding is implemented.
-   Kubernetes, Kafka, multi-region deployment.
-   Advanced experimentation platform.
-   Public user-generated community features.

# 12. Test strategy

## 12.1 Unit tests

### Matching

-   Exact skill outranks related skill when all else is equal.
-   Related skill outranks same-course fallback.
-   Candidate below required teaching level is excluded.
-   Teacher exactly one level above is eligible.
-   Availability overlap scores match the defined buckets.
-   Same-course and same-department context scores are correct.
-   Reputation smoothing gives a new member a neutral prior rather than
    a zero.
-   Fairness boost is bounded and does not exceed its configured
    contribution.
-   Match reasons correspond to actual score inputs.
-   Stable sorting and cursor pagination do not duplicate or skip
    candidates.

### Credit ledger

-   One completed session creates one learner debit and one teacher
    credit.
-   One confirmation does not release credits.
-   Duplicate confirmation is idempotent.
-   Duplicate job delivery does not duplicate ledger entries.
-   A reversal creates a compensating entry; original entry remains
    unchanged.
-   Credits cannot be transferred between users or institutions.
-   Balance cannot become negative.
-   Concurrent bookings cannot reserve/spend the same available credits
    twice.
-   A failed transaction leaves no partial debit/credit.

## 12.2 Integration tests for core flows

-   Institution application → domain verification → admin invite →
    roster → first member.
-   CSV import with duplicate, malformed, changed, and deactivated
    records.
-   Roster count → seat snapshot → tier resolution.
-   OIDC login and verified-email fallback.
-   Profile setup → matching cache refresh → discovery.
-   Request → accept → schedule → confirmation → ledger release.
-   Cancellation before session and after scheduling.
-   One-sided confirmation and disputed session.
-   Report → evidence upload → moderation action → audit → notification.
-   Failed payment → grace period → read-only mode → payment recovery.
-   Pilot → signed agreement → paid subscription.

## 12.3 Tenant-isolation tests

These tests must fail the build if a user from Institution A can read or
mutate Institution B data.

Test at minimum:

-   User/profile lookup by foreign ID.
-   Skill and taxonomy access.
-   Discovery candidate query.
-   Request and session detail.
-   Credit balance and ledger.
-   Review access.
-   Report and evidence download.
-   Roster, seat count, invoice, and audit access.
-   Nested relations and export jobs.
-   Background worker tenant context.
-   Cache-key separation by institution.
-   Signed file URL cannot be reused across tenant boundaries.

## 12.4 Minor-safety tests

-   Adult cannot start a direct chat with a minor.
-   Minor cannot receive a direct private message from an adult.
-   UI bypass does not bypass API policy.
-   Teacher-to-student one-to-one session is denied by default.
-   Group/supervised session succeeds only with required policy fields.
-   Institution exception toggle requires authorized admin and creates
    audit event.
-   Unknown age is handled using the safer default.
-   Blocked pair cannot discover, request, message, or schedule with one
    another.

## 12.5 API and security tests

-   Unknown request fields are rejected.
-   CSRF protection rejects invalid state-changing requests.
-   Login and email verification rate limits work.
-   Session revocation takes effect promptly.
-   Expired invite and calendar tokens fail.
-   Signed file download checks access and expiry.
-   RFC 7807 errors contain stable type/title/status and no secrets.
-   Startup fails if required config is missing.
-   RLS remains enabled after migrations.
-   SQL injection and mass-assignment test cases are included.

## 12.6 Performance and reliability tests

-   Common read endpoints measured at p50/p95/p99.
-   Discovery cache hit and live fallback measured at 5,000 and 50,000
    member tenant sizes.
-   Roster import with large CSV runs asynchronously and remains
    recoverable.
-   Queue retry and dead-letter behavior tested.
-   Email outage does not block core transactions.
-   Calendar service outage does not block in-app scheduling.
-   Database failover/reconnect behavior tested where provider supports
    it.
-   Backup restore test verifies both database and object
    metadata/evidence recovery.

# 13. Open decisions and questions

Each question has a recommended default. The named owner must resolve it
before the dependent feature is treated as production-ready.

  -----------------------------------------------------------------------------------------
                     \# Open decision /      Recommended default      Owner
                        question                                      
  --------------------- -------------------- ------------------------ ---------------------
                      1 What is the          Institution external     Product + Engineering
                        canonical roster     roster ID; use           
                        identity key?        normalized institutional 
                                             email only as a fallback 
                                             with collision review    

                      2 How are withdrawn    Count eligible enrolled  Product
                        students counted for roster records at a      
                        seats?               documented billing       
                                             snapshot date;           
                                             institution defines      
                                             effective withdrawal     
                                             policy                   

                      3 Which fields are     External ID,             Product
                        mandatory in CSV?    institutional email,     
                                             name, member type,       
                                             enrolment status;        
                                             course/department        
                                             optional initially       

                      4 What is the first    Verified email for pilot Product + Engineering
                        SSO provider?        unless the institution   
                                             requires SSO; implement  
                                             OIDC adapter first       

                      5 What is the age      Use institution-provided Legal + Institution
                        threshold and source verified age status;     
                        of truth?            unknown is treated as    
                                             minor for safety         

                      6 What parental        Do not invent a process; Legal
                        consent evidence is  require counsel-approved 
                        required?            institution workflow     
                                             before minors are        
                                             activated                

                      7 Can minors interact  Defer free-form direct   Product + Legal
                        with other minors    messaging in Phase 1; if 
                        through private      added, apply institution 
                        messaging?           policy and moderation    
                                             controls                 

                      8 What is the exact    Institution must         Product + Legal
                        supervised-session   identify supervisor and  
                        definition?          supervision mode; no     
                                             one-to-one adult/student 
                                             exception without        
                                             explicit logged approval 

                      9 What session         Configurable fixed       Product
                        durations are        options, initially       
                        allowed?             30/45/60 minutes         

                     10 How many credits per One credit per 60        Product
                        session?             minutes, prorated only   
                                             if product explicitly    
                                             approves; show cost      
                                             before acceptance        

                     11 Are credits reserved Yes; reservation         Product + Engineering
                        at scheduling?       prevents concurrent      
                                             overspending; release on 
                                             valid cancellation       

                     12 What if one          Keep credits pending and Product
                        participant never    route to dispute/admin   
                        confirms?            review; never            
                                             auto-release             

                     13 What happens after a Close with no credit     Product + Legal
                        disputed session?    unless an authorized     
                                             review resolves it; all  
                                             adjustments are          
                                             compensating ledger      
                                             entries                  

                     14 Is reciprocal        No; create two           Product
                        exchange a single    separately scheduled     
                        combined session?    sessions and apply       
                                             normal ledger rules to   
                                             each                     

                     15 What is the          Five incoming pending    Product
                        pending-request      requests per member,     
                        limit?               configurable within      
                                             platform limits          

                     16 How long can a       Seven days by default,   Product
                        request remain       then expire with         
                        pending?             notification             

                     17 What is the initial  Five-point rating mapped Product
                        review scale?        to normalized score;     
                                             hide numeric score until 
                                             three reviews            

                     18 Who can moderate?    Institution-designated   Product
                                             moderators/admins;       
                                             platform support only    
                                             through audited grant    

                     19 Which moderation     Dismiss, warn, restrict  Product + Legal
                        actions are          account, suspend         
                        available in pilot?  account, escalate; exact 
                                             notice/appeal process    
                                             needs review             

                     20 Which retention      Use the proposed         Legal
                        periods are lawful   defaults only as         
                        and appropriate?     placeholders; counsel    
                                             and institutions approve 
                                             a category schedule      

                     21 Who is responsible   Map each purpose and     Legal
                        for each             data flow between        
                        personal-data        institution and          
                        purpose?             SkillSwap before launch  

                     22 What GST treatment   Store tier prices in INR Legal/Finance
                        and invoice fields   configuration;           
                        apply?               calculate/display GST    
                                             using                    
                                             accountant-approved      
                                             rules                    

                     23 What are tier        Configurable seat bands  Product/Finance
                        boundaries and       and monthly/annual       
                        billing period?      period; do not hardcode  
                                             prices                   

                     24 How long is the      15 days as an initial    Product/Finance
                        payment grace        configurable proposal;   
                        period?              confirm in contract      

                     25 What is included in  Historical access,       Product
                        read-only mode?      safety/reporting,        
                                             exports, invoices, and   
                                             support; no new          
                                             requests/sessions        

                     26 Is a payment gateway No; pilot can use signed Product/Finance
                        required in Phase 1? agreement and manual     
                                             invoice/payment          
                                             recording                

                     27 Which calendar       Signed ICS feed first;   Product
                        integrations are     direct Google/Microsoft  
                        required?            calendar write           
                                             integration deferred     

                     28 What resources/files Restrict to              Product + Legal
                        may members upload?  session-related          
                                             resources with size/type 
                                             limits and               
                                             institution-approved     
                                             policy                   

                     29 What is the support  Two-person approval for  Security/Product
                        approval model?      sensitive tenant access; 
                                             maximum 60-minute grant  

                     30 What service-level   Do not promise uptime    Product/Engineering
                        objective is         until hosting, support   
                        promised?            hours, recovery          
                                             objectives, and          
                                             monitoring are           
                                             operational              

                     31 Which hosting/data   Select only after        Legal + Engineering
                        region is required?  institutional            
                                             procurement and legal    
                                             review of data location  
                                             and vendor terms         

                     32 What exact p95       Define endpoint mix,     Engineering
                        workload defines     data size, cache state,  
                        "common reads"?      and test environment in  
                                             performance test plan    

                     33 Should public        Launch only when there   Product
                        resources/blog       is an owner and useful   
                        launch?              content; otherwise omit  
                                             rather than publish      
                                             empty routes             

                     34 How are algorithm    Versioned offline        Product + Engineering
                        weights approved?    evaluation followed by   
                                             institution-approved     
                                             experiment; no           
                                             unreviewed silent        
                                             changes                  
  -----------------------------------------------------------------------------------------

# 14. Implementation guardrails for developers and AI agents

1.  Read this document and the relevant architecture decision records
    before changing domain behavior.
2.  Do not add product features outside the approved scope. Put ideas in
    the open-questions list.
3.  Never trust `institution_id` supplied by the browser. Derive tenant
    context from the authenticated membership.
4.  Every tenant-owned table must have `institution_id` and an RLS
    policy.
5.  Every query and cache key must be tenant-scoped.
6.  Do not write to the credit ledger from controllers or unrelated
    services. Use the credit domain service only.
7.  Never update or delete a credit ledger entry. Use a compensating
    entry.
8.  Never release credits after only one confirmation or after a
    timeout.
9.  Never allow a negative balance, including under concurrent requests.
10. Enforce minor-safety and block rules in the API/domain policy layer.
11. Never weaken the platform safeguarding minimum through institution
    settings.
12. Do not implement video calling, recording, camera/screen monitoring,
    or video scanning.
13. Do not put tokens in browser local storage.
14. Do not commit secrets or provide insecure development defaults in
    production configuration.
15. Use idempotency for retries that can create requests, sessions,
    ledger entries, invoices, or exports.
16. Add tests for every new state transition and permission boundary.
17. Update OpenAPI, route map, schema documentation, and this design
    when contracts change.
18. Mark assumptions as defaults; do not present them as approved policy
    or legal advice.
19. Keep personally identifiable and sensitive data out of logs,
    analytics events, and matching explanations unless strictly
    required.
20. Prefer the simplest managed infrastructure that meets measured
    requirements.

------------------------------------------------------------------------

## Appendix A --- Required environment configuration

Names are illustrative defaults. Validate with a schema at startup and
fail fast in production if a required value is absent or malformed.

``` text
NODE_ENV
WEB_BASE_URL
API_BASE_URL

DATABASE_URL
DATABASE_DIRECT_URL
REDIS_URL

SESSION_COOKIE_NAME
SESSION_COOKIE_DOMAIN
SESSION_SECRET
SESSION_TTL_SECONDS

OBJECT_STORAGE_ENDPOINT
OBJECT_STORAGE_BUCKET
OBJECT_STORAGE_ACCESS_KEY
OBJECT_STORAGE_SECRET_KEY

EMAIL_PROVIDER
EMAIL_API_KEY
EMAIL_FROM_ADDRESS

OIDC_GOOGLE_CLIENT_ID
OIDC_GOOGLE_CLIENT_SECRET
OIDC_MICROSOFT_CLIENT_ID
OIDC_MICROSOFT_CLIENT_SECRET
SAML_ENCRYPTION_KEY

BILLING_CURRENCY=INR
DEFAULT_TIMEZONE=Asia/Kolkata

LOG_LEVEL
ERROR_TRACKING_DSN
```

Only configure identity-provider secrets for providers enabled by an
institution. Do not require unused provider secrets. Production must
refuse to start when a feature marked enabled has missing credentials.

## Appendix B --- Minimum launch dashboards

-   API request rate, p50/p95/p99 latency, error rate.
-   Database connections, slow queries, lock waits, storage growth.
-   Redis memory, hit rate, eviction count.
-   Queue depth, oldest job age, retries, dead-letter count.
-   Roster import success/failure and processing duration.
-   Match cache freshness, recomputation lag, candidate count.
-   Request accept rate and session completion rate.
-   Sessions awaiting confirmation and disputes.
-   Credit transaction failures, idempotency conflicts, balance
    invariant violations.
-   Reports by status and age; safeguarding escalation queue age.
-   Authentication failure and rate-limit events.
-   Support access grant activity and expired grants.
-   Backup success and last verified restore timestamp.

**Launch blocker:** any unexplained credit invariant violation,
cross-tenant data exposure, or bypass of minor-safety policy must block
release until resolved.
