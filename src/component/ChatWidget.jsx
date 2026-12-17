import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { productApi } from "../services/api";

const AGENT_URL = import.meta.env.VITE_AGENT_URL || "http://127.0.0.1:8000";
const SITE_URL = "https://redclaycashews.com"; // used if image_url is a relative path

// Logo colors
const BROWN = "#a8421a";
const BROWN_DARK = "#8a3414";
const GREEN = "#15803d";
const GREEN_DARK = "#166534";
const CREAM = "#fdf8ee";

const ANIM_CSS = `
@keyframes rc-pulse {
  0%, 100% { transform: scale(1); }
  50%      { transform: scale(1.12); }
}
@keyframes rc-ring {
  0%   { transform: scale(1);   opacity: 0.6; }
  100% { transform: scale(1.9); opacity: 0; }
}
@keyframes rc-pop-in {
  0%   { opacity: 0; transform: scale(0.2) translateY(20px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes rc-pop-out {
  0%   { opacity: 1; transform: scale(1) translateY(0); }
  100% { opacity: 0; transform: scale(0.2) translateY(20px); }
}
@keyframes rc-icon {
  0%   { transform: rotate(-90deg) scale(0.4); opacity: 0; }
  100% { transform: rotate(0) scale(1); opacity: 1; }
}
@keyframes rc-msg {
  0%   { opacity: 0; transform: translateY(8px); }
  100% { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .rc-anim { animation: none !important; }
}
`;

const URL_RE = /(https?:\/\/[^\s)\]]+)/g;

const STORE_KEY = "redclay_chats_v2";
const OLD_KEY = "redclay_chat_messages"; // single-chat history from the earlier version
const MAX_CHATS = 30;
const MAX_MESSAGES = 50;

const GREETING = {
  role: "bot",
  text: "Vanakkam! Naan Redclay assistant. Cashew, dry fruits pathi kelunga, order-um podalaam.",
};

function uid() {
  try {
    return crypto.randomUUID();
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

// Each chat has its own session id, so a new chat starts with a fresh cart on the backend
function makeChat(messages) {
  const id = uid();
  return {
    id,
    sessionId: "web-" + id,
    title: "New chat",
    messages: messages || [GREETING],
    updatedAt: Date.now(),
  };
}

// Chat title = first thing the customer said
function titleFrom(messages) {
  const first = messages.find((m) => m.role === "user");
  if (!first) return "New chat";
  return first.text.length > 32 ? first.text.slice(0, 32) + "…" : first.text;
}

function loadStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved && Array.isArray(saved.chats) && saved.chats.length) {
      const activeId = saved.chats.some((c) => c.id === saved.activeId)
        ? saved.activeId
        : saved.chats[0].id;
      return { chats: saved.chats, activeId };
    }
  } catch {
    /* ignore */
  }
  // move the old single-chat history into the new list
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEY));
    if (Array.isArray(old) && old.length > 1) {
      const c = makeChat(old);
      c.title = titleFrom(old);
      return { chats: [c], activeId: c.id };
    }
  } catch {
    /* ignore */
  }
  const c = makeChat();
  return { chats: [c], activeId: c.id };
}

