import test from "node:test";
import assert from "node:assert/strict";
import { remember, historyKey, readRecent } from "./src/Hooks/recent.js";

test("history respects account boundaries, recency, deduplication and storage limits", () => {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => store.get(key), setItem: (key, value) => store.set(key, value),
  } });
  const ids = Array.from({ length: 15 }, (_,i) => i.toString(16).padStart(24, "0"));
  for (const id of ids) remember("user", id);
  remember("user", ids[5]);
  assert.equal(readRecent("user")[0], ids[5]);
  assert.equal(new Set(readRecent("user")).size, 12);
  assert.equal(readRecent("user").length, 12);
  assert.deepEqual(readRecent("other"), []);
  assert.deepEqual(readRecent(), []);
  store.set(historyKey("user"), "invalid");
  assert.deepEqual(readRecent("user"), []);
  delete globalThis.localStorage;
  assert.doesNotThrow(() => remember("user", ids[0]));
});
