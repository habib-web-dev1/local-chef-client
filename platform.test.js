import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { metadata } from "./src/seo.js";

test("standalone manifest has real icons and a public start URL", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest"));
  assert.equal(manifest.display,"standalone");
  assert.equal(manifest.start_url,"/");
  for (const icon of manifest.icons) {
    const data = readFileSync("public"+icon.src);
    assert.equal(data.readUInt32BE(16)+"x"+data.readUInt32BE(20),icon.sizes);
  }
  assert.equal(metadata("/dashboard/profile").index,false);
  assert.equal(metadata("/meals").index,true);
});

test("worker preserves push handlers, caches versioned assets and excludes private requests", async () => {
  const events = {}, stored = [];
  const origin = "https://local-chef-client.vercel.app";
  const cache = { match:async()=>undefined, keys:async()=>[], put:async req=>stored.push(req.url),
    addAll:async paths=>stored.push(...paths) };
  runInNewContext(readFileSync("public/push-sw.js","utf8"), {
    self:{location:{origin},addEventListener:(name,fn)=>{events[name]=fn;}},
    caches:{open:async()=>cache,match:async path=>path}, URL,
    fetch:async req=>{if(req.mode==="navigate") throw Error("offline");return new Response("demo");},
  });
  assert.ok(events.push && events.notificationclick);
  let result;
  events.install({waitUntil:p=>{result=p;}});
  await result;
  assert.ok(stored.includes("/offline.html"));
  function intercept(path,extra={}) {
    let response;
    events.fetch({request:{url:new URL(path,origin).href,method:"GET",headers:new Headers(),...extra},respondWith:p=>{response=p;}});
    return response;
  }
  for(const path of ["/dashboard/profile","/cart","/live","https://example.com/assets/test-abcdef12.js"]) {
    assert.equal(intercept(path),undefined);
  }
  assert.equal(intercept("/assets/test-abcdef12.js",{headers:new Headers({authorization:"Bearer example"})}),undefined);
  assert.equal(intercept("/orders",{method:"POST"}),undefined);
  assert.equal(await intercept("/dashboard/payment-success?session_id=test",{mode:"navigate"}),"/offline.html");
  await intercept("/assets/test-abcdef12.js");
  assert.ok(stored.includes(origin+"/assets/test-abcdef12.js"));
  assert.ok(!stored.some(s=>s.includes("session_id")));
});
