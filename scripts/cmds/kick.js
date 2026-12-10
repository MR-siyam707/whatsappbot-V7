// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG, normalizeWhatsAppId } from "../../config.js";

function normalizeJid(value = "") {
  return String(value || "").trim().toLowerCase().replace(/:[0-9]+(?=@)/, "");
}

function unwrapMessage(message) {
  let current = message;
  for (let i = 0; i < 8; i++) {
    const next = current?.ephemeralMessage?.message ||
      current?.viewOnceMessage?.message ||
      current?.viewOnceMessageV2?.message ||
      current?.viewOnceMessageV2Extension?.message ||
      current?.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getQuotedContext(message) {
  const content = unwrapMessage(message?.message);
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage", "audioMessage", "stickerMessage"]) {
    const info = content?.[type]?.contextInfo;
    if (info?.stanzaId) return info;
  }
  return null;
}

function participantIds(participant) {
  return [participant?.id, participant?.lid, participant?.phoneNumber]
    .filter(Boolean).map(normalizeJid);
}

function findParticipant(metadata, value) {
  const wanted = normalizeJid(value);
  const normalized = normalizeWhatsAppId(value);
  return (metadata.participants || []).find(participant =>
    participantIds(participant).some(id =>
      id === wanted || id === normalizeJid(normalized)
    )
  );
}

function isAdmin(participant) {
  return ["admin", "superadmin"].includes(participant?.admin);
}

export default {
  config: {
    name: "kick",
    aliases: ["ban"],
    version: "1.8.0",
    author: AUTHOR,
    role: 1,
    groupOnly: true,
    countDown: 5,
    shortDescription: "গ্রুপ থেকে নির্দিষ্ট সদস্যকে বের করুন",
    longDescription: "Reply, mention অথবা WhatsApp নম্বর/JID দিয়ে সদস্যকে গ্রুপ থেকে সরান।",
    category: "GROUP MANAGEMENT",
    guide: ",kick (reply/mention/number)"
  },

  onStart: async function ({ sock, message, jid, args = [], mentionedJid = [], reply, isGroup }) {
    if (!isGroup || !jid?.endsWith("@g.us")) {
      return reply("⚠️ এই কমান্ডটি শুধুমাত্র WhatsApp গ্রুপে ব্যবহার করা যাবে।");
    }

    try {
      const metadata = await sock.groupMetadata(jid);
      const botIds = [sock.user?.id, sock.user?.lid, sock.user?.phoneNumber].filter(Boolean).map(normalizeJid);
      const botParticipant = (metadata.participants || []).find(p =>
        participantIds(p).some(id => botIds.includes(id))
      );

      if (!isAdmin(botParticipant)) {
        return reply("❌ কাউকে গ্রুপ থেকে সরাতে বটকে গ্রুপ Admin করতে হবে।");
      }

      const quoted = getQuotedContext(message);
      let target = null;

      if (quoted?.participant || quoted?.participantAlt) {
        target = findParticipant(metadata, quoted.participant || quoted.participantAlt) ||
          findParticipant(metadata, quoted.participantAlt);
      }

      if (!target && mentionedJid.length) {
        for (const mention of mentionedJid) {
          target = findParticipant(metadata, mention);
          if (target) break;
        }
      }

      if (!target && args[0]) {
        target = findParticipant(metadata, args[0]);
      }

      if (!target) {
        return reply("যাকে বের করবেন তার মেসেজে Reply দিন, মেনশন করুন অথবা নম্বর/JID লিখুন।");
      }

      if (isAdmin(target)) {
        return reply("🛡️ গ্রুপ Admin-কে এই কমান্ড দিয়ে সরানো যাবে না।");
      }

      const protectedIds = (CONFIG.BOT_ADMIN_IDS || CONFIG.BOT_ADMINS || []).map(normalizeJid);
      if (participantIds(target).some(id => protectedIds.includes(id))) {
        return reply("🛡️ এই সদস্য Bot Admin তালিকায় আছেন, তাই তাকে সরানো হয়নি।");
      }

      await sock.groupParticipantsUpdate(jid, [target.id], "remove");
      return reply("✅ সদস্যকে সফলভাবে গ্রুপ থেকে সরানো হয়েছে।");
    } catch (error) {
      console.error("[KICK] Failed:", error);
      return reply("❌ সদস্যকে সরানো যায়নি। বটের Admin permission এবং সদস্যের গ্রুপে থাকা যাচাই করুন।");
    }
  }
};
