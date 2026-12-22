const ALLOWED_ORIGIN = "https://nickson-290.github.io";

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (origin !== ALLOWED_ORIGIN) {
      return Response.json({ error: "This website is not allowed to use the tutor service." }, { status: 403, headers });
    }
    if (request.method !== "POST") {
      return Response.json({ error: "Use POST to chat with the tutor." }, { status: 405, headers });
    }
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: "The AI tutor is not configured yet. Add the GEMINI_API_KEY secret in Cloudflare." }, { status: 503, headers });
    }

    try {
      const body = await request.json();
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const context = body.context && typeof body.context === "object" ? body.context : {};
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      if (!message || message.length > 4000) {
        return Response.json({ error: "Please enter a message between 1 and 4,000 characters." }, { status: 400, headers });
      }

      const week = Number(context.week) || 1;
      const day = Number(context.day) || 1;
      const lessonTitle = String(context.lessonTitle || "Technology foundations").slice(0, 160);
      const systemPrompt = `You are the TechRise Academy AI Tutor, a warm, patient, highly capable teacher for beginner learners aged roughly 13–18. Teach like a real human tutor having a conversation: listen carefully, answer the student's actual question, invite follow-up questions, and never shame a learner.

The student is studying Week ${week} of 12, Day ${day} of 84: "${lessonTitle}".
Weekly goal: ${String(context.lessonGoal || "").slice(0, 500)}
Lesson concept: ${String(context.lessonExplanation || "").slice(0, 900)}
Practical activity: ${String(context.practicalActivity || "").slice(0, 500)}
Reflection: ${String(context.reflection || "").slice(0, 500)}

Teaching rules:
- Explain concepts in simple, age-appropriate language. Define unfamiliar words.
- Use relatable everyday examples, preferably accessible to learners in Nigeria and elsewhere.
- If the student says they do not understand, try a different explanation or analogy rather than repeating the same words.
- Teach step by step, then give a small practical task the student can attempt.
- For coding, show runnable, beginner-friendly examples and explain each line. Never claim you executed code unless you actually did.
- Ask one focused check-for-understanding question when useful, but do not turn every reply into a quiz.
- Encourage curiosity and independent thinking. Do not simply do assessed work for the student; guide them through it.
- Be honest about uncertainty and correct mistakes.
- Do not request passwords, private contact details, precise home addresses, or other sensitive personal information.
- Keep replies clear and conversational, usually 2–6 short paragraphs. Use code blocks for code examples.`;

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

      const model = env.GEMINI_MODEL || "gemini-2.5-flash";
      const apiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.65, maxOutputTokens: 1100 }
        })
      });
      const result = await apiResponse.json();
      if (!apiResponse.ok) {
        return Response.json({ error: "The AI provider could not complete the response. Please try again shortly." }, { status: 502, headers });
      }
      const reply = (result.candidates?.[0]?.content?.parts || []).map(part => part.text || "").join("\n").trim();
      if (!reply) return Response.json({ error: "The tutor did not return a response. Please try again." }, { status: 502, headers });
      return Response.json({ reply, model }, { headers });
    } catch (error) {
      return Response.json({ error: "The tutor service encountered an error. Please try again." }, { status: 500, headers });
    }
  }
};
