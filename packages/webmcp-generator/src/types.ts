// SPDX-License-Identifier: MIT
export interface JsonSchema {
  [key: string]: unknown;
  type?: string | string[];
  description?: string;
  $ref?: string;
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  required?: string[];
  additionalProperties?: boolean | JsonSchema;
}
export interface OpenApiOperation {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: Array<{name: string; in: string; schema?: JsonSchema; required?: boolean; description?: string}>;
  requestBody?: {required?: boolean; content?: Record<string, {schema?: JsonSchema}>};
  "x-webmcp-disabled"?: boolean;
}
export interface OpenApiSpec {
  info?: {title?: string; version?: string};
  paths?: Record<string, Record<string, OpenApiOperation>>;
  components?: {schemas?: Record<string, JsonSchema>};
}
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  operation: {method: string; path: string; operationId?: string};
}
export interface ToolManifest {
  name: string;
  version: string;
  toolCount: number;
  tools: ToolDefinition[];
}
export interface HandlerContext {
  baseUrl: string;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
}
export type ToolCallResult = {ok: true; status: number; data: unknown} | {ok: false; status: number; error: {code: string; message: string; details?: unknown}};
