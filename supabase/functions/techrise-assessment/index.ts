import { createClient } from "npm:@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL") || "";
const pubs = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}"); } catch { return {}; } })();
const secrets = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const publicKey = pubs.default || Deno.env.get("SUPABASE_ANON_KEY") || "";
const secretKey = secrets.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const workerUrl = "https://techrise-ai-tutor.altigoalt.workers.dev";
const authClient = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

function isAllowed(origin: string) {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return origin === "https://nickson-290.github.io" || (parsed.protocol === "https:" && parsed.hostname.endsWith(".netlify.app"));
  } catch { return false; }
}
function headers(origin: string) {
  const result: Record<string, string> = { "Vary": "Origin", "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" };
  if (isAllowed(origin)) {
    result["Access-Control-Allow-Origin"] = origin;
    result["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    result["Access-Control-Allow-Headers"] = "Authorization, apikey, Content-Type, x-client-info";
  }
  return result;
}
function json(origin: string, value: unknown, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: headers(origin) });
}
async function callWorker(path: string, payload: unknown, token: string, origin: string) {
  const response = await fetch(workerUrl + path, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8", "Authorization": "Bearer " + token, "Origin": origin },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(55000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The protected AI service could not complete this request.");
  return data;
}
function base64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  if (req.method !== "POST") return json(origin, { error: "Method not allowed." }, 405);
  if (!isAllowed(origin)) return json(origin, { error: "This service only accepts requests from TechRise Academy." }, 403);
  if (!url || !publicKey || !secretKey) return json(origin, { error: "Secure assessment storage is not configured." }, 503);

  const token = (req.headers.get("Authorization") || "").match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return json(origin, { error: "Sign in before submitting an assessment." }, 401);
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user?.id) return json(origin, { error: "Your sign-in session is invalid or expired." }, 401);

  let body: any;
  try {
    const raw = await req.text();
    if (raw.length > 12000) return json(origin, { error: "The request is too large." }, 413);
    body = JSON.parse(raw);
  } catch { return json(origin, { error: "Invalid assessment request." }, 400); }

  const action = String(body.action || "");
  const recordId = String(body.recordId || "");
  if (!/^[0-9a-f-]{36}$/i.test(recordId)) return json(origin, { error: "Invalid daily lesson record." }, 400);
  const { data: lesson, error: lessonError } = await admin.from("student_daily_lessons").select("*").eq("id", recordId).eq("user_id", user.id).maybeSingle();
  if (lessonError || !lesson) return json(origin, { error: "This lesson record does not belong to your account." }, 404);

  try {
    if (action === "create-quiz") {
      if (lesson.status !== "in_progress" || lesson.quiz_score !== null) return json(origin, { error: "This daily quiz is no longer available." }, 409);
      const context = body.context && typeof body.context === "object" ? body.context : {};
      const result = await callWorker("/api/assessment", {
        context: { ...context, recordId: lesson.id, dayIndex: lesson.day_index },
        attemptNumber: Math.max(1, Math.min(50, Number(body.attemptNumber) || 1)),
        avoidQuestions: Array.isArray(body.avoidQuestions) ? body.avoidQuestions.slice(-30) : []
      }, token, origin);
      return json(origin, result);
    }

    if (action === "submit-quiz") {
      if (lesson.status !== "in_progress" || lesson.quiz_score !== null) return json(origin, { error: "This daily quiz is no longer available or has already been recorded." }, 409);
      const answers = body.answers;
      if (!Array.isArray(answers) || answers.length !== 10 || answers.some((a: unknown) => !Number.isInteger(a) || Number(a) < 0 || Number(a) > 3)) return json(origin, { error: "Answer all ten questions." }, 400);
      const grade = await callWorker("/api/grade", { examId: String(body.examId || ""), recordId: lesson.id, answers }, token, origin);
      const { data: updated, error: updateError } = await admin.from("student_daily_lessons").update({ quiz_score: grade.score }).eq("id", lesson.id).eq("user_id", user.id).select("*").single();
      if (updateError || !updated) return json(origin, { error: "The quiz was graded but its result could not be saved. Contact TechRise support." }, 500);
      return json(origin, { ...grade, record: updated });
    }

    if (action === "submit-activity") {
      if (!lesson.quiz_passed || String(lesson.feedback_text || "").trim().length < 20) return json(origin, { error: "Pass the quiz and publish class feedback first." }, 403);
      if (lesson.activity_score !== null) return json(origin, { error: "This activity has already been assessed." }, 409);
      const path = String(body.activityPath || "");
      if (!path.startsWith(user.id + "/" + lesson.id + "/") || path.includes("..") || path.length > 500) return json(origin, { error: "Invalid evidence file path." }, 400);
      const { data: photo, error: photoError } = await admin.storage.from("class-activity-evidence").download(path);
      if (photoError || !photo) return json(origin, { error: "The uploaded activity photo could not be verified." }, 400);
      if (photo.size > 4 * 1024 * 1024) return json(origin, { error: "The activity photo must be under 4 MB." }, 413);
      const mimeType = photo.type || "image/jpeg";
      if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) return json(origin, { error: "Only JPG, PNG or WebP images are accepted." }, 400);
      const context = body.context && typeof body.context === "object" ? body.context : {};
      const assessment = await callWorker("/api/assess-project", {
        context: {
          lessonTitle: String(context.lessonTitle || "").slice(0, 160),
          practicalActivity: String(context.practicalActivity || "").slice(0, 1200),
          learnerExplanation: String(body.learnerExplanation || "").slice(0, 700),
          dayIndex: lesson.day_index
        },
        mimeType,
        imageBase64: base64(new Uint8Array(await photo.arrayBuffer()))
      }, token, origin);
      const review = (assessment.summary || "") + " Strengths: " + (assessment.strengths || []).join("; ") + " Improvements: " + (assessment.improvements || []).join("; ");
      const { data: updated, error: updateError } = await admin.from("student_daily_lessons").update({
        activity_path: path, activity_score: assessment.score, activity_review: review.slice(0, 3000)
      }).eq("id", lesson.id).eq("user_id", user.id).select("*").single();
      if (updateError || !updated) return json(origin, { error: "The activity was reviewed but the result could not be saved." }, 500);
      return json(origin, { assessment, record: updated });
    }
    return json(origin, { error: "Unknown assessment action." }, 400);
  } catch (error) {
    return json(origin, { error: String(error?.message || "Assessment failed.").slice(0, 400) }, 502);
  }
});
