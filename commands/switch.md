---
name: switch
description: Switch the Float organization this Claude Code session acts in, without changing the web app
argument-hint: "[organization name or id]"
---

# /switch

The plugin's hooks module (`hooks/register.ts`) answers this command itself: it sets the session's organization and
reconnects the Float server, so this text only reaches you when that module did not load.

Tell the user the switch did not run because the plugin's hooks are not loaded, and that restarting Claude Code
usually loads them (`claude --debug` shows why they did not). Until then a session can start in a chosen
organization with `FLOAT_ORGANIZATION_ID=<organization id> claude`; call `list_organizations` and show the ids. Do not
try to switch the organization any other way.
