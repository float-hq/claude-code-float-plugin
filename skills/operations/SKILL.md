---
name: operations
description: Look up Float trading and operations data — booked trades, trade confirmations and their review status, confirmation workflows and review tasks, securities, structures and portfolio books, and document search. Use this skill when the user asks about trades with a counterparty, a trade by id or reference, whether a confirmation has been signed, matched or disputed, what review tasks are outstanding or who they sit with, which confirmations are awaiting signature, a security by ticker or ISIN, a structure's fields or validation, or wants to find documents by their content in Float.
---

# Float trades and operations

For how these objects connect — the confirmation chain, review workflow steps and states, linked governing documents
— and for building app links, load the `platform` skill (`references/confirmations.md`, `references/app-links.md`).

## Follow the Knowledge Base

Before reviewing a confirmation, checking or reconciling a trade, triaging a break or review task, or writing up
findings, load the `knowledge-base` skill: find the organization's procedure or playbook for that task with
`browse_knowledge_base`, read it and follow it. The guidance below applies where it is silent.

## How this connects

- A **CONFIRM document** is analysed into a **party 1 trade**, which a **trade match** pairs with the organization's
  **party 2 trade**. **Breaks** are issues on the match (a sub-issue per mismatched field).
- Each confirmation has exactly one **review workflow** (states ANALYZING … AWAITING_SIGNATURE … COMPLETED,
  IN_DISPUTE); its **tasks** are the review steps — operations, then valuations / legal / trading, then authorized
  signatory, then return. "Open" tasks are PENDING, TO_DO or IN_PROGRESS.
- A confirmation is **linked** to its template, and through it to its MCA, master agreement and ISDA definitions.
- **Structures** are how trades are created and edited; portfolios hold **books** (trading accounts), books hold
  **strategies**.

## Conventions

- **Party convention:** on every trade and confirmation, **party 1 is the counterparty** (usually the dealer) and
  **party 2 is the user's own organization**. "Trades with Goldman" means party 1 is Goldman.
- Ids are opaque; take them from results, never invent them.
- `get_session_context` lists the organization's entities, counterparties, portfolios and traders with their ids —
  useful before narrowing a trade question.

## Tools

| Question | Tool |
| --- | --- |
| Find trades ("EUR/USD forwards with JPM last week") | `search_trades(trade_query)` — pass the request verbatim; it reports the filter it ran. |
| One trade in full | `get_trade(trade_id)` |
| A confirmation and its template / master agreement / definitions | `get_confirmation(document_id)` |
| Where a confirmation stands: workflow, trade matches, comments, breaks | `get_confirmation_review(document_id)` |
| Confirmations by state ("awaiting signature with Goldman") | `search_workflows(query)` |
| Review tasks ("what's outstanding for ops, oldest first") | `search_tasks(query)` |
| Documents by content or attributes | `list_document_libraries()`, then `search_documents(query, library_ids)` |
| Read a document | `read_document(document_id)` |
| A security by ticker, ISIN, FIGI or name | `search_securities(query)` — prefer a single `exact` match; otherwise use context or ask. |
| A structure's trades and editable fields; its validation errors | `get_structure`, `validate_structure` |
| Books (trading accounts) and strategies under a portfolio | `lookup_portfolio_resources(portfolio_id, resource_types)` |

## Answering well

- Searches page: each result says how many matched and how to read the next page. Answer population questions
  ("how many", "which are oldest") only after reading enough of them, and say when you stopped early.
- `search_documents` lists documents that matched the filter but had no passage for the content query; they are
  still part of the answer.
- Link what you report: a confirmation to `/documents/{id}/review` (breaks: `/documents/{id}/issues`), an open
  signatory task to `/documents/{id}/sign/{taskId}`, a trade to `/trades?id={id}`, the queue to `/tasks` — base URL
  and patterns in the platform skill's `references/app-links.md`. Keep the ids alongside.
- Breaks live on the trade match: `get_confirmation_review` returns them; `search_tickets` does not.
- These tools read only. Approving, rejecting, assigning or signing a review task, disputing or returning a
  confirmation, commenting, and booking, amending or editing structures are not available here — say so and give
  the task and document ids with the link to the page where the user can do it, rather than attempting it through
  another tool.
