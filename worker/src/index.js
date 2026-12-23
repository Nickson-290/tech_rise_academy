const SITE_ORIGIN = "https://nickson-290.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": SITE_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (origin && origin !== SITE_ORIGIN) {
      return json({ error: "This AI Tutor endpoint only accepts requests from the TechRise Academy website." }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method === "GET") {
      return json({
        online: true,
        service: "TechRise AI Tutor",
        instruction: "Send a POST request with a JSON message to chat."
      });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed. Send a POST request." }, 405);
    }

    if (!env.GEMINI_API_KEY) {
      return json({ error: "Missing GEMINI_API_KEY secret in the Cloudflare Worker." }, 503);
    }

    try {
      // Accept JSON even when the browser sends it as text/plain to avoid CORS preflight.
      const bodyText = await request.text();
      let body;
      try {
        body = JSON.parse(bodyText);
      } catch {
        return json({ error: "The chat request was not valid JSON." }, 400);
      }

      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!message || message.length > 4000) {
        return json({ error: "Please enter a message between 1 and 4,000 characters." }, 400);
      }

      const context = body.context && typeof body.context === "object" ? body.context : {};
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      const week = Number(context.week) || 1;
      const day = Number(context.day) || 1;
      const lessonTitle = String(context.lessonTitle || "Technology foundations").slice(0, 160);

      const systemPrompt = `You are TechRise Academy's friendly, patient AI tutor for beginner learners aged 13–18. Teach conversationally, like a helpful human tutor. The learner is on Week ${week} of 12, Day ${day} of 84: "${lessonTitle}". Their weekly goal is: ${String(context.lessonGoal || "").slice(0, 500)}. Lesson explanation: ${String(context.lessonExplanation || "").slice(0, 900)}. Practical activity: ${String(context.practicalActivity || "").slice(0, 500)}. Explain simply, define new words, and use practical examples familiar to learners in Nigeria and elsewhere. If they do not understand, explain another way. For coding, give beginner-friendly examples and explain them. Be honest, encouraging, and concise. Never ask for passwords, private contact details, or precise home addresses.`;

      const contents = [];
      for (const item of history) {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") continue;
        contents.push({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.content.slice(0, 4000) }]
        });
      }
      if (!contents.length || contents[contents.length - 1].role !== "user") {
        contents.push({ role: "user", parts: [{ text: message }] });
      } else {
        contents[contents.length - 1] = { role: "user", parts: [{ text: message }] };
      }

      const model = env.GEMINI_MODEL || "gemini-3.8-flash";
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
            generationConfig: { temperature: 0.65, maxOutputTokens: 1100 }
          })
        }
      );

      const providerData = await providerResponse.json().catch(() => ({}));
      if (!providerResponse.ok) {
        const providerMessage = providerData?.error?.message || "The AI provider rejected the request.";
        return json({
          error: "Gemini could not answer the request.",
          detail: providerMessage,
          providerStatus: providerResponse.status
        }, 502);
      }

      const reply = (providerData.candidates?.[0]?.content?.parts || [])
        .map(part => part.text || "")
        .join("\n")
        .trim();

      if (!reply) {
        return json({
          error: "Gemini returned no text. Try sending your question again.",
          finishReason: providerData.candidates?.[0]?.finishReason || "unknown"
        }, 502);
      }

      return json({ reply, model });
    } catch (error) {
      return json({
        error: "The tutor Worker encountered an internal error.",
        detail: String(error?.message || error).slice(0, 300)
      }, 500);
    }
  }
};
