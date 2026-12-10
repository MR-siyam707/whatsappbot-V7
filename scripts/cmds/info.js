// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG, MAIN_SETTINGS } from "../../config.js";
import { getCommands } from "../../core/commandHandler.js";

let mediaIndex = 0;

const MEDIA_FILES = [
  "https://files.catbox.moe/wpen1s.mp4",
  "https://files.catbox.moe/isyzx3.mp4"
];

function formatUptime(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function getCommandCount() {
  const commands = new Set(
    [...getCommands().values()].filter(command => command?.config?.name)
  );

  return commands.size;
}

export default {
  config: {
    name: "info",
    aliases: ["owner", "developer", "about"],
    version: "4.5.0",
    author: AUTHOR,
    role: "USER",
    cooldown: 20,
    category: "OWNER",
    shortDescription: "Owner & bot information",
    longDescription: "Show owner and WhatsApp bot information.",
    usage: `${CONFIG.PREFIX || ","}info`
  },

  onStart: async ({ sock, jid, event, reply }) => {
    const now = new Date();

    const date = now.toLocaleDateString("en-US", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "long",
      day: "numeric"
    });

    const time = now.toLocaleTimeString("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });

    let groupName = "Private Chat";

    if (jid.endsWith("@g.us")) {
      try {
        const metadata = await sock.groupMetadata(jid);
        groupName = metadata?.subject || "WhatsApp Group";
      } catch {
        groupName = "WhatsApp Group";
      }
    }

    const prefix = CONFIG.PREFIX || ",";
    const ownerName = MAIN_SETTINGS.owner_name || "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
    const ownerNumber = String(MAIN_SETTINGS.owner_numbers?.[0] || "")
      .replace(/\D/g, "");
    const ownerLink = ownerNumber
      ? `https://wa.me/${ownerNumber.startsWith("88") ? ownerNumber : "88" + ownerNumber.replace(/^0/, "")}`
      : "";

    const uptimeString = formatUptime(process.uptime());

    const captionText = `  𝗢𝗪𝗡𝗘𝗥 ${ownerName}
━━━━━━━━━━━━━━━━
» 👑 𝐎𝐖𝐍𝐄𝐑: ${ownerName}
» 🤖 𝗕𝗢𝗧: ${CONFIG.BOT_NAME || "RJ-SIYAM WHATSAPP BOT"}
» 🛠 𝗣𝗟𝗔𝗧𝗙𝗢𝗥𝗠: WhatsApp
» 🕒 𝗧𝗜𝗠𝗘: ${time}
» 📅 𝗗𝗔𝗧𝗘: ${date}
━━━━━━━━━━━━━━━━
» 👑 𝗖𝗛𝗔𝗧: ${groupName}
» ⚙️ 𝗣𝗥𝗘𝗙𝗜𝗫: ${prefix}
» 💬 𝗛𝗘𝗟𝗣: ${prefix}help
» 📦 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦: ${getCommandCount()}
» ⏳ 𝗨𝗣𝗧𝗜𝗠𝗘: ${uptimeString}
━━━━━━━━━━━━━━━━
» 🌐 𝗦𝗢𝗖𝗜𝗔𝗟 𝗟𝗜𝗡𝗞𝗦:
🔵 Facebook: https://www.facebook.com/share/1Dp6PZSfbn/
${ownerLink ? "🟢 WhatsApp Owner: " + ownerLink : ""}
📜 Command List: ${prefix}help

➕ বট গ্রুপে যুক্ত করতে গ্রুপের অ্যাডমিনকে বটের নম্বর দিয়ে Add করতে বলুন।`;

    const mediaUrl = MEDIA_FILES[mediaIndex % MEDIA_FILES.length];
    mediaIndex = (mediaIndex + 1) % MEDIA_FILES.length;

    try {
      return await sock.sendMessage(
        jid,
        {
          video: { url: mediaUrl },
          mimetype: "video/mp4",
          caption: captionText
        },
        event ? { quoted: event } : {}
      );
    } catch (error) {
      console.error("[INFO] Video send failed; using text fallback:", error);
      return reply(captionText);
    }
  }
};
