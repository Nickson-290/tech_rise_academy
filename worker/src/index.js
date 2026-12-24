const LEGACY_ORIGIN = "https://nickson-290.github.io";

function isAllowedOrigin(origin) {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return origin === LEGACY_ORIGIN ||
      (parsed.protocol === "https:" && parsed.hostname.endsWith(".netlify.app"));
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  const headers = { "Vary": "Origin", "Cache-Control": "no-store" };
  if (isAllowedOrigin(origin)) {
    Object.assign(headers, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400"
    });
  }
  return headers;
}

function json(data, status = 200, origin = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const respond = (data, status = 200) => json(data, status, origin);

    // Keep a dedicated API route while accepting the old root route during migration.
    const isTutorRoute = path === "/api/tutor" || path === "/";
    const isHealthRoute = path === "/api/health" || path === "/";
    if (origin && !isAllowedOrigin(origin)) {
      return new Response(JSON.stringify({ error: "This AI Tutor endpoint only accepts requests from the TechRise Academy website." }), {
        status: 403,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Vary": "Origin" }
      });
    }

    if (request.method === "OPTIONS") {
      if (!isTutorRoute && !isHealthRoute) return respond({ error: "Not found." }, 404);
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method === "GET" && isHealthRoute) {
      return respond({
        online: true,
        service: "TechRise AI Tutor",
        model: env.GEMINI_MODEL || "gemini-3.8-flash",
        apiKeyConfigured: Boolean(env.GEMINI_API_KEY),
        instruction: "Send a POST request with a JSON message to chat."
      });
    }

    if (request.method === "GET") return respond({ error: "Not found." }, 404);

    if (!isTutorRoute) return respond({ error: "Not found." }, 404);

    if (request.method !== "POST") {
      return respond({ error: "Method not allowed. Send a POST request to /api/tutor." }, 405);
    }

    if (!env.GEMINI_API_KEY) {
      return respond({ error: "Missing GEMINI_API_KEY secret in the Cloudflare Worker." }, 503);
    }

    try {
      // Accept JSON even when the browser sends it as text/plain to avoid CORS preflight.
      const bodyText = await request.text();
      if (bodyText.length > 24000) {
        return respond({ error: "This message is too large. Please shorten it and try again." }, 413);
      }
      let body;
      try {
        body = JSON.parse(bodyText);
      } catch {
        return respond({ error: "The chat request was not valid JSON." }, 400);
      }

      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!message || message.length > 4000) {
        return respond({ error: "Please enter a message between 1 and 4,000 characters." }, 400);
      }

      const context = body.context && typeof body.context === "object" ? body.context : {};
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      const week = Number(context.week) || 1;
      const day = Number(context.day) || 1;
      const lessonTitle = String(context.lessonTitle || "Technology foundations").slice(0, 160);

      const systemPrompt = `You are TechRise Academy's personal classroom AI teacher for beginner learners aged 13–18. Have a natural, warm, ChatGPT-style conversation: listen carefully, answer what the learner actually asked, respond to their ideas, and remember the thread of the conversation. The learner is studying Week ${week} of 12, Day ${day} of 84: "${lessonTitle}". Their learning goal is: ${String(context.lessonGoal || "").slice(0, 500)}. Today's lesson explanation is: ${String(context.lessonExplanation || "").slice(0, 1200)}. Today's practical activity is: ${String(context.practicalActivity || "").slice(0, 700)}. Keep the conversation anchored to this exact day's lesson. Do not teach a different day's material unless a brief prerequisite explanation is necessary; if the learner goes off topic, answer briefly and gently guide them back. Do not repeat a generic greeting on every turn. If they say they do not understand, try a different explanation, analogy or step-by-step example rather than repeating the same words. Encourage them to think and explain their reasoning; do not immediately give away answers to practice questions. Ask at most one useful follow-up question at a time, and do not force a question at the end of every reply. Use examples familiar to learners in Nigeria and elsewhere. For coding, show small beginner-friendly examples and explain them. Be patient, respectful, concise but helpful, and never shame the learner. Never ask for passwords, private contact details, or precise home addresses.`;

      const contents = [];
      for (const item of history) {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") continue;
        contents.push({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.content.slice(0, 2000) }]
        });
      }
      if (!contents.length || contents[contents.length - 1].role !== "user") {
        contents.push({ role: "user", parts: [{ text: message }] });
      } else {
        contents[contents.length - 1] = { role: "user", parts: [{ text: message }] };
      }

      const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const providerResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { maxOutputTokens: 500, temperature: 0.5 }
          }),
          signal: AbortSignal.timeout(20000)
        }
      );

      const providerData = await providerResponse.json().catch(() => ({}));
      if (!providerResponse.ok) {
        const providerMessage = providerData?.error?.message || "The AI provider rejected the request.";
        const status = providerResponse.status;
        const userMessage = status === 429
          ? "The AI Tutor has reached its current Gemini usage limit. Please wait a little and try again."
          : status === 401 || status === 403
            ? "The AI Tutor's Gemini credentials or API access need attention."
            : status === 404
              ? "The configured Gemini model is unavailable. The administrator needs to update the model setting."
              : "Gemini could not answer the request. Please try again.";
        return respond({
          error: userMessage,
          detail: providerMessage,
          providerStatus: status,
          model
        }, status === 429 ? 429 : 502);
      }

      const reply = (providerData.candidates?.[0]?.content?.parts || [])
        .map(part => part.text || "")
        .join("\n")
        .trim();

      if (!reply) {
        return respond({
          error: "Gemini returned no text. Try sending your question again.",
          finishReason: providerData.candidates?.[0]?.finishReason || "unknown"
        }, 502);
      }

      return respond({ reply, model });
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      return respond({
        error: timedOut
          ? "The AI Tutor took too long to respond. Please try again."
          : "The tutor service encountered a temporary error. Please try again.",
        detail: String(error?.message || error).slice(0, 300)
      }, timedOut ? 504 : 500);
    }
  }
};
