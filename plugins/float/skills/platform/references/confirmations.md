# Confirmations, matching, breaks and review

## What a confirmation is

A **confirmation** is a legal document sent by a counterparty (party 1, typically a bank) that formally records the
terms of a derivatives trade. The organization (party 2, typically a fund) receives it and must review, verify and
sign it before returning it to the counterparty.

## The chain

```
CONFIRM document ──analysed──► party 1 trade (the dealer's version of the terms)
        │                              │
        │                         trade match ◄── party 2 trade (the organization's own booking)
        │                              │            score + field-by-field comparison
        │                              └── breaks: an issue on the match, a sub-issue per mismatched field
        ├── review workflow (exactly one) ── tasks (the review steps)
        ├── comments from reviewers
        ├── issues on the document (e.g. AI legal-deviation findings)
        └── links to its template ─► MCA ─► master agreement, ISDA definitions
```

- **Document** — the confirmation PDF. On upload Float extracts the trade details (product, trade date, parties,
  economics) into the **party 1 trade**.
- **Party 2 trade** — how the organization booked the trade on its blotter.
- **Trade match** — links the party 1 trade to the party 2 trade; both sides agreeing is what "matched" means.
- **Breaks** — formal issues raised against a trade match when party 1 and party 2 terms disagree. They are tickets
  (issues) attached to the match, not to a project, so `search_tickets` does not return them;
  `get_confirmation_review` does.
- **Linked governing documents** — template auto-matching finds the CONFIRM_TEMPLATE the confirmation was struck under
  and links them; the template sits under a master confirmation (MCA), which references the master agreement and
  ISDA definitions. Float then compares the confirm against them and records material deviations as issues on the
  document. `get_confirmation` returns the linked documents; reading the confirm's own file only shows what it says
  about itself, not what it was actually linked to.

## The review workflow

One confirmation review workflow per CONFIRM document, from upload to return. Its tasks:

| Step | What happens | Depends on |
| --- | --- | --- |
| Language checks (Float review) | Automated checks on legal wording (calculation agent wording, party names, …); pass/fail with reasons | — |
| Operations review | Ops verifies the document and trade details | — |
| Valuations review | Economic terms and pricing | Operations review |
| Legal review | Legal language and clauses | Operations review |
| Trading review | The desk confirms terms match expectations | Operations review |
| Authorized signatory | Final sign-off | All review tasks |
| Return confirmation | The signed document goes back to the counterparty | Signature |

Which steps exist is configured per organization (review configurations), so read the actual tasks rather than
assuming all of these.

- **Workflow states:** ANALYZING, DRAFT, IN_REVIEW, AWAITING_SIGNATURE, PENDING_RETURN, REJECTED, REQUIRES_PASSWORD,
  COMPLETED, CANCELLED, IN_DISPUTE.
- **Task statuses:** PENDING, TO_DO, IN_PROGRESS, COMPLETED, REJECTED, CANCELLED. "Open" or "outstanding" means
  PENDING, TO_DO or IN_PROGRESS.
- **Task keys** are snake_case versions of the step, e.g. `operations_review`, `authorized_signatory`; keys vary by
  organization (legal review can be split into several), so in `search_tasks` name the step in words and let the
  query planner match it.
- Tasks are assigned to a person or a team; "days open" is the task's age.

## Which tool for which question

| Question | Tool |
| --- | --- |
| Where does this one confirmation stand — tasks, who holds them, matches, breaks, comments, language checks | `get_confirmation_review(document_id)` |
| Which template / MCA / master agreement / definitions govern it; compare it to them | `get_confirmation(document_id)` |
| Confirmations by state ("awaiting signature with Goldman", "in dispute") | `search_workflows(query)` |
| The review queue ("what's outstanding for ops, oldest first", "who has the most open reviews") | `search_tasks(query)` |
| The trade itself | `search_trades`, `get_trade` |
| Find confirmations by what they say | `search_documents` over the confirms library |

When presenting one confirmation, a short header (workflow state, counterparty, product, trade date) followed by
tables works best: tasks (Task, Status, Assigned to, Completed by, Depends on, Completed), comments (Status, Author,
Date, Message), issues (Issue, Status, Priority, Reported by, Date — sub-issues under their parent). Link the
document's Review tab and, for open signatory tasks, the signing page.

## What happens in the app, not here

Approving, rejecting, assigning or signing a task, disputing a confirmation, returning it to the inbox, and posting
comments are done in the document's Review tab (`/documents/{id}/review`, signing at
`/documents/{id}/sign/{taskId}`). Give the user the task and document ids and the link.

## Recaps and booking

A **recap** is a trade recap email from a dealer. When one reaches the recap mailbox, a RECAP workflow runs and opens
a Sterling conversation with the email attached; Sterling turns it into a **structure**, which the user books to
create the trades. Booking, amending and unwinding (lifecycle actions on a deal) run through structures in Sterling
or the app — not over MCP. Recaps arrive in `/inbox/recaps`; confirmations in `/inbox/confirms`.
