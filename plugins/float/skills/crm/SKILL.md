---
name: crm
description: Work with Float CRM clients and their documents — find a client, save a call or meeting note, a general note, a report or a transcript to a client's document library, list or read what is already there, and update an existing note or meeting note. Use this skill whenever the user wants to log, record, write up, save, add or file a note, or to update, edit, amend, rename or add to an existing note, call note, meeting note, minutes, follow-ups or a summary "in Float", "in the CRM" or "for a client" (or for a named client), asks what notes or documents a client has, or mentions a client by name together with a call, meeting, conversation or email they want captured — even if they do not say "CRM" or "document".
---

# Float CRM: clients and their documents

A CRM **client** is a relationship between the user's organization and another organization — a client, prospect,
vendor, partner, investor, competitor or fund administrator — with a health (RAG), an owner (the relationship
manager) and a coverage team. Each client has a **document library** in Float — its Documents tab — and a note is
simply a document in that library, tagged to the client and to any of the client's **contacts** it names.

## How this connects

- `search_clients` returns two ids: the client's **organization id** (used in the client's page URL) and the
  **relationship id**.
- The client page has tabs for documents, projects, contacts, meetings and opportunities. Documents come from the
  client's library; **projects** are those listing the client as a collaborator. The tools cannot filter projects by
  collaborator — `search_tickets` with `ticket_types=["PROJECT"]` and the client's name finds projects that mention
  it; say that is what you searched.
- `search_clients` shows type and health, not the owner or coverage team. Owner, coverage, contacts, opportunities
  and meetings are not available through these tools — link the client's page or tab instead.
- For the full model and app links, load the `platform` skill.

## Tools

| Tool | Use |
| --- | --- |
| `search_clients(name)` | Find the client: name, short code, relationship type and health, ids. |
| `list_document_libraries()` | Every library you can see, including client libraries (named after the client). |
| `list_library_documents(client=… \| library=…)` | What is already in a library, newest first. |
| `create_document_library(name, description)` | Create a library that isn't a client's own, such as one for reports. **Writes to Float.** |
| `read_document(document_id)` | Read a document's content. |
| `create_document(title, content, document_type, client=… \| library=…, meeting_type, contacts, folder)` | Save a Markdown document. **Writes to Float.** |
| `update_document(document_id, title, content)` | Rename a note or meeting note, replace its content, or both. **Writes to Float.** |

## Saving a note

Before writing, load the `knowledge-base` skill and look for the organization's procedure for this kind of note
(for example meeting notes, or notes for this meeting type) with `browse_knowledge_base`. If one exists, follow its
structure, title and rules; the steps below still apply for finding the client and saving, and the format in step 4
is only the fallback.

1. **Find the client.** `search_clients` with the name the user gave. If several match, ask which one — never guess
   between two clients.
2. **Pick the library.** Pass `client=<name or id>` to use the client's own library (created on first use). If the
   user names a specific library, or `list_document_libraries` shows one for this client meant for this kind of
   document (for example a meeting-notes library), pass `library=<id>` instead. Give one of `client` or `library`,
   never both.
3. **Choose the type.**
   - `MEETING_NOTE` — notes from a call or meeting. Set `meeting_type` only when the purpose is clear:
     `INTRODUCTION` (first or discovery call), `DEMO`, `COMMERCIAL` (pricing, proposal, negotiation), `ONBOARDING`
     (setup after signing), `ACCOUNT_REVIEW` (check-in, quarterly review).
   - `NOTE` — anything else: something read in an email or newsletter, research, a reminder.
   - `REPORT`, `TRANSCRIPT`, `ARTICLE` — when the content is one of those.
4. **Write the content** as Markdown from what the user said. Keep their facts, numbers, dates and commitments
   exactly; do not add attendees, outcomes or follow-ups they did not mention. Without a Knowledge Base procedure,
   use this structure:

   ```markdown
   ## Attendees
   - …
   ## Discussion
   - …
   ## Follow-ups
   - [ ] … (owner, due date if given)
   ```

5. **Title** it so it scans in a list: `Call with <person> — <topic>` or `<Client> intro call`. Do not put a date in
   the title unless the user gave one.
6. **Contacts** (optional): names of the client's contacts the note is about. Each must match a contact recorded in
   Float for that client; if one does not, the tool refuses and lists the known contacts — drop that name from
   `contacts` and keep it in the content.
7. **Save once.** `create_document` creates a new document on every call. If a call errors or times out, run
   `list_library_documents` for the client before retrying, so a note is not saved twice.
8. **Report back** with the document title, the client and the library it went into, the document id, and the
   Knowledge Base procedure followed (if any) — linked:
   the document at `/documents/{id}`, the client's documents at `/crm/clients/{organizationId}/documents` (base URL
   in the platform skill's `references/app-links.md`).

Confirm with the user before saving only when something is ambiguous (which client, which library, meeting or not).
When the request is clear — "log a call note for Alta Capital: …" — save it.

## Updating a note

Notes, meeting notes and Knowledge Base documents can be updated; any other document type is refused. To edit a
Knowledge Base document, follow the `knowledge-base` skill.

1. **Find the document.** `list_library_documents(client=…)` or `search_documents`. If more than one could be the
   note the user means, ask which.
2. **Read it first** with `read_document`.
3. **Send the whole revised body.** `content` replaces the document's content entirely: start from what you read,
   apply only the change the user asked for, and keep everything else word for word. Pass only `title` to rename.
4. **Update, don't duplicate.** When the user asks to add to or correct an existing note, use `update_document` on
   it rather than saving a new one with `create_document`.
5. **Report back** with the title and document id, linking the document at `/documents/{id}`.

## Reading a client's documents

`list_library_documents(client=…)` lists the client's library; `read_document` opens one. To find documents by
what they say across libraries, use `search_documents` (see the operations skill). Link each document you list.

## A picture of one client

When the user asks what Float has on a client, combine: `search_clients` (type, health), `list_library_documents(client=…)`
(recent notes and documents), and `search_tickets` for projects and open issues mentioning the client. Say which
parts (owner, coverage, contacts, meetings, opportunities) are only in the app, with the link to the client page.
