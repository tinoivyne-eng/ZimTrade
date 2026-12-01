import { useState } from "react";
import { Wand2, Languages, Loader2 } from "lucide-react";
import { improveText } from "../lib/ai";

const LANGS = [
  { id: "sn", label: "Shona" },
  { id: "nd", label: "Ndebele" },
  { id: "en", label: "English" },
];

export default function DescriptionAI({ value, title, onChange }) {
  const [busy, setBusy] = useState("");
  const [lang, setLang] = useState("sn");
  const [error, setError] = useState("");

  const tooShort = value.trim().length < 10;

  const run = async (mode) => {
    setError("");
    setBusy(mode);
    try {
      const result = await improveText(value, title, mode);
      if (mode === "improve") onChange(result);
      else onChange(`${value.trim()}\n\n${result}`);
    } catch (err) {
      setError(err.message || "AI request failed.");
    }
    setBusy("");
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => run("improve")}
          disabled={tooShort || !!busy}
          className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg hover:border-brand-600 hover:text-brand-700 disabled:opacity-50"
        >
          {busy === "improve" ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
          Improve with AI
        </button>

        <div className="flex items-center gap-1">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white"
            aria-label="Translation language"
          >
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => run(lang)}
            disabled={tooShort || !!busy}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg hover:border-brand-600 hover:text-brand-700 disabled:opacity-50"
          >
            {busy && busy !== "improve" ? <Loader2 size={15} className="animate-spin" /> : <Languages size={15} />}
            Add translation
          </button>
        </div>
      </div>

      <p className="mt-1.5 text-xs text-slate-400">
        AI can make mistakes, especially in Shona and Ndebele. Please read the result before publishing.
      </p>
      {error && <p className="mt-2 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
    </div>
  );
}