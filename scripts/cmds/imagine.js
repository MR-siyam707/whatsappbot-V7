// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { AUTHOR } from "../../config.js";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export default {
  config: {
    name: "imagine",
    aliases: ["draw", "paint", "aiimg"],
    version: "3.0.1-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "AI দিয়ে ছবি তৈরি",
    longDescription: "Text prompt থেকে AI generated image তৈরি করে।",
    category: "art",
    guide: ",imagine <text prompt>"
  },

  onStart: async function ({ sock, message, jid, args = [], reply }) {
    const prompt = args.join(" ").trim();
    if (!prompt) {
      return reply(
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n📖 𝐈𝐌𝐀𝐆𝐈𝐍𝐄 𝐆𝐔𝐈𝐃𝐄\n» ,imagine <Prompt>\n» যেমন: ,imagine a cute cat playing with a glowing ball in a futuristic neon city\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
      );
    }

    if (prompt.length > 1000) {
      return reply("⚠️ Prompt সর্বোচ্চ ১০০০ অক্ষরের মধ্যে দিন।");
    }

    const workPath = path.join(os.tmpdir(), "wa-imagine-" + randomUUID() + ".jpg");
    let statusMessage;

    try {
      statusMessage = await sock.sendMessage(
        jid,
        { text: "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🎨 AI Image Generating...\n» আপনার prompt অনুযায়ী ছবি তৈরি হচ্ছে।\n» 🤧 অনুগ্রহ করে অপেক্ষা করুন!\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧" },
        { quoted: message }
      );

      const seed = Math.floor(Math.random() * 1000000);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&seed=${seed}&nologo=true`;
      const response = await axios.get(imageUrl, {
        responseType: "arraybuffer",
        timeout: 120000,
        maxContentLength: MAX_IMAGE_BYTES,
        maxBodyLength: MAX_IMAGE_BYTES,
        headers: { "User-Agent": "Mozilla/5.0 WhatsAppBot/1.0" }
      });

      const buffer = Buffer.from(response.data);
      const contentType = String(response.headers["content-type"] || "");
      if (!buffer.length || buffer.length > MAX_IMAGE_BYTES ||
          !contentType.toLowerCase().startsWith("image/")) {
        throw new Error("AI সার্ভার থেকে বৈধ ছবি পাওয়া যায়নি।");
      }

      await fs.writeFile(workPath, buffer);

      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
        statusMessage = null;
      }

      const caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ 𝐀𝐈 𝐈𝐌𝐀𝐆𝐄 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐄𝐃!
» 📝 𝗣𝗿𝗼𝗺𝗽𝘁:
${prompt}
───────────────
» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return await sock.sendMessage(
        jid,
        { image: await fs.readFile(workPath), mimetype: "image/jpeg", caption },
        { quoted: message }
      );
    } catch (error) {
      console.error("[IMAGINE COMMAND ERROR]", error?.response?.data || error);
      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
      }
      return reply(
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ AI দিয়ে ছবি তৈরি করা যায়নি।\n» ⚠️ " +
        String(error?.message || "সিস্টেম সমস্যা").slice(0, 180) +
        "\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
      );
    } finally {
      await fs.remove(workPath).catch(() => {});
    }
  }
};
