// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { AUTHOR } from "../../config.js";

const CACHE_DIR = path.join(os.tmpdir(), "rj-whatsapp-captain");
const MAX_VIDEO_SIZE = 49 * 1024 * 1024;

const captions = [
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

🐰🍒শী্ঁত্ঁ শী্ঁত্ঁ ভা্ঁব্ঁ কি্ঁসে্ঁর্ঁ জা্ঁনি্ঁ এ্ঁক্ঁটা্ঁ অ্ঁভা্ঁব্ঁ_🙊🙈

✢━━━━━━━━━━━━━━━✢
𝐂𝐫𝐞𝐚𝐭𝐨𝐫 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

--ღღ🦋🖤✨-
--𝐋𝐨𝐯𝐞 i's Beautiful __☺️🦋
-ভালোবাসা সুন্দর ___,🖤🦋
- যদি প্রিয় মানুষটি সঠিক হয়....!☺️🖤🙂

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

❥◎⃝! শূন্যতায় ভাসি🙃
❥কখনো হাসি -😁💚_আবার কাঁদি!-😅
❥বেলা শেষে 🌌শূন্যতায় জড়িয়ে ও পূর্ণতা খুঁজি😊❤

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 (✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

___💚__পৃথিবীটা আজ...
মিথ্যে মায়াতে ভরা...!💚🌺
তাই তো পৃথীবির মানুষ আজ অভিনয়ের সেরা...👎🥀

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

💜🔐 ___ সবাই তো খুশি চায়, আর আমি প্রতিটা খুশিতে তোমাকে চাই ⚜️😊🖤

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

>🐰✨ চোখের দেখায় নয়, মনের দেখায় ভালবাসি!!😇✨
কাছে থাকো কিংবা দূরে, তোমাকে ভেবেই হাসি!!🖤🐰

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

:༅༎💙🦋 মানুষ হচ্ছে বৃষ্টির মতো, অনেক মানুষ আসবে অনেক মানুষ যাবে।
সঠিক মানুষটা ঠিকই ছায়া হয়ে পাশে থাকবে। 💚🌻

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

🐰🦋 আমার প্রিয় মানুষটার প্রতি আসক্ত >!💖🔐
পারফেক্ট কাউকে পাবার থেকে কাউকে পারফেক্ট বানিয়ে নিতে পারাটা বড় অর্জন। 🌼💜

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

°🐹💙 Trust me 🔐💚
আপনাকে পাওয়ার দাবি আমি মৃত্যুর পরও ছাড়বো না,,🔐💚

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
`=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
--❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

Right people are always angry because they can't stand you with others.
সঠিক মানুষ সব সময়ই রাগি হয়, কারণ তারা অন্যের সাথে তোমাকে সহ্য করতে পারবে নাহ্!😌🫶🖤

✢━━━━━━━━━━━━━━━✢
𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`
];

const links = [
  "https://drive.google.com/uc?id=1Z-6qll7ACq8Ka1pKpnC3guGcXU0gNvoL",
  "https://drive.google.com/uc?id=1YHm_oC7xItLokbt_MCWu-VdMGavvx-G4",
  "https://drive.google.com/uc?id=1YvDanPpMZKK4s547h9Bsf0uL719AvVEG",
  "https://drive.google.com/uc?id=1YemK-RQH3gUX_I9ThgNJLC89yPF-VtEY",
  "https://drive.google.com/uc?id=1YN25UGQQCpZvN29Y5a84ZCYlL-rc_JL_",
  "https://drive.google.com/uc?id=1YXbox7CyKc6Gu-56WAtAPlxSTs51Yo9n",
  "https://drive.google.com/uc?id=1YNVe1cEM0JM3lj7sU49tuJn4-8ASYVd8",
  "https://drive.google.com/uc?id=1ZDjeuPfIyUkovgmJCRsE7vE67aOe0Sp2",
  "https://drive.google.com/uc?id=1YcJciCtidcUxRGihUyx2uDgDg3cBYUE5",
  "https://drive.google.com/uc?id=1ZIE6xPwXg6_oxG0K7xCWKS04MNyag3QL",
  "https://drive.google.com/uc?id=1ZF9cOD_fj26rpWDf6WOjUQNz8QuRJhkv",
  "https://drive.google.com/uc?id=1ZAXQwA5BsnN555FrWii2bb-kdLaoMxLP",
  "https://drive.google.com/uc?id=1YvWRk-wQ_I8kuJzOuw2Mx7Q-Rrgbw6CT",
  "https://drive.google.com/uc?id=1Z8vKgEBUkKbwgMPvv_6K_lvVsrBca_X8",
  "https://drive.google.com/uc?id=1ZG-BJq7pP4oh93U6tHIKuYvZ8XiidlCV"
];

function randomIndex(exclude = -1) {
  if (links.length < 2) return 0;
  let index;
  do { index = Math.floor(Math.random() * links.length); } while (index === exclude);
  return index;
}

function makeCaption() {
  return `「 ${captions[Math.floor(Math.random() * captions.length)]} 」`;
}

async function downloadVideo(index) {
  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, `captain_${Date.now()}_${process.pid}_${Math.random().toString(36).slice(2)}.mp4`);
  try {
    const response = await axios.get(links[index], {
      responseType: "stream", timeout: 60000,
      maxContentLength: MAX_VIDEO_SIZE, maxBodyLength: MAX_VIDEO_SIZE, maxRedirects: 5
    });
    const contentType = String(response.headers["content-type"] || "").toLowerCase();
    if (contentType.includes("text/html")) {
      response.data.destroy();
      throw new Error("Google Drive ভিডিওর বদলে HTML পেজ পাঠিয়েছে; লিংক public/direct কিনা যাচাই করুন।");
    }
    await pipeline(response.data, fs.createWriteStream(filePath));
    const stat = await fs.stat(filePath);
    if (!stat.size || stat.size > MAX_VIDEO_SIZE) throw new Error("ভিডিওটি খালি অথবা ৪৯ MB সীমার বেশি।");
    return filePath;
  } catch (error) {
    await fs.remove(filePath).catch(() => {});
    throw error;
  }
}

