import { useState, useRef, useEffect } from "react";
import axios from "axios";

export default function ChatBox({ sessionId }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! Upload your resume and job descriptions above, then ask me anything — like how well your resume matches a role, what skills to highlight, or how to tailor your application.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post("http://localhost:8000/chat", {
        session_id: sessionId,
        message: text,
      });
      const aiReply = {
        role: "assistant",
        content: response.data.reply,
      };
      setMessages((prev) => [...prev, aiReply]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Something went wrong. Please check that the backend is running.",
        },
      ]);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="border border-gray-300 rounded-2xl bg-white shadow-sm flex flex-col h-[600px]">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-700">Career Assistant</h2>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-blue-600 text-white rounded-br-sm"
                  : "bg-gray-100 text-gray-800 rounded-bl-sm"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Thinking indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-500 text-sm rounded-2xl rounded-bl-sm px-4 py-3 italic">
              Thinking...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="px-6 py-4 border-t border-gray-200 flex gap-3 items-end">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask something about your resume or job fit..."
          rows={2}
          className="flex-1 resize-none rounded-xl border border-gray-300 px-4 py-2 text-sm
            text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2
            focus:ring-blue-400 focus:border-transparent"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="py-2 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40
            disabled:cursor-not-allowed text-white text-sm font-medium rounded-xl
            transition-colors duration-200 h-fit"
        >
          Send
        </button>
      </div>
    </div>
  );
}
