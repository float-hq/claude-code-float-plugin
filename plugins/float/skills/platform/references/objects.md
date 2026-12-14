# Float objects and how they connect

Each entry: what it is, what it links to, how to read or change it from Claude Code, and where it lives in the web
app (paths are relative to the app base URL — see `app-links.md`).

## Organization, entities, counterparties

- **Organization** — a company on Float: the user's own (usually a fund), its clients, dealers and fund
  administrators. Every tool acts inside one current organization (`get_session_context`, `list_organizations`).
- **Entity** — a legal entity, identified by LEI. The organization's own entities are **party 2** on its trades.
- **Counterparty relationship** — the organization's relationship with a dealer's entity (short code such as GS or
  MSIP, authorized signatory, role). The dealer is **party 1** on trades and confirmations.
- Read: `get_session_context` (entities, counterparties, portfolios, traders with ids);
  `query_resources("ENTITY" | "COUNTERPARTY_RELATIONSHIP")`.
- App: `/settings/organization/{orgId}/counterparties/{id}`, `/settings/organization/{orgId}/entities`.

## Portfolios, books, strategies, traders

- **Portfolio** groups **trading accounts**; a trading account is what people call a **book**; each book has
  **strategies**. A trade's allocation is portfolio / book / strategy / trader, often written as one string such as
  `ADMIN_EQ/AMER/AMER` — keep it verbatim.
- Read: `get_session_context` (portfolios, traders), `lookup_portfolio_resources(portfolio_id, …)` (books and
  strategies of one portfolio), `query_resources("PORTFOLIO" | "TRADING_ACCOUNT" | "STRATEGY")`.
- App: `/settings/organization/{orgId}/portfolios/{portfolioId}`.

## Trades, deals, structures

- **Trade** — one booked derivative: party 1, party 2 (each with entity, portfolio, book, strategies), product, trade
  date, status, identifiers. Its `documentation` points at the documents that govern it (confirmation, template,
  MCA, master agreement, ISDA definitions).
- **Deal** — groups the versions of a trade over its lifecycle (amendments, unwinds); it has one live trade.
- **Structure** — a named bundle of trades with validation results. **Trades are created and edited only through
  structures** (hedges are grouped with the trades they hedge). Booking a structure creates the trades.
- **Trade match** — links a party 1 trade (extracted from a confirmation) to a party 2 trade (the organization's own
  booking), with a score and field-by-field metrics. See `confirmations.md`.
- Read: `search_trades`, `get_trade`, `get_structure`, `validate_structure`; datasets such as `FLOAT_TRADE_DATA`,
  `FLOAT_TRADE_MATCH_DATA` via `query_dataset`. Writes (create, amend, book, unwind) are not available over MCP.
- App: `/trades?id={tradeId}`, `/structures/{id}`.

## Documents

- **Document** — any file or written content: `name`, `type`, the **library** it is in, optional **folder**, owner,
  and type-specific `data`. Types:
  - Trade and legal: `CONFIRM`, `CONFIRM_TEMPLATE`, `RECAP`, `MASTER_CONFIRMATION` (MCA), `MASTER_AGREEMENT`,
    `ISDA_DEFINITIONS`, `NDA`, `REDLINE`, `LOAN_AGREEMENT`, `SIGNATURE`
  - Written: `NOTE`, `MEETING_NOTE`, `NOTE_TEMPLATE`, `REPORT`, `TRANSCRIPT`, `ARTICLE`
  - Knowledge: `PROCEDURE`, `PLAYBOOK`, `AGENT_GUIDE`, `DECISION`, `PROFILE`, `GLOSSARY`, `REFERENCE`, `POLICY`
  - Data files: `TRADE_FILE`, `VALUATION_FILE`, `MARKET_DATA_FILE`, `PORTFOLIO_REFERENCE_DATA_FILE`
  - Other: `ATTACHMENT` (files attached to tickets and comments), `OPENAPI`, `FOLDER`
- A CONFIRM's data holds its parties, the party 1 trades extracted from it, and its review **workflow**. An MCA's
  data holds its related agreements. Notes, meeting notes, transcripts and reports carry a **client relationship**
  block (client, contacts, meeting, project) — that is how written content is tied to a CRM client.
- **Document links** connect documents to documents: `RELATED`, `AMENDMENT`, `SUPERSEDES`, `ATTACHMENT`. The main
  one: a confirmation is linked to the template it was struck under (made by template auto-matching), and through
  it to its MCA, master agreement and ISDA definitions.
