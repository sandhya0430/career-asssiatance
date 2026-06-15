import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import FileUpload from "./components/FileUpload";
import ChatBox from "./components/ChatBox";

// Generate once — stays constant for the entire session
const sessionId = uuidv4();

export default function App() {
  const [uploaded, setUploaded] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Page title */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-800">
            Career Intelligence Assistant
          </h1>
          <p className="text-gray-500 mt-2 text-sm">
            Upload your resume and job descriptions, then chat with AI to
            optimise your application.
          </p>
        </div>

        {/* File upload — always visible */}
        <FileUpload
          sessionId={sessionId}
          onUploaded={() => setUploaded(true)}
        />

        {/* Chat — only shown after successful upload */}
        {uploaded && <ChatBox sessionId={sessionId} />}
      </div>
    </div>
  );
}
