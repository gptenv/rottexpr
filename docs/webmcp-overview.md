# WebMCP + Agent UI overview

Phases 6–8 of ROTT's MIT sidecar project are separate from the GPL engine.
The intended integration drives the game using only public player-layer interfaces
and the REST and WebSocket sidecar; see [bridge contract](BRIDGE-CONTRACT.md).

## Available and verified locally

- [Generator](../packages/webmcp-generator/README.md): TypeScript package
  translates supported JSON/YAML OpenAPI features to local HTTP tools. The TaskBoard
  mock integration suite passes 13 checks (Node 26.15.1 via nvm); the CLI lists
  four enabled tools. It is not a complete MCP transport, and native browser
  registration is experimental.
- [Sidecar](../server/README.md): loopback HTTP/WS server with 36 reconstructed
  routes, a TypeScript build, health/state checks, rejection of untrusted origins
  and 20 offline WebSocket checks passing locally. Live bridge/data not verified.
- [Match runner](../match-runner/README.md): mock Comm-bat and score-attack
  integration with 12 passing checks; real agent/game matches are not verified.
- [Generator usage](generator-usage.md): supported API, CLI and TaskBoard example.

Each of these projects has a latest-master-wins CI workflow; check Actions
for remote results rather than assuming local checks imply green CI.

## Outstanding

- Canonical OpenAPI schema: absent; the current sidecar routes were reconstructed
  from existing handler and original lane examples.
- WASM: the compatible build/shim and actual shareware assets need integration.
  See [shareware manifest](../data/shareware/README.md); it is not game data.
- Page bridge: live DOM input/screenshot behavior and licensing contract need
  validation before enabling it.
- Agent UI and browser WebMCP registration: live integration unverified.
- End-to-end real-game tests, full schema parity, and two-agent matches.

This is an incremental status, not a claim that a real game has been played.
