// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

function unwrapMessage(message) {
  let current = message?.message || message;
  for (let i = 0; i < 8 && current; i++) {
    const next = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getContextInfo(message) {
  const content = unwrapMessage(message);
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage", "audioMessage", "stickerMessage"]) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

async function resolveJid(sock, jid) {
  if (!jid) return "";
  if (!String(jid).endsWith("@lid")) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID?.(jid) || jid;
  } catch {
    return jid;
  }
}

function getDisplayName(sock, jid, fallback = "") {
  const cache = globalThis.whatsappContactNames;
  if (cache instanceof Map) {
    const cached = cache.get(String(jid || "").toLowerCase());
    if (cached) return String(cached);
  }
  return fallback || String(jid || "").split("@")[0] || "Unknown";
}

export default {
  config: {
    name: "ck",
    aliases: ["userinfo", "whois"],
    version: "1.2.1-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "Reply করা ইউজারের WhatsApp info দেখায়",
    longDescription: "নিজের অথবা Reply/Mention করা WhatsApp ব্যবহারকারীর সাধারণ তথ্য দেখায়।",
    category: "Media",
    guide: ",ck | কারও মেসেজে Reply দিয়ে ,ck | ,ck admin"
  },

  onStart: async function ({ sock, message, jid, args = [], senderJid, senderAltJid, pushName, mentionedJid = [], reply }) {
    if (String(args[0] || "").toLowerCase() === "admin") {
      return reply(`👤 Admin: ${AUTHOR}\n🌐 WhatsApp Bot Administrator`);
    }

    const context = getContextInfo(message);
    const quotedJid = context?.participantAlt || context?.participant;
    const mention = Array.isArray(mentionedJid)
      ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
      : "";
    const targetJid = await resolveJid(sock, quotedJid || mention || senderAltJid || senderJid);
    if (!targetJid) return reply("❌ ইউজার শনাক্ত করা যায়নি।");

    const isSelf = [senderJid, senderAltJid].filter(Boolean)
      .some(value => String(value).toLowerCase() === String(targetJid).toLowerCase());
    const displayName = getDisplayName(sock, targetJid, isSelf ? pushName : "");
    const phone = targetJid.endsWith("@s.whatsapp.net")
      ? targetJid.split("@")[0]
      : "প্রাইভেসির কারণে/WhatsApp LID";

    let groupRole = "";
    if (jid?.endsWith("@g.us")) {
      try {
        const metadata = await sock.groupMetadata(jid);
        const participant = (metadata.participants || []).find(item =>
          [item.id, item.lid, item.phoneNumber].filter(Boolean)
            .some(value => String(value).toLowerCase() === String(targetJid).toLowerCase())
        );
        if (participant?.admin === "superadmin") groupRole = "Group Owner";
        else if (participant?.admin) groupRole = "Group Admin";
        else if (participant) groupRole = "Member";
      } catch {}
    }

    const info = [
      `📝 Name: ${displayName}`,
      `📱 WhatsApp: ${phone}`,
      `🆔 JID Type: ${targetJid.endsWith("@lid") ? "LID" : "WhatsApp ID"}`,
      `🤖 Bot Account: ${targetJid.endsWith("@s.whatsapp.net") && targetJid.split("@")[0].length < 8 ? "সম্ভাব্য" : "নিশ্চিত নয়"}`,
      ...(groupRole ? [`👥 Group Role: ${groupRole}`] : [])
    ].join("\n");

    try {
      const avatarUrl = await sock.profilePictureUrl(targetJid, "image");
      if (!avatarUrl) return reply(info);
      return await sock.sendMessage(
        jid,
        { image: { url: avatarUrl }, caption: info },
        { quoted: message }
      );
    } catch {
      return reply(info);
    }
  }
};
