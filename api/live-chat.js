import { CHAT_TTL_SECONDS, getRedisConfig, redisCmd } from './_redis.js';

const TEMP_EMAIL_DOMAINS = new Set([
  'mailinator.com', 'tempmail.com', 'temp-mail.org', '10minutemail.com',
  'guerrillamail.com', 'guerrillamailblock.com', 'yopmail.com', 'trashmail.com',
  'fakeinbox.com', 'throwawaymail.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'mohmal.com', 'sharklasers.com', 'burnermail.io',
  'emailondeck.com', 'mintemail.com', 'mytemp.email', 'tempmailo.com',
  'fakemail.net', 'mailnesia.com', 'spamgourmet.com', 'inboxbear.com',
  'example.com', 'test.com', 'fake.com', 'abc.com', 'mail.tm', 'tempail.com',
]);

const FAKE_NUMBERS = new Set([
  '1234567890', '0123456789', '9876543210', '0987654321',
  '1234512345', '9999999999', '0000000000',
]);

const SESSION_RE = /^[a-zA-Z0-9_-]{4,80}$/;
const RATE_LIMIT = 20;
const RATE_WINDOW_SECONDS = 600;

// A Redis problem must never block a real visitor, so errors count as "allowed"
async function isRateLimited(req) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip) return false;
  try {
    const key = `nexa_rl:${ip}`;
    const count = await redisCmd(['INCR', key]);
    if (count === null) return false;
    // TTL check repairs a key whose EXPIRE once failed (it would block forever)
    if (count === 1 || (await redisCmd(['TTL', key])) < 0) {
      await redisCmd(['EXPIRE', key, String(RATE_WINDOW_SECONDS)]);
    }
    return count > RATE_LIMIT;
  } catch {
    return false;
  }
}

export function validateEmail(email) {
  const val = String(email || '').trim().toLowerCase();
  if (!val) return 'Please enter your email address.';
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRe.test(val)) return 'Please enter a valid email address.';
  const domain = val.split('@')[1];
  if (TEMP_EMAIL_DOMAINS.has(domain)) {
    return 'Please enter a valid personal or business email address so we can send you updates.';
  }
  return null;
}

export function validatePhone(phone) {
  const val = String(phone || '').trim();
  if (!val) return 'Please enter your WhatsApp number.';
  const digits = val.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10-digit WhatsApp number so our team can reach you.';
  }
  const last10 = digits.slice(-10);
  if (/^(\d)\1{9}$/.test(last10) || FAKE_NUMBERS.has(last10)) {
    return 'Please enter a valid 10-digit WhatsApp number so our team can reach you.';
  }
  if (digits.length === 10 && /^[0-5]/.test(digits) && !val.startsWith('+')) {
    return 'Please enter a valid WhatsApp number (include country code if outside India).';
  }
  return null;
}

async function getOrAssignTicketMeta(sessionId, name, contact, email) {
  const rawMeta = await redisCmd(['GET', `nexa_meta:${sessionId}`]);
  if (rawMeta) {
    try {
      return typeof rawMeta === 'string' ? JSON.parse(rawMeta) : rawMeta;
    } catch {}
  }
  const seq = (await redisCmd(['INCR', 'nexa_ticket_seq'])) || Math.floor(Math.random() * 900 + 100);
  const ticket = `C${String(seq).padStart(2, '0')}`;
  const meta = { ticket, name, contact, email: email || '' };
  await redisCmd(['SET', `nexa_meta:${sessionId}`, JSON.stringify(meta), 'EX', String(CHAT_TTL_SECONDS)]);
  return meta;
}

async function createForumTopicFast(botToken, forumChatId, sessionId, meta) {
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
    return threadId;
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const { sessionId } = req.query || {};
    if (typeof sessionId !== 'string' || !SESSION_RE.test(sessionId)) {
      return res.status(400).json({ error: 'Invalid sessionId' });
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
    const { sessionId, name, email, contact, message, source, botcheck } = req.body || {};
    if (botcheck) {
      return res.status(200).json({ ok: true });
    }
    if (!sessionId || !message || typeof message !== 'string') {
      return res.status(400).json({ error: 'sessionId and message are required' });
    }

    if (typeof sessionId !== 'string' || !SESSION_RE.test(sessionId)) {
      return res.status(400).json({ error: 'Invalid sessionId' });
    }
    if (await isRateLimited(req)) {
      return res.status(429).json({ error: 'Too many messages. Please wait a few minutes and try again.' });
    }

    const cleanName = String(name || '').trim().slice(0, 80);
    if (cleanName.length < 2 || !/[a-zA-Z]/.test(cleanName)) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }

    const isContactForm = source === 'contact_form';
    const cleanEmail = String(email || (isContactForm ? contact : '') || '').trim().slice(0, 120);
    const cleanPhone = String(contact || '').trim().slice(0, 40);

    if (isContactForm) {
      const emailErr = validateEmail(cleanEmail);
      if (emailErr) return res.status(400).json({ error: emailErr });
    } else {
      if (cleanEmail) {
        const emailErr = validateEmail(cleanEmail);
        if (emailErr) return res.status(400).json({ error: emailErr });
      } else {
        return res.status(400).json({ error: 'Please enter your email address.' });
      }
      const phoneErr = validatePhone(cleanPhone);
      if (phoneErr) return res.status(400).json({ error: phoneErr });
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

    const [meta, forumChatId, existingTopicId] = await Promise.all([
      isContactForm
        ? Promise.resolve({ ticket: 'FORM', name: cleanName, contact: cleanEmail, email: cleanEmail })
        : getOrAssignTicketMeta(sessionId, cleanName, cleanPhone, cleanEmail),
      redisCmd(['GET', 'nexa_forum_chat_id']),
      isContactForm ? Promise.resolve(null) : redisCmd(['GET', `nexa_topic:${sessionId}`]),
    ]);

    const targetChatId = forumChatId || process.env.TELEGRAM_FORUM_CHAT_ID || dmChatId;
    let threadId = existingTopicId ? Number(existingTopicId) : null;
    let isNewTopic = false;

    if (forumChatId && !isContactForm && !threadId) {
      threadId = await createForumTopicFast(botToken, targetChatId, sessionId, meta);
      isNewTopic = Boolean(threadId);
    }

    const tgPlainText = isContactForm
      ? [
          `📩 New Contact Form Enquiry — ${cleanName}`,
          `📧 Email: ${cleanEmail}`,
          ``,
          `Client Message: "${cleanMsg}"`,
        ].join('\n')
      : threadId
      ? isNewTopic
        ? `👤 ${meta.name} | 📧 ${meta.email || 'N/A'} | 📱 ${meta.contact}\n\n🟩 ${meta.name}: ${cleanMsg}`
        : `🟩 ${meta.name}: ${cleanMsg}`
      : [
          `🟢 [#${meta.ticket} • ${meta.name}]`,
          `📧 Email: ${meta.email || 'N/A'}`,
          `📱 WhatsApp: ${meta.contact}`,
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
