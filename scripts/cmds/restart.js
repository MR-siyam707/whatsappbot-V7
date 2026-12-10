// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

export default {
  config: {
    name: "restart",
    aliases: [],
    version: "1.0.0-wa",
    author: AUTHOR,
    role: "BOT_ADMIN",
    cooldown: 30,
    category: "ADMIN",
    shortDescription: "Restart the bot instance",
    longDescription: "Restarts the WhatsApp bot process.",
    usage: ",restart"
  },

  onStart: async ({ sock, jid, event, reply }) => {
    const startTime = Date.now();

    try {
      await sock.sendMessage(
        jid,
        {
          text: "🔄 𝐑𝐄𝐒𝐓𝐀𝐑𝐓𝐈𝐍𝐆 𝐁𝐎𝐓... 𝐏𝐋𝐄𝐀𝐒𝐄 𝐖𝐀𝐈𝐓.\n⏱️ 𝐓𝐈𝐌𝐄 𝐓𝐀𝐊𝐄𝐍: " +
            ((Date.now() - startTime) / 1000).toFixed(2) +
            " 𝐒𝐄𝐂𝐎𝐍𝐃𝐒"
        },
        event ? { quoted: event } : {}
      );
    } catch (error) {
      console.error("[RESTART] Could not send restart notice:", error);
      await reply("🔄 বট রিস্টার্ট হচ্ছে...");
    }

    console.log("[RESTART] Restart command executed. Exiting for process manager restart.");

    setTimeout(() => {
      process.exit(1);
    }, 1000);
  }
};
