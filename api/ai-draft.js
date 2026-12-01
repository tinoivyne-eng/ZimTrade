const CONDITIONS = ["New", "Used - Like new", "Used - Good", "Used - Fair"];

// Tries your chosen model first, then backups if Google says it is busy
const MODELS = [
  process.env.GEMINI_MODEL,
  ...(process.env.GEMINI_FALLBACK_MODELS || "gemini-3.5-flash,gemini-3.1-flash-lite").split(","),
]
  .map((m) => (m || "").trim())
  .filter((m, i, all) => m && all.indexOf(m) === i);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callGemini(model, body) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  // 1. Only logged-in users can use the AI (protects your free quota)
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Please log in first." });

  const userRes = await fetch(`${process.env.REACT_APP_SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: process.env.REACT_APP_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!userRes.ok) return res.status(401).json({ error: "Please log in again." });

  // 2. Check the input
  const { images, categories } = req.body || {};
  if (!Array.isArray(images) || images.length === 0 || images.length > 2) {
    return res.status(400).json({ error: "Send 1 or 2 photos." });
  }
  if (!Array.isArray(categories) || categories.length === 0) {
    return res.status(400).json({ error: "Missing categories." });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "AI is not set up yet." });
  }

  const prompt = `You help sellers on ZimTrade, a Zimbabwean classifieds website.
Look at the photo(s) of ONE item or service and write a draft advert.

Reply with ONLY a JSON object with these keys:
- "title": a clear title, max 70 characters, no emojis, no price
- "category": exactly one of: ${categories.join(", ")}
- "condition": exactly one of: ${CONDITIONS.join(", ")}, or "" if it is not an item (e.g. a service)
- "description": 3 to 5 short sentences in simple English describing what is visible

Rules: only state what you can actually see. Do not invent brand, model, size, age, specifications or price. If something is unclear, leave it out.
If the photo is not a sellable item or service, reply with {"error":"Not a sellable item"}.`;

  const body = {
    contents: [
      {
        parts: [
          ...images.map((data) => ({ inline_data: { mime_type: "image/jpeg", data } })),
          { text: prompt },
        ],
      },
    ],
    generationConfig: { responseMimeType: "application/json" },
  };

  // 3. Try each model, retrying once when Google is overloaded
  let result = null;
  let busy = false;

  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const g = await callGemini(model, body);

        if (g.ok) {
          result = await g.json();
          break;
        }

        const text = await g.text();
        console.error(`Gemini error ${g.status} (${model}, attempt ${attempt + 1})`, text);

        // Overloaded or rate limited: wait a moment, retry, then try the next model
        if (g.status === 503 || g.status === 429 || g.status === 500) {
          busy = true;
          await sleep(1200);
          continue;
        }

        // Other errors (wrong model name, bad key): skip to the next model
        break;
      } catch (err) {
        console.error("Gemini request failed", err);
        break;
      }
    }
    if (result) break;
  }

  if (!result) {
    return res.status(busy ? 503 : 502).json({
      error: busy
        ? "The AI is very busy right now. Please try again in a minute, or write your advert yourself."
        : "AI could not process the photo.",
    });
  }

  try {
    const parts = result.candidates?.[0]?.content?.parts || [];
    const text = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
    const clean = text.replace(/```json|```/g, "").trim();
    const draft = JSON.parse(clean);

    if (draft.error) return res.status(422).json({ error: draft.error });

    // Only return values the form accepts
    return res.status(200).json({
      title: String(draft.title || "").slice(0, 100),
      category: categories.includes(draft.category) ? draft.category : "",
      condition: CONDITIONS.includes(draft.condition) ? draft.condition : "",
      description: String(draft.description || ""),
    });
  } catch (err) {
    console.error("Could not read AI reply", err);
    return res.status(500).json({ error: "The AI gave an unreadable answer. Please try again." });
  }
};