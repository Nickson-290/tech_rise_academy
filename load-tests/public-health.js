import http from "k6/http";
import { check, sleep } from "k6";

const target = __ENV.TCA_LOAD_TARGET;
const base = (__ENV.TCA_BASE_URL || "").replace(/\/$/, "");
const worker = (__ENV.TCA_WORKER_HEALTH_URL || "").replace(/\/$/, "");
if (target !== "staging") throw new Error("Refusing load test: set TCA_LOAD_TARGET=staging.");
if (!base || !worker) throw new Error("Set TCA_BASE_URL and TCA_WORKER_HEALTH_URL to staging endpoints.");
if (/github\.io|altigoalt\.workers\.dev/i.test(base + worker)) throw new Error("Production TechRise endpoints are blocked by this test.");

export const options = {
  stages: [
    { duration: "30s", target: 5 },
    { duration: "60s", target: 5 },
    { duration: "30s", target: 0 }
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1500"]
  }
};

export default function () {
  const home = http.get(base + "/");
  check(home, { "staging homepage returns 200": r => r.status === 200 });
  const health = http.get(worker + "/api/health");
  check(health, {
    "staging Worker health returns 200": r => r.status === 200,
    "Worker reports online": r => {
      try { return JSON.parse(r.body).online === true; } catch (_) { return false; }
    }
  });
  sleep(1);
}
