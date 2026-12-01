const BASE_MODELS = [
  process.env.GEMINI_MODEL,
  ...(process.env.GEMINI_FALLBACK_MODELS || "gemini-3.5-flash,gemini-3.1-flash-lite").split(","),
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns the logged-in Supabase user for this request, or null
async function getUser(req) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return null;
  const r = await fetch(`${process.env.REACT_APP_SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: process.env.REACT_APP_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!r.ok) return null;
  return r.json();
}

// Asks Gemini, retrying and switching models when Google is busy.
// "preferred" is an optional model to try first.
async function askGemini(parts, json = true, preferred = "") {
  const models = [preferred, ...BASE_MODELS]
    .map((m) => (m || "").trim())
    .filter((m, i, all) => m && all.indexOf(m) === i);

  let busy = false;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const g = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "x-goog-api-key": process.env.GEMINI_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: json ? { responseMimeType: "application/json" } : undefined,
            }),
          }
        );

        if (g.ok) {
          const data = await g.json();
          const out = data.candidates?.[0]?.content?.parts || [];
          const text = out.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
          return { text, busy: false };
        }

        console.error(`Gemini error ${g.status} (${model}, attempt ${attempt + 1})`, await g.text());

        if (g.status === 503 || g.status === 429 || g.status === 500) {
          busy = true;
          await sleep(1200);
          continue;
        }
        break; // wrong model name or key: try the next model
      } catch (err) {
        console.error("Gemini request failed", err);
        break;
      }
    }
  }

  return { text: null, busy };
}

module.exports = { askGemini, getUser };