import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const ORGANIZATIONS = [
  { id: 'aaa', name: 'Acme UAT' },
  { id: 'bbb', name: 'Acme Capital' },
  { id: 'ccc', name: 'Alta Capital' },
]

const START = { cwd: '/', surface: 'terminal', isInteractive: true } as const
// The Claude desktop app, Cowork and other SDK hosts: no terminal, and /mcp reconnect is refused.
const DESKTOP_START = { cwd: '/', surface: null, isInteractive: false } as const
const DESKTOP_ATTACH = { surface: 'desktop', clientId: 'desktop:default' } as const
const TURN = { text: 'hello', turnId: 't1' } as const
// /float:switch as the person types it at the prompt.
const TYPED = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } } as const

type World = {
  statuses: (string | undefined)[]
  env: { FLOAT_ORGANIZATION_ID?: string; FLOAT_MCP_URL?: string; FLOAT_APP_URL?: string }
  // What the web app has selected, and the header the live connection carries.
  webApp: string | undefined
  header: string | undefined
  isAuthenticated: boolean
  // Whether the server offers switch_organization.
  canSwitchOnServer: boolean
  doesReconnectTake: boolean
  reconnects: string[]
  toasts: string[]
}

function table(current: string | undefined): string {
  return [
    `${ORGANIZATIONS.length} organization(s). The current one is what every other tool acts in.`,
    '',
    '| Organization ID | Name | Your Role |',
    '| --- | --- | --- |',
    ...ORGANIZATIONS.map(o => `| \`${o.id}\` | ${o.name}${o.id === current ? ' *(current)*' : ''} | ORGANIZATION_ADMIN |`),
  ].join('\n')
}

// The engine and the Float server beneath the plugin: the server acts in the header's organization, else the web
// app's, which switch_organization sets; a reconnect re-runs the headersHelper, which reads FLOAT_ORGANIZATION_ID.
function world(on: On, start: Partial<World> = {}): World {
  const w: World = {
    statuses: [],
    env: {},
    webApp: 'bbb',
    header: undefined,
    isAuthenticated: true,
    canSwitchOnServer: true,
    doesReconnectTake: true,
    reconnects: [],
    toasts: [],
    ...start,
  }
  w.header ??= w.env.FLOAT_ORGANIZATION_ID
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('ui.status', (_, e) => (w.statuses.push(e.text), { value: undefined }))
  on('ui.toast', (_, e) => (w.toasts.push(e.text), { value: undefined }))
  on('env.get', (_, e) => ({ value: w.env[e.name as keyof World['env']] }))
  on('env.set', (_, e) => ((w.env[e.name as keyof World['env']] = e.value), { value: {} }))
  on('command.run', { command: 'mcp' }, (_, e) => {
    w.reconnects.push(e.args)
    if (w.doesReconnectTake) w.header = w.env.FLOAT_ORGANIZATION_ID
    return { text: 'Reconnected.' }
  })
  on('mcp.call', (_, e) => {
    if (!w.isAuthenticated) return { value: { content: [{ type: 'text', text: 'authentication required' }], isError: true } }
    if (e.tool === 'switch_organization') {
      if (!w.canSwitchOnServer) return { value: { content: [{ type: 'text', text: 'Unknown tool: switch_organization' }], isError: true } }
      w.webApp = String(e.args.organization)
      return { value: { content: [{ type: 'text', text: JSON.stringify({ result: `Switched to \`${w.webApp}\`.` }) }], isError: false } }
    }
    return { value: { content: [{ type: 'text', text: JSON.stringify({ result: table(w.header ?? w.webApp) }) }], isError: false } }
  })
  return w
}

test('the session pins the web app organization it starts in', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)

  await $.session.start(START)
  await clock.settle()

  expect(w.env.FLOAT_ORGANIZATION_ID).toBe('bbb')
  expect(w.reconnects).toEqual(['reconnect plugin:float:float'])
  expect(w.statuses.at(-1)).toBe('Acme Capital')

  // Switching in the web app no longer moves the session.
  w.webApp = 'ccc'
  await clock.advance(60_000)
  expect(w.statuses.at(-1)).toBe('Acme Capital')
  expect(w.reconnects).toHaveLength(1)
})

