// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

function unwrapMessage(message) {
  let current = message?.message || message;
  for (let i = 0; i < 8 && current; i++) {
    const next = current.ephemeralMessage?.message || current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message || current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getContextInfo(message) {
  const content = unwrapMessage(message);
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage", "audioMessage", "stickerMessage"]) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

async function resolveJid(sock, jid) {
  if (!jid) return "";
  if (!String(jid).endsWith("@lid")) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID?.(jid) || jid;
  } catch { return jid; }
}

async function getAvatar(sock, jid) {
  const url = await sock.profilePictureUrl(jid, "image");
  if (!url) throw new Error("এই WhatsApp ব্যবহারকারীর প্রোফাইল ছবি পাওয়া যায়নি।");
  const response = await axios.get(url, {
    responseType: "arraybuffer", timeout: 15000, maxContentLength: 8 * 1024 * 1024
  });
  const buffer = Buffer.from(response.data);
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new Error("প্রোফাইল ছবি পাওয়া যায়নি।");
  return loadImage(buffer);
}

function drawCentered(ctx, text, x, y, maxWidth) {
  let value = String(text || "");
  while (value.length > 3 && ctx.measureText(value).width > maxWidth) {
    value = value.slice(0, -2) + "…";
  }
  ctx.fillText(value, x, y);
}

async function createPoster(sock, jid, name, crime, bounty) {
  await registerCanvasFonts();
  const avatar = await getAvatar(sock, jid);
  const width = 800, height = 1000;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0a0a0f";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(255, 0, 85, 0.15)";
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 20) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }

  ctx.shadowColor = "#ff0055"; ctx.shadowBlur = 25;
  ctx.strokeStyle = "#ff0055"; ctx.lineWidth = 8;
  ctx.strokeRect(25, 25, width - 50, height - 50);
  ctx.shadowBlur = 0; ctx.strokeStyle = "#ffe600"; ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, width - 76, height - 76);

  ctx.textAlign = "center";
  ctx.shadowColor = "#ff0055"; ctx.shadowBlur = 18;
  ctx.fillStyle = "#ff0055"; ctx.font = getCanvasFont(88, "bold");
  ctx.fillText("WANTED", 400, 130);
  ctx.shadowBlur = 0; ctx.fillStyle = "#ffe600";
  ctx.font = getCanvasFont(21, "bold");
  ctx.fillText("JUST FOR FUN • FRIENDLY FUN ALERT", 400, 170);

  ctx.strokeStyle = "#ff0055"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(70, 195); ctx.lineTo(730, 195); ctx.stroke();
  ctx.fillStyle = "#151520"; ctx.fillRect(220, 220, 360, 360);
  ctx.strokeStyle = "#00f0ff"; ctx.lineWidth = 5; ctx.strokeRect(220, 220, 360, 360);

  const scale = Math.max(340 / avatar.width, 340 / avatar.height);
  const dw = avatar.width * scale, dh = avatar.height * scale;
  ctx.save(); ctx.beginPath(); ctx.rect(230, 230, 340, 340); ctx.clip();
  ctx.drawImage(avatar, 400 - dw / 2, 400 - dh / 2, dw, dh); ctx.restore();

  ctx.save(); ctx.translate(400, 400); ctx.rotate(-0.18);
  ctx.fillStyle = "rgba(255, 0, 0, 0.82)"; ctx.fillRect(-160, -34, 320, 68);
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.strokeRect(-160, -34, 320, 68);
  ctx.fillStyle = "#fff"; ctx.font = getCanvasFont(38, "bold"); ctx.fillText("FUN ALERT", 0, 13);
  ctx.restore();

  ctx.shadowColor = "#fff"; ctx.shadowBlur = 8; ctx.fillStyle = "#fff";
  ctx.font = getCanvasFont(34, "bold"); drawCentered(ctx, name, 400, 635, 660);
  ctx.shadowBlur = 0; ctx.fillStyle = "#ff0055"; ctx.font = getCanvasFont(24, "bold");
  ctx.fillText("FRIENDLY CHARGE / মজার অভিযোগ", 400, 690);
  ctx.fillStyle = "#00f0ff"; ctx.font = getCanvasFont(22);
  drawCentered(ctx, crime, 400, 735, 660);

  ctx.fillStyle = "#121520"; ctx.fillRect(80, 775, 640, 110);
  ctx.strokeStyle = "#ffe600"; ctx.lineWidth = 3; ctx.strokeRect(80, 775, 640, 110);
  ctx.fillStyle = "#ffe600"; ctx.font = getCanvasFont(23, "bold");
  ctx.fillText("✨ FUN REWARD ✨", 400, 815);
  ctx.fillStyle = "#fff"; ctx.font = getCanvasFont(43, "bold"); ctx.fillText(bounty, 400, 860);
  ctx.fillStyle = "#ff0055"; ctx.font = getCanvasFont(18, "bold");
  ctx.fillText("OWNER: SIYAM-HASAN | NIJHUM CHATBOT", 400, 940);
  return canvas.toBuffer("image/png");
}

