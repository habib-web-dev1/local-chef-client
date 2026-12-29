import test from "node:test";
import assert from "node:assert/strict";
import { currentCredential } from "./src/Components/Shared/credential.js";

test("only current credentials display a badge",()=>{
  const now=new Date("2026-06-01T00:00:00Z");
  for(const until of [null,undefined,"invalid","2026-05-01",now.toISOString()]){
    assert.equal(currentCredential(until,now),false);
  }
  assert.equal(currentCredential("2026-06-01T23:59:59.999Z",now),true);
});
