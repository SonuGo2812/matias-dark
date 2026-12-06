import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { XLg, SendFill, Robot, ChatDotsFill } from "react-bootstrap-icons";
import "./nexa-live-chat.scss";

const TEMP_EMAIL_DOMAINS = new Set([
  "mailinator.com", "tempmail.com", "temp-mail.org", "10minutemail.com",
  "guerrillamail.com", "guerrillamailblock.com", "yopmail.com", "trashmail.com",
  "fakeinbox.com", "throwawaymail.com", "getnada.com", "dispostable.com",
  "maildrop.cc", "mohmal.com", "sharklasers.com", "burnermail.io",
  "emailondeck.com", "mintemail.com", "mytemp.email", "tempmailo.com",
  "fakemail.net", "mailnesia.com", "spamgourmet.com", "inboxbear.com",
  "example.com", "test.com", "fake.com", "abc.com", "mail.tm", "tempail.com",
]);

const FAKE_NUMBERS = new Set([
  "1234567890", "0123456789", "9876543210", "0987654321",
  "1234512345", "9999999999", "0000000000",
]);

function validateVisitorForm(name, email, contact, message, isInitial) {
  const n = name.trim();
  if (n.length < 2 || !/[a-zA-Z]/.test(n)) {
    return "Please enter your full name.";
  }

  const em = email.trim().toLowerCase();
  if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) {
    return "Please enter a valid email address.";
  }
  const domain = em.split("@")[1];
  if (TEMP_EMAIL_DOMAINS.has(domain)) {
    return "Please enter a valid personal or business email address so we can send you updates.";
  }

  const c = contact.trim();
  const digits = c.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return "Please enter a valid 10-digit WhatsApp number so our team can reach you.";
  }
  const last10 = digits.slice(-10);
  if (/^(\d)\1{9}$/.test(last10) || FAKE_NUMBERS.has(last10)) {
    return "Please enter a valid 10-digit WhatsApp number so our team can reach you.";
  }
  if (digits.length === 10 && /^[0-5]/.test(digits) && !c.startsWith("+")) {
    return "Please enter a valid WhatsApp number (include country code if outside India).";
  }

  if (isInitial && message.trim().length < 2) {
    return "Please enter a brief message so we can assist you.";
  }
  return null;
}

function getOrCreateLiveSessionId() {
  let sid = localStorage.getItem("nexa_live_sess");
  if (!sid) {
    sid = "sess_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
    localStorage.setItem("nexa_live_sess", sid);
  }
  return sid;
}

