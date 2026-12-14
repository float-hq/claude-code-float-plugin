---
name: setup
description: Connect Claude Code to Float and fix connection problems. Use this skill when the user wants to set up, connect to, log in to or authenticate with Float, ask how to work in another Float organization, or when a Float tool fails with "No organization is selected", a 401, ECONNREFUSED, or a tool that seems to be missing. Also use it when the user asks "who am I in Float" or "which organization am I in".
---

# Connect to Float

This plugin talks to Float through the Float MCP server. Every tool acts as the signed-in person, in one Float
organization, with exactly the entitlements that person has in the Float web app.

## Server and links

The plugin connects to the Float MCP server, `https://mcp.float.tech/mcp`. Answers link into the Float web app,
`https://app.float.tech`, or into `FLOAT_APP_URL` when that is set at launch.

## Logging in

Run `/mcp`, pick the Float server, and choose **Authenticate**. It opens the Float login in a browser and
returns to Claude Code. A 401 from any tool means the session expired: authenticate again the same way.

## Which organization tools act in

The tools act in the organization selected in the Float web app (the person's home organization when none is). With
no organization at all, every tool except `list_organizations` fails with "No organization is selected"; that is
deliberate, so a call can never range across every organization the person can see.

- `get_session_context` — who you are, your role, the current organization and its entities, counterparties,
  portfolios and traders. Call it first in a session that will touch trades or clients.
- `list_organizations` — every organization the person belongs to and which one is current. It works even when
  none is selected.

### Another organization

When the person wants to work in another organization, tell them to select it in the Float web app; the tools follow
that selection. Do not call `switch_organization` yourself.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| ECONNREFUSED / server failed to connect | Check the network can reach `https://mcp.float.tech`, then `/mcp` → reconnect. If it persists, contact Float support. |
| A tool this plugin's skills mention is missing | The plugin is newer than the Float server. Say the tool is not available yet and do the task in the Float web app. |
| "No organization is selected" | Select an organization in the Float web app. |
| Results from the wrong organization | Check `get_session_context`, then select the right organization in the Float web app. |
| Desktop sign-in: "points at a different server URL" | The session loaded a different copy of the plugin than the org-installed one (a local install, say). Open a Code session where only the org-installed plugin is loaded. |
| 401 / authentication required | `/mcp` → Authenticate. |
