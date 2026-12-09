# Submitting the float plugin to Anthropic's plugin directory

What is left before `float` can be listed in the Claude plugin directory, and what to keep doing once it is.
Tick items off in the same change that does them. Developer-facing: it stays out of what the plugin ships.

Run `claude plugin validate . --profile directory` to see what the directory would refuse right now. It covers only
part of the review; the developer portal adds a safety scan, a policy review and its own rules for hooks modules.

Sources: [submit](https://claude.com/docs/plugins/submit.md),
[pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist.md),
[publish to the directory](https://claude.com/docs/directory/publish.md),
[connector review criteria](https://claude.com/docs/connectors/building/review-criteria.md).

## The plugin

- [x] README for the people who install it, at least 40 words, naming every place the plugin sends data
- [x] Developer material moved out of the README into `docs/development.md`; `dev/check-shipped` checks the README
- [x] `homepage` in `plugin.json`
- [x] `privacyPolicyUrl` in `plugin.json`, and linked from the README: `https://float.tech/privacy`
- [x] **License:** MIT, in `LICENSE`, `plugin.json` and the README
- [x] **Icon** at `.claude-plugin/icon.png`: the Float app icon, 640 px, kept under the 256 KiB per-file limit. The
      listing takes it from the first save or submit in the portal only; replacing the file later does not change it
- [x] `network.hosts` in `plugin.json`: `mcp.float.tech`
- [x] `repository` in `plugin.json`: `https://github.com/float-hq/claude-code-float-plugin` (the public repo keeps the name)
- [ ] Optional listing links in `plugin.json`: `supportUrl`, `documentationUrl`, `termsOfServiceUrl`
- [ ] A support contact in the README's Troubleshooting section, instead of "contact Float support"
- [ ] A screenshot at the top of the README (TODO marker in place)
- [x] `claude plugin validate . --profile directory` passes (one warning: `CLAUDE.md` at the root is not loaded, which is expected)

## The public repo

The directory needs a GitHub repo that is public before it publishes; it can be private while the portal validates
and scans it.

This repo started fresh: the earlier repository, whose history and pull requests named a real firm and Float's
private repositories, was renamed `claude-code-float-plugin-internal` and kept internal. This one took the original
name and began with a single commit, so nothing from that history is here.

- [x] Fresh repo under the original name, first commit checked by `dev/check-shipped` and the directory validator
- [x] `CLAUDE.md`, `docs/` and `dev/` name no paths from Float's private repositories; `dev/check-shipped` fails
      when any tracked file does
- [x] The `float-dev` plugin (the dev server) removed from the marketplace, CI and `dev/`
- [ ] Make the repo public: `gh repo edit float-hq/claude-code-float-plugin --visibility public
      --accept-visibility-change-consequences`
- [ ] Check the README's install line works from a machine signed out of GitHub
- [ ] Archive `claude-code-float-plugin-internal` once nobody needs its history

### Only Float merges

On a public repo, only people with write access can push or merge; everyone else can only fork and open a pull
request. So the work is in who has write access and what a merge requires.

- [x] `float-engineering-all` has write access; admins come from the organization
- [x] `.github/CODEOWNERS`: `* @float-hq/float-engineering-all`
- [x] Ruleset `main`: pull request with one code-owner approval, approvals dismissed on new commits, conversations
      resolved, the `build` check passing, squash only; no deletion or force-push; no bypass actors
- [x] Merge settings: squash only, delete branches on merge; wiki and forking off

### CI on a public repo

Anyone can open a pull request from a fork, and its workflows run on GitHub's runners.

- [ ] Actions → Fork pull request workflows: require approval for all outside collaborators (GitHub allows it only
      once the repo is public)
- [x] `ci.yml`: `build` runs with `contents: read` and no persisted credentials. Never use `pull_request_target`
- [x] Actions pinned to commit SHAs, kept current by Dependabot (`.github/dependabot.yml`)
- [x] Only GitHub-owned and verified actions allowed, SHA pinning required
- [x] Default workflow token is read-only, and workflows cannot approve pull requests
- [x] No repository secrets: CI uses only `GITHUB_TOKEN`

### Security features

- [x] Secret scanning with push protection
- [x] Dependabot alerts
- [x] `SECURITY.md`: report privately through the Security tab
- [ ] Turn on private vulnerability reporting, which `SECURITY.md` points to (public repos only)
- [ ] Decide whether issues are open to the public (or point them at Float support)

## Accounts and the submission

- [ ] Someone who is an Owner of Float's claude.ai organization, or holds its Directory permission, submits
- [ ] Their GitHub account is connected to claude.ai, with access to the repo
- [ ] A contact email for the listing, and answers to the portal's data-handling and compliance questions
- [ ] The name `float`: be ready to show Float owns it. The directory refuses names that are taken or match a known
      brand, and "float" is a common word *(not verified how strictly it applies)*
- [ ] Submit at <https://claude.ai/directory/manage> → **Submit new** → **Plugin bundle**, naming the branch or tag to
      track

## The Float MCP server, as a connector

The directory recommends submitting the remote server as an MCP connector as well, then the plugin pointing at the
same URL. This review covers the server's repository, not this one.

- [ ] Submit `https://mcp.float.tech/mcp` as an MCP connector
- [ ] Tools are split into read and write, with tool annotations
- [ ] No catch-all tool such as a generic `api_request`: check the generic record and dataset query tools the `data`
      skill uses
- [ ] No instruction-like text in tool descriptions
- [ ] Public documentation for the server

## Once listed

- [ ] Decide whether a reviewer approves each version (the default) or new versions publish automatically
- [ ] Optional: set up the GitHub webhook so the directory sees a push at once instead of on its schedule
- [ ] Raise `version` in `plugin.json` and `marketplace.json` with every release
- [ ] Change the README's install line to the directory install
