// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const MEDIA_LINKS = [
  "https://files.catbox.moe/wpen1s.mp4",
  "https://files.catbox.moe/qk2twf.mp4"
];

let mediaIndex = 0;

function getDhakaDateTime() {
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
  const time = now.toLocaleTimeString("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  return { date, time };
}

export default {
  config: {
    name: "owner",
    aliases: [],
    version: "4.6.0-wa",
    author: AUTHOR,
    role: "USER",
    cooldown: 10,
    category: "OWNER",
    shortDescription: "Owner information",
    longDescription: "Shows owner information with rotating video media.",
    usage: ",owner"
  },

  onStart: async ({ sock, jid, event, reply }) => {
    const ownerFB = "https://www.facebook.com/share/1Dp6PZSfbn/";
    const ownerWA = "https://wa.me/8801789138157";
    const ownerTG = "https://t.me/ri_siyam";
    const { date, time } = getDhakaDateTime();

    const replyText =
      "───────────────\n" +
      "» 👑 𝗢𝗪𝗡𝗘𝗥 𝗜𝗡𝗙𝗢 👑\n" +
      "───────────────\n" +
      "» 👤 𝗢𝗪𝗡𝗘𝗥 ➜ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍\n" +
      "» 🏠 𝗔𝗗𝗗𝗥𝗘𝗦𝗦: 𝗞𝗜𝗦𝗛𝗢𝗥𝗘𝗚𝗔𝗡𝗝\n" +
      "» 🕋 𝗥𝗘𝗟𝗜𝗚𝗜𝗢𝗡: 𝗜𝗦𝗟𝗔𝗠\n" +
      "» 🚻 𝗚𝗘𝗡𝗗𝗘𝗥: 𝗠𝗔𝗟𝗘\n" +
      "» 💞 𝗥𝗘𝗟𝗔𝗧𝗜𝗢𝗡𝗦𝗛𝗜𝗣: 𝗦𝗜𝗡𝗚𝗟𝗘\n" +
      "» 🧑‍🎓 𝗪𝗢𝗥𝗞: 𝗦𝗧𝗨𝗗𝗘𝗡𝗧\n" +
      "───────────────\n" +
      "» 📅 𝗗𝗮𝘁𝗲: " + date + "\n" +
      "» ⏰ 𝗧𝗶𝗺𝗲: " + time + "\n" +
      "───────────────\n" +
      "🔵 𝗙𝗔𝗖𝗘𝗕𝗢𝗢𝗞: " + ownerFB + "\n" +
      "🟢 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣: " + ownerWA + "\n" +
      "✈️ 𝗧𝗘𝗟𝗘𝗚𝗥𝗔𝗠: " + ownerTG + "\n" +
      "───────────────\n" +
      "👑 𝗢𝗪𝗡𝗘𝗥 ➜ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑";

    const mediaUrl = MEDIA_LINKS[mediaIndex % MEDIA_LINKS.length];
    mediaIndex = (mediaIndex + 1) % MEDIA_LINKS.length;

    try {
      return await sock.sendMessage(
        jid,
        {
          video: { url: mediaUrl },
          mimetype: "video/mp4",
          caption: replyText
        },
        event ? { quoted: event } : {}
      );
    } catch (error) {
      console.error("[OWNER] Video send failed; using text fallback:", error);
      return reply(replyText);
    }
  }
};
