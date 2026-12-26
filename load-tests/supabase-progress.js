import http from "k6/http";
import { check, sleep } from "k6";

const target = __ENV.TCA_LOAD_TARGET;
const url = (__ENV.TCA_SUPABASE_URL || "").replace(/\/$/, "");
const key = __ENV.TCA_SUPABASE_PUBLISHABLE_KEY || "";
const token = __ENV.TCA_E2E_ACCESS_TOKEN || "";
if (target !== "staging") throw new Error("Refusing database load test: set TCA_LOAD_TARGET=staging.");
if (!url || !key || !token) throw new Error("Set staging Supabase URL, publishable key and a dedicated test learner access token.");
if (/pcwyvxomogqhjlqssaop/i.test(url)) throw new Error("Production Supabase project is blocked by this test.");

export const options = {
  stages: [
    { duration: "30s", target: 5 },
    { duration: "60s", target: 5 },
    { duration: "30s", target: 0 }
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1000"]
  }
};

export default function () {
  const response = http.get(url + "/rest/v1/student_feature_progress?select=feature_key&limit=5", {
    headers: { apikey: key, Authorization: "Bearer " + token }
  });
  check(response, {
    "RLS-scoped learner progress query succeeds": r => r.status === 200,
    "response is an array": r => {
      try { return Array.isArray(JSON.parse(r.body)); } catch (_) { return false; }
    }
  });
  sleep(1);
}
