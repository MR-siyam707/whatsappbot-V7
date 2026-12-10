// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

function getTracker() {
  if (!(globalThis.sallTracker instanceof Map)) {
    globalThis.sallTracker = new Map();
  }

  const store = globalThis.sallTracker;
  return {
    get(chatId, mode = "all") {
      const entries = store.get(String(chatId)) || [];
      return entries.filter(item => mode !== "bot" || item.fromMe);
    },
    remove(chatId, messageId) {
      const entries = store.get(String(chatId)) || [];
      const next = entries.filter(item => item.message_id !== messageId);
      if (next.length) store.set(String(chatId), next);
      else store.delete(String(chatId));
    }
  };
}

export default {
  config: {
    name: "sall",
    aliases: ["sball"],
    version: "1.0.0-wa",
    author: AUTHOR,
    countDown: 10,
    role: 2,
    shortDescription: "গ্রুপের সাম্প্রতিক মেসেজ ডিলিট",
    longDescription: "sall দিয়ে ট্র্যাক করা সাম্প্রতিক গ্রুপ মেসেজ এবং sball দিয়ে শুধু বটের মেসেজ ডিলিট করুন।",
    category: "admin",
    guide: "{pn} — ট্র্যাক করা মেম্বার ও বটের মেসেজ; {pn} alias sball — শুধু বটের মেসেজ"
  },

  onStart: async function ({ sock, message, jid, commandName, reply }) {
    if (!String(jid || "").endsWith("@g.us")) {
      return reply("⚠️ এই কমান্ডটি শুধু Group-এ ব্যবহার করা যাবে।");
    }

    const tracker = getTracker();
    const botOnly = String(commandName || "").toLowerCase() === "sball";
    const mode = botOnly ? "bot" : "all";
    const targets = tracker.get(jid, mode);

    if (!targets.length) {
      return reply(botOnly
        ? "ℹ️ এই Group-এ বটের ট্র্যাক করা সাম্প্রতিক কোনো মেসেজ নেই।"
        : "ℹ️ এই Group-এ ট্র্যাক করা সাম্প্রতিক কোনো মেসেজ নেই।");
    }

    let deleted = 0;
    let failed = 0;

    for (let i = 0; i < targets.length; i += 5) {
      const batch = targets.slice(i, i + 5);
      const results = await Promise.all(batch.map(async item => {
        try {
          await sock.sendMessage(jid, { delete: item.key });
          tracker.remove(jid, item.message_id);
          return true;
        } catch (error) {
          console.error("[SALL DELETE ERROR]", jid, item.message_id, error?.message || error);
          return false;
        }
      }));

      for (const success of results) {
        if (success) deleted++;
        else failed++;
      }
    }

    const label = botOnly
      ? "শুধু বটের মেসেজ"
      : "বট ও মেম্বারদের ট্র্যাক করা মেসেজ";

    return sock.sendMessage(jid, {
      text: [
        "🧹 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 𝐂𝐋𝐄𝐀𝐍𝐔𝐏 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄",
        "━━━━━━━━━━━━━━━━",
        "📌 Mode: " + label,
        "✅ Deleted: " + deleted,
        "⚠️ Failed: " + failed,
        "━━━━━━━━━━━━━━━━"
      ].join("\n")
    }, { quoted: message });
  }
};
