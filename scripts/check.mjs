import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,dirname} from "node:path";
import {execFileSync} from "node:child_process";

const root=fileURLToPath(new URL("../",import.meta.url));
const dist=resolve(root,"dist");
const read=f=>readFileSync(f,"utf8");
const cfg=JSON.parse(read(resolve(root,"portfolio.config.json")));
const html=read(resolve(dist,"index.html"));
const js=read(resolve(dist,"site/content.js"));
const data=JSON.parse(js.slice(js.indexOf("{"),js.lastIndexOf("}")+1));
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,"Duplicate HTML id");
assert(!html.includes("{{"),"Incomplete template");
for(const k of Object.keys(cfg)) assert.deepEqual(data[k],cfg[k],"Regenerate the portfolio after editing "+k);
assert.equal(data.palettes.length,8);
assert.equal(new Set(cfg.projects.map(p=>p.id)).size,cfg.projects.length);
for(const p of cfg.projects){
  assert(html.includes('data-id="'+p.id+'"'));
  assert(Number.isInteger(p.art)&&p.art>=0&&p.art<6);
}
for(const l of cfg.links)assert(html.includes(l.url));
for(const [,v] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){
  if(v.startsWith("#"))assert(ids.includes(v.slice(1)),v);
  else if(!/^https:|^mailto:/.test(v)){
    const file=resolve(dist,v);
    assert(existsSync(file),v);
    if(v.endsWith(".js"))execFileSync(process.execPath,["--check",file]);
    if(v.endsWith(".css")){
      for(const [,url] of read(file).matchAll(/url\("([^"]+)"\)/g))assert(existsSync(resolve(dirname(file),url)),url);
    }
  }
}
assert.equal(read(resolve(root,"LICENSE")),read(resolve(dist,"LICENSE.txt")));
assert.equal(readFileSync(resolve(dist,cfg.identity.resume)).subarray(0,5).toString(),"%PDF-");
console.log("Validated all page assets, scripts, internal links, project data, themes, and résumé.");
