// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp file installer: add or replace command/event modules without restarting.

import { AUTHOR } from "../../config.js";
import { installFileFromWhatsApp } from "../../core/fileInstaller.js";

export default {
  config: {
    name: "fileinstall",
    aliases: ["installfile", "addfile", "cmdinstall"],
    version: "1.0.0",
    author: AUTHOR,
    role: "BOT_ADMIN",
    botAdminOnly: true,
    cooldown: 5,
    shortDescription: "Install or replace a command/event file from WhatsApp",
    longDescription:
      "Owner/Admin can send a JavaScript document with this command as its caption. Existing files require a reaction confirmation.",
    category: "SYSTEM",
    usage: ",fileinstall filename.js [cmd|event]"
  },

  onStart: async context => {
    try {
      return await installFileFromWhatsApp(context);
    } catch (error) {
      const detail = String(error?.message || error || "Unknown error");
      return context.reply(
        "❌ File install failed.\n\n" +
        detail.slice(0, 3500)
      );
    }
  }
};
