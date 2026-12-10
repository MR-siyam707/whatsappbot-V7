// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const DEFAULT_AVATAR_COLOR = ["#ff4d9d", "#7b61ff", "#00b8d9", "#ff8a4c"];

function unwrapMessage(message) {
  let current = message?.message || message;
  for (let i = 0; i < 8 && current; i++) {
    const next = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getContextInfo(message) {
  const content = unwrapMessage(message);
  for (const type of [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ]) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

function getTargetJid(message, mentionedJid = [], senderJid) {
  const context = getContextInfo(message);
  const quoted = context?.participantAlt || context?.participant;
  if (quoted) return quoted;
  const mention = Array.isArray(mentionedJid)
    ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
    : null;
  return mention || senderJid || "";
}

async function resolveTarget(sock, jid) {
  if (!jid?.endsWith("@lid")) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID?.(jid) || jid;
  } catch {
    return jid;
  }
}

async function getAvatar(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    if (!url) return null;
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 8 * 1024 * 1024
    });
    return Buffer.from(response.data);
  } catch {
    return null;
  }
}

function initials(name) {
  return Array.from(String(name || "U").trim()).slice(0, 2).join("").toUpperCase();
}

async function drawAvatar(ctx, sock, jid, name, x, y, color) {
  const radius = 95;
  let avatar = null;
  if (jid) {
    const buffer = await getAvatar(sock, jid);
    if (buffer) {
      try { avatar = await loadImage(buffer); } catch {}
    }
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatar) {
    const scale = Math.max((radius * 2) / avatar.width, (radius * 2) / avatar.height);
    const width = avatar.width * scale;
    const height = avatar.height * scale;
    ctx.drawImage(avatar, x - width / 2, y - height / 2, width, height);
  } else {
    ctx.fillStyle = color;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(name), x, y);
  }
  ctx.restore();

  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
  ctx.stroke();
}

async function createLoveCard({ sock, jid1, jid2, name1, name2, percentage }) {
  await registerCanvasFonts();
  const width = 900;
  const height = 520;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const background = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, 520);
  background.addColorStop(0, "#2d001e");
  background.addColorStop(0.6, "#0f000b");
  background.addColorStop(1, "#030005");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255,255,255,0.035)";
  ctx.strokeStyle = "rgba(255,0,128,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 40, width - 80, height - 80, 25);
  ctx.fill();
  ctx.stroke();

  await drawAvatar(ctx, sock, jid1, name1, 200, 240, DEFAULT_AVATAR_COLOR[0]);
  await drawAvatar(ctx, sock, jid2, name2, 700, 240, DEFAULT_AVATAR_COLOR[2]);

  ctx.fillStyle = "#12000e";
  ctx.strokeStyle = "#ff007f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(width / 2 - 80, 175, 160, 130, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(percentage + "%", width / 2, 235);

  ctx.fillStyle = "#ff007f";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("MATCH RATE", width / 2, 275);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("💞 CYBER LOVE COMPATIBILITY 💞", width / 2, 90);

  ctx.fillStyle = "#ffffff";
  ctx.font = getCanvasFont(22, "bold");
  ctx.fillText(String(name1).slice(0, 22), 200, 370);
  ctx.fillText(String(name2).slice(0, 22), 700, 370);

  return canvas.toBuffer("image/png");
}

export default {
  config: {
    name: "love2",
    aliases: ["match", "pair", "প্রেম"],
    version: "3.1-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "দুইজনের মজার লাভ ম্যাচ কার্ড",
    longDescription: "নিজের সঙ্গে Reply করা বা Mention করা ব্যক্তির লাভ ম্যাচ কার্ড তৈরি করে।",
    category: "fun",
    guide: ",love2 অথবা কারও মেসেজে Reply দিয়ে ,love2 অথবা ,love2 <নাম>"
  },

  onStart: async function ({ sock, message, jid, args = [], mentionedJid = [], senderJid, pushName, reply }) {
    try {
      const target = getTargetJid(message, mentionedJid, senderJid);
      const quotedContext = getContextInfo(message);
      const isReply = Boolean(quotedContext?.participant || quotedContext?.participantAlt);
      const hasMention = Array.isArray(mentionedJid) && mentionedJid.some(value => String(value).includes("@"));

      let targetJid = (isReply || hasMention) ? await resolveTarget(sock, target) : senderJid;
      let name1 = pushName || "User 1";
      let name2 = name1;

      if (isReply || hasMention) {
        const cache = globalThis.whatsappContactNames;
        name2 = cache instanceof Map
          ? (cache.get(String(targetJid).toLowerCase()) || String(targetJid).split("@")[0])
          : String(targetJid).split("@")[0];
      } else if (args.length) {
        name2 = args.join(" ").trim().slice(0, 50);
        targetJid = "";
      } else {
        name2 = "নিজেই নিজের ম্যাচ 😄";
      }

      if (!name2) name2 = "User 2";

      let percentage = Math.floor(Math.random() * 56) + 45;
      const totalBlocks = 10;
      const filledBlocks = Math.round((percentage / 100) * totalBlocks);
      const progressBar = "█".repeat(filledBlocks) + "░".repeat(totalBlocks - filledBlocks);
      const matchBadge = percentage >= 90
        ? "✨ DESTINED SOULMATES ✨"
        : percentage >= 75
          ? "💖 PERFECT MATCH 💖"
          : percentage >= 60
            ? "💕 SWEET MATCH 💕"
            : "🌸 NICE FRIENDSHIP 🌸";
      const comment = percentage >= 90
        ? "💞 সেরা জুটি! এদের আত্মায় আত্মায় মিলন।"
        : percentage >= 75
          ? "🥰 দারুণ মিল! একসঙ্গে বেশ মানাবে।"
          : percentage >= 60
            ? "💗 মিষ্টি একটা মিল রয়েছে!"
            : "😊 বন্ধুত্বটা সুন্দর থাকুক!";

      const image = await createLoveCard({
        sock,
        jid1: senderJid,
        jid2: targetJid,
        name1,
        name2,
        percentage
      });

      const caption = `» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
───────────────
💘 𝗖𝗬𝗕𝗘𝗥 𝗟𝗢𝗩𝗘 𝗠𝗔𝗧𝗖𝗛
───────────────
👤 ${name1}  ✕  👤 ${name2}

🔥 মিলের পরিমাণ: ${percentage}%
📊 [${progressBar}]
🏷️ স্ট্যাটাস: ${matchBadge}

» ${comment}
───────────────
» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return await sock.sendMessage(
        jid,
        { image, mimetype: "image/png", caption },
        { quoted: message }
      );
    } catch (error) {
      console.error("[LOVE2 COMMAND ERROR]", error);
      return reply("❌ লাভ ম্যাচ কার্ড তৈরি করতে সমস্যা হয়েছে।\nকারণ: " + String(error?.message || "অজানা সমস্যা").slice(0, 180));
    }
  }
};
