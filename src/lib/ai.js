import { supabase } from "./supabase";

async function toBase64(file, maxSize = 1024) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

export async function draftAdvert(files, categoryNames) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const images = await Promise.all(files.slice(0, 2).map((f) => toBase64(f)));

  const res = await fetch("/api/ai-draft", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ images, categories: categoryNames }),
  });

  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.error || "AI request failed.");
  return result;
}