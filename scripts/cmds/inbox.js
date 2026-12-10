// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG } from "../../config.js";

export default {
  config: {
    name: "inbox",
    aliases: ["in"],
    version: "1.0.1-wa",
    author: AUTHOR,
    role: "USER",
    countDown: 10,
    shortDescription: "Send a fun inbox message",
    longDescription: "গ্রুপে confirmation পাঠায় এবং সম্ভব হলে কমান্ডদাতার WhatsApp inbox-এ আলাদা মেসেজ পাঠায়।",
    category: "FUN",
    guide: `${CONFIG.PREFIX || ","}inbox`
  },

  onStart: async ({ sock, jid, senderJid, event, reply }) => {
    const groupMessage =
      "✅ 𝐒𝐔𝐂𝐂𝐄𝐒𝐒𝐅𝐔𝐋𝐋𝐘 𝐒𝐄𝐍𝐃 𝐌𝐒𝐆\n\n🙃জানু তোমার ইনবক্স চেক করো , দেখো প্রপোজ করেছি,🐸🫣";

    const privateMessage =
      "✅ 𝐒𝐔𝐂𝐂𝐄𝐒𝐒𝐅𝐔𝐋𝐋𝐘 𝐀𝐋𝗟𝐎𝗪\n😁 জানু ইনবক্স এ আসতে বললে কেনো ,কি বলবে বলো 🙂";

    try {
      await sock.sendMessage(
        jid,
        { text: groupMessage },
        event ? { quoted: event } : {}
      );

      // ব্যক্তিগত চ্যাটে কমান্ড চালালে একই চ্যাটে দ্বিতীয়বার পাঠানো হবে না।
      if (jid !== senderJid && senderJid && !senderJid.endsWith("@g.us")) {
        try {
          await sock.sendMessage(senderJid, { text: privateMessage });
        } catch (error) {
          console.warn("[INBOX] Could not send private WhatsApp message:", error?.message || error);
        }
      } else if (jid.endsWith("@g.us") && senderJid) {
        try {
          await sock.sendMessage(senderJid, { text: privateMessage });
        } catch (error) {
          console.warn("[INBOX] Could not send private WhatsApp message:", error?.message || error);
        }
      }
    } catch (error) {
      console.error("[INBOX COMMAND ERROR]", error);
      return reply("❌ মেসেজ পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    }
  }
};