test('FLOAT_ORGANIZATION_ID set at launch is the session organization', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { env: { FLOAT_ORGANIZATION_ID: 'aaa' } })

  await $.session.start(START)
  await clock.settle()

  expect(w.statuses.at(-1)).toBe('Acme UAT')
  expect(w.reconnects).toEqual([])
})

test('/float:switch changes only this session', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)
  await $.session.start(START)
  await clock.settle()

  const { text } = await $.command.run({ ...TYPED, command: 'float:switch', args: 'alta' })
  expect(text).toContain('Switching this session to **Alta Capital**')
  await clock.settle()

  expect(w.env.FLOAT_ORGANIZATION_ID).toBe('ccc')
  expect(w.header).toBe('ccc')
  expect(w.webApp).toBe('bbb')
  expect(w.statuses.at(-1)).toBe('Alta Capital')
  expect(w.toasts.at(-1)).toBe('Float: this session now acts in Alta Capital')
})

test('/float:switch asks when a name matches several organizations', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)
  await $.session.start(START)
  await clock.settle()

  const { text } = await $.command.run({ ...TYPED, command: 'float:switch', args: 'acme' })

  expect(text).toContain('matches several organizations')
  expect(w.env.FLOAT_ORGANIZATION_ID).toBe('bbb')
})

test('/float:switch with no argument lists the organizations', async ($, on) => {
  const clock = mock.clock(on)
  world(on)
  await $.session.start(START)
  await clock.settle()

  const { text } = await $.command.run({ ...TYPED, command: 'float:switch', args: '' })

  expect(text).toContain('This session acts in **Acme Capital**')
  expect(text).toContain('`ccc`')
})

test('a reconnect that does not take is reported', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)
  await $.session.start(START)
  await clock.settle()
  w.doesReconnectTake = false

  await $.command.run({ ...TYPED, command: 'float:switch', args: 'Alta Capital' })
  await clock.advance(10_000)

  expect(w.toasts.at(-1)).toContain('still acting in Acme Capital')
  expect(w.statuses.at(-1)).toBe('Acme Capital')
  // The variable goes back, so a later reconnect of its own does not move the session to Alta Capital.
  expect(w.env.FLOAT_ORGANIZATION_ID).toBe('bbb')
})

test('a login after start pins the organization on the next retry', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { isAuthenticated: false })

  await $.session.start(START)
  await clock.settle()
  expect(w.statuses.at(-1)).toBe('not connected · /mcp to log in')

  w.isAuthenticated = true
  await clock.advance(15_000)
  expect(w.statuses.at(-1)).toBe('Acme Capital')
  expect(w.env.FLOAT_ORGANIZATION_ID).toBe('bbb')
})

test('a login through /mcp updates the footer at once', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { isAuthenticated: false })
  await $.session.start(START)
  await clock.settle()
  expect(w.statuses.at(-1)).toBe('not connected · /mcp to log in')

  w.isAuthenticated = true
  await $.command.run({ ...TYPED, command: 'mcp', args: '' })
  await clock.settle()

  expect(w.statuses.at(-1)).toBe('Acme Capital')
  expect(w.env.FLOAT_ORGANIZATION_ID).toBe('bbb')
})

test('the next turn after a login it did not see updates the footer', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { isAuthenticated: false })
  await $.session.start(START)
  await clock.settle()

  w.isAuthenticated = true
  await $.turn.start(TURN)
  await clock.settle()

  expect(w.statuses.at(-1)).toBe('Acme Capital')
  // The turn's settle pins once; the retry that follows finds it settled.
  await clock.advance(15_000)
  expect(w.reconnects).toEqual(['reconnect plugin:float:float'])
})

test('no selected organization is shown as such', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { webApp: undefined })

  await $.session.start(START)
  await clock.settle()

  expect(w.statuses.at(-1)).toBe('no organization selected')
  expect(w.env.FLOAT_ORGANIZATION_ID).toBeUndefined()
})

test('a launch organization the connection does not carry is reported', async ($, on) => {
  const clock = mock.clock(on)
  // FLOAT_ORGANIZATION_ID set at launch, but the connection was made without the header and reconnecting fails.
  const w = world(on, { env: { FLOAT_ORGANIZATION_ID: 'aaa' }, doesReconnectTake: false })
  w.header = undefined

  await $.session.start(START)
  await clock.advance(10_000)

  expect(w.statuses.at(-1)).toBe('Acme Capital · not pinned')
  expect(w.toasts.at(-1)).toContain('could not keep this session in Acme UAT')
})

