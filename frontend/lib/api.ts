
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function uploadCSV(file: File) {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_BASE}/upload/predict`, {
    method: "POST",
    body: form,
  });

  return res.json();
}
