---
name: meeting-note
description: Save a call or meeting note to a Float CRM client's document library
argument-hint: <client> <what was discussed>
---

# /meeting-note

Save a note from a call or meeting to the client's document library in Float. Follow the `crm` skill.

Request: $ARGUMENTS

1. Work out the client from the request; if none is named, ask which client.
2. `search_clients` to resolve it. If several match, ask which one.
3. `browse_knowledge_base` for the organization's meeting-note procedure (the `knowledge-base` skill); if one fits
   this meeting, read it and follow its structure and title.
4. Save one `MEETING_NOTE` with `create_document` (set `meeting_type` only when the purpose is clear), using only the
   facts in the request.
5. Reply with the title, client, library and document id, and the Knowledge Base procedure followed (if any),
   linking the document and the client's Documents tab.
