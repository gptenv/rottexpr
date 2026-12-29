// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {validateModManifest} from '../server/dist/mods.js';
import {validateScript} from '../server/dist/scripts.js';
const manifest=JSON.parse(readFileSync(new URL('../mods/example-mod/mod.json',import.meta.url)));
assert.equal(validateModManifest(manifest).id,'double-damage');
const code=readFileSync(new URL('./example-script.js',import.meta.url),'utf8');
assert.equal(validateScript({name:'example-script',code}).code,code);
const calls=[];
const script=runInNewContext(code+'\nRottScript;', {ctx:{log(){},modValues:{'double-damage':manifest}}});
const api={key:(key,ms)=>calls.push([key,ms])};
script.onLoad(api);
for(let i=0;i<8;i++)script.onTick({status:'menu'},api);
assert.equal(calls.length,0);
for(let i=0;i<16;i++)script.onTick({status:'playing',screenHash:null,health:null,score:null},api);
assert.deepEqual(calls,[['ArrowUp',800],['ArrowLeft',300],['ArrowUp',800],['ArrowRight',300]]);
console.log('Example manifest, script, menu safety, patrol sequence passed.');