- Read: `search_documents` (by content or attributes), `read_document`, `list_library_documents`,
  `get_confirmation` (a confirm with its linked documents), `query_resources("DOCUMENT")`.
  Write: `create_document` (Markdown notes, meeting notes, reports, transcripts, articles and knowledge documents),
  `update_document` (rename a note, meeting note or knowledge document, or replace its content).
- App: `/documents/{id}`, with tabs `/documents/{id}/{overview|review|trade|issues|comments|activity}`.

## Document libraries and folders

- **Library** — a collection of documents; technically a dataset of type DOCUMENT, so libraries also show up in
  `list_datasets`. A library can be restricted to certain document types.
  - System libraries hold the confirmation domain: confirms, confirm templates, master confirmations (MCAs), master
    agreements, ISDA definitions, signatures. Their ids look like `{ORG}_CONFIRMS`, `{ORG}_CONFIRM_TEMPLATES`, …
  - The **Knowledge Base**, `{ORG}_KNOWLEDGE_BASE`, holds the organization's procedures, playbooks, agent guides,
    glossaries and policies; agents follow it before creating records (the `knowledge-base` skill).
    `browse_knowledge_base` shows it as a tree; `create_knowledge_folder` adds folders.
  - Each CRM client can have its own library (its Documents tab), created the first time something is saved to it.
  - Teams create other libraries (research, meeting notes, reports, …) with `create_document_library(name, description)`;
    a library that already has that name is reused.
- **Folder** — organizes documents inside one library; folders nest. `query_resources("DOCUMENT_FOLDER")`.
- Read: `list_document_libraries`, `list_library_documents(library=… | client=…)`.
- App: `/documents/libraries/{libraryId}`, a folder `?folder={folderId}`; the confirmation lists
  `/documents/confirms`, `/documents/templates`, `/documents/mcas`, `/documents/master-agreements`,
  `/documents/isda-definitions`.

## Workflows and tasks

- **Workflow** — one run of a process, with a type, a state and tasks. Types include confirmation review, template
  review, recap analysis, document analysis, trade capture and affirmation. A confirmation review workflow belongs
  to exactly one CONFIRM document (and the document points back at it).
- **Task** — one step of a workflow (operations review, legal review, authorized signatory, …), assigned to a person
  or a team, with dependencies on other tasks.
- Automations (`/automations`) are the definitions workflows are started from.
- Read: `search_workflows`, `search_tasks`, `get_confirmation_review`, `query_resources("WORKFLOW" |
  "WORKFLOW_TASK" | "WORKFLOW_DEFINITION")`. Acting on a task (assign, complete, reject, sign) is app-only.
- App: `/tasks` (the queue), the document's Review tab `/documents/{documentId}/review`, signing
  `/documents/{documentId}/sign/{taskId}`, `/automations/{definitionId}`.

## Tickets: initiatives, projects, issues, cycles, labels

- **Initiative** — the strategic container projects roll up to. Status BACKLOG, IN_PROGRESS, COMPLETED, CANCELLED.
- **Project** — groups issues; belongs to initiatives; has priority, RAG status, dates and **collaborators** (other
  organizations, by relationship such as CLIENT or VENDOR — this is how a client's projects are found).
- **Issue** — a single work item: bug, support request, task, break. Has a project, a **cycle**, labels, assignee
  (person or team), priority, RAG status, dates, and an issue type (SUPPORT, FEATURE, AUTOMATION). An issue can
  have a **parent issue** (sub-issues) and can be **about one resource**: a document, trade, trade match, data
  field, task or opportunity.
  - Breaks: an issue on a trade match, with a sub-issue per mismatched field.
  - Document issues: raised from a document's Issues tab, including AI legal-deviation findings on a confirmation.
- **Cycle** — a time-boxed sprint (PLANNED, CURRENT, COMPLETED, CANCELLED) for a team. Unfinished issues roll into
  the next cycle.
- **Label** — tags tickets.
- Attachments on a ticket are ATTACHMENT documents.
- Read: `search_tickets`, `get_ticket`, `list_cycles`, `query_resources("ISSUE" | "PROJECT" | "INITIATIVE" | "CYCLE"
  | "LABEL")`. Write: `create_ticket`, `update_ticket` (cannot set the resource an issue is about).
  Breaks do not come back from `search_tickets`; use `get_confirmation_review`.
- App: `/track/issues/{id}`, `/track/projects/{id}`, `/track/initiatives/{id}`, lists `/track/issues`,
  `/track/cycles`, `/track/labels`.

## Comments

- A threaded message on one resource — a document, trade, trade match, issue, deal or opportunity — with mentions,
  attachments and a status (DRAFT, OPEN, RESOLVED). Automation can post comments too (for example a template match
  summary on a confirmation).
- Read: `get_confirmation_review` (a confirmation's comments), `get_ticket` (a ticket's comments),
  `query_resources("COMMENT", filter on resource.id)`.
- Write: `add_ticket_comment` posts a comment or reply on an issue, project or initiative. Commenting on other
  resources, mentions, attachments and resolving are app-only.
- App: the resource's page (documents: `/documents/{id}/comments`).

## CRM: clients, contacts, opportunities, meetings

- **Client** — a relationship between the user's organization and another organization. It has a type (CLIENT,
  PROSPECT, VENDOR, PARTNER, INVESTOR, COMPETITOR, FUND_ADMINISTRATOR), health (RAG), an owner (relationship
  manager), a coverage team and a start date. There are two ids: the **relationship id** and the client's
  **organization id**; `search_clients` returns both.
