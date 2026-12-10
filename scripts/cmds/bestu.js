// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
// Bestu & Besti banner — WhatsApp adaptation

import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

const TEMPLATE_URL = "https://i.imgur.com/FQXrVsu.jpeg";
const REF_W = 1774;
const REF_H = 887;
const LEFT = { x: 407, y: 391, rx: 211, ry: 199, cut: 548 };
const RIGHT = { x: 1387, y: 399, rx: 224, ry: 199, cut: 545 };
const FOCUS_Y = 0.35;

const CAPTIONS = [
  "💖 বেস্টি মানে শুধু বন্ধু নয়, একটা ছোট্ট পৃথিবী 🌍❤️ যার সাথে সব সুখ-দুঃখ ভাগ করা যায়।",
  "🌸 জীবনে অনেক মানুষ আসবে যাবে, কিন্তু কিছু মানুষ স্মৃতিতে থেকে যায় 💫",
  "🦋 পাগলামি, ঝগড়া আর হাসাহাসি—সবকিছুর সঙ্গী তুমি 😍 বন্ধুত্বটা এমনই থাকুক।",
  "🌹 সম্পর্কের নাম বেস্টি, কিন্তু অনুভূতিটা পরিবারের মতো 🏡💖",
  "✨ হাজার বন্ধুর ভিড়ে একজনই থাকে মনের মতো 🫶 সে হলো আমার বেস্টি।",
  "💫 কখনো ঝগড়া, কখনো অভিমান, তবুও বন্ধুত্ব থাকবে অটুট 🤍",
  "🌙 যে আমার নীরবতাও বুঝে, সে-ই আমার আসল বেস্টি ❤️",
  "🌈 দূরত্ব যতই হোক, সত্যিকারের বেস্টি হৃদয়ের কাছেই থাকে 🫶"
];

function unwrapMessage(message) {
  let content = message?.message || message;
  for (let i = 0; i < 8 && content; i++) {
    const next = content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  return content;
}

function getReplyJid(message) {
  const content = unwrapMessage(message);
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage"]) {
    const info = content?.[type]?.contextInfo;
    const participant = info?.participantAlt || info?.participant;
    if (participant) return participant;
  }
  return null;
}

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\\d+(?=@)/, "").toLowerCase();
}

async function fetchImage(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 30000,
    maxContentLength: 12 * 1024 * 1024,
    headers: { "User-Agent": "Mozilla/5.0" }
  });
  return loadImage(Buffer.from(response.data));
}

async function getAvatar(sock, jid) {
  const url = await sock.profilePictureUrl(jid, "image");
  if (!url) throw new Error("Profile picture unavailable");
  return fetchImage(url);
}

function drawAvatar(ctx, image, frame, sx, sy) {
  const cx = frame.x * sx;
  const cy = frame.y * sy;
  const rx = frame.rx * sx;
  const ry = frame.ry * sy;
  const width = rx * 2;
  const height = ry * 2;
  const scale = Math.max(width / image.width, height / image.height);
  const dw = image.width * scale;
  const dh = image.height * scale;
  let dy = cy - ry - (dh - height) * FOCUS_Y;
  dy = Math.min(dy, cy - ry);
  dy = Math.max(dy, cy + ry - dh);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  if (frame.cut) {
    ctx.beginPath();
    ctx.rect(0, 0, ctx.canvas.width, frame.cut * sy);
    ctx.clip();
  }
  ctx.drawImage(image, cx - dw / 2, dy, dw, dh);
  ctx.restore();
}

export default {
  config: {
    name: "bestu",
    aliases: ["besti"],
    version: "1.0.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 40,
    shortDescription: "Bestu & Besti banner",
    longDescription: "দুইজনের WhatsApp প্রোফাইল ছবি দিয়ে Bestu-Besti ব্যানার তৈরি করে।",
    category: "fun",
    guide: "{pn} [@mention | reply]"
  },

  onStart: async ({ sock, jid, senderJid, mentionedJid = [], message, reply }) => {
    const targetJid = normalizeJid(
      getReplyJid(message) ||
      (Array.isArray(mentionedJid) ? mentionedJid.find(v => typeof v === "string" && v.includes("@")) : null)
    );
    if (!targetJid) {
      return reply("⚠️ একজনকে @মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিন।\nউদাহরণ: ,bestu @friend");
    }
    if (targetJid === normalizeJid(senderJid)) {
      return reply("⚠️ নিজের সঙ্গে Bestu-Besti ব্যানার বানাতে অন্য একজনকে মেনশন করুন।");
    }

    try {
      const [template, avatar1, avatar2] = await Promise.all([
        fetchImage(TEMPLATE_URL),
        getAvatar(sock, senderJid),
        getAvatar(sock, targetJid)
      ]);
      const width = template.width;
      const height = template.height;
      const sx = width / REF_W;
      const sy = height / REF_H;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(template, 0, 0, width, height);
      drawAvatar(ctx, avatar1, LEFT, sx, sy);
      drawAvatar(ctx, avatar2, RIGHT, sx, sy);

      const names = globalThis.whatsappContactNames instanceof Map
        ? globalThis.whatsappContactNames
        : new Map();
      const senderName = names.get(normalizeJid(senderJid)) || String(senderJid).split("@")[0];
      const targetName = names.get(targetJid) || String(targetJid).split("@")[0];
      const tag1 = "@" + senderName;
      const tag2 = "@" + targetName;
      const caption = CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)];
      const body = `╔════════════════════╗
🫶 𝐁𝐄𝐒𝐓𝐔  ×  𝐁𝐄𝐒𝐓𝐈 🎀
╚════════════════════╝

👤 ${tag1}
💞 ${tag2}

${caption}

━━━━━━━━━━━━━━━━━━━
🪪 Credit ➤ 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
━━━━━━━━━━━━━━━━━━━`;
      return await sock.sendMessage(jid, {
        image: canvas.toBuffer("image/png"),
        caption: body,
        mentions: [normalizeJid(senderJid), targetJid]
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[BESTU] WhatsApp error:", error?.message || error);
      return reply("❌ Bestu-Besti ব্যানার তৈরি করা যায়নি। প্রোফাইল ছবি বা টেমপ্লেট লোড হচ্ছে না—পরে আবার চেষ্টা করুন।");
    }
  }
};
