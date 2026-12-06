import { CHAT_TTL_SECONDS, getRedisConfig, redisCmd } from './_redis.js';

const TEMP_EMAIL_DOMAINS = new Set([
  'mailinator.com', 'tempmail.com', 'temp-mail.org', '10minutemail.com',
  'guerrillamail.com', 'guerrillamailblock.com', 'yopmail.com', 'trashmail.com',
  'fakeinbox.com', 'throwawaymail.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'mohmal.com', 'sharklasers.com', 'burnermail.io',
  'emailondeck.com', 'mintemail.com', 'mytemp.email', 'tempmailo.com',
]);

const FAKE_NUMBERS = new Set([
  '1234567890', '0123456789', '9876543210', '0987654321',
  '1234512345', '9999999999', '0000000000',
]);

export function validateContact(contact) {
  const val = String(contact || '').trim();
  if (!val) return 'Please enter your WhatsApp number or email address.';

  if (val.includes('@')) {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRe.test(val)) return 'Please enter a valid email address.';
    const domain = val.split('@')[1].toLowerCase();
    if (TEMP_EMAIL_DOMAINS.has(domain)) {
      return 'Please enter a valid personal or business email address (or WhatsApp number).';
    }
    return null;
  }

  const digits = val.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10-digit WhatsApp number or email address so we can reach you.';
  }
  const last10 = digits.slice(-10);
  if (/^(\d)\1{9}$/.test(last10) || FAKE_NUMBERS.has(last10)) {
    return 'Please enter a valid 10-digit WhatsApp number or email address so we can reach you.';
  }
  if (digits.length === 10 && /^[0-5]/.test(digits) && !val.startsWith('+')) {
    return 'Please enter a valid WhatsApp number (include country code if outside India).';
  }
  return null;
}

async function getOrAssignTicketMeta(sessionId, name, contact) {
  const rawMeta = await redisCmd(['GET', `nexa_meta:${sessionId}`]);
  if (rawMeta) {
    try {
      return typeof rawMeta === 'string' ? JSON.parse(rawMeta) : rawMeta;
    } catch {}
  }
  const seq = (await redisCmd(['INCR', 'nexa_ticket_seq'])) || Math.floor(Math.random() * 900 + 100);
  const ticket = `C${String(seq).padStart(2, '0')}`;
  const meta = { ticket, name, contact };
  await redisCmd(['SET', `nexa_meta:${sessionId}`, JSON.stringify(meta), 'EX', String(CHAT_TTL_SECONDS)]);
  return meta;
}