async function sendRandomVideo(sock, jid, quotedMessage) {
  const index = randomIndex();
  let filePath;
  try {
    filePath = await downloadVideo(index);
    const video = await fs.readFile(filePath);
    return await sock.sendMessage(jid, {
      video,
      mimetype: "video/mp4",
      caption: makeCaption(),
      ...(quotedMessage ? {} : {})
    }, quotedMessage ? { quoted: quotedMessage } : {});
  } finally {
    if (filePath) await fs.remove(filePath).catch(() => {});
  }
}

export default {
  config: {
    name: "captain",
    aliases: ["cap"],
    version: "2.0.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "র‍্যান্ডম ভিডিও ও ক্যাপশন পাঠায়",
    longDescription: "Google Drive থেকে র‍্যান্ডম ভিডিও এনে WhatsApp-এ পাঠায়।",
    category: "media",
    guide: ",captain অথবা ভিডিওতে Reply দিয়ে ,captain next"
  },

  onStart: async function ({ sock, jid, message, args = [], reply }) {
    try {
      return await sendRandomVideo(sock, jid, message);
    } catch (error) {
      console.error("[captain] Video send error:", error);
      return reply(`❌ ভিডিও আনতে বা পাঠাতে সমস্যা হয়েছে: ${String(error.message || error).slice(0, 220)}`);
    }
  },

  onReply: async function ({ sock, jid, message, body, reply }) {
    if (!/^(?:next|পরেরটা|আরেকটা)$/i.test(String(body || "").trim())) return;
    try {
      return await sendRandomVideo(sock, jid, message);
    } catch (error) {
      console.error("[captain] Next video error:", error);
      return reply(`❌ নতুন ভিডিও পাঠানো যায়নি: ${String(error.message || error).slice(0, 220)}`);
    }
  }
};