const crimes = [
  "রাত ২টায় বিরিয়ানির ছবি দিয়ে বন্ধুদের লোভ দেখানো!",
  "মেসেজ দেখে পরে রিপ্লাই দেওয়ার কথা ভুলে যাওয়া!",
  "গ্রুপে একের পর এক স্টিকার পাঠানো!",
  "পরীক্ষার আগে ‘কিছুই পড়িনি’ বলে সবাইকে ভয় দেখানো!",
  "চায়ের কাপ হাতে নিয়ে আড্ডা শেষ না করা!"
];

export default {
  config: {
    name: "chemical",
    aliases: ["bounty", "কেমিনাল", "ধরো"],
    version: "3.1-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "মজার Wanted পোস্টার তৈরি করে",
    longDescription: "WhatsApp প্রোফাইল ছবি দিয়ে কাল্পনিক মজার Wanted পোস্টার বানায়।",
    category: "fun",
    guide: ",chemical অথবা কারও মেসেজে Reply দিয়ে ,chemical"
  },

  onStart: async function ({ sock, message, jid, senderJid, senderAltJid, pushName, mentionedJid = [], reply }) {
    const context = getContextInfo(message);
    const quotedJid = context?.participantAlt || context?.participant;
    const mentioned = Array.isArray(mentionedJid)
      ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
      : "";
    const targetJid = await resolveJid(sock, quotedJid || mentioned || senderAltJid || senderJid);
    if (!targetJid) return reply("❌ যার পোস্টার বানাবেন তাকে Reply বা Mention করুন।");

    const contactNames = globalThis.whatsappContactNames;
    const name = quotedJid || mentioned
      ? (contactNames instanceof Map ? contactNames.get(String(targetJid).toLowerCase()) : "") || String(targetJid).split("@")[0]
      : pushName || "WhatsApp User";
    const crime = crimes[Math.floor(Math.random() * crimes.length)];
    const bounty = ((Math.floor(Math.random() * 45) + 5) * 1000000).toLocaleString("en-US") + " fun points";

    try {
      const image = await createPoster(sock, targetJid, name, crime, bounty);
      const caption = `» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
───────────────
🚨 𝗙𝗨𝗡 𝗔𝗟𝗘𝗥𝗧 🚨
───────────────
👤 নাম: ${name}
📌 মজার অভিযোগ: ${crime}
✨ রিওয়ার্ড: ${bounty}

⚠️ এটি সম্পূর্ণ কাল্পনিক মজার পোস্টার।
───────────────
» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return await sock.sendMessage(jid, { image, mimetype: "image/png", caption }, { quoted: message });
    } catch (error) {
      console.error("[chemical] Poster generation failed:", error);
      return reply("❌ পোস্টার তৈরি করা যায়নি। প্রোফাইল ছবি না থাকলে বা WhatsApp থেকে ছবি পাওয়া না গেলে আবার চেষ্টা করুন।");
    }
  }
};
