import { useState } from "react";
import "../css/chatWidget.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm Mia 🌷 You can talk to me about anything. How are you feeling today?",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(e) {
    e.preventDefault();

    const text = message.trim();

    if (!text || loading) return;

    const updatedMessages = [
      ...messages,
      { role: "user", text },
    ];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/chat/message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
        body: JSON.stringify({
          message: text,
          history: messages.map((msg) => ({
            role: msg.role === "assistant" ? "model" : "user",
            text: msg.text,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to get a response.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply,
        },
      ]);
    } catch (err) {
      console.error("Chat error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="friendly-chat">

      {/* Floating button */}
      {!isOpen && (
        <button
          className="chat-toggle"
          onClick={() => setIsOpen(true)}
          aria-label="Open chat"
        >
          <span>♡</span>
          <span className="chat-toggle-text">Talk to Mia</span>
        </button>
      )}

      {/* Chat window */}
      {isOpen && (
        <div className="chat-window">

          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar">♡</div>

              <div>
                <h3>Mia</h3>
                <p>Your friendly companion</p>
              </div>
            </div>

            <button
              className="chat-close"
              onClick={() => setIsOpen(false)}
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`chat-message ${
                  msg.role === "user"
                    ? "user-message"
                    : "bot-message"
                }`}
              >
                {msg.text}
              </div>
            ))}

            {loading && (
              <div className="chat-message bot-message typing">
                Mia is thinking...
              </div>
            )}

            {error && (
              <div className="chat-error">
                {error}
                <button onClick={() => setError("")}>
                  Dismiss
                </button>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            className="chat-input-area"
            onSubmit={sendMessage}
          >
            <input
              type="text"
              placeholder="Write a message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={loading || !message.trim()}
            >
              ↑
            </button>
          </form>

        </div>
      )}
    </div>
  );
}