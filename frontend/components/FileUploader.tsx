"use client";
import { useState } from "react";
import { uploadCSV } from "@/lib/api";

export default function FileUploader({ onResult }: any) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    const result = await uploadCSV(file);
    setLoading(false);

    onResult(result);
  };

  return (
    <div className="p-4 border rounded-lg w-full max-w-lg">
      <input
        type="file"
        accept=".csv"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />

      <button
        onClick={handleUpload}
        className="bg-blue-600 text-white px-4 py-2 rounded mt-3"
        disabled={!file || loading}
      >
        {loading ? "Predicting..." : "Upload & Predict"}
      </button>
    </div>
  );
}
