# CLAUDE.md

Guidance for Claude Code when working on this repository.

## What this is

A Claude Code plugin for the Float platform. It connects Claude Code to the Float MCP server and ships skills and
slash commands that teach Claude how to use its tools well.

**This repository is public.** Anyone can read every file, every commit and every pull request, description and
comments included. The Float MCP server and the Float web app live in Float's private repositories; what ties this
plugin to their code (the tool catalog, where the platform model comes from, the gaps the skills work around) is
kept there, in the server's `float-mcp` skill (`references/claude-code-plugin.md`), not here. Write nothing in this
repo, its commit messages or its pull requests that names a path in those repositories, an internal plan, or a real
client, prospect or person.

```
.claude-plugin/plugin.json        plugin manifest (name: float)
.claude-plugin/marketplace.json   single-plugin marketplace, so the repo installs locally
.mcp.json                         the Float MCP server: https://mcp.float.tech/mcp (literal: see below), headersHelper scripts/organization-header
scripts/organization-header       prints X-Float-Organization from the session's FLOAT_ORGANIZATION_ID
dev/claude-float                  starts Claude Code with this checkout pointed at another MCP server (developers only)
dev/build-float-dev               builds the float-dev plugin into a folder (see below)
dev/check-shipped                 fails when a shipped file names Float internals (see "Rules")
.github/workflows/float-dev.yml   CI: builds float-dev on every push to main, publishes it to the float-dev-dist branch
skills/<name>/SKILL.md            setup, platform, knowledge-base, crm, tickets, operations, data
skills/platform/references/       the platform model: objects, confirmations, glossary, app-links
commands/<name>.md                /float:meeting-note, /float:my-work, /float:whoami, /float:switch
hooks/register.ts                 hooks module: the session's organization, /float:switch, the footer, FLOAT_MCP_URL
                                  and FLOAT_APP_URL (the base of the skills' app links)
hooks/server.ts                   the server's and its web app's URLs for the hooks, which cannot read .mcp.json
tests/                            `claude plugin test .` for the hooks module
docs/development.md               trying changes, the dev launcher, float-dev, checks (developer-facing)
docs/directory-submission.md      checklist for listing the plugin in Anthropic's plugin directory
```

The `platform` skill is the shared background — how documents, libraries, confirmations, trades, workflows, tickets,
comments and CRM clients connect, and where each lives in the web app. The domain skills keep a short "How this
connects" section and point to it for detail.

## Rules for skills and commands

- The plugin ships to Float's clients. What it ships (`.claude-plugin/plugin.json`, `.mcp.json`, `commands/`,
  `hooks/`, `scripts/`, `skills/`) is loaded by their Claude and can be repeated to them, so it names no Float
  internals: no names or paths from Float's private repositories, no dev, UAT or local servers, no developer
  commands, no internal plans, no real client, prospect or person names (use made-up ones such as Alta Capital or
  Acme Capital, in tests too). `README.md` is for the people who install
  the plugin (the plugin directory shows it), so the same holds there. Developer material belongs in this file,
  `docs/` (`docs/development.md`: trying changes, other servers, float-dev), `dev/` and `tests/`. `dev/check-shipped` enforces the mechanical part in CI.
- Name only tools the Float MCP server registers. Its `float-mcp` skill generates the list. When a tool is added,
  renamed or removed there, update the skills here in the same piece of work.
- Keep tool descriptions in the server; skills carry workflow and judgement (which tool when, what to confirm,
  what not to invent), not parameter documentation.
- The description frontmatter decides when a skill triggers: name the user's own phrasings.
- The platform model in `skills/platform/references/` is sourced, not invented: from Sterling's prompts, the
  server's models and the web app's routes. The server's `float-mcp` skill lists those sources; when they change,
  update the references to match. Neither this repo nor the shipped references cite them.
- App links are built only from ids returned by tools and the patterns in `skills/platform/references/app-links.md`.
- Where the server has no tool for something the web app does, the skills say to do it in the app and give a link.
  The server's `float-mcp` skill keeps that list of gaps; when one closes, update the skills it names.
