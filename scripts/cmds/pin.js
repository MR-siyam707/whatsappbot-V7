// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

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
    if (info?.stanzaId) return info;
  }

  return null;
}

function normalizeJid(value = "") {
  return String(value).trim().toLowerCase().replace(/:[0-9]+(?=@)/, "");
}

function isAdmin(participant) {
  return participant?.admin === "admin" ||
    participant?.admin === "superadmin";
}

function getBotParticipant(metadata, sock) {
  const botIds = [
    sock?.user?.id,
    sock?.user?.lid,
    sock?.user?.phoneNumber
  ].filter(Boolean).map(normalizeJid);

  return (metadata?.participants || []).find(participant => {
    const ids = [
      participant.id,
      participant.lid,
      participant.phoneNumber
    ].filter(Boolean).map(normalizeJid);

    return ids.some(id => botIds.includes(id));
  });
}

export default {
  config: {
    name: "pin",
    aliases: ["pinmsg"],
    version: "1.0.0",
    author: AUTHOR,
    role: 1,
    groupOnly: true,
    countDown: 3,
    shortDescription: "Pin a replied message in a WhatsApp group",
    longDescription: "গ্রুপে Reply করা মেসেজ ২৪ ঘণ্টার জন্য পিন করুন।",
    category: "GROUP",
    guide: ",pin (কোনো মেসেজে Reply করে)"
  },

  onStart: async function ({ sock, message, jid, isGroup, reply }) {
    if (!isGroup || !String(jid).endsWith("@g.us")) {
      return reply("⚠️ এই কমান্ডটি শুধু WhatsApp গ্রুপে ব্যবহার করা যাবে।");
    }

    const quoted = getQuotedContext(message);
    if (!quoted?.stanzaId) {
      return reply("⚠️ যে মেসেজটি পিন করতে চান, সেটিতে Reply করে ,pin লিখুন।");
    }

    if (!quoted.participant && !quoted.participantAlt) {
      return reply("❌ Reply করা মেসেজটির প্রেরক শনাক্ত করা যায়নি।");
    }

    try {
      const metadata = await sock.groupMetadata(jid);
      const botParticipant = getBotParticipant(metadata, sock);

      if (!isAdmin(botParticipant)) {
        return reply("❌ মেসেজ পিন করতে বটকে এই গ্রুপের Admin করতে হবে।");
      }

      const participant = quoted.participant || quoted.participantAlt;
      const botIds = [
        sock?.user?.id,
        sock?.user?.lid,
        sock?.user?.phoneNumber
      ].filter(Boolean).map(normalizeJid);

      const quotedSenderIds = [
        quoted.participant,
        quoted.participantAlt
      ].filter(Boolean).map(normalizeJid);

      const targetKey = {
        remoteJid: jid,
        fromMe: quotedSenderIds.some(id => botIds.includes(id)),
        id: quoted.stanzaId,
        participant
      };

      if (quoted.participantAlt) {
        targetKey.participantAlt = quoted.participantAlt;
      }

      await sock.sendMessage(jid, {
        pin: {
          type: 1,
          time: 86400,
          key: targetKey
        }
      });

      return reply("📌 মেসেজটি সফলভাবে ২৪ ঘণ্টার জন্য পিন করা হয়েছে!");
    } catch (error) {
      console.error("[PIN] Pin message failed:", error);
      return reply("❌ মেসেজটি পিন করা যায়নি। বটের Admin permission এবং গ্রুপের pin permission চেক করুন।");
    }
  }
};
