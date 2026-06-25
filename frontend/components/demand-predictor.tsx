"use client";

import { useState, DragEvent } from "react";
import { uploadCSV } from "@/lib/api";
import { Upload } from "lucide-react";

export default function DemandPredictor({ onResults }: any) {
  const [file, setFile] = useState<File | null>(null);
  const [highlight, setHighlight] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setHighlight(false);

    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.name.endsWith(".csv")) {
      setFile(dropped);
      setError(null);
    } else {
      setError("Please upload a .csv file");
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please upload a CSV first.");
      return;
    }

    setLoading(true);
    try {
      const data = await uploadCSV(file);
      if (!data.success) throw new Error(data.error || "Prediction failed");
      onResults(data.result);
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 rounded-lg bg-card border border-border shadow-md space-y-4">
      <h3 className="text-lg font-semibold text-card-foreground">
        Upload CSV to Predict
      </h3>

     <div
  onDrop={handleDrop}
  onDragOver={(e) => {
    e.preventDefault();
    setHighlight(true);
  }}
  onDragLeave={() => setHighlight(false)}
  onClick={() => document.getElementById("fileInput")?.click()}
  className={`border-2 rounded p-6 text-center cursor-pointer transition ${
    highlight ? "border-blue-500 bg-blue-50" : "border-dashed border-gray-300"
  }`}
>
  <Upload className="mx-auto mb-2 text-gray-500" size={32} />
  <p className="text-gray-600 mb-1">Drag & drop your CSV here</p>
  <p className="text-sm text-gray-500">or click to browse</p>

  <input
    type="file"
    id="fileInput"
    accept=".csv"
    className="hidden"
    onChange={(e) => {
      const f = e.target.files?.[0] || null;
      setFile(f);
      setError(null);
    }}
  />
</div>


      {file && (
        <p className="text-sm text-card-foreground">
          Selected: <strong>{file.name}</strong>
        </p>
      )}

      <button
        onClick={handleUpload}
        disabled={loading}
        className="w-full py-2 rounded-md font-semibold bg-primary text-primary-foreground hover:bg-primary/80 transition"
      >
        {loading ? "Predicting..." : "Run Prediction"}
      </button>

      {error && (
        <p className="text-destructive text-sm">{error}</p>
      )}
    </div>
  );
}