- Writes (`create_document`, `update_document`, `create_knowledge_folder`, `create_ticket`, `update_ticket`, `add_ticket_comment`) create or change real Float data:
  skills must say when to confirm first and how to avoid duplicates.

## The hooks module

Each session holds its own organization in its process environment, `FLOAT_ORGANIZATION_ID`, and the MCP server's
`headersHelper` sends it as `X-Float-Organization`. `hooks/register.ts` sets it at start (the launch value, else
the web app's current organization), answers `/float:switch` by setting it and running `/mcp reconnect
plugin:float:float` so the helper runs again, and draws the footer. Only the terminal can reconnect (Claude Code
refuses `/mcp reconnect` in a session without one, and a hook cannot add a header to MCP traffic): a session that
starts without one (`isInteractive` false: the desktop app, Cowork, SDK and `-p` runs) does not pin and follows the
web app. `/float:switch` there calls the server's `switch_organization` tool, which changes the web app's selection,
so the web app and every such session move together. The footer is sent again at every main-loop `turn.start` and on
`session.attach`, because outside the terminal it is a one-off message a window that was not listening never sees. Until the organization
is settled (Float not yet signed in), it retries every 15 seconds, after every `/mcp` and at every turn, so a login shows
in the footer at once. `commands/switch.md` only reaches the model when
the hooks did not load.

It reads organizations by parsing `list_organizations`'s markdown table (ids, names, the row marked `*(current)*`).
If that tool's output changes in the server, update the regex and `tests/` in the same change. Check it with
`claude plugin validate .`, `claude plugin test .`, `npx tsc -p .`, `dev/check-shipped` and `dev/build-float-dev build/float-dev` (the engine writes the types under
`.claude-plugin/types/`, gitignored, when it loads the plugin from this folder).

## The float-dev plugin

`float-dev` is the root plugin under the name `float-dev`: its `.mcp.json` and `hooks/server.ts` name
`https://mcp-dev.float.tech/mcp` and `https://app-dev.float.tech`, and its markdown names `/float-dev:` commands and
the dev server and web app wherever the root plugin's names production's. It lets developers use dev from the
Claude desktop app, which cannot run `dev/claude-float`: desktop keys sign-in by plugin and server name, so a
separately named plugin with its own literal URL signs in beside `float` instead of failing. A marketplace entry cannot
override a plugin's MCP servers or name, and a plugin cannot use files outside its folder, so it is a built copy.

Nothing generated is committed to `main`. `.github/workflows/float-dev.yml` runs `dev/build-float-dev` on every push
to `main` and commits the result to the root of the `float-dev-dist` branch; `marketplace.json` lists `float-dev` from
that branch (a `github` source with `ref`). Never edit `float-dev-dist`. Pull requests run the build too, so a failing
build (`.mcp.json` and `hooks/server.ts` disagreeing, marketplace versions drifting from `plugin.json`) blocks the
merge. `float-dev` carries `plugin.json`'s version, so bumping the root version releases both. The hooks name the
server and the switch command from `$.plugin.name`, so the same module serves both plugins.

## Trying changes locally

```bash
claude --plugin-dir /path/to/claude-code-float-plugin
# or install it:
/plugin marketplace add /path/to/claude-code-float-plugin
/plugin install float@float-plugins
```

The plugin connects to production. Keep the URL in `.mcp.json` literal: the Claude desktop app compares it unexpanded
with the session's, and a `${VARIABLE}` there makes desktop sign-in fail ("points at a different server URL"). To
test against another server, use the launcher:

```bash
dev/claude-float https://mcp-dev.float.tech/mcp
dev/claude-float http://localhost:8082/mcp     # a local server, started first
```

It runs an rsync'd copy of this checkout (Claude Code does not load commands or hooks through symlinks that leave the
plugin folder) with only `.mcp.json` changed, re-synced every second while Claude Code runs, and removed on exit.
Then `/mcp` → Authenticate.
