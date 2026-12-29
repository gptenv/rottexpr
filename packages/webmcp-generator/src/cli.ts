// SPDX-License-Identifier: MIT
import { parseArgs } from "node:util";
import { generateServerFromFile } from "./index.js";

async function main() {
  const {values} = parseArgs({options:{
    spec:{type:"string"}, "base-url":{type:"string"}, port:{type:"string",default:"0"}, "list-only":{type:"boolean"},
  }});
  if(!values.spec||!values["base-url"]) throw new Error("Usage: --spec <file> --base-url <url> [--port <n>] [--list-only]");
  const url=new URL(values["base-url"]);
  if(!["http:","https:"].includes(url.protocol))throw new Error("base URL must use HTTP(S)");
  const port=Number(values.port);
  if(!Number.isInteger(port)||port<0||port>65535)throw new Error("Invalid port");
  const generated=generateServerFromFile(values.spec,{baseUrl:url.href});
  if(values["list-only"]){console.log(JSON.stringify(generated.manifest,null,2));return;}
  const server=await generated.listen(port);
  const address=server.address();
  console.log(`Generated server: http://localhost:${typeof address==="object"&&address?address.port:port}`);
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
