# Developing the Float plugin

For Float developers. The plugin is the folder `plugins/float`: that is what installs, and what is submitted to the
Claude plugin directory. Its `README.md` is for the people who install the plugin. Everything else in the repository
(the marketplace manifest, `dev/`, `docs/`, `.github/`) is tooling and stays outside that folder: the directory
refuses scripts and other non-Markdown files from an unverified organization.

## Try a change

```bash
# one session, no install
claude --plugin-dir /path/to/claude-code-float-plugin/plugins/float

# or install from this checkout as a local marketplace
/plugin marketplace add /path/to/claude-code-float-plugin
/plugin install float@float-plugins
```

Then log in: `/mcp` → Float → **Authenticate**.

## Another server

The plugin connects to production (`https://mcp.float.tech/mcp`). `plugins/float/.mcp.json` names it literally: the Claude
desktop app reads that file as it is, and sign-in fails there when the URL is a `${VARIABLE}`. To test against
another server, start Claude Code with the launcher in `dev/`, which runs a copy of the plugin pointed at that
server and kept in step with your edits (`/reload-plugins` picks them up):

```bash
dev/claude-float https://mcp-dev.float.tech/mcp            # dev
dev/claude-float http://localhost:8082/mcp                 # a local server, started first
dev/claude-float http://localhost:8082/mcp --resume        # anything after the URL goes to claude
```

## Checks

```bash
claude plugin validate .                                   # the marketplace
claude plugin validate plugins/float --profile directory   # the plugin, as the directory checks it
dev/check-shipped
```

## Submitting to the plugin directory

Submit the `plugins/float` folder, not the repository root.
