// The Float MCP server this copy of the plugin connects to: the URL in .mcp.json, which the hooks cannot read.
// dev/build-float-dev writes float-dev's copy of this file with the dev URLs, and checks this one against .mcp.json.
export const MCP_URL = 'https://mcp-dev.float.tech/mcp'
// The Float web app holding that server's data: the base of the links the skills build.
export const APP_URL = 'https://app-dev.float.tech'
