// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

function unwrapMessage(message) {
  let current = message;

  for (let i = 0; i < 8; i++) {
    if (!current) break;

    const next =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;

    if (!next) break;
    current = next;
  }

  return current;
}

function getQuotedContext(message) {
  const content = unwrapMessage(message?.message);
  if (!content) return null;

  const types = [
    "extendedTextMessage",
    "imageMessage",
    "videoMessage",
    "documentMessage",
    "audioMessage",
    "stickerMessage",
    "buttonsResponseMessage",
    "listResponseMessage",
    "templateButtonReplyMessage"
  ];

  for (const type of types) {
    const info = content[type]?.contextInfo;
    if (info?.stanzaId && info?.quotedMessage) return info;
  }

  return null;
}

function normalizeJid(value = "") {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/:\d+(?=@)/, "");
}

function getBotJid(sock) {
  return normalizeJid(sock?.user?.id || "");
}

async function deleteQuotedBotMessage({ sock, message, jid }) {
  const info = getQuotedContext(message);

  if (!info?.stanzaId) {
    return { ok: false, reason: "missing" };
  }

  const botJid = getBotJid(sock);
  const isPrivateChat = !String(jid || "").endsWith("@g.us");
  const quotedParticipants = [info.participant, info.participantAlt]\n    .map(normalizeJid)\n    .filter(Boolean);

  // In groups WhatsApp includes the original sender in participant.
  // In a private chat, use fromMe:true; WhatsApp itself rejects deletion
  // if the quoted message was not sent by this bot.
  if (!isPrivateChat) {
    if (!botJid || !quotedParticipants.includes(botJid)) {
      return { ok: false, reason: "not-bot" };
    }
  }

  const deleteKey = {
    remoteJid: jid,
    fromMe: true,
    id: info.stanzaId
  };

  if (!isPrivateChat) {
    deleteKey.participant = botJid;
  }

  await sock.sendMessage(jid, { delete: deleteKey });
  return { ok: true };
}

async function sendMissingReply({ sock, message, jid }) {
  return sock.sendMessage(
    jid,
    {
      text:
        "⚠️ 𝗠𝗜𝗦𝗦𝗜𝗡𝗚 𝗥𝗘𝗣𝗟𝗬\n" +
        "───────────────\n" +
        "» ❌ 𝗣𝗹𝗲𝗮𝘀𝗲 𝗿𝗲𝗽𝗹𝘆 𝘁𝗼 𝗮 𝗯𝗼𝘁 𝗺𝗲𝘀𝘀𝗮𝗴𝗲.\n" +
        "───────────────\n" +
        "» 👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍"
    },
    { quoted: message }
  );
}

export default {
  config: {
    name: "unsend",
    aliases: ["u", "uns", "r"],
    version: "1.6.0",
    author: "𝐑𝐉 𝐬𝐢𝐲𝐚𝐦",
    countDown: 2,
    role: 0,
    shortDescription: { en: "Unsend a bot message", bn: "বটের মেসেজ ডিলিট করুন" },
    longDescription: { en: "Delete a message sent by this WhatsApp bot by replying to it." },
    category: "box chat",
    guide: "{pn} (reply to a bot message)"
  },

  onStart: async function ({ sock, message, jid }) {
    try {
      const result = await deleteQuotedBotMessage({ sock, message, jid });

      if (!result.ok) {
        return sendMissingReply({ sock, message, jid });
      }
    } catch (error) {
      console.error("[UNSEND] Delete failed:", error);
      await sock.sendMessage(
        jid,
        { text: "❌ | বটের মেসেজটি ডিলিট করা যায়নি।" },
        { quoted: message }
      );
    }
  },

  onChat: async function ({ sock, message, jid, body }) {
    const text = String(body || "").toLowerCase().trim();
    const silentWords = [
      "u", "uns", "r", "unsend", "s", "siyam",
      "ডিলিট করো", "আনসেন্ট", "ডিলিট কর বট"
    ];

    if (!silentWords.includes(text)) return;

    try {
      await deleteQuotedBotMessage({ sock, message, jid });
    } catch (error) {
      console.error("[UNSEND AUTO] Delete failed:", error);
    }
  }
};
