# UMMA UNIVERSITY
## SCHOOL OF BUSINESS AND TECHNOLOGY

### HELPI COMMUNITY HUMANITARIAN ASSISTANCE PLATFORM

**A project report for the course System Development Methodologies (SDM)**

**Student name:** [Enter your full name]  
**Registration number:** [Enter your registration number]  
**Supervisor:** [Enter supervisor's name]  
**Date:** December 2026

> **Before submission:** Replace every square-bracket field, confirm the required title-page style with your department, and review the declaration. The supplied sample had a cover title about a campus exchange hub but body chapters about social-commerce seller verification. This report corrects that mismatch and describes the Helpi application in the project files. It is a draft for your review, not a claim that you personally conducted research activities that have not been reported.

---

## DECLARATION

I declare that this project report, entitled **“Helpi Community Humanitarian Assistance Platform,”** is my academic work prepared for the course System Development Methodologies. Sources consulted have been acknowledged. Any assistance received in developing or documenting the project has been disclosed in accordance with university requirements.

**Student name:** ______________________________  
**Registration number:** ________________________  
**Signature:** __________________________________  
**Date:** _______________________________________

**Supervisor:** _________________________________  
**Signature:** __________________________________  
**Date:** _______________________________________

## ACKNOWLEDGEMENT

I would like to thank my project supervisor, **[name]**, for academic guidance and feedback. I also thank the School of Business and Technology, my lecturers, classmates, friends, and family for their support. I acknowledge the maintainers of Flutter, Dart, NestJS, PostgreSQL, Prisma, Next.js, and other open-source packages used in the development of Helpi. I have listed the principal technical references in the References section.

## ABSTRACT

People seeking community or humanitarian assistance may have difficulty making a request visible to potential helpers, communicating with them, and understanding the status of a request. Helpers and community organizations may also lack a shared place to discover requests and coordinate a response. Helpi is a digital community-support platform designed to connect people seeking assistance with helpers and organizations through a mobile application and a supporting administrative portal.

The community application is built with Flutter and supports Android and a web progressive web app. A NestJS API provides server-side operations, while PostgreSQL and Prisma support persistent data storage and migrations. The platform includes account registration and email verification, help-request creation and discovery, offers of assistance, messaging, notifications, profiles, referrals, help circles, organizations, projects, currency conversion interfaces, security settings, and an administrative portal. Requests follow a review workflow: a new request is not publicly discoverable until an authorized reviewer verifies and publishes it. The system also has payment, safeguarding, identity, document, fraud-signal, and communications service boundaries. Provider-dependent operations require correct external configuration and must not be described as completed transactions or verifications when that configuration is absent.

Development followed an iterative workflow informed by Agile practices. The implemented Flutter project was tested with five automated Flutter tests, including a phone-sized test of the welcome screen. These tests provide limited evidence about selected application behaviors; they are not a full user-acceptance study, backend security audit, or test of every feature. The report therefore separates demonstrated implementation from proposed evaluation and deployment work. Helpi is intended to improve the organization and communication of community support. It does not guarantee that a request is genuine, that assistance will be provided, or that a payment will succeed.

**Keywords:** humanitarian assistance, community support, mobile application, Flutter, NestJS, PostgreSQL, Agile development, privacy.

## TABLE OF CONTENTS

1. [Chapter One: Introduction](#chapter-one-introduction)
2. [Chapter Two: Literature Review](#chapter-two-literature-review)
3. [Chapter Three: Research Methodology and Agile Development](#chapter-three-research-methodology-and-agile-development)
4. [Chapter Four: Requirements Gathering](#chapter-four-requirements-gathering)
5. [Chapter Five: System Design](#chapter-five-system-design)
6. [Chapter Six: System Development and Implementation](#chapter-six-system-development-and-implementation)
7. [Chapter Seven: System Testing](#chapter-seven-system-testing)
8. [Chapter Eight: System Deployment](#chapter-eight-system-deployment)
9. [Chapter Nine: Conclusion and Recommendations](#chapter-nine-conclusion-and-recommendations)
10. [References](#references)
11. [Appendix A: User Guide](#appendix-a-user-guide)
12. [Appendix B: Presentation Notes](#appendix-b-presentation-notes)

---

# CHAPTER ONE: INTRODUCTION

## 1.1 Introduction

Mobile and web applications can help communities share information about needs, offers of assistance, and available support organizations. Helpi is a community-support application that provides a structured digital channel for publishing help requests, discovering cases, contacting request owners, and coordinating assistance. The project combines a Flutter application for community members with an API, database, and administrative portal.

This chapter introduces the context, problem, objectives, questions, justification, scope, and limitations of the project.

## 1.2 Background of the Study

Community support is often organized through personal networks, community groups, social media, and local organizations. These channels are familiar and can spread information quickly, but information may be fragmented. Potential helpers may not know where to find current requests, who is responsible for them, or whether a request has passed an appropriate review. People requesting help may need to repeat information across channels and may have limited tools for tracking interactions.

Helpi addresses this coordination problem by putting help requests and support interactions into a shared platform. A user can create an account, explore published requests, submit a request, communicate with another user, and access profile and safety features. Administrators and verifiers have role-restricted functions to review requests and handle reports. The application is designed for mobile use and also has a web community portal and a separate operations portal.

The project treats humanitarian and personal support information as sensitive. A public request should contain only information necessary for potential helpers to understand the request. Private identity information, evidence, reviewer notes, and safeguarding reports require more restrictive access. Responsible data management is particularly important in humanitarian contexts because disclosure of sensitive information can expose affected people to further harm. OCHA and IASC guidance describe safe, ethical, and effective management of humanitarian data as a core responsibility [1].

## 1.3 Statement of the Problem

People seeking support and potential helpers may rely on disconnected channels to find one another. This can make it difficult to discover relevant requests, communicate consistently, understand review status, and coordinate follow-up. Informal posts can also expose personal information or remain visible after a request is no longer current. Organizations and administrators may lack a single interface for reviewing requests and responding to community safety concerns.

The project problem is therefore the absence, within the project context, of one structured and role-aware platform that supports request creation, discovery, communication, review, and basic administration while giving attention to privacy and responsible publication.

## 1.4 Aim of the Study

The aim of this project is to design, develop, and test a mobile and web-based community-support platform that helps people seeking assistance connect with helpers and organizations through a managed request and communication workflow.

## 1.5 Objectives of the Study

### 1.5.1 General Objective

To implement the Helpi Community Humanitarian Assistance Platform.

### 1.5.2 Specific Objectives

1. To examine the coordination and information-sharing needs of people seeking assistance, helpers, and community organizations.
2. To specify functional, security, privacy, and usability requirements for a community-support platform.
3. To design and develop a Flutter application supported by a role-based API and persistent database.
4. To implement request review, discovery, communication, and administrative workflows.
5. To test selected application behaviors and document limitations and deployment requirements.

## 1.6 Research Questions

1. What challenges arise when people seeking help and helpers use disconnected channels to coordinate support?
2. What functions and safeguards are required in a community-support application?
3. How can a mobile application and backend API support a reviewed help-request workflow?
4. How well does the implemented application satisfy the selected requirements under the tests performed?

## 1.7 Justification of the Study

Helpi provides a practical software-development case study in requirements analysis, interface design, mobile development, API integration, relational data modeling, access control, and testing. For community members, the intended benefit is a more organized way to publish or discover help requests and communicate. For administrators and verifiers, the intended benefit is a structured review and reporting workflow. For students, the project demonstrates how a multi-component system can be developed and evaluated while considering privacy and security.

These are intended benefits, not measured outcomes. A field study with users would be needed to determine whether Helpi improves access to assistance or user confidence in practice.

## 1.8 Scope of the Study

The project scope includes:

- A Flutter community application for Android and web.
- User registration, login, email verification, MFA support, profiles, sessions, and security settings.
- Creation, discovery, filtering, detail viewing, and status management of help requests.
- Offers of help, direct messaging, notifications, reports, referrals, and personal impact views.
- Help circles, organizations, projects, country and currency-related interfaces, and emergency-oriented screens.
- An administrative web portal using the shared API for selected account, request, organization, and safety-report operations.
- A NestJS API, PostgreSQL database, Prisma data model and migrations, and provider integration boundaries.
- Automated Flutter tests for selected state and widget behaviors.

The report does not claim that every optional provider integration is configured, that money movement has been enabled, or that a full-scale humanitarian operation has been conducted through the application.

## 1.9 Limitations of the Study

The documented automated suite is small and focuses on selected Flutter behaviors. No completed participant questionnaire or interview results were supplied for this report, so no survey percentages or user satisfaction conclusions are presented. A physical Android device was not connected for hands-on installation during the documented build. External services such as email delivery, storage, OCR, identity checks, sanctions screening, payments, exchange rates, push notifications, or live communications may require provider credentials and environment configuration. Their presence as software interfaces does not prove that a live service is enabled.

The platform cannot guarantee the truth of user-submitted information, the availability of helpers, the suitability of assistance, or the safety of an off-platform interaction. Legal, safeguarding, and payment requirements differ by jurisdiction and require specialist review before real-world operation.

# CHAPTER TWO: LITERATURE REVIEW

## 2.1 Introduction

This chapter reviews concepts relevant to Helpi: digital coordination, humanitarian information management, trust and review workflows, mobile application platforms, and privacy. It then identifies the project gap and presents the proposed system.

## 2.2 Digital Community Support and Humanitarian Coordination

Digital platforms can make information easier to publish, search, update, and share. A shared system can also record changes and provide consistent status information. However, simply putting a process online does not guarantee that people can access it, understand it, or trust it. Users may have limited connectivity, older devices, different languages, or concerns about publishing sensitive circumstances.

In humanitarian settings, information may describe personal vulnerability, location, family circumstances, health, or safety. OCHA’s Data Responsibility Guidelines and the IASC operational guidance emphasize safe and ethical management throughout the data lifecycle, including collection, storage, sharing, analysis, communication, and deletion [1], [2]. Helpi therefore needs to minimize public details, separate private evidence from public request information, and limit privileged actions to authorized roles.

## 2.3 Trust, Review, and Responsible Publication

Users need to understand who can see a help request and what its status means. A review workflow provides a controlled transition from submission to public visibility. In Helpi, the documented rule is that new requests enter review and are not publicly discoverable until an authorized verifier or administrator records an approval that changes the request to a published state.

Review can reduce accidental publication of incomplete content, but it does not establish that every claim is true or that assistance will be delivered. Automated signals can help prioritize cases for attention, but they should not be treated as proof of wrongdoing. The project documentation specifies that fraud signals are review signals and that important security, safeguarding, verification, and payment decisions require authorized human judgment.

## 2.4 Mobile and Web Application Technologies

Flutter is a cross-platform UI toolkit whose architecture supports shared application code across platforms while permitting access to platform-specific capabilities [3]. Helpi uses Flutter and Dart for its community interface, with responsive navigation patterns for compact and wide layouts. The same Flutter project also supports a web progressive web app.

The API is developed with NestJS, a TypeScript-oriented Node.js framework that organizes server behavior into modules and controllers [4]. PostgreSQL provides relational persistence, while Prisma provides the application data model and migration workflow. The admin portal is built separately with Next.js. Keeping these responsibilities in separate components allows each interface to call the same backend while keeping database credentials on the server.

## 2.5 Privacy and Security in Assistance Applications

A support platform can process account credentials, contact information, request descriptions, profile images, evidence files, messages, and safety reports. Security controls therefore need to address authentication, authorization, secure secret storage, input validation, rate limiting, transport security, auditability, and appropriate retention. Data minimization and access restriction are particularly important when users may describe sensitive circumstances [1].

Helpi's project documentation describes Argon2id password hashing, short-lived access tokens, rotating refresh sessions, TOTP MFA, encrypted MFA secrets, rate limits, request validation, security headers, CORS controls, security logs, and private storage service boundaries. These controls should be verified in the deployed environment and reviewed through security testing; a design description alone is not evidence that a system is secure against all attacks.

## 2.6 Existing Approaches and the Identified Gap

Informal messaging groups and social platforms are useful for outreach but may not provide a dedicated request lifecycle, review queue, case status, or controlled administrator workflow. A general donation platform may support payments but may not fit the project’s request-review and communication needs. Spreadsheet-based coordination can be easy to start but may create duplicated records and inconsistent permissions as activity grows.

Within this project context, the gap is a unified workflow that connects requests, discovery, conversation, review, reports, and administration while allowing sensitive information to remain private. This is a project design rationale; it is not the result of a comparative field evaluation of all existing platforms.

## 2.7 Proposed System and Conceptual Framework

Helpi accepts user and organization inputs, applies authentication and role checks, stores operational records in a relational database, and returns user-specific or public information through the API. The request workflow transforms a draft/submitted request into an under-review request and, after an authorized decision, into a published request. Helpers discover published requests and can communicate or offer help. Reports and safety concerns are routed to authorized operations users.

**Conceptual input-process-output model:**

| Inputs | Processes | Outputs |
|---|---|---|
| Account details, support request, category, location, amount, optional private evidence, helper offer, message, report | Validation, authentication, authorization, request review, database persistence, status updates, notification and payment-provider checks | Published request where approved, request status, messages, offers, notifications, administrative records, audit entries |

The model is subject to safeguards: private data is not automatically public; a payment intent is not payment confirmation; and a risk signal is not a final finding.

# CHAPTER THREE: RESEARCH METHODOLOGY AND AGILE DEVELOPMENT

## 3.1 Introduction

This chapter describes the development approach and the evaluation methods relevant to the project. It distinguishes software tests that were actually run from user research that remains to be conducted.

## 3.2 Research and Development Design

The project uses an applied software-development approach. It identifies a coordination problem, converts it into requirements, designs a multi-tier system, implements the user interface and API, and tests selected behaviors. A descriptive user study could supplement this work by collecting feedback from people seeking support, helpers, community organizations, and administrators. No completed questionnaire or interview results were provided in the project materials used for this report; therefore, the report does not claim such results.

## 3.3 Target Users and Stakeholders

- **Request owners:** people creating or managing a request for assistance.
- **Helpers:** individuals who discover requests, offer assistance, or communicate with request owners.
- **Organizations:** community groups or NGOs represented in the system, subject to verification and role controls.
- **Verifiers and administrators:** authorized staff who review requests, manage reports, and perform administrative tasks.
- **System operators:** people responsible for the API, database, provider configuration, backups, and deployment.

## 3.4 Recommended Data Collection Methods

Before claiming that the app meets user needs, the project team should use a documented method such as:

1. **Questionnaire:** ask prospective helpers and request owners about access, clarity, privacy, and coordination challenges.
2. **Semi-structured interviews:** discuss how users currently create, verify, update, and respond to requests.
3. **Document review:** examine consent, safeguarding, data-retention, and operational policies relevant to the deployment context.
4. **Usability observation:** ask representative participants to complete defined tasks, record completion, errors, and feedback, and obtain informed consent.

Participant count, recruitment method, instruments, consent process, dates, and results must be added only after those activities actually take place.

## 3.5 Agile Software Development Methodology

The project follows an iterative development style informed by Agile principles. Agile development encourages incremental delivery and feedback; Scrum is one formal framework for organizing such work [5]. The project materials show staged iterations that added interface, security, backend, operational, and reliability capabilities. The report does not assert that a formal Scrum team, sprint calendar, or sprint review ceremony was used unless the student can document those activities.

## 3.6 Development Phases

1. **Requirements gathering:** identify actors, expected tasks, data, and constraints.
2. **System design:** define app/API/database responsibilities, user roles, request lifecycle, and interfaces.
3. **Development:** build Flutter screens, NestJS endpoints, Prisma models, admin portal features, and integrations.
4. **Testing:** run automated tests, review API and UI workflows, and address defects.
5. **Deployment preparation:** configure environment variables, database migrations, provider credentials, build artifacts, and user guidance.

## 3.7 Ethical Considerations

Participation in any user study must be voluntary and based on understandable consent. Do not collect real case details for a class presentation without permission. Use synthetic or appropriately de-identified demonstration data. Explain who can see submitted information, what becomes public, how evidence is retained, how a user can request changes or deletion, and how a safety concern is escalated. Avoid presenting verification or risk scores as guarantees. Apply the OCHA/IASC data-responsibility principles to the project’s context and document risks before live operation [1], [2].

## 3.8 Chapter Summary

The project can be described as an iterative applied software-development project. Automated Flutter tests provide some implementation evidence. A user evaluation and broader integration assessment must be separately conducted and documented before reporting user-study conclusions.

# CHAPTER FOUR: REQUIREMENTS GATHERING

## 4.1 Introduction

Requirements identify what the system must do and the qualities it must maintain. The requirements below are based on the project’s implemented screens, backend documentation, and data model. They should be validated with the intended stakeholders before operational use.

## 4.2 Stakeholders and User Needs

| Stakeholder | Main need |
|---|---|
| Request owner | Create and manage a request; control public identity; communicate with helpers; understand status |
| Helper | Find relevant published requests; understand category and location; contact or offer help |
| Verifier | Review submitted requests and supporting information; record a reasoned decision |
| Administrator | Manage accounts, requests, organizations, reports, and audit activity within role permissions |
| Organization | Maintain an organization profile and coordinate permitted support activity |
| Operator | Configure services securely, monitor availability, maintain database and backups |

## 4.3 Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | The system shall allow a user to register, verify an email address, sign in, and recover or refresh an authenticated session according to configuration. |
| FR-02 | The system shall support optional multi-factor authentication and account-security controls. |
| FR-03 | An authenticated user shall be able to create a help request with category, title/description, country/location, amount/currency, and any permitted optional media. |
| FR-04 | A request shall retain a workflow status and shall not be publicly discoverable before the required review decision. |
| FR-05 | A user shall be able to view and manage their own requests and permitted status changes. |
| FR-06 | A visitor/helper shall be able to discover and filter published requests by available criteria. |
| FR-07 | Users shall be able to create or view help offers where allowed. |
| FR-08 | Authenticated users shall be able to create message threads and exchange messages within authorization rules. |
| FR-09 | The system shall provide user-specific notifications and allow applicable notifications to be marked as read. |
| FR-10 | A user shall be able to submit a conduct or safeguarding report. |
| FR-11 | The system shall provide profile, identity-display, referrals, impact, and security-related functions according to user permissions. |
| FR-12 | Authorized roles shall be able to review requests and perform approved administrative actions with audit records. |
| FR-13 | The system shall expose selected organization, project, country-operation, and public-impact information. |
| FR-14 | Payment-related requests shall be treated as intents until the configured provider confirms them through the authoritative confirmation flow. |

## 4.4 Non-Functional Requirements

- **Security:** use server-side authorization, secure password hashing, protected tokens, input validation, rate limiting, HTTPS in production, and restricted administrative routes.
- **Privacy:** minimize data collection, restrict private evidence, protect sensitive identity and safeguarding information, and define retention and deletion rules.
- **Usability:** provide clear navigation, readable status messages, accessible controls, and understandable error, loading, and empty states.
- **Responsiveness:** support compact phone layouts as well as wider tablet/desktop interfaces.
- **Reliability:** use bounded network timeouts and clear recoverable error behavior; avoid presenting uncertain operations as successful.
- **Maintainability:** keep Flutter, admin, API, and database responsibilities separated; manage schema evolution through tracked migrations.
- **Interoperability:** use documented API payloads and stable identifiers for communication between clients and backend.
- **Auditability:** record consequential review, security, and administrative actions where required.

## 4.5 System Scope and Constraints

The user app and admin portal share a NestJS API and PostgreSQL database. Provider integrations depend on server-side credentials and correct deployment configuration. The mobile app cannot directly access private database credentials. A physical phone needs a reachable HTTPS API endpoint or a reachable development server; Android emulator loopback settings do not work for an ordinary physical phone.

## 4.6 Requirements Prioritization

Core priorities are authentication, safe request creation, server-side review, published-request discovery, communication, and administrative access control. Optional integrations such as OCR, identity providers, live exchange rates, push delivery, payment routing, and voice/video require explicit provider configuration and independent acceptance tests. A feature should be labeled “configured” only after the relevant environment and end-to-end test confirm it.

## 4.7 Chapter Summary

The system requirements center on safe request lifecycle management and communication. External-service requirements must be validated per deployment because integration code may be present while the provider remains unconfigured.

# CHAPTER FIVE: SYSTEM DESIGN

## 5.1 Introduction

This chapter describes the architecture, actors, request lifecycle, data entities, and security boundaries used by Helpi.

## 5.2 System Architecture

Helpi uses a client-server architecture with separate presentation clients and a shared API. The Flutter Android/PWA client and Next.js admin portal make requests to the NestJS API. The API enforces authentication and authorization and uses Prisma to access PostgreSQL. Optional services such as email, object storage, payment, OCR, identity checks, sanctions screening, notifications, FX, or communications are reached through server-side integration boundaries.

```mermaid
flowchart LR
  U[Community user] --> F[Flutter Android / PWA]
  A[Admin or verifier] --> N[Next.js admin portal]
  F -->|HTTPS REST / authenticated sockets| API[NestJS API]
  N -->|HTTPS REST| API
  API --> P[Prisma data access]
  P --> DB[(PostgreSQL)]
  API --> S[Private storage adapter]
  API --> X[Configured external providers]
```

The diagram is a logical view. Actual provider availability depends on deployment configuration.

## 5.2.1 Use Case Diagram

```mermaid
flowchart LR
  R[Request owner] --> C((Create and manage request))
  R --> M((Message helper))
  R --> PR((Manage profile and privacy))
  H[Helper] --> D((Discover published requests))
  H --> O((Offer help))
  H --> M
  H --> REP((Submit report))
  V[Verifier] --> REV((Review request))
  V --> SAF((Review safety queue))
  AD[Administrator] --> ADM((Manage accounts and operations))
  AD --> AUD((View audit activity))
```

## 5.2.2 Data Flow Diagrams

### Level 0: Context

```mermaid
flowchart LR
  Owner[Request owner] -->|Request and profile data| Helpi((Helpi platform))
  Helper[Helper] -->|Search, offer, messages| Helpi
  Verifier[Verifier / admin] -->|Review decisions and operations| Helpi
  Helpi -->|Request status and messages| Owner
  Helpi -->|Published request information| Helper
  Helpi -->|Review queue and reports| Verifier
  Helpi <--> Providers[Configured email, storage, payment and other providers]
```

### Level 1: Main processes

```mermaid
flowchart TB
  U[Users] --> AUTH[1. Authenticate and authorize]
  AUTH --> CASE[2. Create or manage request]
  CASE --> DB[(Operational database)]
  CASE --> REVIEW[3. Review and publish]
  REVIEW --> DB
  DB --> DISC[4. Discover published request]
  DISC --> HELP[5. Offer and communicate]
  HELP --> DB
  ADMIN[Verifier/admin] --> REVIEW
  ADMIN --> SAFETY[6. Handle reports and administration]
  SAFETY --> DB
```

## 5.2.3 Sequence Diagram: Request Submission and Publication

```mermaid
sequenceDiagram
  actor Owner as Request owner
  participant App as Flutter app
  participant API as NestJS API
  participant DB as PostgreSQL
  actor Reviewer as Verifier/admin
  Owner->>App: Complete request form
  App->>API: Submit authenticated request
  API->>API: Validate input and permissions
  API->>DB: Save request as under review
  DB-->>API: Request ID and status
  API-->>App: Submission status
  Reviewer->>API: Review request
  API->>DB: Record decision and audit data
  DB-->>API: Updated request status
  API-->>Reviewer: Review result
  App->>API: Browse public requests
  API->>DB: Return published requests only
  API-->>App: Public request list
```

## 5.2.4 User Login Flow

```mermaid
flowchart TD
  A[Open app] --> B{Session available?}
  B -->|Yes| C[Restore profile/session]
  C --> D{Session valid?}
  D -->|Yes| HOME[Show community app]
  D -->|No| E[Refresh or clear session]
  E --> LOGIN[Show sign-in]
  B -->|No| LOGIN
  LOGIN --> F[Submit email and password]
  F --> G{MFA required?}
  G -->|Yes| H[Enter one-time code]
  H --> I[Verify credentials]
  G -->|No| I
  I --> J{Accepted?}
  J -->|No| LOGIN
  J -->|Yes| W[Animated welcome]
  W --> HOME
```

## 5.2.5 Entity Relationship Design

The Prisma schema contains entities for users, help cases, evidence, verification requests, offers, message threads/messages, reports, notifications, refresh sessions, audit/security records, payout destinations, transactions, fraud signals, organizations, help circles, projects, milestones, appeals, country configuration, and optional provider-related records.

```mermaid
erDiagram
  USER ||--o{ HELP_CASE : creates
  USER ||--o{ HELP_OFFER : makes
  USER ||--o{ MESSAGE_THREAD : participates
  HELP_CASE ||--o{ CASE_EVIDENCE : contains
  HELP_CASE ||--o{ VERIFICATION_REQUEST : reviewed_by
  HELP_CASE ||--o{ MESSAGE_THREAD : relates_to
  MESSAGE_THREAD ||--o{ MESSAGE : contains
  USER ||--o{ REPORT : submits
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ AUDIT_LOG : performs
  ORGANIZATION ||--o{ ORGANIZATION_MEMBER : has
  HELP_CIRCLE ||--o{ HELP_CIRCLE_MEMBER : has
  PROJECT ||--o{ PROJECT_MILESTONE : contains
```

This is a simplified relationship view, not a substitute for the complete Prisma schema. Exact keys, optional fields, indexes, and constraints are defined by the schema and database migrations.

## 5.3 User Roles and Access

Roles include community users, helpers, request owners, verifiers, and administrators; some roles can overlap depending on account permissions. Authentication identifies the account, while authorization determines which endpoint or action that account may use. Administrative routes require an authorized administrator. Verifier and administrator actions on sensitive review queues are role-restricted. Private evidence and user-specific records should only be returned to authorized users.

## 5.4 Main Workflows

1. **Account creation:** user submits registration details; API validates data, stores a password hash, and applies configured email verification.
2. **Request creation:** authenticated user submits request details; the request remains in a review state.
3. **Review:** authorized reviewer approves, rejects, or requests more evidence; the decision is recorded.
4. **Discovery:** the public listing returns published requests; helpers can filter and open details.
5. **Communication:** authorized participants exchange messages through the API and authenticated real-time channel.
6. **Payment:** client requests a payment intent; provider confirmation must come from the configured provider's signed webhook before the transaction is treated as completed.
7. **Reporting and administration:** users submit reports; authorized operations staff review and update the status with appropriate audit records.

## 5.5 Security and Privacy Design

Security is layered across the client, API, database, and deployment. Secrets and database credentials stay on the server. Authentication uses password hashing and token/session controls; optional TOTP MFA supports an additional sign-in check. API validation, rate limits, security headers, CORS allowlists, and authorization guards reduce common risks. PostgreSQL migrations include row-level security configuration, while application API access is handled through the private backend connection. Storage uses signed URL boundaries for private files.

Privacy design includes public identity choices, private handling of evidence, restricted reviewer access, private-by-default video until human safety review, and limited public request data. These controls still require a deployment-specific privacy assessment, retention schedule, incident response plan, and security review.

## 5.6 Chapter Summary

Helpi separates client presentation from server authorization and data storage. Its key design principle is that a request must pass the configured review workflow before becoming public, while sensitive information and consequential decisions remain access-controlled.

# CHAPTER SIX: SYSTEM DEVELOPMENT AND IMPLEMENTATION

## 6.1 Introduction

This chapter records the technologies and modules identified in the project files and describes their implementation boundaries.

## 6.2 Development Technologies

| Component | Technology | Role |
|---|---|---|
| Community mobile/web app | Flutter and Dart | Android interface and installable community PWA |
| State and navigation integration | Provider and Flutter widgets | App state and responsive interface composition |
| API | NestJS and TypeScript | Authentication, business rules, REST endpoints, and real-time service boundaries |
| Database | PostgreSQL | Persistent relational data |
| ORM and migrations | Prisma | Schema mapping, generated client, and versioned database changes |
| Operations portal | Next.js | Administrative and trust/safety workflows |
| Realtime messaging | Socket.IO | Authenticated realtime message channel |
| Android packaging | Flutter/Gradle | Release APK generation |

## 6.3 Application Modules

The Flutter screens cover authentication, home, case discovery and creation, case detail, messages, profile, help, notifications, emergency resources, projects, organizations/global center, currency conversion, referrals, offline sync, trust center, and security. The backend includes modules for authentication, cases, communications, currency, documents, fraud, impact, identity verification, messages, network groups, notifications, offers, payments, public data, push, reports, safeguarding, sanctions, security, storage, users, and verification. The admin portal provides operations functions using the same API.

## 6.4 Important Implemented Workflows

### 6.4.1 Request Review

The API creates a request in a review/pending state. The public case listing uses the published status. A reviewer or administrator records the decision using a role-protected endpoint; allowed decisions include verification, rejection, or request for additional evidence. The project documentation describes audit-trail handling for important decisions.

### 6.4.2 Messaging and Notifications

The API provides thread and message endpoints and an authenticated Socket.IO communication layer. Notifications are associated with a user and can be listed and marked read. Actual delivery of push notifications depends on provider setup and should be demonstrated only if configured.

### 6.4.3 Payment Foundation

Payment endpoints support payment intents, payout destinations, attempts, and a transaction ledger foundation. Provider webhook signature verification is part of the documented design. An intent is not proof of money movement. A real payment demonstration requires a configured provider account, valid server-side credentials, signed webhook testing, and appropriate legal review.

### 6.4.4 Privacy, Evidence, and Review Integrations

The backend includes service boundaries for private object storage, evidence registration, signed downloads, OCR, identity checks, sanctions screening, fraud analysis, and safeguarding. Some of these are explicitly designed to return a configuration-required or manual-review response when a provider is unavailable. Do not present these boundaries as completed live checks without provider configuration and test evidence.

## 6.5 Input Validation and Error Handling

The project uses server-side request validation and bounded API timeouts. The Flutter interface includes loading and error behavior intended to avoid ambiguous waiting states. GET operations may retry once for selected network failures; non-idempotent operations should not be treated as safe to repeat automatically. Payment and review outcomes remain server-authoritative.

## 6.6 Implementation Limitations

Current project implementation is dependent on deployment environment variables, database availability, valid migrations, email configuration, and optional provider credentials. The release APK was built for direct Android installation and uses the production API default documented in the client. Its Android release signing configuration currently uses the debug signing key, which is suitable for direct testing but not Play Store release. The APK file is approximately 54.8 MB.

## 6.7 Screenshots of the Implemented System

The following screenshots were captured from the Android app running in a Pixel 9 Pro emulator. The registration screenshot shows the production APK interface. The home, discovery, and request-detail screens use the app's preview build and synthetic sample requests; they do not show real users or live humanitarian cases.

### Figure 6.1: Home dashboard in preview mode

![Helpi home screen with synthetic preview data](docs/screenshots/home.png)

### Figure 6.2: Registration page

![Helpi registration screen](docs/screenshots/registration.png)

### Figure 6.3: Request discovery in preview mode

![Helpi request discovery screen with synthetic preview data](docs/screenshots/explore.png)

### Figure 6.4: Request details in preview mode

![Helpi sample request details screen](docs/screenshots/request-detail.png)

## 6.8 Chapter Summary

Helpi is an implemented multi-tier application with community, API, database, and operations components. Third-party integrations and regulated transactions must be described according to their actual configured status, not simply the presence of adapter code.

# CHAPTER SEVEN: SYSTEM TESTING

## 7.1 Introduction

Testing checks whether selected parts of the implementation behave as expected. The results below reflect the recorded project test run on 3 December 2026 and must not be expanded into claims about all features.

## 7.2 Testing Objectives

- Check selected application state assumptions.
- Confirm the top-level application widget can be created in a Flutter test environment.
- Check a representative emergency screen renders key content and semantics.
- Check the welcome screen fits a phone-sized viewport, shows the expected welcome text, and clears the pending welcome state when continued.
- Identify further integration and user-acceptance tests needed before a public launch.

## 7.3 Test Environment

The tests were run with the project’s Flutter test tooling on the development workstation. A release Android APK was also built successfully. No physical Android device was connected for installation and live interaction. The documented automated suite comprises five Flutter test cases after adding the welcome-screen test.

## 7.4 Automated Test Results

| Test | Expected outcome | Recorded outcome |
|---|---|---|
| AppState initial state | Loading initially; unauthenticated state and demo cases available | Passed |
| Demo case structure | Demo entries contain expected identifiers, titles, categories, and positive amount fields | Passed |
| Emergency screen smoke/semantics | Emergency screen renders its heading, urgent-help action, and category | Passed |
| Helpi app smoke test | Top-level Helpi app widget is present after pump | Passed |
| Welcome screen phone layout and continue action | At 360 × 800 logical test size, welcome content renders without a Flutter exception and Continue clears pending welcome state | Passed |

**Automated result:** five tests passed; no test failure was reported in that run.

## 7.5 Analysis Findings

The full Flutter analyzer reported 50 lint or warning findings in the existing project. A focused analysis of the changed authentication and welcome files completed without analyzer errors; it reported 12 informational lints in existing app-state/auth-screen code and none in the new welcome screen or its test. Lints are maintainability feedback and are not equivalent to test failures, but they should be reviewed before a production release.

## 7.6 Tests Still Required

The current tests do not verify registration against a live API, email delivery, MFA setup end-to-end, request submission and server review, user authorization boundaries, real-time messaging, push delivery, provider-confirmed payments, cross-device layout, offline recovery, database migrations, security, load, or user acceptance. These should be added as unit, API integration, end-to-end, device, security, and user-acceptance tests using safe test accounts and provider sandbox environments.

## 7.7 User Acceptance Testing Plan

Recruit representative helpers and request owners only with consent. Give participants realistic synthetic tasks such as creating a request, finding a published request, checking its status, sending a message, and reporting a concern. Record task completion, errors, time where appropriate, accessibility barriers, and qualitative feedback. Do not enter real sensitive personal information into test accounts. Report participant numbers and results only after the study is conducted.

## 7.8 Chapter Summary

The project has passing automated tests for selected Flutter behavior and a successful release build. The available evidence is a smoke-level functional check, not proof that all system modules or external providers work in production.

# CHAPTER EIGHT: SYSTEM DEPLOYMENT

## 8.1 Introduction

This chapter describes the built artifact and the steps required to prepare a safe, reproducible deployment.

## 8.2 Deployment Architecture

The documented deployment design places the admin portal, community PWA, and NestJS API in a shared web deployment, with PostgreSQL provided by a managed database service. The Android APK is distributed separately. The documented API base URL is `https://helpi-eight.vercel.app/api`; confirm that the deployment is currently available and correctly configured before demonstrating production workflows.

## 8.3 Android Application Build

The release APK was built on 3 December 2026 and copied to the project root as `Helpi-Android.apk` and to the admin public downloads folder. The package size is about 54.8 MB. To install it, transfer the APK to an Android phone, permit installation from the file manager/browser if Android asks, and open the package. Android may show a warning because the APK is sideloaded. The user should install only the APK from a trusted project source.

For future builds from the `frontend` directory:

```powershell
flutter pub get
flutter test
flutter build apk --release --dart-define=API_URL=https://helpi-eight.vercel.app/api
```

For a physical phone connected to a local development backend, replace the production API URL with the development computer’s reachable LAN address and ensure both devices are on the same network. The Android emulator address `10.0.2.2` is emulator-specific and should not be used for a physical phone.

## 8.4 Backend and Database Preparation

Set the required database URLs, strong JWT and encryption secrets, CORS origins, email verification settings, and any provider credentials in the backend’s secret environment. Run the versioned Prisma migrations and verify database status before starting the API. The backend health endpoint and API documentation endpoint can be used for operational checks. Never put database credentials or private provider secrets into Flutter code or public frontend variables.

## 8.5 Security, Privacy, and Operations at Deployment

Before handling real cases or funds, confirm TLS, database backups and restore procedures, environment secrets, role assignments, email verification, signed webhook behavior, evidence access rules, data retention/deletion, incident response, safeguarding escalation contacts, and monitoring. Use provider sandboxes until integration tests pass. Use synthetic data for demonstrations. Restrict admin access and review audit events.

## 8.6 Deployment Evaluation

The local release build succeeded, and the five Flutter tests passed. The device was not connected through ADB, so installation and real-device interaction were not verified in this run. Public availability, email delivery, live provider configuration, and production backend behavior were not independently re-tested as part of the APK build. Record those checks after testing the target environment.

## 8.7 Limitations and Future Improvements

Recommended next steps include broader automated coverage, physical-device testing on multiple Android sizes and versions, accessibility review, API authorization and security testing, monitored provider sandbox tests, clear data-retention controls, deployment health monitoring, and a documented user-acceptance study. Release signing should use a protected production key before Play Store publication.

## 8.8 Chapter Summary

The Android release artifact is available for sideloaded demonstration. A successful APK build does not by itself prove that production services or every feature are operational; deployment-specific checks remain necessary.

# CHAPTER NINE: CONCLUSION AND RECOMMENDATIONS

## 9.1 Introduction

This chapter summarizes the project, draws conclusions from the implemented system and completed tests, and provides recommendations for continued work.

## 9.2 Summary of the Project

Helpi is a community-support platform with a Flutter mobile/web client, a Next.js operations portal, a NestJS API, and PostgreSQL persistence managed with Prisma. It supports user accounts, request creation and discovery, review before publication, offers, messaging, notifications, profiles, organizations, help circles, projects, reports, and security-related workflows. It includes interfaces for payment and other provider integrations, with configuration requirements that must be met before claiming live operation.

## 9.3 Conclusion

The project demonstrates how a multi-tier application can organize support requests and connect request owners with potential helpers through mobile and web interfaces. A server-managed review workflow helps control when requests become public, while role-based controls and privacy boundaries are important for handling sensitive data. The recorded five Flutter tests and successful Android release build provide evidence that selected UI/state behaviors execute and the Android package compiles.

The tests are limited and do not establish the reliability, safety, or effectiveness of every feature. Helpi does not guarantee that requests are genuine, that helpers will respond, that assistance will be delivered, or that payments will complete. Those claims require operational controls and further evaluation.

## 9.4 Recommendations

1. Conduct documented usability testing with representative participants and consent.
2. Expand automated tests to cover the request lifecycle, messaging, authorization, registration, and API failures.
3. Test the application on real Android phones and tablets, including limited-connectivity conditions.
4. Complete a privacy and safeguarding review, including retention, deletion, consent, and incident procedures.
5. Configure payment and identity-related providers in sandbox environments and verify all webhook and failure paths before live use.
6. Keep the review process human-accountable; use fraud signals as investigation aids rather than final accusations.
7. Replace debug signing with protected release signing before store distribution.
8. Track and resolve analyzer lints and security findings as part of release readiness.
9. Monitor the backend, maintain encrypted backups, and periodically test restoration.

## 9.5 Future Work

Future development can include improved accessibility, localization, validated notification delivery, stronger reviewer dashboards, richer test automation, controlled offline behavior, field evaluation, and safe integration with additional payment or identity providers where permitted. Any expansion should be preceded by threat modeling and data-protection review.

## 9.6 Chapter Summary

Helpi provides an implemented foundation for organizing community assistance requests and interactions. The work is suitable for demonstration of mobile/full-stack development, while broader testing and provider configuration remain necessary before operational claims are made.

# REFERENCES

1. United Nations Office for the Coordination of Humanitarian Affairs, Centre for Humanitarian Data. (2025). *Data Responsibility*. https://centre.humdata.org/data-responsibility/
2. Inter-Agency Standing Committee. (2023). *Operational Guidance on Data Responsibility in Humanitarian Action* (2nd ed.). https://centre.humdata.org/revised-iasc-operational-guidance-on-data-responsibility-in-humanitarian-action/
3. Flutter team. (n.d.). *Flutter architectural overview*. https://docs.flutter.dev/resources/architectural-overview
4. NestJS. (n.d.). *NestJS documentation: First steps*. https://docs.nestjs.com/first-steps
5. Schwaber, K., & Sutherland, J. (2020). *The Scrum Guide*. https://scrumguides.org/scrum-guide.html
6. PostgreSQL Global Development Group. (n.d.). *PostgreSQL documentation*. https://www.postgresql.org/docs/
7. Prisma. (n.d.). *Prisma documentation*. https://www.prisma.io/docs
8. OWASP Foundation. (n.d.). *OWASP Application Security Verification Standard*. https://owasp.org/www-project-application-security-verification-standard/
9. Helpi project source and technical documentation. (2026). Flutter frontend, NestJS backend, Prisma schema and migrations, README, release notes, and deployment notes. Project repository.

# APPENDIX A: USER GUIDE

## A.1 Signing up and signing in

1. Open Helpi and choose account creation.
2. Enter the requested name, email address, and password.
3. Complete any email verification step shown by the environment.
4. Sign in with the registered email and password. Enter an MFA code if the account requires one.
5. Review the animated welcome screen and continue to the app.

## A.2 Creating a support request

1. Sign in and open the request/help creation workflow.
2. Enter a clear title and description and choose the most suitable category.
3. Enter only information appropriate for public display; do not put private identity documents or sensitive details in a public description.
4. Provide location and amount/currency information requested by the form.
5. Submit the request and note that it may remain under review until an authorized reviewer acts.

## A.3 Finding and responding to requests

1. Open Explore/Find Help.
2. Browse or filter published requests.
3. Open a request to review its visible details and status.
4. Use the available offer or messaging action if you wish to help.
5. Treat payment intent screens as requests to begin a process; rely on provider confirmation, not a client message, to establish a completed transaction.

## A.4 Profile and safety

Review profile and security settings. Use the report or safeguarding workflow for a safety concern. Avoid sharing another person's private information without consent. Use the organization/admin functions only with the role and authorization assigned to your account.

# APPENDIX B: PRESENTATION NOTES

## B.1 Suggested 5–7 minute presentation

1. **Problem (45 seconds):** support requests and helpers can be scattered across channels, making discovery and follow-up difficult.
2. **Solution (45 seconds):** Helpi provides a mobile app and shared API for requests, discovery, communication, and review.
3. **Architecture (60 seconds):** Flutter app and PWA → NestJS API → PostgreSQL/Prisma; Next.js admin portal uses the same API.
4. **Demonstration (2–3 minutes):** show sign-in/welcome, home and explore, one sample request, messages/profile/security, and explain that new requests require review before publication.
5. **Security and limitations (60 seconds):** explain account security, private evidence boundaries, human review, and that payment/provider code requires configuration and confirmation.
6. **Testing (30 seconds):** five Flutter tests passed; name their scope and state clearly that physical-device and full user-acceptance testing are still required.
7. **Conclusion (30 seconds):** Helpi provides a working technical foundation and planned next steps.

## B.2 Likely examiner questions

**Why Flutter?** It allows one Dart codebase to support Android and web interfaces and provides responsive UI widgets.

**Why use a backend API instead of connecting the app directly to PostgreSQL?** The API keeps database credentials server-side and centralizes validation, permissions, business rules, audit actions, and provider integrations.

**How does Helpi reduce unsafe publication?** New requests enter a review state and are not included in public discovery until an authorized reviewer changes their state to published.

**Does a fraud signal prove that a user is fraudulent?** No. It is an investigation signal; a consequential decision requires authorized human review.

**Does the app guarantee a donation or payment?** No. Creating a payment intent does not move money. A configured regulated provider and authoritative signed confirmation are required.

**What has been tested?** Five automated Flutter tests passed. They cover selected state and widget behaviors; they do not prove every integration or feature works in production.

**What are the next steps?** Real-device testing, broader API and authorization tests, a consent-based user evaluation, provider sandbox tests, security review, and production signing.

