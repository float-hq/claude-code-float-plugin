# Float plugin for Claude Code

A [Claude Code](https://code.claude.com/docs) plugin that connects Claude to [Float](https://float.tech): save meeting
notes to CRM clients, track tickets and cycles, look up trades and confirmations, follow your organization's Knowledge
Base, and query platform data, all without leaving Claude Code.

Claude acts as you, in your current Float organization, with exactly the permissions you have in the Float web app.
Its answers link back to the records they come from in the web app.

<!-- TODO: add a screenshot here -->

## Installation

### System requirements

- [Claude Code](https://code.claude.com/docs) installed
- A Float account that belongs to at least one organization

### Install the plugin

From within Claude Code, run:

```
/plugin marketplace add float-hq/claude-code-float-plugin
/plugin install float@float-plugins
```

### Update the plugin

```
/plugin update float@float-plugins
```

### Log in to Float

Run `/mcp`, choose **plugin:float:float**, then **Authenticate**. Your browser opens the Float login and returns to
Claude Code. Run `/float:whoami` to check who you are and which organization you are working in.

| Variable | Required | Default | Description |
|---|---|---|---|
| `FLOAT_ORGANIZATION_ID` | No | the organization selected in the Float web app | Start the session in this organization, e.g. `FLOAT_ORGANIZATION_ID=<organization id> claude` |

The plugin also sets `FLOAT_MCP_URL` and `FLOAT_APP_URL` for the session. They name the Float server and the web app
the links point to.

## What you get

| | |
| --- | --- |
| `knowledge-base` skill | Follows your organization's Knowledge Base procedures before working on tickets, notes, confirmation reviews, trades or breaks. It can also browse the Knowledge Base and add or edit procedures, playbooks and folders. |
| `crm` skill | Finds clients. Saves call and meeting notes, notes, reports and transcripts to a client's document library, and lists, reads and updates the documents already there. |
| `tickets` skill | Searches, creates, updates and comments on issues, projects and initiatives. Shows cycles (sprints). |
| `operations` skill | Trades, confirmations and their review status, workflows and review tasks, securities, structures, and document search. |
| `data` skill | Datasets and platform records, with schemas, filters and group-bys. |
| `platform` skill | How Float's objects relate to each other and where each one is in the web app. |
| `setup` skill | Connecting, logging in, choosing an organization, and troubleshooting. |
| `/float:meeting-note <client> <notes>` | Saves a meeting note for a client. |
| `/float:my-work` | Your open issues, the current cycle, and review tasks waiting on you. |
| `/float:whoami` | Who you are and which organization the tools act in. |
| `/float:switch [organization]` | Switches the organization this session works in. The web app is unchanged. |
| Footer | `float: <organization>` at the bottom of Claude Code shows the organization this session works in. |

Notes, tickets, comments and Knowledge Base pages that Claude writes are real records in Float, visible to your
organization. The skills tell Claude to search before it creates something, so it doesn't raise a duplicate. When
something is ambiguous, such as which client or which library, they tell it to ask you first. Before it changes a
Knowledge Base procedure, it shows you the new text and waits for your confirmation.

## Organizations

In a terminal, each Claude Code session keeps its own organization. It starts in the one selected in the Float web
app at that moment and stays there: switching in the web app afterwards does not move it. The footer shows it
(`float: <organization>`).

- `/float:switch <organization name or id>` moves this session to another organization. The web app and other
  Claude Code sessions stay where they are. With no argument, it lists your organizations.
- To start in a particular organization, set `FLOAT_ORGANIZATION_ID` at launch.

In the Claude desktop app and Cowork, a session can't keep its own organization: it works in whatever organization
is selected in the Float web app and follows it. `/float:switch` there changes the web app's selection, so the web
app and your other sessions outside a terminal move with it; terminal sessions keep theirs. The footer shows the
organization next to the model name.

With no organization selected in the web app and none set, the Float tools refuse to run. A request can never reach
across every organization you belong to.

## Data and privacy

The plugin talks to one server: the Float MCP server at `https://mcp.float.tech/mcp`, signed in as you through the
Float login. It sends:

| Data | When |
|---|---|
| Your Float login (an OAuth token held by Claude Code) | Every request to the Float server |
| The session's organization id, as the `X-Float-Organization` header | Every connection to the Float server |
| What Claude passes to a Float tool: search terms, record ids, and the text of notes, tickets, comments and documents it writes | Each tool call |

Float data that a tool returns becomes part of your Claude conversation. That includes client names, trades,
documents and tickets. Like everything else in the conversation, it is sent to Anthropic under the terms of your
Claude plan. Data stored in Float is handled under [Float's privacy policy](https://float.tech/privacy).

The plugin sends no telemetry. Its hooks make no network requests of their own: they only call the Float server's
`list_organizations` tool to show the organization, and, outside a terminal, its `switch_organization` tool when you
run `/float:switch`. Links to `https://app.float.tech` are text in Claude's
answers and are never fetched.

## Troubleshooting

- **Tools fail with 401 or "authentication required"**: your login expired. Run `/mcp`, then **Authenticate**.
- **The footer says `float: not connected · /mcp to log in`**: you aren't logged in yet, or Claude Code can't reach
  `https://mcp.float.tech`. Log in with `/mcp`. The plugin checks again every 15 seconds.
- **"No organization is selected"**: run `/float:switch <organization>`, or select an organization in the Float
  web app and start a new session.
- **Results come from the wrong organization**: run `/float:whoami`, then `/float:switch <organization>`. In a
  terminal, switching in the web app does not move a running session.
- **`/float:switch` says the organization did not change**: run `/mcp reconnect plugin:float:float`, then
  `/float:whoami`.
- **`/float:switch` answers as text instead of switching**: the plugin's hooks didn't load. Restart Claude Code;
  `claude --debug` shows why they didn't load.
- **A skill mentions a tool that is missing**: the plugin is newer than the Float server. Do the task in the Float
  web app until the tool is available.

If a problem persists, contact Float support.

## Development

```bash
claude plugin validate .
claude plugin test .
npx tsc -p .
```

To try a local checkout without installing it, run `claude --plugin-dir /path/to/claude-code-float-plugin`. More in
[`docs/development.md`](docs/development.md).

## How it works

[`.mcp.json`](.mcp.json) connects Claude Code to the Float MCP server. The Float server provides the tools; the
plugin itself adds no tools. The skills ([`skills/`](skills)) and commands ([`commands/`](commands)) are plain
Markdown that teach Claude which Float tool to use when, what to confirm with you first, and how to link to the web
app.

Two small pieces of code keep each session in its own organization:

- [`hooks/register.ts`](hooks/register.ts) is a Claude Code hooks module. At start it settles the session's
  organization in `FLOAT_ORGANIZATION_ID`. In a terminal it answers `/float:switch` by setting that variable and
  reconnecting the Float server; elsewhere, by asking the server to change the web app's selection. It also draws
  the footer.
- [`scripts/organization-header`](scripts/organization-header) is the server's `headersHelper`, a short shell script.
  It prints `FLOAT_ORGANIZATION_ID` as the `X-Float-Organization` header each time Claude Code connects. The Float
  server prefers that header to the organization selected in the web app.

## License

[MIT](LICENSE)
