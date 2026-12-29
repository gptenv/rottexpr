// SPDX-License-Identifier: MIT
import { createServer, type IncomingMessage } from "node:http";
import { WebSocketServer } from "ws";
import { BridgeConnection } from "./bridge.js";
import { ConfigStore } from "./config.js";
import { Handlers, toObservation } from "./handlers.js";
import { ModRegistry } from "./mods.js";
import { ScriptRegistry } from "./scripts.js";
import { GameStateStore } from "./state.js";
import { ApiError, badRequest, notFound } from "./types.js";
import { WsHub } from "./ws.js";
import { routes } from "./routes.js";

const port = Number(process.env.PORT ?? 8787);
const store = new GameStateStore(), bridge = new BridgeConnection();
const dataDir = process.env.ROTT_DATA_DIR;
const allowedOrigins = new Set([ `http://localhost:${port}`, `http://127.0.0.1:${port}`, ...(process.env.ROTT_ALLOWED_ORIGINS ?? "").split(",").filter(Boolean) ]);
function allowed(req: IncomingMessage): boolean {
  const host = req.headers.host?.toLowerCase();
  if (host !== `localhost:${port}` && host !== `127.0.0.1:${port}`) return false;
  return !req.headers.origin || allowedOrigins.has(req.headers.origin);
}
const handlers = new Handlers(bridge,store,new ConfigStore(dataDir),new ModRegistry(dataDir),new ScriptRegistry(dataDir),{
  onChat: msg => hub.broadcastChat(msg),
  onGameEvent: (kind,payload) => hub.broadcastEvent(kind,payload),
},"1.0.0");
const hub = new WsHub(store, handlers);
bridge.setConnectHandler(() => { const delta = store.setBridgeConnected(true); if (delta) hub.broadcastDelta(delta); });
bridge.setDisconnectHandler(() => { const delta = store.setBridgeConnected(false); if (delta) hub.broadcastDelta(delta); });
bridge.setEventHandler(event => hub.broadcastEvent(event.event,event.payload));
function resolveRoute(method: string, pathname: string) {
  for (const [verb,pattern,operation] of routes) {
    if (verb !== method) continue;
    const a=pattern.split("/"), b=pathname.split("/");
    if (a.length !== b.length) continue;
    const params: Record<string,string> = {};
    let match=true;
    for(let i=0;i<a.length;i++) {
      if(a[i].startsWith("{")) params[a[i].slice(1,-1)] = decodeURIComponent(b[i]);
      else if(a[i]!==b[i]) {match=false;break;}
    }
    if(match) return {operation,params};
  }
  throw notFound("Unknown route.");
}
async function readBody(req: IncomingMessage): Promise<unknown> {
  let size=0; const parts: Buffer[]=[];
  for await(const raw of req) {
    const part=Buffer.from(raw);size+=part.length;
    if(size>1024*1024) throw new ApiError(413,"TOO_LARGE","Body exceeds 1 MiB");
    parts.push(part);
  }
  if(!size)return null;
  if(!req.headers["content-type"]?.toLowerCase().startsWith("application/json")) throw new ApiError(415,"UNSUPPORTED_MEDIA_TYPE","Expected JSON");
  try {return JSON.parse(Buffer.concat(parts).toString("utf8"));} catch {throw badRequest("Invalid JSON");}
}
const server = createServer(async(req,res)=>{
  try {
    if (!allowed(req)) throw new ApiError(403,"FORBIDDEN","Untrusted Host or Origin");
    const origin=req.headers.origin;
    if(origin){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin");}
    if(req.method==="OPTIONS"){res.writeHead(204,{"Access-Control-Allow-Methods":"GET, POST, PUT, DELETE, OPTIONS","Access-Control-Allow-Headers":"content-type"}).end();return;}
    const {operation,params}=resolveRoute(req.method ?? "",new URL(req.url ?? "/","http://localhost").pathname);
    const body=await readBody(req);
    const result=await handlers.dispatch(operation,params,body);
    res.writeHead(result.status,{"Content-Type":result.contentType ?? "application/json"});
    res.end(Buffer.isBuffer(result.body)?result.body:JSON.stringify(result.body));
  } catch(err) {
    const error=err instanceof ApiError?err:new ApiError(500,"INTERNAL","Internal server error");
    res.writeHead(error.status,{"Content-Type":"application/json"});res.end(JSON.stringify(error.toBody()));
  }
});
const wss=new WebSocketServer({noServer:true,maxPayload:1024*1024});
server.on("upgrade",(req,socket,head)=>{
  if(!allowed(req)||!["/bridge","/ws"].includes(req.url??"")) {
    socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");return;
  }
  wss.handleUpgrade(req,socket,head,ws=>req.url==="/bridge"?bridge.attach(ws):hub.addClient(ws));
});
const timer=setInterval(()=>hub.broadcastState(),2000);
let observing=false;
const observationTimer=setInterval(async()=>{
  if(!bridge.connected||observing)return;
  observing=true;
  try {
    const observation=toObservation(await bridge.observe());
    if(bridge.connected) {
      const delta=store.applyObservation(observation);
      if(delta)hub.broadcastDelta(delta);
    }
  } catch { /* A bridge disconnect or failed observation must not stop the server. */ }
  finally {observing=false;}
},500);
server.on("close",()=>{clearInterval(timer);clearInterval(observationTimer);});
server.listen(port,"localhost",()=>console.log(`ROTT sidecar listening at http://localhost:${port}`));
