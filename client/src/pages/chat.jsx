import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export default function Chat({ token, user, onLogout }) {
  const [socket, setSocket] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typingUsers, setTypingUsers] = useState({});
  const fileRef = useRef(null);
  const audioRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Scroll chat to bottom
  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    // load notification sound (optional)
    try {
      audioRef.current = new Audio("/notification.mp3");
    } catch {
      audioRef.current = null;
    }

    if (!token) return;
    const s = io("http://localhost:4000", {
      auth: { token },
      reconnectionAttempts: 5,
      transports: ["websocket", "polling"],
    });
    setSocket(s);

    s.on("connect", () => console.log("Connected:", s.id));
    s.on("users:list", (list) => setUsers(list || []));
    s.on("user:joined", (u) => console.log(`${u.username} joined`));
    s.on("user:left", (u) => console.log(`${u.username} left`));

    s.on("message:new", (msg) => {
      setMessages((prev) => [...prev, msg]);
      // sound + notification
      if (audioRef.current) audioRef.current.play().catch(() => {});
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification(`New from ${msg.fromName || "Someone"}`, {
            body: msg.text || "file message",
          });
        } catch {}
      }
    });

    s.on("typing", (d) => {
      setTypingUsers((prev) => ({
        ...prev,
        [d.userId]: d.isTyping ? d.username : undefined,
      }));
      if (d.isTyping)
        setTimeout(
          () => setTypingUsers((prev) => ({ ...prev, [d.userId]: undefined })),
          3000
        );
    });

    s.on("message:reaction", ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
      );
    });

    s.on("messages:history", ({ messages: history = [] }) =>
      setMessages(history)
    );

    return () => s.disconnect();
  }, [token]);

  function notifyPermissionRequest() {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission !== "granted"
    )
      Notification.requestPermission();
  }

  function sendFileAsBase64(file) {
    return new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result);
      reader.onerror = rej;
      reader.readAsDataURL(file);
    });
  }

  async function sendMessage(e) {
    e?.preventDefault();
    if (!text && !fileRef.current?.files?.length) return;
    let fileData = null;
    if (fileRef.current?.files?.length) {
      fileData = await sendFileAsBase64(fileRef.current.files[0]);
    }
    socket?.emit(
      "message:send",
      {
        room: "global",
        text,
        type: fileData ? "file" : "text",
        file: fileData,
      },
      (ack) => console.log("ack", ack)
    );
    setText("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleTyping(e) {
    setText(e.target.value);
    socket?.emit("typing", {
      room: "global",
      isTyping: e.target.value.length > 0,
    });
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 bg-white p-4 shadow rounded-lg">
        <h2 className="text-xl font-semibold text-gray-800">
          💬 Chat — <span className="text-indigo-600">{user?.username}</span>
        </h2>
        <button
          onClick={() => {
            localStorage.clear();
            onLogout && onLogout();
          }}
          className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600"
        >
          Logout
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Chat Area */}
        <div className="flex-1 bg-white shadow rounded-lg p-4 flex flex-col">
          <div
            className="flex-1 overflow-y-auto border rounded-lg p-3 bg-gray-50"
            style={{ minHeight: 350 }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`mb-3 p-2 rounded-lg ${
                  m.from === user?.username
                    ? "bg-indigo-100 text-right"
                    : "bg-gray-100 text-left"
                }`}
              >
                <p className="text-sm text-gray-800">
                  <strong>{m.fromName || m.from}</strong>: {m.text}
                </p>
                {m.type === "file" && m.file && (
                  <a
                    href={m.file}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-500 underline text-sm"
                  >
                    📎 Download File
                  </a>
                )}
                <div className="text-xs text-gray-500 mt-1">
                  {new Date(m.timestamp || Date.now()).toLocaleTimeString()}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Typing Indicator */}
          <div className="mt-2 text-sm text-gray-600 h-5">
            {Object.values(typingUsers).filter(Boolean).length > 0 && (
              <span>
                {Object.values(typingUsers)
                  .filter(Boolean)
                  .join(", ")}{" "}
                typing...
              </span>
            )}
          </div>

          {/* Message Input */}
          <form
            onSubmit={sendMessage}
            className="mt-3 flex items-center gap-2 border-t pt-3"
          >
            <input
              value={text}
              onChange={handleTyping}
              placeholder="Type a message..."
              className="flex-1 border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <input ref={fileRef} type="file" className="text-sm" />
            <button
              type="submit"
              className="bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600"
            >
              Send
            </button>
          </form>
        </div>

        {/* User List */}
        <aside className="w-full md:w-64 bg-white shadow rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-3">🟢 Online Users</h3>
          <ul className="space-y-2">
            {users.map((u) => (
              <li
                key={u.userId}
                className="text-gray-800 border-b pb-1 text-sm"
              >
                {u.username}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