const NexaChatBridge = () => {
  const [mode, setMode] = useState("closed"); // 'closed' | 'ai' | 'live'
  const [sessionId] = useState(getOrCreateLiveSessionId);
  const [started, setStarted] = useState(() => Boolean(localStorage.getItem("nexa_live_started")));
  const [name, setName] = useState(() => localStorage.getItem("nexa_live_name") || "");
  const [email, setEmail] = useState(() => localStorage.getItem("nexa_live_email") || "");
  const [contact, setContact] = useState(() => localStorage.getItem("nexa_live_contact") || "");
  const [firstMessage, setFirstMessage] = useState("");
  const [inputMsg, setInputMsg] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bodyRef = useRef(null);

  // Sync with Chat Pilot DOM (#cp-s-box uses .open class) without touching Chat Pilot files
  useEffect(() => {
    const syncFromChatPilot = () => {
      const cpBox = document.getElementById("cp-s-box");
      if (!cpBox) return;
      const isCpVisible =
        cpBox.classList.contains("open") &&
        cpBox.style.display !== "none";

      if (isCpVisible && mode === "closed") {
        setMode("ai");
      } else if (!isCpVisible && mode === "ai") {
        setMode("closed");
      }
    };

    const interval = setInterval(syncFromChatPilot, 300);
    return () => clearInterval(interval);
  }, [mode]);

  // Toggle Chat Pilot visibility & mobile offset below switcher bar synchronously before paint
  useLayoutEffect(() => {
    const syncMobileLayout = () => {
      const cpBox = document.getElementById("cp-s-box");
      const cpWrap = document.getElementById("cp-s-wrap");
      if (cpBox) {
        if (window.innerWidth <= 600) {
          cpBox.style.setProperty("transition", "none", "important");
          cpBox.style.setProperty("animation", "none", "important");
          cpBox.style.setProperty("transform", "none", "important");
          cpBox.style.setProperty("top", "52px", "important");
          cpBox.style.setProperty("bottom", "0", "important");
          cpBox.style.setProperty("height", "calc(100% - 52px)", "important");
        } else {
          cpBox.style.removeProperty("transition");
          cpBox.style.removeProperty("animation");
          cpBox.style.removeProperty("transform");
          cpBox.style.removeProperty("top");
          cpBox.style.removeProperty("bottom");
          cpBox.style.removeProperty("height");
        }
      }

      if (mode === "live") {
        if (cpBox) cpBox.style.setProperty("display", "none", "important");
        if (cpWrap) cpWrap.style.setProperty("display", "none", "important");
      } else {
        if (cpBox) cpBox.style.removeProperty("display");
        if (cpWrap) cpWrap.style.removeProperty("display");
      }
    };

    syncMobileLayout();
    window.addEventListener("resize", syncMobileLayout);
    return () => window.removeEventListener("resize", syncMobileLayout);
  }, [mode]);

  // Listen for global "open AI" triggers from Header / Banner buttons
  useEffect(() => {
    const handleGlobalOpenAi = () => {
      const cpBox = document.getElementById("cp-s-box");
      const cpWrap = document.getElementById("cp-s-wrap");
      const cpBtn = document.getElementById("cp-s-robot-btn");
      if (cpBox) cpBox.style.removeProperty("display");
      if (cpWrap) cpWrap.style.removeProperty("display");
      if (cpBtn && (!cpBox || !cpBox.classList.contains("open"))) {
        cpBtn.click();
      }
      setMode("ai");
    };
    window.addEventListener("nexa:open-ai", handleGlobalOpenAi);
    return () => window.removeEventListener("nexa:open-ai", handleGlobalOpenAi);
  }, []);

  // Poll messages when Live Chat is open & started
  useEffect(() => {
    if (mode !== "live" || !started) return;

    let cancelled = false;
    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/live-chat?sessionId=${encodeURIComponent(sessionId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.messages)) {
          setMessages((prev) => {
            if (data.messages.length === 0 && prev.length > 0) return prev;
            return data.messages;
          });
        }
      } catch {
        // Silent retry on next poll
      }
    };

    fetchMessages();
    const timer = setInterval(fetchMessages, 2000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [mode, started, sessionId]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, mode]);

  const openAiMode = () => {
    const cpBox = document.getElementById("cp-s-box");
    const cpWrap = document.getElementById("cp-s-wrap");
    const cpBtn = document.getElementById("cp-s-robot-btn");
    if (cpBox && window.innerWidth <= 600) {
      cpBox.style.setProperty("transition", "none", "important");
      cpBox.style.setProperty("animation", "none", "important");
      cpBox.style.setProperty("transform", "none", "important");
      cpBox.style.setProperty("top", "52px", "important");
      cpBox.style.setProperty("bottom", "0", "important");
      cpBox.style.setProperty("height", "calc(100% - 52px)", "important");
    }
    if (cpBox) cpBox.style.removeProperty("display");
    if (cpWrap) cpWrap.style.removeProperty("display");
    if (cpBtn && (!cpBox || !cpBox.classList.contains("open"))) {
      cpBtn.click();
    }
    setMode("ai");
  };

  const openLiveMode = () => {
    setMode("live");
  };

  const closeAll = () => {
    const cpClose = document.getElementById("cp-s-close");
    const cpBox = document.getElementById("cp-s-box");
    const cpWrap = document.getElementById("cp-s-wrap");
    if (cpBox) cpBox.style.removeProperty("display");
    if (cpWrap) cpWrap.style.removeProperty("display");
    if (cpBox && cpBox.classList.contains("open") && cpClose) {
      cpClose.click();
    }
    setMode("closed");
  };

  const sendLiveMessage = async (textToSend, isInitial = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;
    setSending(true);
    setError("");

    try {
      const res = await fetch("/api/live-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          name: name.trim() || "Visitor",
          email: email.trim(),
          contact: contact.trim(),
          message: trimmed,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to send message");
      }

      if (isInitial) {
        localStorage.setItem("nexa_live_started", "1");
        localStorage.setItem("nexa_live_name", name.trim());
        localStorage.setItem("nexa_live_email", email.trim());
        localStorage.setItem("nexa_live_contact", contact.trim());
        setStarted(true);
        setFirstMessage("");
      } else {
        setInputMsg("");
      }

      setMessages((prev) => [...prev, data.entry]);
    } catch (err) {
      setError(err.message || "Could not send message right now.");
    } finally {
      setSending(false);
    }
  };

  const handleStartSubmit = (e) => {
    e.preventDefault();
    const validationErr = validateVisitorForm(name, email, contact, firstMessage, true);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    sendLiveMessage(firstMessage, true);
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    sendLiveMessage(inputMsg, false);
  };

  return (
    <>
      {mode === "closed" && (
        <button
          type="button"
          className="nexa-live-launcher-pill"
          onClick={openLiveMode}
          aria-label="Chat Live with Sonu"
        >
          <span className="dot" />
          <span>Live Chat with Sonu</span>
        </button>
      )}

      {mode !== "closed" && (
        <div className="nexa-mode-pill-bar" role="tablist" aria-label="Chat Mode">
          <button
            type="button"
            className={`nexa-mode-btn ${mode === "ai" ? "active" : ""}`}
            onClick={openAiMode}
          >
            <Robot size={14} /> AI Guide
          </button>
          <button
            type="button"
            className={`nexa-mode-btn ${mode === "live" ? "active" : ""}`}
            onClick={openLiveMode}
          >
            <ChatDotsFill size={14} /> Live Chat (Sonu)
          </button>
        </div>
      )}

      {mode === "live" && (
        <div className="nexa-live-window" role="dialog" aria-label="Live Chat with Sonu">
          <div className="nexa-live-header">
            <div className="title-wrap">
              <div className="avatar-badge">SG</div>
              <div>
                <h4>Sonu Goswami • Nexa Studio</h4>
                <div className="status-sub">
                  <span>●</span> Direct Private Live Chat
                </div>
              </div>
            </div>
            <button type="button" className="close-btn" onClick={closeAll} aria-label="Close Live Chat">
              <XLg size={14} />
            </button>
          </div>

          <div className="nexa-live-body" ref={bodyRef}>
            {error && <div className="nexa-error-banner">{error}</div>}

            {!started ? (
              <form className="nexa-intro-form" onSubmit={handleStartSubmit}>
                <p className="intro-note">
                  Chat directly with Sonu right here — your privacy is protected and no personal phone numbers are shared.
                </p>
                <div>
                  <label htmlFor="nexa-lc-name">Your Name</label>
                  <input
                    id="nexa-lc-name"
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="nexa-lc-email">Email Address</label>
                  <input
                    id="nexa-lc-email"
                    type="email"
                    placeholder="e.g. rahul@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="nexa-lc-contact">WhatsApp Number</label>
                  <input
                    id="nexa-lc-contact"
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="nexa-lc-msg">How can we help?</label>
                  <textarea
                    id="nexa-lc-msg"
                    placeholder="Tell me about your website, Shopify, or tool inquiry..."
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="start-btn" disabled={sending}>
                  <SendFill size={14} />
                  {sending ? "Connecting..." : "Start Live Chat"}
                </button>
              </form>
            ) : (
              <>
                <div className="nexa-msg-row sonu">
                  <div className="nexa-msg-bubble">
                    Hi {name || "there"}! 👋 Your message has been sent directly to Sonu. Replies appear right here in real time.
                  </div>
                </div>
                {messages.map((m) => (
                  <div key={m.id} className={`nexa-msg-row ${m.sender === "sonu" ? "sonu" : "visitor"}`}>
                    <div className="nexa-msg-bubble">{m.text}</div>
                    <span className="nexa-msg-meta">
                      {m.sender === "sonu" ? "Sonu" : "You"} •{" "}
                      {new Date(m.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>

          {started && (
            <form className="nexa-live-footer" onSubmit={handleChatSubmit}>
              <input
                type="text"
                placeholder="Type your message..."
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                disabled={sending}
              />
              <button type="submit" disabled={sending || !inputMsg.trim()} aria-label="Send message">
                <SendFill size={15} />
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
};

export default NexaChatBridge;
