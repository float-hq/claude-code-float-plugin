---
name: setup
description: Connect Claude Code to Float and fix connection problems. Use this skill when the user wants to set up, connect to, log in to or authenticate with Float, switch which Float organization they are working in, or when a Float tool fails with "No organization is selected", a 401, ECONNREFUSED, or a tool that seems to be missing. Also use it when the user asks "who am I in Float" or "which organization am I in".
---

# Connect to Float

This plugin talks to Float through the Float MCP server. Every tool acts as the signed-in person, in one Float
organization, with exactly the entitlements that person has in the Float web app.

## Server and links

The plugin connects to the Float MCP server, `https://mcp-dev.float.tech/mcp`. It sets `FLOAT_MCP_URL` to that server
and `FLOAT_APP_URL` to the matching Float web app, `https://app-dev.float.tech`, which answers link into:
`printenv FLOAT_MCP_URL FLOAT_APP_URL` shows them.

## Logging in

Run `/mcp`, pick the Float server, and choose **Authenticate**. It opens the Float login in a browser and
returns to Claude Code. A 401 from any tool means the session expired: authenticate again the same way.

## Which organization tools act in

In a terminal, each Claude Code session has its own organization, held by the plugin in the session's
`FLOAT_ORGANIZATION_ID`. The Float server's `headersHelper` (`scripts/organization-header`) sends it as the
`X-Float-Organization` header, which the server prefers to the web-app selection. At start the session takes
`FLOAT_ORGANIZATION_ID` if it was set at launch, or else the organization selected in the web app at that moment, and
keeps it: switching in the web app afterwards does not move the session. Keeping it needs Claude Code in a terminal,
which can reconnect the server mid-session. In the Claude desktop app and Cowork the session cannot reconnect, so it
does not pin: it acts in the organization selected in the web app (the person's home organization when none is) and
follows it. With no organization at all, every tool except `list_organizations` fails with "No organization is
selected"; that is deliberate, so a call can never range across every organization the person can see.

- `get_session_context` — who you are, your role, the current organization and its entities, counterparties,
  portfolios and traders. Call it first in a session that will touch trades or clients.
- `list_organizations` — every organization the person belongs to and which one is current. It works even when
  none is selected.

### Switching organization

When the person wants to work in another organization, tell them to run `/float-dev:switch <organization name or id>`
(no argument lists theirs). In a terminal it changes only this session and reconnects the Float server so the new
header takes. In the desktop app or Cowork it changes the organization selected in the Float web app, which moves the
web app and all their sessions outside a terminal together. Do not call `switch_organization` yourself. To start a
terminal session in a given organization:
`FLOAT_ORGANIZATION_ID=<id> claude`.

The footer shows the session's organization as `float-dev: <organization>`. `float-dev: not connected · /mcp to log in`
means the server could not be reached or the login has not happened yet; it re-checks every 15 seconds and takes the
web app's organization once it can. The footer is set again at every turn and whenever a window attaches, so the
desktop app shows it next to the model name.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| ECONNREFUSED / server failed to connect | Check the network can reach `https://mcp-dev.float.tech`, then `/mcp` → reconnect. If it persists, contact Float support. |
| A tool this plugin's skills mention is missing | The plugin is newer than the Float server. Say the tool is not available yet and do the task in the Float web app. |
| "No organization is selected" | `/float-dev:switch <organization>`, or select one in the Float web app. |
| Results from the wrong organization | Check `get_session_context`, then `/float-dev:switch <organization>`. Switching in the web app does not move a running session. |
| `/float-dev:switch` says the server still acts in the old organization | The reconnect did not take: `/mcp reconnect plugin:float-dev:float`, then `/float-dev:whoami`. |
| `/float-dev:switch` in the desktop app says Float did not switch, or `switch_organization` is missing | The Float server does not offer the switch yet. Use Claude Code in a terminal to work in another organization. |
| Desktop sign-in: "points at a different server URL" | The session loaded a different copy of the plugin than the org-installed one (a local install, say). Open a Code session where only the org-installed plugin is loaded. |
| `/float-dev:switch` answers as text from Claude instead of switching | The plugin's hooks did not load: restart Claude Code (`claude --debug` shows why). |
| "Requested organization … does not exist" / footer `not a member of …` | `FLOAT_ORGANIZATION_ID` set at launch is not one of the person's organizations; take an id from `list_organizations`, or `/float-dev:switch`. |
| 401 / authentication required | `/mcp` → Authenticate. |