- **Contact** — a person (or mailbox) at the client. Documents in the client's library can be tagged with contacts.
- **Client library** — the client's Documents tab; notes saved there are tagged to the client.
- **Projects** — projects with the client as a collaborator show on the client's Projects tab.
- **Opportunities** and **meetings** (calendar events) also hang off the client; they are app-only today.
- Read: `search_clients`, `list_library_documents(client=…)`, `search_tickets` for projects by name.
  Write: `create_document(client=…)`, `update_document` (notes and meeting notes).
- App: `/crm/clients/{organizationId}`, tabs `/crm/clients/{organizationId}/{contacts|meetings|opportunities|projects|documents}`,
  `/crm/contacts/{id}`, `/crm/meetings/{id}`. The client page takes the **organization id**, not the relationship id.

## Email and recaps

- **Email message** — mail received or sent through Float (subject, from, to, body, attachments). A **recap** is a
  trade recap email from a dealer; it starts a RECAP workflow, Sterling structures the trade from it, and the
  structure is booked from there. See `confirmations.md`.
- Read: `get_resources("EMAIL_MESSAGE", [id])`, `query_resources("EMAIL_MESSAGE")`. Sending is app-only.
- App: `/mail/{id}`, `/inbox/recaps`.

## People and groups

- **Person** — a user on the platform. **Group** — a set of people; an organization's **teams** are groups, and
  tasks, issues, cycles and client coverage can be assigned to a team.
- Read: `list_people` (names ↔ ids, "me"), `get_session_context`, `query_resources("PERSON" | "GROUP")`.
- App: `/settings/organization/{orgId}/people`, `/settings/organization/{orgId}/teams/{teamId}`.

## Datasets

- A dataset is a table Float can filter, sort and group: relational, time-series or DOCUMENT (a library). The
  platform datasets mirror the objects above, for example:

| Dataset | Rows |
| --- | --- |
| `FLOAT_TRADE_DATA`, `FLOAT_DEALER_TRADE_DATA` | Booked trades; dealer-side trades |
| `FLOAT_TRADE_MATCH_DATA` | Trade matches |
| `FLOAT_CONFIRM_DOCUMENT_DATA`, `FLOAT_DOCUMENT_DATA` | Confirmation documents; all documents |
| `FLOAT_CONFIRM_WORKFLOW_DATA`, `FLOAT_WORKFLOW_TASK_DATA` | Confirmation review workflows; their tasks |
| `FLOAT_ISSUE_DATA`, `FLOAT_ISSUES_BREAKS_DATA` | Issues; breaks |
| `FLOAT_PROJECT_DATA`, `FLOAT_INITIATIVE_DATA`, `FLOAT_CYCLE_DATA` | Projects, initiatives, cycles |
| `FLOAT_COMMENTS_DATASET` | Comments |
| `FLOAT_CONTACT_DATA`, `FLOAT_OPPORTUNITY_DATA`, `FLOAT_CALENDAR_EVENT_DATA` | CRM contacts, opportunities, meetings |
| `FLOAT_MAIL_DATA` | Email |
| `FLOAT_VALUATIONS_DATA`, `FLOAT_ASSET_DATA` | Valuations; securities |

  Not every dataset is queryable by every user — `list_datasets` says which are, and only those can be read.
- Read: `list_datasets`, `get_dataset_schema`, `query_dataset`.
- App: `/data`.
