---
name: tickets
description: Work with Float tickets — issues, projects, initiatives and cycles (sprints). Use this skill when the user asks what issues they have, what is open, assigned, blocked or overdue, what is in the current or next sprint or cycle, wants to look up a ticket, raise or create an issue, project or initiative, update a ticket's status, priority, assignee, project, cycle, dates or labels, comment on or reply to a ticket, add a note or update to an issue, or asks how a sprint is progressing in Float.
---

# Float tickets

## How this connects

- **Initiative ⊃ project ⊃ issue.** Projects roll up to initiatives; issues belong to a project and can have a
  parent issue (sub-issues). Projects can list other organizations as **collaborators** — that is how a CRM client's
  projects are found.
- Issues are planned into a **cycle** (sprint) for a team; unfinished issues roll into the next cycle. **Labels** tag
  tickets. Assignees are people or teams.
- An issue can be **about one resource** — a document, trade, trade match, task or opportunity. Breaks are issues on a
  trade match; legal-deviation findings and issues raised from a document's Issues tab are issues on that document.
  `create_ticket` and `update_ticket` cannot set that resource yet.
- For the full model and app links, load the `platform` skill.

## Tools

| Tool | Use |
| --- | --- |
| `search_tickets(query, ticket_types, max_results, page)` | Natural-language search. Status, priority, project, cycle, assignee, label and date constraints become filters; the rest is searched against descriptions. |
| `get_ticket(ticket_id)` | One ticket in full: fields, project, cycle, initiatives, parent and sub-issues, labels, comments. |
| `list_cycles(statuses)` | Cycles (sprints) with dates, status and issues done. |
| `list_people(name \| ids)` | Who is in the organization; turns person ids into names. |
| `create_ticket(...)` | Raise an issue, project or initiative. **Writes to Float.** |
| `update_ticket(ticket_id, ..., clear)` | Change fields on one ticket. **Writes to Float.** |
| `add_ticket_comment(ticket_id, message, reply_to)` | Post a comment on a ticket as the user, or reply in one of its threads. **Writes to Float.** |

## Searching

- Pass the user's request through as the query, keeping the topic words: "open high-priority issues in the
  Confirmations project about settlement breaks".
- "My …" works: the server knows who the caller is. "This cycle", "current sprint" and "next sprint" resolve to the
  right cycle.
- Results page. When the question is about a whole population ("how many", "who has the most"), raise
  `max_results` or read further pages before answering. Tickets that matched the filter but not the content search
  are listed separately — they still count.
- Breaks raised against a confirmation or trade match are not in search results; use `get_confirmation_review` or
  `get_ticket` by id.

## Creating and updating

- **Follow the Knowledge Base first.** Before creating or writing up an initiative, project or issue, load the
  `knowledge-base` skill: find the organization's procedure for that kind of ticket (often under a `Tickets` folder)
  with `browse_knowledge_base`, read it and follow it — its sections, what to search first and which fields to set.
  The rules below apply where it is silent.
- Search first when the user describes something that may already exist, so a duplicate is not raised.
- Pass people, projects, cycles, labels and initiatives by NAME as the user said them ("me" for the caller; a cycle
  can be "current" or "next"). The result reports what each name resolved to; a row marked NOT FOUND or AMBIGUOUS
  was not applied — tell the user rather than reporting it saved.
- Give an issue a real description: later content searches match on it.
- `update_ticket` changes only the fields passed. To remove a value use `clear=["assignedTo"]` (or `cycle`,
  `targetDate`, `priority`, …) — omitting a field leaves it unchanged.
- Never set opened, started or completed times; the status change stamps them.
- When the issue is about a specific document, confirmation, trade or client, name it in the description with its
  id and app link (for example `/documents/{id}`), and tell the user the issue is not attached to that object — to
  have it show on the document's Issues tab, it must be raised from `/documents/{id}/issues` in the app.

## Commenting

- A comment is for progress notes, findings, questions and hand-offs. To change what the ticket *is* — its
  description, status, assignee — use `update_ticket`; don't record a field change only as a comment.
- Comments post as the user and everyone who can see the ticket sees them. Show the user the text before posting
  unless they gave it word for word, and never post the same comment twice — if a call's outcome is unclear, check
  with `get_ticket` before retrying.
- To reply, read the thread with `get_ticket` and pass the comment's id as `reply_to`; omit it to start a new thread.
- Write the message as markdown. Mentioning people (so they are notified), attachments, and resolving or editing a
  comment are app-only: give the ticket's link.

## Answering

Link every ticket you list, create or change: `/track/issues/{id}`, `/track/projects/{id}`,
`/track/initiatives/{id}` (base URL in the platform skill's `references/app-links.md`). Keep the id next to the
name.
