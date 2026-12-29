// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { parse } from "yaml";
import { generateTools, buildManifest } from "./generator.js";
import { createToolExecutor, serveJsonRpc } from "./runtime.js";
import type { HandlerContext, OpenApiSpec } from "./types.js";
export * from "./types.js";
export * from "./generator.js";
export * from "./runtime.js";
export * from "./browser.js";
export function generateServer(spec: OpenApiSpec, ctx: HandlerContext) {
  if (!spec || typeof spec !== "object" || !spec.paths || typeof spec.paths !== "object") {
    throw new Error("Invalid OpenAPI document: missing paths");
  }
  const tools = generateTools(spec);
  const manifest = buildManifest(spec, tools);
  if (new Set(tools.map(t => t.name)).size !== tools.length) throw new Error("Duplicate tool names");
  const executor = createToolExecutor(tools, ctx);
  return {tools, manifest, executor, listen(port = 0) {
    const server = createServer(serveJsonRpc(executor));
    return new Promise<ReturnType<typeof createServer>>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "localhost", () => {server.off("error", reject); resolve(server);});
    });
  }};
}
export function generateServerFromFile(path: string, ctx: HandlerContext) {
  const spec = parse(readFileSync(path, "utf8")) as OpenApiSpec;
  return generateServer(spec, ctx);
}
