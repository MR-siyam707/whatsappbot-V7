// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AUTHOR } from "../../config.js";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CONFIG_PATH = path.join(ROOT_DIR, "config.js");

export default {
  config: {
    name: "loadconfig",
    aliases: ["loadcf"],
    version: "1.4-wa",
    author: AUTHOR,
    role: 2,
    countDown: 5,
    shortDescription: "কনফিগারেশন ফাইল পরীক্ষা",
    longDescription: "WhatsApp বটের config.js ফাইল পরীক্ষা করে।",
    category: "owner",
    guide: ",loadconfig অথবা ,loadcf"
  },

  onStart: async function ({ sock, jid, message, reply }) {
    try {
      const exists = await fs.pathExists(CONFIG_PATH);
      if (!exists) {
        return reply("❌ config.js ফাইলটি পাওয়া যায়নি।");
      }

      const stats = await fs.stat(CONFIG_PATH);
      if (!stats.isFile() || stats.size === 0) {
        return reply("❌ config.js ফাইলটি খালি বা সঠিক ফাইল নয়।");
      }

      // The bot loads config.js as an ES module and exports frozen settings.
      // Re-importing it here cannot replace the already-imported live bindings
      // held by the running command system; a restart is required to apply edits.
      return await sock.sendMessage(
        jid,
        {
          text: "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚙️ config.js ফাইল পাওয়া গেছে।\n» ✅ ফাইল পরীক্ষা সফল হয়েছে।\n\n» ℹ️ এই WhatsApp বটের কনফিগারেশন ES Module-এর frozen settings হিসেবে লোড হয়।\n» 🔄 পরিবর্তিত কনফিগারেশন কার্যকর করতে বট Restart করতে হবে; শুধু এই কমান্ড দিয়ে চলমান মডিউলগুলোর সেটিংস নিরাপদে Reload করা সম্ভব নয়।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[LOADCONFIG] Check failed:", error);
      return reply("❌ কনফিগারেশন ফাইল পরীক্ষা করা যায়নি। Console log পরীক্ষা করুন।");
    }
  }
};
