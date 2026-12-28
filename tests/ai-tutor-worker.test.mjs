import test from "node:test";
import assert from "node:assert/strict";
import worker, { GlobalGuard } from "../worker/src/index.js";

const origin = "https://nickson-290.github.io";
const request = (body = {}) => new Request("https://worker.example/api/tutor", {
  method: "POST",
  headers: {
    Origin: origin,
    Authorization: "Bearer test-session",
    "Content-Type": "text/plain;charset=UTF-8"
  },
  body: JSON.stringify({ message: "Explain today's lesson.", context: {}, history: [], ...body })
});
const baseEnv = (guardFetch = async () => Response.json({ ok: true })) => ({
  GEMINI_API_KEY: "test-key-never-used",
  GEMINI_MODEL: "retired-model-id",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
  GLOBAL_GUARD: { idFromName: () => "test-guard-id", get: () => ({ fetch: guardFetch }) }
});

test("health endpoint reports configured model and key presence without exposing secrets", async () => {
  const response = await worker.fetch(new Request("https://worker.example/api/health"), {
    GEMINI_MODEL: "gemini-3.5-flash-lite",
    GEMINI_API_KEY: "secret"
  });
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.online, true);
  assert.equal(data.model, "gemini-3.5-flash-lite");
  assert.equal(data.apiKeyConfigured, true);
  assert.equal(JSON.stringify(data).includes("secret"), false);
});

test("rejects an untrusted website origin", async () => {
  const response = await worker.fetch(new Request("https://worker.example/api/tutor", {
    method: "POST",
    headers: { Origin: "https://not-techrise.example" },
    body: JSON.stringify({ message: "Hello" })
  }), baseEnv());
  assert.equal(response.status, 403);
});

test("rejects unauthenticated tutor requests before using the provider", async () => {
  const response = await worker.fetch(new Request("https://worker.example/api/tutor", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "text/plain" },
    body: JSON.stringify({ message: "Hello" })
  }), baseEnv());
  assert.equal(response.status, 401);
});

test("does not call Gemini when the shared AI quota is exhausted", async () => {
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = async (url) => {
    if (String(url).includes("/auth/v1/user")) return Response.json({ id: "learner-1" });
    if (String(url).includes("generativelanguage.googleapis.com")) providerCalls++;
    throw new Error("Unexpected network request");
  };
  try {
    const response = await worker.fetch(request(), baseEnv(async () =>
      Response.json({ ok: false, error: "Daily allowance reached" }, { status: 429 })
    ));
    const data = await response.json();
    assert.equal(response.status, 429);
    assert.match(data.error, /Daily allowance/);
    assert.equal(providerCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("falls back to a supported model when the configured model ID returns 404", async () => {
  const originalFetch = globalThis.fetch;
  const requestedModels = [];
  globalThis.fetch = async (url) => {
    const value = String(url);
    if (value.includes("/auth/v1/user")) return Response.json({ id: "learner-1" });
    if (value.includes("generativelanguage.googleapis.com")) {
      requestedModels.push(value);
      if (requestedModels.length === 1) return Response.json({ error: { message: "Model not found" } }, { status: 404 });
      return Response.json({ candidates: [{ content: { parts: [{ text: "Here is today's lesson." }] } }] });
    }
    throw new Error("Unexpected network request: " + value);
  };
  try {
    const response = await worker.fetch(request(), baseEnv());
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.reply, "Here is today's lesson.");
    assert.equal(data.model, "gemini-3.8-flash");
    assert.equal(requestedModels.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("minute quota returns a precise reset duration instead of a generic 60-second guess", async () => {
  const values = new Map();
  const storage = {
    transaction: async callback => callback({
      get: async key => values.get(key),
      put: async (key, value) => values.set(key, value)
    })
  };
  const guard = new GlobalGuard({ storage }, {});
  for (let i = 0; i < 10; i++) {
    const ok = await guard.fetch(new Request("https://guard/consume", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "learner-1", delta: 1 })
    }));
    assert.equal(ok.status, 200);
  }
  const limited = await guard.fetch(new Request("https://guard/consume", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "learner-1", delta: 1 })
  }));
  const data = await limited.json();
  assert.equal(limited.status, 429);
  assert.equal(data.code, "USER_MINUTE_LIMIT");
  assert.ok(data.retryAfterSeconds >= 1 && data.retryAfterSeconds <= 60);
});
