# Links into the Float web app

## Base URL

Work it out once per session, with Bash: `printenv FLOAT_APP_URL`. The plugin sets it to the web app that matches
the Float server it connects to. Use it without a trailing slash; unset, use `https://app-dev.float.tech`.

Build links only from ids that came back in tool results, and only with the patterns below. Never guess an id or a
path. Write them as Markdown links on the object's name: `[Alta Capital intro call](https://…/documents/abc123)`.

## Patterns

| Object | Path |
| --- | --- |
| Document | `/documents/{documentId}` |
| Document tab | `/documents/{documentId}/{overview\|review\|trade\|issues\|comments\|activity}` — `review`, `trade`, `issues`, `comments`, `activity` for confirmations and recaps |
| Sign a confirmation (signatory task) | `/documents/{documentId}/sign/{taskId}` |
| Library | `/documents/libraries/{libraryId}` |
| Folder in a library | `/documents/libraries/{libraryId}?folder={folderId}` |
| Confirmation lists | `/documents/confirms`, `/documents/templates`, `/documents/mcas`, `/documents/master-agreements`, `/documents/isda-definitions` |
| Inbox | `/inbox/confirms`, `/inbox/recaps` |
| Review task queue | `/tasks` |
| Trade | `/trades?id={tradeId}` |
| Structure | `/structures/{structureId}` |
| Issue | `/track/issues/{issueId}` |
| Project | `/track/projects/{projectId}` |
| Initiative | `/track/initiatives/{initiativeId}` |
| Ticket lists | `/track/issues`, `/track/projects`, `/track/initiatives`, `/track/cycles`, `/track/labels` |
| CRM client | `/crm/clients/{organizationId}` — the client's **organization id**, not the relationship id |
| Client tab | `/crm/clients/{organizationId}/{documents\|projects\|contacts\|meetings\|opportunities}` |
| Contact | `/crm/contacts/{contactId}` |
| Meeting | `/crm/meetings/{meetingId}` |
| Email | `/mail/{emailId}` |
| Sterling chat | `/chat/new`, `/chat/{conversationId}` |
| Automation | `/automations/{definitionId}` |
| Counterparty | `/settings/organization/{orgId}/counterparties/{counterpartyId}` |
| Entities, people, teams, portfolios | `/settings/organization/{orgId}/{entities\|people\|teams\|portfolios}` |
| Datasets | `/data` |

`{orgId}` is the current organization's id from `get_session_context`.

## Which page to link

- A confirmation's status, tasks or signing → its Review tab. Its breaks → its Issues tab. Its extracted trade → its
  Trade tab.
- A note saved to a client → the document, and the client's Documents tab.
- A ticket you created or changed → its `/track/...` page.
- Something the MCP tools cannot do → the page where the user can do it (see the platform skill's table).
