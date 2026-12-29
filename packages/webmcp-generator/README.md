# WebMCP generator (MIT)
Generate tools from a JSON or YAML OpenAPI spec for a running REST API.
This development package supports local schema references, path substitutions,
scalar GET/HEAD/DELETE query values, and JSON object bodies for other methods.
It intentionally does not yet model all OpenAPI features (e.g. header/cookie
parameters, mixed query/body parameters, remote refs or complex serialization).
The local HTTP tools interface is not a complete MCP transport implementation.
The browser adapter is experimental and has not been verified in native Chrome.

Use Node LTS from nvm:
```sh
npm install --ignore-scripts
npm test
```
The TaskBoard test starts two local generated HTTP services against a mocked
TaskBoard REST API and verifies JSON and YAML input, list/call and 404 behavior.
No live game is required or claimed.
