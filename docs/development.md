# Developing the Float plugin

For Float developers. `README.md` is for the people who install the plugin; `CLAUDE.md` holds the rules for what the
plugin may ship.

## Try a change

```bash
# one session, no install
claude --plugin-dir /path/to/claude-code-float-plugin

# or install from this checkout as a local marketplace
/plugin marketplace add /path/to/claude-code-float-plugin
/plugin install float@float-plugins
```

Then log in: `/mcp` → Float → **Authenticate**.

## Another server

The plugin connects to production (`https://mcp.float.tech/mcp`). `.mcp.json` names it literally: the Claude
desktop app reads that file as it is, and sign-in fails there when the URL is a `${VARIABLE}`. To test against
another server, start Claude Code with the launcher in `dev/`, which runs a copy of this checkout pointed at that
server and kept in step with your edits (`/reload-plugins` picks them up):

```bash
dev/claude-float https://mcp-dev.float.tech/mcp            # dev
dev/claude-float http://localhost:8082/mcp                 # a local server, started first
dev/claude-float http://localhost:8082/mcp --resume        # anything after the URL goes to claude
```

## float-dev: the dev server, in the desktop app too

The marketplace also lists `float-dev`: the same skills, commands and hooks, connected to
`https://mcp-dev.float.tech/mcp`. It needs no checkout and no launcher, so it works in the Claude desktop app, which
signs in to it separately from `float`. Its commands are `/float-dev:switch` and so on, and links go to
`https://app-dev.float.tech`.

```bash
/plugin install float-dev@float-plugins
```

Enable `float` or `float-dev` in a session, not both: they register the same tools and skills. Nothing of it is
committed to `main`: CI (`.github/workflows/float-dev.yml`) builds it with `dev/build-float-dev` on every push to `main`
and publishes it to the `float-dev-dist` branch, which the marketplace installs it from. To build it locally:
`dev/build-float-dev build/float-dev`.

## Checks

```bash
claude plugin validate .
claude plugin test .
npx tsc -p .
dev/check-shipped
dev/build-float-dev build/float-dev
```
