// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { pipeline } from "node:stream/promises";
import { CONFIG, AUTHOR, getConfiguredRole, normalizeWhatsAppId } from "../../config.js";

const VIDEO_LIST = [
  "https://files.catbox.moe/06qwxz.mp4",
  "https://files.catbox.moe/ltdeun.mp4",
  "https://files.catbox.moe/9k1ku9.mp4",
  "https://files.catbox.moe/qeojk3.mp4",
  "https://files.catbox.moe/gmnzfc.mp4"
];

const CACHE_DIR = path.join(os.tmpdir(), "rj-siyam-mantion2");
const USER_COOLDOWN = 3 * 60 * 1000;
const MAX_VIDEO_BYTES = 24 * 1024 * 1024;
const lastReplyUser = new Map();
const videoCache = new Map();

const OWNER_IDS = new Set([
  ...(CONFIG.OWNER_IDS || []),
  ...(CONFIG.BOSS_IDS || []),
  ...(CONFIG.BOT_ADMIN_IDS || [])
].map(value => normalizeWhatsAppId(value)).filter(Boolean));

const TRIGGERS = [
  "@⁨01789-138157⁩",
  "@⁨𝐓𝐎𝐏√গালিগালাজ ✓𝐒𝐈𝐘হ্ঁহ্ঁ⁩",
  "siyam",
  "সিয়া ম",
  "সিয়াম ভাই",
  "boss siyam",
  "হৃদয়",
  "হৃদয় ভাই",
  "সিয়াম",
  "রিদয় ভাই",
  "বট ওনার কে"
].map(value => value.toLowerCase().trim());

const captions = [
  "মেনশন দিলেই বস সিয়ামের খবর নিতে চলে আসি! 👑✨",
  "আমার বস সিয়াম এখন ব্যস্ত আছেন, মেসেজ দিয়ে রাখুন। 🫡",
  "👉 বস সিয়াম এখন ব্যস্ত। ইনবক্সে মেসেজ দিয়ে রাখুন, সময় হলে উত্তর দেবেন। 🔰",
  "বস সিয়ামকে ডাকছেন? আপনার বার্তা পৌঁছে দেওয়া হলো! 📩",
  "বস সিয়ামকে মেনশন করার আগে একটা সালাম দিয়ে যান! 😄",
  "সিয়াম বস এখন ব্যস্ত, কী দরকার আমাকে বলতে পারেন! 😼",
  "বস সিয়ামকে এত মেনশন না দিয়ে সুন্দর করে মেসেজ দিন। 😊",
  "বস সিয়ামের সঙ্গে কথা বলতে চাইলে ইনবক্সে যোগাযোগ করুন। 💬",
  "বস সিয়ামকে মেনশন করেছেন—নোটিফিকেশন পাঠিয়ে দিলাম! 🔔",
  "একটু ধৈর্য ধরুন, বস সিয়াম ফ্রি হলে উত্তর দেবেন। 🌿",
  "বস সিয়ামের পক্ষ থেকে রইল শুভেচ্ছা! 🍫"
];

function isOwnerSender(context) {
  return context.isOwner ||
    getConfiguredRole(context.senderJid, context.senderUid, context.senderAltJid) >= 2;
}

function isOwnerMentioned({ body = "", mentionedJid = [] }) {
  const text = String(body).toLowerCase().trim();
  const mentionedOwner = (Array.isArray(mentionedJid) ? mentionedJid : []).some(id => {
    const normalized = normalizeWhatsAppId(id);
    return OWNER_IDS.has(normalized);
  });
  if (mentionedOwner) return true;

  const exactTrigger = TRIGGERS.includes(text);
  const ownerNumber = (CONFIG.OWNER_NUMBERS || []).some(value => {
    const digits = String(value).replace(/\D/g, "");
    return digits.length >= 7 && text.replace(/\D/g, "").includes(digits);
  });
  return exactTrigger || ownerNumber;
}

async function downloadVideo(url) {
  const existing = videoCache.get(url);
  if (existing && await fs.pathExists(existing)) return await fs.readFile(existing);

  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, randomUUID() + ".mp4");
  const response = await axios.get(url, {
    responseType: "stream",
    timeout: 30000,
    maxRedirects: 3,
    maxContentLength: MAX_VIDEO_BYTES
  });
  const length = Number(response.headers["content-length"] || 0);
  if (length > MAX_VIDEO_BYTES) {
    response.data.destroy();
    throw new Error("ভিডিওটি ২৪ MB-এর বেশি।");
  }
  let received = 0;
  response.data.on("data", chunk => {
    received += chunk.length;
    if (received > MAX_VIDEO_BYTES) {
      response.data.destroy(new Error("ভিডিওটি ২৪ MB-এর বেশি।"));
    }
  });
  try {
    await pipeline(response.data, fs.createWriteStream(filePath));
    const stats = await fs.stat(filePath);
    if (!stats.size) throw new Error("ভিডিও ফাইল খালি।");
    videoCache.set(url, filePath);
    return await fs.readFile(filePath);
  } catch (error) {
    await fs.remove(filePath).catch(() => {});
    throw error;
  }
}

export default {
  config: {
    name: "mantion2",
    aliases: ["mention2", "mantion"],
    version: "14.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 0,
    shortDescription: "Owner mention auto reply with video",
    longDescription: "ওনারকে মেনশন বা নির্দিষ্ট নামে ডাকলে স্বয়ংক্রিয় রিপ্লাই ও ভিডিও পাঠায়।",
    category: "system",
    guide: "ওনারকে মেনশন করলে স্বয়ংক্রিয় রিপ্লাই হবে।"
  },

  onStart: async function ({ sock, jid, message, reply }) {
    return sock.sendMessage(
      jid,
      { text: "✨ Mantion2 স্বয়ংক্রিয় রিপ্লাই চালু আছে।" },
      { quoted: message }
    );
  },

  onChat: async function (context) {
    try {
      const { sock, jid, message, senderJid, senderUid, senderAltJid } = context;
      if (!message?.key?.id || message.key.fromMe || !senderJid) return;
      if (isOwnerSender({ ...context, senderJid, senderUid, senderAltJid })) return;
      if (!isOwnerMentioned(context)) return;

      const senderID = normalizeWhatsAppId(senderJid) || senderJid;
      const now = Date.now();
      const lastReply = lastReplyUser.get(senderID) || 0;
      if (now - lastReply < USER_COOLDOWN) return;
      lastReplyUser.set(senderID, now);

      const rawCaption = captions[Math.floor(Math.random() * captions.length)];
      const caption = "\n❖═══•༻🌺༺•═══❖\n『 " + rawCaption + " 』\n❖═══•༻🌺༺•═══❖";
      const videoUrl = VIDEO_LIST[Math.floor(Math.random() * VIDEO_LIST.length)];

      try {
        const video = await downloadVideo(videoUrl);
        await sock.sendMessage(
          jid,
          { video, mimetype: "video/mp4", caption, fileName: "mantion2.mp4" },
          { quoted: message }
        );
      } catch (videoError) {
        console.warn("[MANTION2] Video send failed:", videoError?.message || videoError);
        await sock.sendMessage(jid, { text: caption }, { quoted: message });
      }
    } catch (error) {
      console.error("[MANTION2] Auto reply error:", error?.message || error);
    }
  }
};
