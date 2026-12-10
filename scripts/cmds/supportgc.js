// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const SUPPORT_GROUP_ID = ""; // এখানে WhatsApp Support Group JID বসাও
const ADMIN_USER_ID = ""; // চাইলে এখানে Admin-এর WhatsApp JID বসাও

function unwrapMessage(message) {
  let current = message;
  for (let i = 0; i < 8 && current; i++) {
    const next =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getContextInfo(message) {
  const content = unwrapMessage(message?.message);
  if (!content) return null;
  for (const type of [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "buttonsResponseMessage", "listResponseMessage"
  ]) {
    if (content[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

async function normalizeTarget(sock, raw) {
  if (!raw) return "";
  let value = String(raw).trim().replace(/[\s+()-]/g, "");
  if (value.includes("@lid")) {
    try {
      const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(value);
      if (pn) value = pn;
    } catch {}
  }
  if (value.includes("@s.whatsapp.net")) return value.split(":")[0];
  if (value.includes("@")) return value.split(":")[0];
  const digits = value.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return "";
  return digits + "@s.whatsapp.net";
}

function dhakaDateTime() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit",
    year: "numeric", hour: "2-digit", minute: "2-digit",
    second: "2-digit", hour12: true
  }).formatToParts(now);
  const get = type => parts.find(part => part.type === type)?.value || "";
  return {
    time: `${get("hour")}:${get("minute")}:${get("second")} ${get("dayPeriod").toUpperCase()}`,
    date: `${get("day")}/${get("month")}/${get("year")}`
  };
}

function getRuntime() {
  const seconds = Math.floor(process.uptime());
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m ${seconds % 60}s`;
}

function makeCard(title, user, details, time, date, uptime) {
  return `╔══════════════════╗
       👑 𝗦𝗜𝗬𝗔𝗠 𝗛𝗔𝗦𝗔𝗡 👑
╚══════════════════╝

${title}

👤 নাম : ${user.name}
🆔 WhatsApp ID : ${user.id}

${details}

━━━━━━━━━━━━━━━━━━
⏰ সময় : ${time}
📅 তারিখ : ${date}
🚀 Bot Uptime : ${uptime}
━━━━━━━━━━━━━━━━━━

╔══════════════════╗
       👑 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧 👑
╚══════════════════╝`;
}

export default {
  config: {
    name: "supportgc",
    aliases: ["supportbox"],
    version: "3.1-wa",
    author: AUTHOR,
    role: 0,
    countDown: 10,
    shortDescription: { en: "Add a replied or mentioned user to the support group" },
    longDescription: { en: "Adds a WhatsApp user to the configured support group." },
    category: "support",
    guide: "{pn} (reply to a user, mention them, or provide a phone number)"
  },

  onStart: async function ({ sock, message, jid, args, mentionedJid, reply }) {
    if (!SUPPORT_GROUP_ID.trim()) {
      return reply("⚠️ scripts/cmds/supportgc.js ফাইলে SUPPORT_GROUP_ID-এর খালি জায়গায় WhatsApp Support Group JID বসাও।");
    }
    if (!/^\d+-\d+@g\.us$/.test(SUPPORT_GROUP_ID.trim())) {
      return reply("⚠️ SUPPORT_GROUP_ID সঠিক WhatsApp Group JID নয়।");
    }

    const contextInfo = getContextInfo(message);
    const quotedParticipant = contextInfo?.participant || contextInfo?.participantAlt || "";
    const mentioned = Array.isArray(mentionedJid) ? mentionedJid[0] : "";
    const rawTarget = quotedParticipant || mentioned || args?.[0] || "";

    if (!rawTarget) {
      return reply("⚠️ যাকে Support Group-এ যুক্ত করতে চাও, তার মেসেজে Reply করো, Mention করো অথবা ফোন নম্বর দাও।");
    }

    const targetJid = await normalizeTarget(sock, rawTarget);
    if (!targetJid) return reply("❌ সঠিক WhatsApp ব্যবহারকারী বা ফোন নম্বর পাওয়া যায়নি।");
    if (targetJid.endsWith("@g.us") || targetJid === sock.user?.id) {
      return reply("❌ এই Target-কে Support Group-এ যুক্ত করা যাবে না।");
    }

    const { time, date } = dhakaDateTime();
    const uptime = getRuntime();
    const user = {
      id: targetJid,
      name: contextInfo?.pushName || targetJid.split("@")[0]
    };

    try {
      const metadata = await sock.groupMetadata(SUPPORT_GROUP_ID);
      const existing = (metadata.participants || []).some(member =>
        member.id === targetJid ||
        member.phoneNumber === targetJid
      );

      if (existing) {
        return reply(makeCard(
          "⚠️ 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐈𝐍 𝐆𝐑𝐎𝐔𝐏",
          user,
          "📌 এই ইউজার আগে থেকেই Support Group-এ আছে।",
          time, date, uptime
        ));
      }

      const result = await sock.groupParticipantsUpdate(
        SUPPORT_GROUP_ID,
        [targetJid],
        "add"
      );
      const status = result?.[0]?.status;

      if (status !== "200" && status !== 200) {
        let inviteLink = "";
        try {
          const code = await sock.groupInviteCode(SUPPORT_GROUP_ID);
          if (code) inviteLink = `\n\n🔗 Group Invite: https://chat.whatsapp.com/${code}`;
        } catch {}
        return reply(makeCard(
          "❌ 𝐔𝐒𝐄𝐑 𝐀𝐃𝐃 𝐅𝐀𝐈𝐋𝐄𝐃",
          user,
          "⚠️ ইউজারকে সরাসরি যুক্ত করা যায়নি। Bot-কে Support Group-এর Admin করতে হবে এবং Add Participants permission দিতে হবে।" + inviteLink,
          time, date, uptime
        ));
      }

      const success = makeCard(
        "✅ 𝐔𝐒𝐄𝐑 𝐀𝐃𝐃𝐄𝐃 𝐒𝐔𝐂𝐂𝐄𝐒𝐒𝐅𝐔𝐋𝐋𝐘",
        user,
        "🎉 ইউজারকে Support Group-এ যুক্ত করা হয়েছে।",
        time, date, uptime
      );
      await reply(success);

      const notification = makeCard(
        "📌 𝐍𝐄𝐖 𝐔𝐒𝐄𝐑 𝐀𝐃𝐃𝐄𝐃",
        user,
        "✅ নতুন ইউজারকে Support Group-এ যুক্ত করা হয়েছে।",
        time, date, uptime
      );

      try {
        await sock.sendMessage(SUPPORT_GROUP_ID, { text: notification });
      } catch (error) {
        console.error("[supportgc] Group notification failed:", error?.message || error);
      }

      if (ADMIN_USER_ID.trim()) {
        try {
          const adminJid = await normalizeTarget(sock, ADMIN_USER_ID);
          if (adminJid) await sock.sendMessage(adminJid, { text: notification });
        } catch (error) {
          console.error("[supportgc] Admin notification failed:", error?.message || error);
        }
      }
    } catch (error) {
      console.error("[supportgc] Add failed:", error?.message || error);
      return reply("❌ Support Group-এ ইউজার যুক্ত করা যায়নি। Group JID, Bot Admin permission এবং ইউজারের WhatsApp নম্বর পরীক্ষা করো।");
    }
  }
};
