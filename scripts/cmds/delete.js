// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { AUTHOR } from "../../config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCKED_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

export default {
  config: {
    name: "delete",
    aliases: ["del"],
    author: AUTHOR,
    role: 2,
    category: "system",
    description: "Delete a command file"
  },

  onStart: async function ({ args, reply }) {
    if (moduleAuthorMismatch()) {
      const lockMsg =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⛔ 𝗙𝗜𝗟𝗘 𝗟𝗢𝗖𝗞𝗘𝗗
» ❌ সিয়াম ভাই এর নাম
» 🤦 পরিবর্তন করা হয়েছে!
» ⚠️ এই কমান্ডটি নষ্ট করা হলো।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return reply(lockMsg);
    }

    const fileName = String(args[0] || "").trim();

    if (!fileName) {
      const usageMsg =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ ডিলিট করার জন্য একটি
» ✍️ 𝗙𝗶𝗹𝗲 𝗡𝗮𝗺𝗲 দিন।
───────────────
» 😀 ব্যবহার পদ্ধতি:
» 🙄 delete command.js
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return reply(usageMsg);
    }

    // Only allow deleting files directly inside scripts/cmds.
    // Directory traversal and absolute paths are rejected.
    if (
      fileName !== path.basename(fileName) ||
      fileName.includes("/") ||
      fileName.includes("\\") ||
      !fileName.toLowerCase().endsWith(".js")
    ) {
      return reply("❌ শুধু scripts/cmds ফোল্ডারের একটি .js ফাইলের নাম দিতে পারবে।");
    }

    const filePath = path.resolve(__dirname, fileName);
    if (path.dirname(filePath) !== __dirname) {
      return reply("❌ এই ফাইল পাথটি অনুমোদিত নয়।");
    }

    try {
      await fs.unlink(filePath);
      const successMsg =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ ( ${fileName} )
» 🎉 ফাইলটি সফলভাবে
» 😊 ডিলিট করা হয়েছে!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return reply(successMsg);
    } catch (error) {
      console.error("[DELETE] Could not delete command file:", error);
      const errorMsg =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❎ ( ${fileName} )
» ❌ ফাইলটি ডিলিট
» 🤦 করতে ব্যর্থ হয়েছে!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return reply(errorMsg);
    }
  }
};

function moduleAuthorMismatch() {
  return !LOCKED_AUTHOR || LOCKED_AUTHOR !== "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
}
