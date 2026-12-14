# Float plugin for Claude Code

A [Claude Code](https://code.claude.com/docs) plugin that connects Claude to [Float](https://float.tech): save meeting
notes to CRM clients, track tickets and cycles, look up trades and confirmations, follow your organization's Knowledge
Base, and query platform data.

The plugin is in [`plugins/float`](plugins/float). Its [README](plugins/float/README.md) covers what it does, how to
log in, and what data it sends.

## Install

From within Claude Code, run:

```
/plugin marketplace add float-hq/claude-code-float-plugin
/plugin install float@float-plugins
```

## This repository

| | |
| --- | --- |
| [`plugins/float`](plugins/float) | The plugin: its manifest, MCP server configuration, skills and commands |
| [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) | The marketplace that lists it, so the repository installs with the commands above |
| [`docs/development.md`](docs/development.md) | Trying changes, testing against another server, checks |
| [`dev/`](dev) | Developer scripts |

Security problems: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