async function getOrCreateForumTopic(botToken, forumChatId, sessionId, meta) {
  const existingThreadId = await redisCmd(['GET', `nexa_topic:${sessionId}`]);
  if (existingThreadId) return Number(existingThreadId);

  const topicTitle = `#${meta.ticket} • ${meta.name}`.slice(0, 120);
  const res = await fetch(`https://api.telegram.org/bot${botToken}/createForumTopic`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: forumChatId,
      name: topicTitle,
    }),
  }).then((r) => r.json());

  if (res.ok && res.result?.message_thread_id) {
    const threadId = res.result.message_thread_id;
    await Promise.all([
      redisCmd(['SET', `nexa_topic:${sessionId}`, String(threadId), 'EX', String(CHAT_TTL_SECONDS)]),
      redisCmd(['SET', `nexa_thread:${threadId}`, sessionId, 'EX', String(CHAT_TTL_SECONDS)]),
    ]);
    // Post pinned client info header as first message in the topic
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: forumChatId,
        message_thread_id: threadId,
        text: `👤 Client: ${meta.name}\n📱 Contact: ${meta.contact}\n🎫 Ticket: #${meta.ticket}\n\n💬 Reply directly in this topic — your message goes straight to ${meta.name} on nexastudio.live!`,
      }),
    });
    return threadId;
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const { sessionId } = req.query || {};
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: 'Missing sessionId' });
    }
    const raw = await redisCmd(['LRANGE', `nexa_chat:${sessionId}`, '0', '100']);
    const messages = Array.isArray(raw)
      ? raw.map((item) => {
          try {
            return typeof item === 'string' ? JSON.parse(item) : item;
          } catch {
            return null;
          }
        }).filter(Boolean)
      : [];
    return res.status(200).json({ ok: true, messages, redisConfigured: !!getRedisConfig() });
  }

  if (req.method === 'POST') {
    const { sessionId, name, contact, message, source } = req.body || {};
    if (!sessionId || !message || typeof message !== 'string') {
      return res.status(400).json({ error: 'sessionId and message are required' });
    }

    const cleanName = String(name || '').trim().slice(0, 80);
    if (cleanName.length < 2 || !/[a-zA-Z]/.test(cleanName)) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }

    const cleanContact = String(contact || '').trim().slice(0, 100);
    const contactErr = validateContact(cleanContact);
    if (contactErr) {
      return res.status(400).json({ error: contactErr });
    }

    const cleanMsg = String(message).trim().slice(0, 1500);
    if (cleanMsg.length < 2) {
      return res.status(400).json({ error: 'Please enter a brief message so we can assist you.' });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const dmChatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !dmChatId) {
      return res.status(500).json({ error: 'Telegram credentials not configured on server' });
    }

    const ts = Date.now();
    const entry = {
      id: `${ts}_${Math.random().toString(36).slice(2, 7)}`,
      sender: 'visitor',
      text: cleanMsg,
      ts,
    };

    const isContactForm = source === 'contact_form';
    const [meta, forumChatId] = await Promise.all([
      isContactForm
        ? Promise.resolve({ ticket: 'FORM', name: cleanName, contact: cleanContact })
        : getOrAssignTicketMeta(sessionId, cleanName, cleanContact),
      redisCmd(['GET', 'nexa_forum_chat_id']),
    ]);

    const targetChatId = forumChatId || process.env.TELEGRAM_FORUM_CHAT_ID || dmChatId;
    let threadId = null;

    if (forumChatId && !isContactForm) {
      threadId = await getOrCreateForumTopic(botToken, targetChatId, sessionId, meta);
    }

    const tgPlainText = isContactForm
      ? [
          `📩 New Contact Form Enquiry — ${cleanName}`,
          `📧 Contact: ${cleanContact}`,
          ``,
          `Client Message: "${cleanMsg}"`,
        ].join('\n')
      : threadId
      ? `🟩 ${meta.name}: ${cleanMsg}`
      : [
          `🟢 [#${meta.ticket} • ${meta.name}]`,
          `📱 Contact: ${meta.contact}`,
          ``,
          `Client Message: "${cleanMsg}"`,
          ``,
          `↩️ Swipe-reply here to answer ${meta.name}`,
        ].join('\n');

    const tgPayload = {
      chat_id: targetChatId,
      text: tgPlainText,
    };

    if (threadId) {
      tgPayload.message_thread_id = threadId;
    } else if (!isContactForm) {
      tgPayload.reply_markup = {
        inline_keyboard: [
          [{ text: `📜 View History (#${meta.ticket} • ${meta.name})`, callback_data: `hist:${sessionId}` }],
        ],
      };
    }

    const [, tgRes] = await Promise.all([
      Promise.all([
        redisCmd(['RPUSH', `nexa_chat:${sessionId}`, JSON.stringify(entry)]),
        redisCmd(['EXPIRE', `nexa_chat:${sessionId}`, String(CHAT_TTL_SECONDS)]),
      ]),
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tgPayload),
      }).then((r) => r.json()),
    ]);

    if (tgRes.ok && tgRes.result?.message_id) {
      await redisCmd([
        'SET',
        `nexa_tgmsg:${tgRes.result.message_id}`,
        sessionId,
        'EX',
        String(CHAT_TTL_SECONDS),
      ]);
    }

    return res.status(200).json({ ok: true, entry });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
