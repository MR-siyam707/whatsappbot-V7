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
  return String(value).trim().toLowerCase().replace(/:[0-9]+(?=@)/, "");
}

function getBotIdentities(sock) {
  return [
    sock?.user?.id,
    sock?.user?.lid,
    sock?.user?.phoneNumber
  ].filter(Boolean).map(normalizeJid);
}

async function deleteQuotedMessage({ sock, message, jid }) {
  const info = getQuotedContext(message);
  if (!info?.stanzaId) {
    return { ok: false, reason: "missing-reply" };
  }

  const isGroup = String(jid || "").endsWith("@g.us");
  const participant = info.participant || info.participantAlt || null;
  const participantIds = [info.participant, info.participantAlt]
    .filter(Boolean)
    .map(normalizeJid);
  const botIds = getBotIdentities(sock);
  const isBotMessage = participantIds.some(id => botIds.includes(id));

  // In groups, the original participant is required for deleting a
  // message sent by another member. The bot must be a group admin.
  // In a private chat, WhatsApp only lets the bot revoke its own messages.
  if (isGroup && !participant) {
    return { ok: false, reason: "unknown-sender" };
  }

  const key = {
    remoteJid: jid,
    fromMe: isGroup ? isBotMessage : true,
    id: info.stanzaId
  };

  if (isGroup) {
    key.participant = participant;
    if (info.participantAlt) key.participantAlt = info.participantAlt;
  }

  await sock.sendMessage(jid, { delete: key });
  return { ok: true };
}

function failureText(reason) {
  if (reason === "missing-reply") {
    return "⚠️ কোনো মেসেজে Reply করে ,unsend লিখুন।";
  }
  if (reason === "unknown-sender") {
    return "❌ Reply করা মেসেজটির প্রেরক শনাক্ত করা যায়নি।";
  }
  return "❌ মেসেজটি ডিলিট করা যায়নি। গ্রুপে বটকে Admin করুন; ইনবক্সে শুধু বটের নিজের পাঠানো মেসেজ ডিলিট করা যায়।";
}

export default {
  config: {
    name: "unsend",
    aliases: ["u", "uns", "r"],
    version: "1.7.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 2,
    role: 0,
    shortDescription: { en: "Delete a replied message", bn: "রিপ্লাই করা মেসেজ ডিলিট করুন" },
    longDescription: { en: "Delete a bot message in private chat, or a group message when the bot has admin rights." },
    category: "box chat",
    guide: "{pn} (reply to a message)"
  },

  onStart: async function ({ sock, message, jid }) {
    try {
      const result = await deleteQuotedMessage({ sock, message, jid });
      if (!result.ok) {
        return sock.sendMessage(
          jid,
          { text: failureText(result.reason) },
          { quoted: message }
        );
      }
    } catch (error) {
      console.error("[UNSEND] Delete failed:", error);
      await sock.sendMessage(
        jid,
        { text: failureText("delete-failed") },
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
      await deleteQuotedMessage({ sock, message, jid });
    } catch (error) {
      console.error("[UNSEND AUTO] Delete failed:", error);
    }
  }
};
