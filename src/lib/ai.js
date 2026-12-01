import { supabase } from "./supabase";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.session?.access_token}`,
  };
}

async function toBase64(file, maxSize = 1024) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

// Fill in the advert form from photos
export async function draftAdvert(files, categoryNames) {
  const images = await Promise.all(files.slice(0, 2).map((f) => toBase64(f)));

  const res = await fetch("/api/ai-draft", {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ images, categories: categoryNames }),
  });

  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.error || "AI request failed.");
  return result;
}

// Safety check on a saved advert. Never throws: returns null if the check could not run.
export async function checkAdvert(advertId) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    const res = await fetch("/api/ai-check", {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ advertId }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

// mode: "improve" | "en" | "sn" | "nd"
export async function improveText(text, title, mode) {
  const res = await fetch("/api/ai-improve", {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ text, title, mode }),
  });

  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.error || "AI request failed.");
  return result.text;
}