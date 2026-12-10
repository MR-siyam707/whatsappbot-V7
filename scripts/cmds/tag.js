// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const messages = [
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🤬 সবাই গ্রুপে আসো 🌸",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 💋 চিপা থেকে বাহির হও 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 😑 সবার চিপায় ঠান্ডা পড়ুক 🥶",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 😴 কে কে অনলাইনে আছো 👀",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 😩 সবাই একটু রেসপন্স দাও 💌",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🥵 এত শান্ত কেন গ্রুপটা 😴",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🎭 সবাই কোথায় গেলা 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌸 গ্রুপটা জমাও সবাই ✨",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 💥 সবাই একবার হাজিরা দাও 😼",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌀 ভূতের মতো সিন মেরে থাকো না 👻",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone ☄️ সবাই দ্রুত চলে আসো 🚀",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🥀 গ্রুপে একটু আওয়াজ দাও 🔊",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🎀 সবাই চ্যাটে নেমে পড়ো 😽",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌟 লুকিয়ে থেকো না বের হও 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🍁 সবাইকে ডাক দিচ্ছি চলে আসো 💫",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 💎 এত ভাব কিসের রে 😒",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🕊️ সবাই অ্যাক্টিভ হও 🌸",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🔥 আজকে গ্রুপে আগুন লাগাও 😈",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌺 সবাই রিপ্লাই দাও না হলে জরিমানা 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone ⚔️ ঘুম ভেঙে থাকলে সাড়া দাও 😴"
];

export default {
  config: {
    name: "tag",
    version: "1.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 15,
    shortDescription: { en: "Send a random group activity message and mention members" },
    longDescription: { en: "Typing tag sends one random message and mentions the current group members." },
    category: "GROUP",
    guide: "tag"
  },

  onStart: async function ({ reply }) {
    return reply("এই কমান্ডটি গ্রুপে শুধু tag লিখলে স্বয়ংক্রিয়ভাবে কাজ করবে।");
  },

  onChat: async function ({ sock, message, jid, body, isGroup, reply }) {
    if (!isGroup || String(body || "").toLowerCase().trim() !== "tag") return;

    try {
      const metadata = await sock.groupMetadata(jid);
      const participants = metadata.participants || [];
      const mentions = participants.map(member => member.id).filter(Boolean);
      if (!mentions.length) return;

      const randomMsg = messages[Math.floor(Math.random() * messages.length)];
      const mentionText = mentions.map(id => "@" + id.split("@")[0]).join(" ");
      const text = randomMsg.replace("@everyone", mentionText);

      await sock.sendMessage(
        jid,
        { text, mentions },
        { quoted: message }
      );
    } catch (error) {
      console.error("[tag] Send failed:", error?.message || error);
      await reply("❌ গ্রুপের সবাইকে Mention করে মেসেজ পাঠানো যায়নি।");
    }
  }
};
