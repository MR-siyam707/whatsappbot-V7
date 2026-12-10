// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";
import {
  createRankCard,
  getRankStats,
  isRankupEnabled,
  recordRankMessage,
  resolveRankTarget,
  setRankupEnabled
} from "../../core/rankSystem.js";

async function isGroupAdmin(sock, jid, senderJid, senderAltJid, isOwner) {
  if (isOwner) return true;
  try {
    const metadata = await sock.groupMetadata(jid);
    const sender = [senderJid, senderAltJid].filter(Boolean).map(value =>
      String(value).toLowerCase().replace(/:[0-9]+(?=@)/, "")
    );
    return (metadata.participants || []).some(participant => {
      const ids = [participant.id, participant.lid, participant.phoneNumber]
        .filter(Boolean)
        .map(value => String(value).toLowerCase().replace(/:[0-9]+(?=@)/, ""));
      return ids.some(id => sender.includes(id)) && Boolean(participant.admin);
    });
  } catch {
    return false;
  }
}

export default {
  config: {
    name: "rankup",
    aliases: ["ranku"],
    version: "5.0.0",
    author: AUTHOR,
    countDown: 3,
    role: 0,
    shortDescription: { en: "Real XP level-up system and notifications" },
    longDescription: { en: "Earn XP from messages, view your rank card and enable or disable group level-up notifications." },
    category: "user",
    guide: "{pn} [on/off]"
  },

  onStart: async function ({ sock, message, jid, args, senderJid, senderAltJid, senderUid, pushName, mentionedJid, isGroup, isOwner, reply }) {
    const action = String(args?.[0] || "").toLowerCase();
    if (action === "on" || action === "off") {
      if (!isGroup) return reply("⚠️ Rankup notification শুধু Group-এ চালু বা বন্ধ করা যাবে।");
      if (!(await isGroupAdmin(sock, jid, senderJid, senderAltJid, isOwner))) {
        return reply("⛔ এই সেটিং শুধু Group Admin বা Bot Owner পরিবর্তন করতে পারবেন।");
      }
      await setRankupEnabled(jid, action === "on");
      return reply(action === "on"
        ? "✅ এই গ্রুপে Rankup notification চালু হয়েছে।"
        : "✅ এই গ্রুপে Rankup notification বন্ধ হয়েছে।");
    }

    try {
      const target = await resolveRankTarget({ sock, message, jid, args, senderJid, senderUid, pushName, mentionedJid, isGroup });
      if (!target) return reply("❌ যাকে Rank দেখতে চান তাকে Reply, Mention অথবা নম্বর লিখুন।");
      const stats = await getRankStats(target.jid);
      if (!target.name || target.name === "WhatsApp User") target.name = stats.user.name || "WhatsApp User";
      const image = await createRankCard(sock, target, stats, { title: "LEVEL UP • EXPERIENCE CARD" });
      return await sock.sendMessage(jid, {
        image,
        mimetype: "image/png",
        caption: [
          "✨ 𝐑𝐀𝐍𝐊 𝐔𝐏 • 𝐋𝐈𝐕𝐄 𝐒𝐓𝐀𝐓𝐒",
          "━━━━━━━━━━━━━━━━",
          "👤 " + target.name,
          "🆙 Level: " + stats.level,
          "⭐ Experience: " + stats.xp.toLocaleString("en-US") + " XP",
          "🏆 Global Rank: #" + stats.rank,
          "💬 Messages: " + stats.messages.toLocaleString("en-US"),
          "📊 Next level: " + stats.remainingXP + " XP remaining",
          "━━━━━━━━━━━━━━━━",
          "Group notification: ,rankup on / ,rankup off"
        ].join("\n")
      }, { quoted: message });
    } catch (error) {
      console.error("[RANKUP] Card error:", error);
      return reply("❌ Rankup Card তৈরি করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    }
  },

  onChat: async function ({ sock, message, jid, senderJid, senderUid, senderAltJid, pushName, isGroup }) {
    try {
      if (!message?.key?.id || message.key.fromMe || !senderJid) return;
      const result = await recordRankMessage({
        sock, message, jid, senderJid, senderUid, senderAltJid, pushName, isGroup
      });
      if (!result || result.newLevel <= result.oldLevel || !isGroup) return;
      if (!(await isRankupEnabled(jid))) return;

      const target = { jid: senderJid, name: pushName || result.user.name || "WhatsApp User" };
      const stats = await getRankStats(senderJid);
      const image = await createRankCard(sock, target, stats, { title: "🎉 LEVEL UP • CONGRATULATIONS" });
      await sock.sendMessage(jid, {
        image,
        mimetype: "image/png",
        caption: [
          "🎉 Congratulations " + target.name + "!",
          "🆙 নতুন Level: " + result.newLevel,
          "✨ Total XP: " + stats.xp.toLocaleString("en-US"),
          "🏆 Global Rank: #" + stats.rank,
          "━━━━━━━━━━━━━━━━",
          "আরও মেসেজ করে পরের Level অর্জন করো!"
        ].join("\n")
      });
    } catch (error) {
      console.error("[RANKUP] onChat error:", error);
    }
  }
};
