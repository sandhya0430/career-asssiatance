import { useState } from "react";
import axios from "axios";

export default function FileUpload({ sessionId, onUploaded }) {
  const [resume, setResume] = useState(null);
  const [jds, setJds] = useState([]);
  const [status, setStatus] = useState("");

  const handleUpload = async () => {
    if (!resume) {
      setStatus("Please select a resume file.");
      return;
    }
    if (jds.length === 0) {
      setStatus("Please select at least one job description file.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", resume);
    jds.forEach((jd) => formData.append("jds", jd));
    formData.append("session_id", sessionId);

    try {
      setStatus("Uploading...");
      await axios.post("http://localhost:8000/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setStatus("Files uploaded successfully! You can now start chatting.");
      onUploaded?.();
    } catch (error) {
      setStatus("Upload failed. Make sure the backend is running.");
      console.error(error);
    }
  };

  return (
    <div className="border border-gray-300 rounded-2xl p-6 bg-white shadow-sm space-y-4">
      <h2 className="text-lg font-semibold text-gray-700">Upload Documents</h2>

      {/* Resume upload */}
      <div className="space-y-1">
        <label className="block text-sm font-medium text-gray-600">
          Resume (PDF or DOCX)
        </label>
        <input
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => setResume(e.target.files[0])}
          className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4
            file:rounded-lg file:border-0 file:text-sm file:font-medium
            file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
        />
        {resume && (
          <p className="text-xs text-gray-400">Selected: {resume.name}</p>
        )}
      </div>

      {/* Job descriptions upload */}
      <div className="space-y-1">
        <label className="block text-sm font-medium text-gray-600">
          Job Descriptions (PDF or DOCX, multiple allowed)
        </label>
        <input
          type="file"
          accept=".pdf,.docx"
          multiple
          onChange={(e) => setJds(Array.from(e.target.files))}
          className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4
            file:rounded-lg file:border-0 file:text-sm file:font-medium
            file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 cursor-pointer"
        />
        {jds.length > 0 && (
          <p className="text-xs text-gray-400">
            Selected: {jds.map((f) => f.name).join(", ")}
          </p>
        )}
      </div>

      {/* Upload button */}
      <button
        onClick={handleUpload}
        className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium
          rounded-xl transition-colors duration-200"
      >
        Upload
      </button>

      {/* Status message */}
      {status && (
        <p
          className={`text-sm text-center ${
            status.includes("success")
              ? "text-green-600"
              : status.includes("failed") || status.includes("Please")
              ? "text-red-500"
              : "text-gray-500"
          }`}
        >
          {status}
        </p>
      )}
    </div>
  );
}