function formatTime(ts) {
  try {
    return new Date(ts).toLocaleString([], {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function renderText(text, linkColor) {
  return text.split(URL_RE).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="underline font-semibold break-all"
        style={{ color: linkColor }}
      >
        {part}
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

// remove markdown asterisks the model sometimes sends
function clean(text) {
  return text.replace(/\*\*/g, "").replace(/\*/g, "");
}

function imageSrc(url) {
  if (!url) return "";
  return url.startsWith("http") ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false); // window mounted
  const [closing, setClosing] = useState(false); // playing close animation
  const [view, setView] = useState("chat"); // "chat" | "history"
  const [input, setInput] = useState("");
  const [loadingId, setLoadingId] = useState(null); // chat id waiting for a reply
  const [store, setStore] = useState(loadStore);

  const { chats, activeId } = store;
  const activeChat = chats.find((c) => c.id === activeId) || chats[0];
  const messages = activeChat.messages;
  const loading = loadingId === activeChat.id; // typing indicator for the open chat
  const busy = loadingId !== null;

  const bottomRef = useRef(null);
  const navigate = useNavigate();

  // Save all chats after every change
  useEffect(() => {
    try {
      const sorted = [...store.chats].sort((a, b) => b.updatedAt - a.updatedAt);
      const trimmed = sorted.slice(0, MAX_CHATS).map((c) => ({
        ...c,
        messages: c.messages.slice(-MAX_MESSAGES),
      }));
      localStorage.setItem(STORE_KEY, JSON.stringify({ activeId: store.activeId, chats: trimmed }));
    } catch {
      /* ignore */
    }
  }, [store]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open, view]);

  function updateChat(id, fn) {
    setStore((s) => ({ ...s, chats: s.chats.map((c) => (c.id === id ? fn(c) : c)) }));
  }

  function addMessage(id, msg) {
    updateChat(id, (c) => {
      const msgs = [...c.messages, msg];
      return { ...c, messages: msgs, title: titleFrom(msgs), updatedAt: Date.now() };
    });
  }

  function newChat() {
    // already an empty chat? just show it
    if (messages.length <= 1) {
      setView("chat");
      return;
    }
    const c = makeChat();
    setStore((s) => ({ chats: [c, ...s.chats], activeId: c.id }));
    setView("chat");
  }

  function openOldChat(id) {
    setStore((s) => ({ ...s, activeId: id }));
    setView("chat");
  }

  function deleteChat(id) {
    setStore((s) => {
      const rest = s.chats.filter((c) => c.id !== id);
      if (!rest.length) {
        const c = makeChat();
        return { chats: [c], activeId: c.id };
      }
      return { chats: rest, activeId: s.activeId === id ? rest[0].id : s.activeId };
    });
  }

  function openChat() {
    setClosing(false);
    setOpen(true);
  }

  function closeChat() {
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 220);
  }

  function toggle() {
    if (open && !closing) closeChat();
    else openChat();
  }

  const isOpen = open && !closing;

  // Open the real product page the same way the shop cards do
  async function openProduct(id, name) {
    try {
      // remove emojis/symbols so the search matches
      const term = (name || "").replace(/[^\w\s&-]/g, "").trim();
      const result = await productApi.search(term);
      const list = Array.isArray(result) ? result : result?.products || result?.data || [];
      const product = list.find((x) => String(x.id) === String(id)) || list[0];
      if (!product) throw new Error("not found");
      navigate("/productdetails", { state: { product } });
    } catch (err) {
      console.error("Could not open product", err);
      navigate("/products");
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const chatId = activeChat.id;
    const sessionId = activeChat.sessionId;
    setInput("");
    addMessage(chatId, { role: "user", text });
    setLoadingId(chatId);
    try {
      const res = await fetch(`${AGENT_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, message: text }),
      });
      if (!res.ok) throw new Error("bad status " + res.status);
      const data = await res.json();
      addMessage(chatId, { role: "bot", text: clean(data.reply), products: data.products || [] });
    } catch {
      addMessage(chatId, {
        role: "bot",
        text: "Sorry, ippo konjam problem. Konja neram kazhichu try pannunga, illa WhatsApp-la team-ai contact pannunga.",
      });
    } finally {
      setLoadingId(null);
    }
  }

  const sortedChats = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <style>{ANIM_CSS}</style>

      {open && (
        <div
          className="rc-anim mb-3 w-[90vw] max-w-sm h-[70vh] max-h-[560px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          style={{
            transformOrigin: "bottom right",
            animation: closing
              ? "rc-pop-out 0.22s ease-in forwards"
              : "rc-pop-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
          }}
        >
          {/* Header */}
          <div
            className="text-white px-4 py-3 flex items-center justify-between"
            style={{
              background: `linear-gradient(90deg, ${BROWN_DARK}, ${BROWN})`,
              borderBottom: `4px solid ${GREEN}`,
            }}
          >
            <div className="flex items-center gap-2">
              <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-md ring-2 ring-white/70">
                <img
                  src="/chat-logo.png"
                  alt="Redclay"
                  className="w-8 h-8 object-contain"
                />
              </span>
              <div>
                <p className="font-semibold leading-tight">Redclay Assistant</p>
                <p className="text-xs opacity-90 flex items-center gap-1">
                  {view === "history" ? (
                    "Chat history"
                  ) : (
                    <>
                      <span className="inline-block w-2 h-2 rounded-full bg-green-300" />
                      Online
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={newChat}
                aria-label="New chat"
                title="New chat"
                className="text-2xl leading-none hover:scale-110 transition"
              >
                +
              </button>
              <button
                onClick={() => setView((v) => (v === "history" ? "chat" : "history"))}
                aria-label="Chat history"
                title="Chat history"
                className="text-lg leading-none hover:scale-110 transition"
              >
                🕘
              </button>
              <button
                onClick={closeChat}
                aria-label="Close chat"
                className="text-2xl leading-none hover:scale-110 transition"
              >
                ×
              </button>
            </div>
          </div>

          {view === "history" ? (
            /* History list */
            <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ background: CREAM }}>
              <button
                onClick={newChat}
                className="w-full rounded-xl py-2 text-sm font-semibold text-white hover:brightness-110 transition"
                style={{ background: GREEN }}
              >
                + New chat
              </button>
              {sortedChats.map((c) => (
                <div
                  key={c.id}
                  onClick={() => openOldChat(c.id)}
                  className="flex items-center gap-2 bg-white rounded-xl px-3 py-2 cursor-pointer hover:shadow-md transition"
                  style={{ border: `1px solid ${c.id === activeId ? GREEN : "#e5e7eb"}` }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{c.title}</p>
                    <p className="text-xs text-gray-500">
                      {formatTime(c.updatedAt)} ·{" "}
                      {c.messages.filter((m) => m.role === "user").length} messages
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteChat(c.id);
                    }}
                    aria-label="Delete chat"
                    title="Delete chat"
                    className="text-gray-400 hover:text-red-600 text-lg leading-none"
                  >
                    🗑
                  </button>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          ) : (
            <>
              {/* Messages */}
              <div
                className="flex-1 overflow-y-auto p-3 space-y-2"
                style={{ background: CREAM }}
              >
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`rc-anim flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                    style={{ animation: "rc-msg 0.25s ease-out" }}
                  >
                    <div
                      className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap ${
                        m.role === "user"
                          ? "text-white rounded-br-sm"
                          : "bg-white text-gray-800 rounded-bl-sm"
                      }`}
                      style={
                        m.role === "user"
                          ? { background: BROWN }
                          : { border: `1px solid ${GREEN}33`, borderLeft: `3px solid ${GREEN}` }
                      }
                    >
                      {renderText(m.text, m.role === "user" ? "#fff" : GREEN_DARK)}

                      {/* Product cards (images) */}
                      {m.products?.map((p) => (
                        <button
                          type="button"
                          key={p.product_id}
                          onClick={() => openProduct(p.product_id, p.name)}
                          className="mt-2 block w-full text-left rounded-xl overflow-hidden border border-gray-200 bg-white hover:shadow-md transition"
                        >
                          {p.image_url && (
                            <img
                              src={imageSrc(p.image_url)}
                              alt={p.name}
                              className="w-full h-40 object-cover"
                              onError={(e) => (e.currentTarget.style.display = "none")}
                            />
                          )}
                          <div className="p-2">
                            <p className="font-semibold text-sm">{p.name}</p>
                            {p.price && (
                              <p className="text-xs text-gray-600">
                                ₹{p.price}
                                {p.pack ? ` · ${p.pack}` : ""}
                              </p>
                            )}
                            <p
                              className="text-xs mt-1 font-semibold"
                              style={{ color: GREEN_DARK }}
                            >
                              View product →
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="text-xs px-1" style={{ color: GREEN_DARK }}>
                    Typing... (konjam neram aagalaam)
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="p-2 border-t border-gray-200 flex gap-2 bg-white">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Type your message..."
                  maxLength={1000}
                  className="flex-1 border border-gray-300 rounded-full px-3 py-2 text-sm outline-none"
                  onFocus={(e) => (e.target.style.borderColor = GREEN)}
                  onBlur={(e) => (e.target.style.borderColor = "#d1d5db")}
                />
                <button
                  onClick={send}
                  disabled={busy || !input.trim()}
                  className="text-white rounded-full px-4 text-sm disabled:opacity-50 hover:brightness-110 active:scale-95 transition"
                  style={{ background: GREEN }}
                >
                  Send
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Floating button with pulse + ripple */}
      <div className="relative ml-auto w-14 h-14">
        {!isOpen && (
          <span
            className="rc-anim absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: GREEN,
              animation: "rc-ring 2s ease-out infinite",
            }}
          />
        )}
        <button
          onClick={toggle}
          aria-label={isOpen ? "Close chat" : "Open chat"}
          className="rc-anim relative flex items-center justify-center w-14 h-14 rounded-full text-white text-2xl shadow-lg active:scale-90 transition-transform"
          style={{
            background: GREEN,
            border: `3px solid ${BROWN}`,
            animation: isOpen ? "none" : "rc-pulse 2s ease-in-out infinite",
          }}
        >
          <span
            key={isOpen ? "x" : "chat"}
            className="rc-anim inline-block"
            style={{ animation: "rc-icon 0.3s ease-out" }}
          >
            {isOpen ? "×" : "💬"}
          </span>
        </button>
      </div>
    </div>
  );
}