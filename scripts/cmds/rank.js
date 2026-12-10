// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";
import { getRankStats, resolveRankTarget, createRankCard } from "../../core/rankSystem.js";

export default {
  config: {
    name: "rank",
    aliases: ["রেংক", "লেবেল", "profile"],
    version: "5.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: { en: "Show a real WhatsApp XP and rank profile card" },
    longDescription: { en: "Generate a profile card with actual tracked XP, level, global rank, message count and WhatsApp profile photo." },
    category: "user",
    guide: "{pn} [reply/mention/phone number]"
  },

  onStart: async function ({ sock, message, jid, args, senderJid, senderUid, pushName, mentionedJid, isGroup, reply }) {
    try {
      const context = { sock, message, jid, args, senderJid, senderUid, pushName, mentionedJid, isGroup };
      const target = await resolveRankTarget(context);
      if (!target) return reply("❌ যাকে Rank দেখতে চান তাকে Reply, Mention অথবা নম্বর লিখুন।");

      const stats = await getRankStats(target.jid);
      if (!target.name || target.name === "WhatsApp User") {
        target.name = stats.user.name || "WhatsApp User";
      }
      const image = await createRankCard(sock, target, stats, { title: "CYBER VIP • PROFILE RANK" });
      return await sock.sendMessage(jid, {
        image,
        mimetype: "image/png",
        caption: [
          "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 • RANK PROFILE",
          "━━━━━━━━━━━━━━━━",
          "👤 Name: " + target.name,
          "🏆 Global Rank: #" + stats.rank,
          "⭐ Level: " + stats.level,
          "✨ XP: " + stats.xp.toLocaleString("en-US"),
          "💬 Messages: " + stats.messages.toLocaleString("en-US"),
          "📈 Next Level: " + stats.remainingXP + " XP remaining",
          "━━━━━━━━━━━━━━━━"
        ].join("\n")
      }, { quoted: message });
    } catch (error) {
      console.error("[RANK] Profile card error:", error);
      return reply("❌ Rank Card তৈরি করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    }
  }
};
