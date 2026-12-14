---
name: platform
description: How the Float platform fits together — what documents, document libraries, folders, confirmations, trades, trade matches, breaks, workflows, review tasks, tickets (issues, projects, initiatives, cycles, labels), comments, CRM clients, contacts, structures, portfolios, books and datasets are, how they relate to each other, and where each one lives in the Float web app. Use this skill when the user asks how Float works, what a library, workflow, break, cycle, MCA, recap or book is, how one Float object relates to another, where to find something in Float, wants a link to open something in Float, or asks a question that spans two areas ("the issues on this confirmation", "this client's projects", "the tasks behind this trade") — and before answering any Float question with links to the app.
---

# The Float platform

Float is a derivatives trading and operations platform. An organization (usually a fund) books trades against
counterparties, receives the confirmations that document them, reviews those confirmations through workflows, tracks
work and breaks as tickets, and keeps documents and client relationships alongside. The Float web app is where
people do this by hand; the Float MCP tools are the same actions for Claude.

## Map

```
Organization ── entities (party 2) ── counterparty relationships (party 1)
 │             └ portfolios → books (trading accounts) → strategies; traders
 │
 ├ Trades ── grouped into deals (versions) and structures (how trades are created and edited)
 │    ▲ matched by a trade match ◄── Party 1 trade extracted from a CONFIRM document
 │
 ├ Document libraries ─ folders ─ documents (CONFIRM, CONFIRM_TEMPLATE, MASTER_CONFIRMATION, NOTE, MEETING_NOTE, …)
 │    documents link to documents (confirm → template / MCA / master agreement / ISDA definitions)
 │
 ├ Workflows ─ tasks      one review workflow per confirmation; tasks are the review steps
 │
 ├ Tickets: initiative ⊃ project ⊃ issue ⊃ sub-issues; issues sit in a cycle (sprint) and carry labels
 │    an issue can be about one resource: a document, trade, trade match, field, task or opportunity
 │    breaks are issues on a trade match; legal deviations are issues on a confirmation document
 │
 ├ Comments on any resource (document, trade, trade match, issue, deal, opportunity)
 │
 └ CRM: clients = relationships to other organizations ─ contacts ─ the client's own document library
        ─ projects the client collaborates on
```

Read the references for detail, when the question needs it:

| File | When |
| --- | --- |
| `references/objects.md` | What an object is, how it links to others, which tool reads or writes it. |
| `references/confirmations.md` | Anything about confirmations, matching, breaks, review workflows and tasks, recaps. |
| `references/app-links.md` | Building a link into the Float web app. |
| `references/glossary.md` | An abbreviation or term (FXO, MCA, book, PO, RAG, …). |

## Conventions

- **Party convention:** on every trade and confirmation, party 1 is the counterparty (usually the dealer) and party
  2 is the user's own organization.
- **Ids are opaque.** Take them from tool results; never invent or guess one. Where a tool takes people, projects,
  cycles, labels or clients by name, pass the name as the user said it and let the tool resolve it.
- **Keep domain tokens verbatim:** short codes (MSIP, GS), product abbreviations (DBO, FXO, NDF), allocation strings
  (`ADMIN_EQ/AMER/AMER`), references and ids. Never expand or "correct" them.
- **Search before you create**, so a duplicate document or ticket is not raised.
- **Report coverage the way the tool did:** "40 matched, 10 shown" — never present a page as the whole population.
  Never fill a field from a neighbouring result; results that look alike are often different trades.
- **Link what you name.** When an answer names a document, ticket, client, library, trade or task and you have its
  id, link it into the web app (see `references/app-links.md`). Carry the id as well — it is how the user and you
  refer to it next.
- **Business language:** the user is an operations, trading or client professional. Say "document uploaded", not
  storage keys or internal wiring.

## What the MCP tools cannot do (yet)

Say so plainly and give the app link instead — never try to approximate it with another tool:

| The user wants to | Where to do it |
| --- | --- |
| Approve, reject, assign or sign a review task; dispute or return a confirmation | The document's Review tab, `/documents/{id}/review`, or `/documents/{id}/sign/{taskId}` |
| Book, amend or unwind a trade; create or edit a structure | Sterling in the app (`/chat/new`) or `/structures/{id}` |
| Post a comment on a document, trade or match; resolve, edit or @mention in any comment | The object's page (documents: `/documents/{id}/comments`). Commenting on a ticket works: `add_ticket_comment`. Reading comments works: `get_confirmation_review`, `get_ticket`, or `query_resources("COMMENT")` filtered on `resource.id`. |
| Raise an issue *on* a document, trade match or task (so it shows on that object) | The document's Issues tab, `/documents/{id}/issues`. `create_ticket` can raise the issue, but cannot attach it to the object — put the object's name and link in the description and tell the user. |
| Contacts, opportunities, meetings | `/crm/clients/{organizationId}/{contacts\|opportunities\|meetings}` |
| Send or reply to email | `/mail/{id}`. Reading an email works: `get_resources("EMAIL_MESSAGE", [id])`. |
