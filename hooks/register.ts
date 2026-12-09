import type { EngineInterface, Register } from 'claude-code'
import { APP_URL, MCP_URL } from './server'

// A terminal session's organization lives here, in Claude Code; any other session's is the Float web app's selection.
//
// FLOAT_ORGANIZATION_ID, in this Claude Code process's environment, is the session's organization. The Float MCP
// server's headersHelper (scripts/organization-header) sends it as X-Float-Organization on every connect, and the server
// prefers that header to the web app's selection, so switching in the web app no longer moves this session.
//
// At start the session takes FLOAT_ORGANIZATION_ID when it was set at launch, or else the organization selected in the
// web app at that moment. /float:switch changes it. A change reaches the server by reconnecting it, so the helper runs
// again with the new value.
//
// Only the terminal can reconnect a server mid-session. A session without one (the Claude desktop app, Cowork, an SDK
// or -p run) does not pin: it acts in whatever the web app has selected, and the footer follows that. /float:switch
// there changes the web app's selection (the server's switch_organization tool), which moves the web app and every
// such session together.
//
// The footer is set again whenever a window attaches and at every turn: a desktop app that was not listening when it
// was first set would otherwise never show it.
//
// The same module runs as the `float` plugin (production) and the `float-dev` plugin (dev/build-float-dev, the dev
// server), so the server and the switch command are named from the plugin's own name, never spelled out.

// The Float MCP server as /mcp lists it: the `float` key in .mcp.json, served by this plugin.
const server = ($: EngineInterface): string => `plugin:${$.plugin.name}:float`
const switchCommand = ($: EngineInterface): string => `${$.plugin.name}:switch`
// Every plugin built from this module names its switch command so; the hook answers only its own.
const SWITCH_COMMANDS = /^float(-[a-z]+)?:switch$/
// Until the session's organization is settled (the server unreachable before the first /mcp login, say), retry.
const RETRY_MS = 15_000
const RECONNECT_CHECKS = 5
const RECONNECT_CHECK_MS = 1_000
const NOT_CONNECTED = 'not connected · /mcp to log in'

type Organization = { id: string; name: string; isCurrent: boolean }

