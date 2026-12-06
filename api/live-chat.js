import { CHAT_TTL_SECONDS, getRedisConfig, redisCmd } from './_redis.js';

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
    const { sessionId, name, contact, message } = req.body || {};
    if (!sessionId || !message || typeof message !== 'string') {
      return res.status(400).json({ error: 'sessionId and message are required' });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) {
      return res.status(500).json({ error: 'Telegram credentials not configured on server' });
    }

    const cleanName = String(name || 'Visitor').slice(0, 80);
    const cleanContact = String(contact || 'Not provided').slice(0, 100);
    const cleanMsg = String(message).trim().slice(0, 1500);
    const ts = Date.now();

    const entry = {
      id: `${ts}_${Math.random().toString(36).slice(2, 7)}`,
      sender: 'visitor',
      text: cleanMsg,
      ts,
    };

    // Save visitor message to Redis (if configured)
    await redisCmd(['RPUSH', `nexa_chat:${sessionId}`, JSON.stringify(entry)]);
    await redisCmd(['EXPIRE', `nexa_chat:${sessionId}`, String(CHAT_TTL_SECONDS)]);

    // Forward to Sonu's Telegram
    const tgText = [
      `💬 *New Live Chat — Nexa Studio*`,
      `👤 *Name:* ${escapeMd(cleanName)}`,
      `📱 *Contact:* ${escapeMd(cleanContact)}`,
      `🆔 *Session:* \`${sessionId}\``,
      ``,
      `"${escapeMd(cleanMsg)}"`,
      ``,
      `↩️ _Swipe\\-reply to this message to reply live on website\\!_`,
    ].join('\n');

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: tgText,
        parse_mode: 'MarkdownV2',
      }),
    });
    const tgJson = await tgRes.json();

    if (!tgJson.ok) {
      // Fallback plain text if MarkdownV2 fails on special chars
      const fallbackRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `💬 New Live Chat (Nexa Studio)\nName: ${cleanName}\nContact: ${cleanContact}\nSession: ${sessionId}\n\n"${cleanMsg}"\n\n↩️ Swipe-reply to this message to reply live on website!`,
        }),
      });
      const fallbackJson = await fallbackRes.json();
      if (fallbackJson.ok && fallbackJson.result?.message_id) {
        await redisCmd([
          'SET',
          `nexa_tgmsg:${fallbackJson.result.message_id}`,
          sessionId,
          'EX',
          String(CHAT_TTL_SECONDS),
        ]);
      }
    } else if (tgJson.result?.message_id) {
      await redisCmd([
        'SET',
        `nexa_tgmsg:${tgJson.result.message_id}`,
        sessionId,
        'EX',
        String(CHAT_TTL_SECONDS),
      ]);
    }

    return res.status(200).json({ ok: true, entry });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

function escapeMd(str) {
  return str.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, '\\$&');
}
