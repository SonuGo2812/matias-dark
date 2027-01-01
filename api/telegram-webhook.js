import { timingSafeEqual } from 'node:crypto';
import { CHAT_TTL_SECONDS, redisCmd } from './_redis.js';

function isValidSecret(received, expected) {
  const a = Buffer.from(String(received || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function sendTg(botToken, payload) {
  return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then((r) => r.json());
}

async function getMeta(sessionId) {
  const raw = await redisCmd(['GET', `nexa_meta:${sessionId}`]);
  if (!raw) return { ticket: 'LIVE', name: 'Visitor', contact: '' };
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { ticket: 'LIVE', name: 'Visitor', contact: '' };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).json({ ok: true, status: 'Telegram webhook active' });
  }

  // Telegram sends this header when setWebhook was called with secret_token.
  // Not enforced until the env variable is set, so replies keep working before that.
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && !isValidSecret(req.headers['x-telegram-bot-api-secret-token'], secret)) {
    return res.status(401).json({ ok: false });
  }

  const update = req.body || {};
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const allowedUserId = process.env.TELEGRAM_CHAT_ID; // Sonu's Telegram user ID

  // 1. Handle Inline Button Click (fallback for 1-on-1 DM mode)
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat?.id;
    const data = cq.data || '';

    if (!allowedUserId || String(cq.from?.id) !== String(allowedUserId)) {
      return res.status(200).json({ ok: true });
    }

    if (botToken && cq.id) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: cq.id }),
      });
    }

    if (data.startsWith('hist:') && botToken && chatId) {
      const sessionId = data.slice(5);
      const [meta, rawMsgs] = await Promise.all([
        getMeta(sessionId),
        redisCmd(['LRANGE', `nexa_chat:${sessionId}`, '-20', '-1']),
      ]);

      const msgs = Array.isArray(rawMsgs)
        ? rawMsgs.map((m) => { try { return typeof m === 'string' ? JSON.parse(m) : m; } catch { return null; } }).filter(Boolean)
        : [];

      const lines = msgs.length
        ? msgs.map((m) => {
            const who = m.sender === 'sonu' ? 'You' : meta.name;
            const time = new Date(m.ts).toLocaleTimeString('en-IN', {
              timeZone: 'Asia/Kolkata',
              hour: '2-digit',
              minute: '2-digit',
            });
            return `${m.sender === 'sonu' ? '🟦' : '🟩'} ${who} (${time}): ${m.text}`;
          })
        : ['No messages found for this session.'];

      const historyText = [
        `📜 Chat History — [#${meta.ticket} • ${meta.name}]`,
        meta.contact ? `📱 ${meta.contact}` : '',
        `──────────────────`,
        ...lines,
        `──────────────────`,
        `↩️ Swipe-reply to any message from ${meta.name} to answer`,
      ].filter(Boolean).join('\n');

      const sentHist = await sendTg(botToken, { chat_id: chatId, text: historyText });
      if (sentHist.ok && sentHist.result?.message_id) {
        await redisCmd([
          'SET',
          `nexa_tgmsg:${sentHist.result.message_id}`,
          sessionId,
          'EX',
          String(CHAT_TTL_SECONDS),
        ]);
      }
    }

    return res.status(200).json({ ok: true });
  }

  // 2. Handle Incoming Message from Sonu
  const msg = update.message;
  if (!msg || !msg.text || msg.from?.is_bot) {
    return res.status(200).json({ ok: true });
  }

  // Only allow Sonu's Telegram user ID
  if (!allowedUserId || String(msg.from?.id) !== String(allowedUserId)) {
    return res.status(200).json({ ok: true });
  }

  const text = msg.text.trim();

  // 2a. "/bind" inside Forum Group to link group Chat ID automatically
  if (text === '/bind' || text.startsWith('/bind@')) {
    if (msg.chat?.type === 'supergroup' || msg.chat?.type === 'group') {
      const chatInfo = botToken
        ? await fetch(`https://api.telegram.org/bot${botToken}/getChat?chat_id=${msg.chat.id}`).then((r) => r.json())
        : null;
      const isForum = Boolean(chatInfo?.ok && chatInfo.result?.is_forum);

      if (!isForum) {
        if (botToken) {
          await sendTg(botToken, {
            chat_id: msg.chat.id,
            text: `⚠️ Topics are NOT enabled on this group yet!\n\nPlease open Group Settings -> Edit -> Topics -> Turn ON "Enable Topics" -> Save, then send /bind again.`,
          });
        }
        return res.status(200).json({ ok: true });
      }

      // Check if bot itself has can_manage_topics permission
      if (botToken) {
        const me = await fetch(`https://api.telegram.org/bot${botToken}/getMe`).then((r) => r.json());
        if (me?.ok && me.result?.id) {
          const member = await fetch(`https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${msg.chat.id}&user_id=${me.result.id}`).then((r) => r.json());
          if (member?.ok && member.result?.can_manage_topics === false) {
            await sendTg(botToken, {
              chat_id: msg.chat.id,
              text: `⚠️ Bot is missing "Manage Topics" permission!\n\nGo to Manage Group -> Administrators -> Nexa Studio Live Chat -> Turn ON "Manage Topics" -> Save, then send /bind again.`,
            });
            return res.status(200).json({ ok: true });
          }
        }
      }

      await redisCmd(['SET', 'nexa_forum_chat_id', String(msg.chat.id)]);
      if (botToken) {
        await sendTg(botToken, {
          chat_id: msg.chat.id,
          ...(msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {}),
          text: `✅ Nexa Studio Clients Forum Group connected!\n\nEvery new website visitor will now get their own dedicated Topic here. Just open a client's topic and reply directly — no swipe-reply needed!`,
        });
      }
    } else if (botToken) {
      await sendTg(botToken, {
        chat_id: msg.chat.id,
        text: '⚠️ Please run /bind inside your "Nexa Studio Clients" Forum Group (not in private DM).',
      });
    }
    return res.status(200).json({ ok: true });
  }

  // 2b. Resolve sessionId: Forum Topic (message_thread_id) OR Swipe-Reply (reply_to_message)
  let sessionId = null;
  const isForumReply = Boolean(msg.message_thread_id);

  if (msg.message_thread_id) {
    sessionId = await redisCmd(['GET', `nexa_thread:${msg.message_thread_id}`]);
  }

  if (!sessionId && msg.reply_to_message?.message_id) {
    sessionId = await redisCmd(['GET', `nexa_tgmsg:${msg.reply_to_message.message_id}`]);
  }

  if (!sessionId) {
    // Ignore casual messages in General topic of forum group; warn only in private DM
    if (msg.chat?.type === 'private' && botToken) {
      await sendTg(botToken, {
        chat_id: msg.chat.id,
        reply_to_message_id: msg.message_id,
        text: '⚠️ Please swipe-reply directly to a client message (or reply inside their Topic in Nexa Studio Clients group).',
      });
    }
    return res.status(200).json({ ok: true });
  }

  const replyEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender: 'sonu',
    text,
    ts: Date.now(),
  };

  const [meta] = await Promise.all([
    getMeta(sessionId),
    redisCmd(['RPUSH', `nexa_chat:${sessionId}`, JSON.stringify(replyEntry)]),
    redisCmd(['EXPIRE', `nexa_chat:${sessionId}`, String(CHAT_TTL_SECONDS)]),
  ]);

  // In Forum Topic mode, keep the thread clean (use subtle reaction or skip noisy bot reply); in DM mode confirm
  if (botToken && !isForumReply) {
    await sendTg(botToken, {
      chat_id: msg.chat.id,
      reply_to_message_id: msg.message_id,
      text: `✅ Sent to [#${meta.ticket} • ${meta.name}]`,
    });
  }

  return res.status(200).json({ ok: true });
}