// list_organizations rows: "| `<id>` | <name>[ *(current)*] | <role> |".
const ROW = /^\|\s*`([^`]+)`\s*\|\s*(.+?)\s*\|\s*[^|]*\|\s*$/gm
const CURRENT_MARK = /\s*\*\(current\)\*$/

let isSettled = false
// Whether this session can reconnect the server, and so pin an organization: only under the terminal.
let canPin = true
let footer: string | undefined

function show($: EngineInterface, text: string): void {
  footer = text
  $.ui.status(text)
}

// The server answers `{"result": "<markdown>"}`, as structuredContent and as the text block's JSON.
function resultText(content: readonly { text?: string }[], structured: unknown): string {
  if (structured && typeof structured === 'object' && 'result' in structured) {
    const { result } = structured as { result: unknown }
    if (typeof result === 'string') return result
  }
  const text = content.map(block => block.text ?? '').join('\n')
  try {
    const parsed: unknown = JSON.parse(text)
    if (parsed && typeof parsed === 'object' && 'result' in parsed) {
      const { result } = parsed as { result: unknown }
      if (typeof result === 'string') return result
    }
  } catch {
    // Plain text: use it as it is.
  }
  return text
}

function parseOrganizations(text: string): Organization[] {
  return [...text.matchAll(ROW)].flatMap(([, id, cell]) =>
    id && cell ? [{ id, name: cell.replace(CURRENT_MARK, ''), isCurrent: CURRENT_MARK.test(cell) }] : [],
  )
}

// Every organization the person belongs to, the one the connection acts in marked; null when the server is unreachable.
async function listOrganizations($: EngineInterface): Promise<Organization[] | null> {
  try {
    const { content, isError, structuredContent } = await $.mcp.call(server($), 'list_organizations')
    return isError ? null : parseOrganizations(resultText(content, structuredContent))
  } catch {
    return null
  }
}

// Reconnects the Float server so its headersHelper sends the new FLOAT_ORGANIZATION_ID, then waits until the server
// acts in `id`. Resolves the organization it acts in afterwards, null when unreachable.
async function reconnectTo($: EngineInterface, id: string): Promise<Organization | null> {
  await $.command.run({ command: 'mcp', args: `reconnect ${server($)}` })
  let current: Organization | null = null
  for (let check = 0; check < RECONNECT_CHECKS; check++) {
    const organizations = await listOrganizations($)
    current = organizations?.find(organization => organization.isCurrent) ?? null
    if (current?.id === id) return current
    await $.clock.sleep(RECONNECT_CHECK_MS)
  }
  return current
}

// A session that cannot pin shows the organization the server acts in now: the web app's selection.
async function follow($: EngineInterface): Promise<void> {
  const organizations = await listOrganizations($)
  if (organizations === null) {
    show($, NOT_CONNECTED)
    return
  }
  isSettled = true
  show($, organizations.find(organization => organization.isCurrent)?.name ?? 'no organization selected')
}

// Settles the session's organization: FLOAT_ORGANIZATION_ID when set, else the web app's current one, which it pins.
async function settle($: EngineInterface): Promise<void> {
  if (!canPin) return follow($)
  const organizations = await listOrganizations($)
  if (organizations === null) {
    show($, NOT_CONNECTED)
    return
  }
  const pinned = await $.env.get('FLOAT_ORGANIZATION_ID')
  const current = organizations.find(organization => organization.isCurrent)

  if (!pinned) {
    if (!current) {
      show($, 'no organization selected')
      return
    }
    await $.env.set('FLOAT_ORGANIZATION_ID', current.id)
    isSettled = true
    show($, current.name)
    // The connection was made before the variable was set: reconnect so the header carries it from now on.
    await pin($, current)
    return
  }

  isSettled = true
  const organization = organizations.find(one => one.id === pinned)
  if (!organization) {
    show($, `not a member of ${pinned}`)
    return
  }
  show($, organization.name)
  if (current?.id !== pinned) await pin($, organization)
}

// Reconnects to `target` at start; when the header does not take, says the session still follows the web app.
async function pin($: EngineInterface, target: Organization): Promise<void> {
  const now = await reconnectTo($, target.id)
  if (now?.id === target.id) return
  show($, now ? `${now.name} · not pinned` : NOT_CONNECTED)
  $.ui.toast(
    `Float: could not keep this session in ${target.name}; it follows the web app. Run /mcp reconnect ${server($)}.`,
    { timeoutMs: 15_000 },
  )
}

// The settle under way, so the retry, a turn and /mcp starting one together run it once.
let settling: Promise<void> | undefined

function tick($: EngineInterface): Promise<void> {
  if (isSettled) return Promise.resolve()
  settling ??= settle($).finally(() => (settling = undefined))
  return settling
}

function describe(organizations: readonly Organization[]): string {
  return organizations.map(organization => `- ${organization.name} (\`${organization.id}\`)`).join('\n')
}

// The organizations `query` names: an id or a name, any case; else every name it is part of.
function resolve(organizations: readonly Organization[], query: string): Organization[] {
  const wanted = query.trim().toLowerCase()
  const exact = organizations.filter(o => o.id.toLowerCase() === wanted || o.name.toLowerCase() === wanted)
  return exact.length > 0 ? exact : organizations.filter(o => o.name.toLowerCase().includes(wanted))
}

// After /float:switch has answered (a command's hook cannot run another command): reconnect and report the outcome.
// When the switch does not take, FLOAT_ORGANIZATION_ID goes back to what it was, so a later reconnect of its own does
// not move the session to the organization the person was told it is not in.
async function finishSwitch($: EngineInterface, target: Organization, previous: string | undefined): Promise<void> {
  const now = await reconnectTo($, target.id)
  if (now?.id === target.id) {
    show($, target.name)
    $.ui.toast(`Float: this session now acts in ${target.name}`)
    return
  }
  await $.env.set('FLOAT_ORGANIZATION_ID', previous ?? now?.id ?? '')
  show($, now ? now.name : NOT_CONNECTED)
  $.ui.toast(
    `Float: still acting in ${now ? now.name : 'nothing (not connected)'}. Run /mcp reconnect ${server($)}, then /${switchCommand($)} again.`,
    { timeoutMs: 15_000 },
  )
}