test('the footer is set again when a window attaches and at every turn', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)
  await $.session.start(START)
  await clock.settle()
  const shown = w.statuses.length

  await $.session.attach(DESKTOP_ATTACH)
  await $.turn.start(TURN)
  await $.turn.start({ ...TURN, turnId: 't2', agentId: 'subagent' })
  await clock.settle()

  // Once for the attach and once for the main loop's turn; a subagent's turn leaves it.
  expect(w.statuses.slice(shown)).toEqual(['Acme Capital', 'Acme Capital'])
  expect(w.reconnects).toHaveLength(1)
})

test('a session without a terminal shows the web app organization and does not pin', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)

  await $.session.start(DESKTOP_START)
  await clock.settle()

  expect(w.statuses.at(-1)).toBe('Acme Capital')
  expect(w.env.FLOAT_ORGANIZATION_ID).toBeUndefined()
  expect(w.reconnects).toEqual([])

  // It follows the web app, and the footer catches up at the next turn.
  w.webApp = 'ccc'
  await $.turn.start(TURN)
  await clock.settle()
  expect(w.statuses.at(-1)).toBe('Alta Capital')
  expect(w.reconnects).toEqual([])
})

test('a session without a terminal retries until Float is connected', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { isAuthenticated: false })

  await $.session.start(DESKTOP_START)
  await clock.settle()
  expect(w.statuses.at(-1)).toBe('not connected · /mcp to log in')

  w.isAuthenticated = true
  await clock.advance(15_000)
  expect(w.statuses.at(-1)).toBe('Acme Capital')
})

test('/float:switch without a terminal switches the web app', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)
  await $.session.start(DESKTOP_START)
  await clock.settle()

  const { text } = await $.command.run({ ...TYPED, command: 'float:switch', args: 'alta' })
  await clock.settle()

  expect(text).toContain('This session now acts in **Alta Capital**')
  expect(w.webApp).toBe('ccc')
  expect(w.statuses.at(-1)).toBe('Alta Capital')
  expect(w.env.FLOAT_ORGANIZATION_ID).toBeUndefined()
  expect(w.reconnects).toEqual([])
})

test('/float:switch without a terminal reports a server that cannot switch', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, { canSwitchOnServer: false })
  await $.session.start(DESKTOP_START)
  await clock.settle()

  const { text } = await $.command.run({ ...TYPED, command: 'float:switch', args: 'alta' })
  await clock.settle()

  expect(text).toContain('Could not switch to **Alta Capital**')
  expect(w.webApp).toBe('bbb')
  expect(w.statuses.at(-1)).toBe('Acme Capital')
})

test('FLOAT_MCP_URL and FLOAT_APP_URL name the plugin\'s server and web app, unless set at launch', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on)
  await $.session.start(DESKTOP_START)
  await clock.settle()
  expect(w.env.FLOAT_MCP_URL).toBe('https://mcp.float.tech/mcp')
  expect(w.env.FLOAT_APP_URL).toBe('https://app.float.tech')
})

test('FLOAT_MCP_URL and FLOAT_APP_URL set at launch are kept', async ($, on) => {
  const clock = mock.clock(on)
  const w = world(on, {
    env: { FLOAT_MCP_URL: 'http://localhost:8082/mcp', FLOAT_APP_URL: 'https://app-dev.float.tech' },
  })
  await $.session.start(DESKTOP_START)
  await clock.settle()
  expect(w.env.FLOAT_MCP_URL).toBe('http://localhost:8082/mcp')
  expect(w.env.FLOAT_APP_URL).toBe('https://app-dev.float.tech')
})

test("another plugin's switch command is left to it", async ($, on) => {
  const clock = mock.clock(on)
  world(on)
  on('command.run', { command: 'float-staging:switch' }, () => ({ text: 'the other plugin' }))
  await $.session.start(START)
  await clock.settle()

  const { text } = await $.command.run({ ...TYPED, command: 'float-staging:switch', args: 'alta' })

  expect(text).toBe('the other plugin')
})
