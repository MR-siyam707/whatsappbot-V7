// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

export default {
  config: {
    name: "tid",
    aliases: ["chatid"],
    version: "1.2.0",
    author: AUTHOR,
    countDown: 3,
    role: 0,
    shortDescription: { en: "Show the WhatsApp chat ID" },
    longDescription: { en: "Displays the WhatsApp JID of the current private chat or group." },
    category: "box chat",
    guide: "{pn}"
  },

  onStart: async function ({ sock, message, jid }) {
    await sock.sendMessage(
      jid,
      { text: String(jid || message?.key?.remoteJid || "") },
      { quoted: message }
    );
  }
};
