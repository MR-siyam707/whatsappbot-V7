// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// Telegram Anime2 command adapted for Baileys WhatsApp.

import axios from "axios";
import { AUTHOR } from "../../config.js";

const CREDIT = "𝐒𝐈𝐘𝐀𝐌";
const LINKS = [
  "https://i.imgur.com/R3ptum9.mp4",
  "https://i.imgur.com/tUed2nt.mp4",
  "https://i.imgur.com/sqHWn6v.mp4",
  "https://i.imgur.com/CU2KBTj.mp4",
  "https://i.imgur.com/en18l6Z.mp4",
  "https://i.imgur.com/FrRANZq.mp4",
  "https://i.imgur.com/GmVN0IA.mp4",
  "https://i.imgur.com/OVjxg39.mp4",
  "https://i.imgur.com/2ZxQMZT.mp4",
  "https://i.imgur.com/35i7fZn.mp4",
  "https://i.imgur.com/h4YJi4u.mp4",
  "https://i.imgur.com/hECxsV2.mp4",
  "https://i.imgur.com/wPNLVdB.mp4",
  "https://i.imgur.com/MLnjK9Z.mp4",
  "https://i.imgur.com/2jlAzWF.mp4",
  "https://i.imgur.com/scTn8LO.mp4",
  "https://i.imgur.com/oZlfcRM.mp4",
  "https://i.imgur.com/yAF2Vv8.mp4"
];
const MOODS = ["Anime Mode 🎌", "Otaku Vibes 🔥", "Senpai Energy 🌸", "Epic Fight ⚔️", "Kawaii Mood 💖"];
const MAX_SIZE = 50 * 1024 * 1024;
const MAX_TRIES = 6;
const EXPECTED_AUTHOR = "𝐑𝐉 𝐬𝐢𝐲𝐚𝐦";

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildCaption(index) {
  return [
    "╭━━━━━━━━━━━━━━━━━━╮",
    "    🎌  𝐀𝐍𝐈𝐌𝐄  𝐕𝐈𝐃𝐄𝐎  🎌",
    "╰━━━━━━━━━━━━━━━━━━╯",
    "",
    `🎬 ভিডিও : ${index}/${LINKS.length}`,
    `⚡ মুড : ${pick(MOODS)}`,
    "",
    "┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈",
    `👑 𝐎𝐖𝐍𝐄𝐑 : ${CREDIT}`,
    "",
    "⏭️ পরের ভিডিও পেতে এই ভিডিওতে Reply দিয়ে লিখুন: next"
  ].join("\n");
}

async function downloadVideo(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxRedirects: 5,
    maxContentLength: MAX_SIZE,
    headers: {
      "User-Agent": "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36",
      "Referer": "https://imgur.com/",
      "Accept": "video/mp4,video/*;q=0.9,*/*;q=0.8"
    }
  });
  const type = String(response.headers["content-type"] || "").toLowerCase();
  const buffer = Buffer.from(response.data);
  if (!type.includes("video") || !buffer.length || buffer.length > MAX_SIZE) {
    throw new Error("লিংক থেকে বৈধ ভিডিও পাওয়া যায়নি বা ফাইলটি বড়।");
  }
  return buffer;
}

async function sendRandom({ sock, jid, reply, previousIndex = -1 }) {
  const pool = shuffle(LINKS.map((url, index) => ({ url, index })))
    .filter(item => item.index !== previousIndex)
    .slice(0, MAX_TRIES);
  let lastError;
  for (const item of pool) {
    try {
      const video = await downloadVideo(item.url);
      return await sock.sendMessage(jid, {
        video,
        mimetype: "video/mp4",
        caption: buildCaption(item.index + 1)
      });
    } catch (error) {
      lastError = error;
      console.error("[anime2] video source failed:", error.message);
    }
  }
  await reply(`❌ Anime ভিডিও পাঠানো যায়নি। আবার চেষ্টা করুন।\n👑 𝐎𝐖𝐍𝐄𝐑 : ${CREDIT}`);
  if (lastError) console.error("[anime2] all sources failed:", lastError.message);
}

export default {
  config: {
    name: "anime2",
    aliases: ["animevideo2", "otaku"],
    version: "1.3.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Anime video",
    longDescription: "Sends a random anime video from the supplied Imgur links.",
    category: "media",
    usage: ".anime2"
  },

  onStart: async function ({ sock, jid, reply }) {
    if (AUTHOR !== EXPECTED_AUTHOR) {
      return reply("❌ AUTHOR LOCKED FILE - Modification Detected!");
    }
    await reply("⏳ Anime ভিডিও লোড হচ্ছে...");
    return sendRandom({ sock, jid, reply });
  },

  onReply: async function ({ sock, jid, reply, body, Reply }) {
    if (!/^next$/i.test(String(body || "").trim())) {
      return reply("⏭️ পরের Anime ভিডিও পেতে শুধু *next* লিখুন।");
    }
    const previousIndex = Number(Reply?.metadata?.videoIndex ?? -1);
    return sendRandom({ sock, jid, reply, previousIndex });
  }
};