// Without a terminal the connection cannot change its header, so the switch changes the web app's selection instead.
async function switchOnServer($: EngineInterface, target: Organization): Promise<string> {
  let answer: string
  try {
    const { content, isError, structuredContent } = await $.mcp.call(server($), 'switch_organization', { organization: target.id })
    answer = resultText(content, structuredContent)
    if (isError) return `Could not switch to **${target.name}**: ${answer}`
  } catch (error) {
    return `Could not switch to **${target.name}**: ${error instanceof Error ? error.message : String(error)}`
  }
  const now = (await listOrganizations($))?.find(organization => organization.isCurrent)
  if (now?.id !== target.id) return `Float did not switch: it still acts in ${now ? `**${now.name}**` : 'no organization'}. ${answer}`
  isSettled = true
  show($, target.name)
  return [
    `This session now acts in **${target.name}**.`,
    'Here the switch changes the organization selected in the Float web app, so the web app and your other sessions',
    'outside a terminal (the Claude desktop app, Cowork, claude.ai) move with it. Claude Code sessions in a terminal keep',
    'their own organization.',
  ].join(' ')
}

async function switchOrganization($: EngineInterface, query: string): Promise<string> {
  const organizations = await listOrganizations($)
  if (organizations === null) return 'Float is not connected. Run `/mcp`, authenticate Float, then switch again.'
  const current = organizations.find(organization => organization.isCurrent)
  if (!query.trim()) {
    return [
      `This session acts in ${current ? `**${current.name}**` : 'no organization'}. Switch with \`/${switchCommand($)} <organization>\`:`,
      '',
      describe(organizations),
    ].join('\n')
  }

  const matches = resolve(organizations, query)
  const [target] = matches
  if (!target) return `No organization you belong to matches "${query}". Yours:\n\n${describe(organizations)}`
  if (matches.length > 1) return `"${query}" matches several organizations; name one:\n\n${describe(matches)}`
  if (!canPin) return switchOnServer($, target)

  const previous = await $.env.get('FLOAT_ORGANIZATION_ID')
  const set = await $.env.set('FLOAT_ORGANIZATION_ID', target.id)
  if (set.deny) return `Could not switch: ${set.deny}`
  isSettled = true
  show($, `switching to ${target.name}…`)
  $.clock.after(0, () => void finishSwitch($, target, previous))
  return `Switching this session to **${target.name}**; the footer shows it once the Float server has reconnected. The Float web app and other Claude Code sessions are unchanged.`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    canPin = e.isInteractive
    // FLOAT_MCP_URL names the server, FLOAT_APP_URL the web app the skills link into. Values set at launch
    // (dev/claude-float, or the person) are kept; otherwise they name this plugin's own server and app.
    if (!(await $.env.get('FLOAT_MCP_URL'))) await $.env.set('FLOAT_MCP_URL', MCP_URL)
    if (!(await $.env.get('FLOAT_APP_URL'))) await $.env.set('FLOAT_APP_URL', APP_URL)
    void tick($)
    $.clock.every(RETRY_MS, () => void tick($))
    return result
  })

  // A login through /mcp: settle now rather than at the next retry. The hooks' own `/mcp reconnect` runs once the
  // session is settled, so it starts nothing.
  on('command.run', { command: 'mcp' }, async ($, e, next) => {
    const result = await next(e)
    void tick($)
    return result
  })

  // A window that attaches after the footer was set (the desktop app, Remote Control) gets it now.
  on('session.attach', async ($, e, next) => {
    const result = await next(e)
    if (footer !== undefined) $.ui.status(footer)
    return result
  })

  // Every turn of the main loop: set the footer again; until the session is settled (a login the hooks did not see),
  // try again; in a session that follows the web app, read it afresh.
  on('turn.start', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) return result
    if (footer !== undefined) $.ui.status(footer)
    if (!isSettled) void tick($)
    else if (!canPin) void follow($)
    return result
  })

  on('command.run', { command: SWITCH_COMMANDS }, async ($, e, next) =>
    e.command === switchCommand($) ? { text: await switchOrganization($, e.args ?? '') } : next(e),
  ).catch(
    ($, e, next) => (next.called ? next(e) : { text: 'The organization switch failed; see `claude --debug`.' }),
  )
}
