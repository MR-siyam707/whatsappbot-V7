// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const BACKGROUND_URL = "https://i.ibb.co/Ld1J2cx6/598832374d5c.png";
const BACKGROUND_CACHE = new Map();
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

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

async function resolveTarget(sock, jid) {
  if (!jid) return "";
  if (!String(jid).endsWith("@lid")) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID?.(jid) || jid;
  } catch {
    return jid;
  }
}

function getContactName(jid) {
  const names = globalThis.whatsappContactNames;
  if (names instanceof Map) {
    const value = names.get(String(jid || "").toLowerCase());
    if (value) return String(value);
  }
  return String(jid || "").split("@")[0] || "বন্ধু";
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
    const buffer = Buffer.from(response.data);
    if (!buffer.length || buffer.length > 8 * 1024 * 1024) return null;
    return await loadImage(buffer);
  } catch {
    return null;
  }
}

async function getBackground() {
  if (BACKGROUND_CACHE.has("image")) return BACKGROUND_CACHE.get("image");
  try {
    const response = await axios.get(BACKGROUND_URL, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: MAX_IMAGE_BYTES
    });
    const buffer = Buffer.from(response.data);
    if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) return null;
    const image = await loadImage(buffer);
    BACKGROUND_CACHE.set("image", image);
    return image;
  } catch (error) {
    console.warn("[GAY2] Background unavailable:", error?.message || error);
    return null;
  }
}

function drawAvatar(ctx, avatar, name, x, y, size) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatar) {
    const scale = Math.max(size / avatar.width, size / avatar.height);
    const width = avatar.width * scale;
    const height = avatar.height * scale;
    ctx.drawImage(avatar, x + (size - width) / 2, y + (size - height) / 2, width, height);
  } else {
    ctx.fillStyle = "#d8b4e2";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.font = getCanvasFont(Math.max(22, size * 0.55), "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initial = Array.from(String(name || "?").trim())[0] || "?";
    ctx.fillText(initial.toUpperCase(), x + size / 2, y + size / 2);
  }
  ctx.restore();
}

async function makeImage(sock, senderJid, senderName, targetJid, targetName) {
  await registerCanvasFonts();
  const background = await getBackground();
  const width = background?.width || 512;
  const height = background?.height || 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  if (background) {
    ctx.drawImage(background, 0, 0, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#f7d6e0");
    gradient.addColorStop(1, "#d8f3dc");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#333333";
    ctx.font = getCanvasFont(34, "bold");
    ctx.textAlign = "center";
    ctx.fillText("FUN EDIT", width / 2, height - 30);
  }

  const [senderAvatar, targetAvatar] = await Promise.all([
    getAvatar(sock, senderJid),
    getAvatar(sock, targetJid)
  ]);
  const scale = Math.min(width / 512, height / 512);
  drawAvatar(ctx, senderAvatar, senderName, 400 * scale, 170 * scale, 60 * scale);
  drawAvatar(ctx, targetAvatar, targetName, 210 * scale, 180 * scale, 60 * scale);

  return canvas.toBuffer("image/png");
}

export default {
  config: {
    name: "gay2",
    aliases: ["rainbowedit", "funedit"],
    version: "3.2.1-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "দুইজনের প্রোফাইল দিয়ে Rainbow Fun Edit তৈরি করে",
    longDescription: "Reply অথবা WhatsApp mention করা ব্যক্তির সঙ্গে মজার প্রোফাইল Photo Edit তৈরি করে।",
    category: "fun",
    guide: ",gay2 (কারও মেসেজে Reply দিন অথবা তাকে Mention করুন)"
  },

  onStart: async function ({ sock, message, jid, senderJid, senderAltJid, pushName, mentionedJid = [], reply }) {
    const context = getContextInfo(message);
    const quotedJid = context?.participantAlt || context?.participant;
    const mentioned = Array.isArray(mentionedJid)
      ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
      : "";
    const hasReply = Boolean(quotedJid);
    const hasMention = Boolean(mentioned);

    if (!hasReply && !hasMention) {
      return reply(
        `» 👑 ${AUTHOR} 👑\n───────────────\n» 🥺 যার সঙ্গে Photo Edit বানাতে চান,\n» তার মেসেজে Reply দিয়ে ,gay2 লিখুন।\n» অথবা তাকে WhatsApp Mention করুন।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const sender = await resolveTarget(sock, senderAltJid || senderJid);
    const target = await resolveTarget(sock, quotedJid || mentioned);
    if (!sender || !target) return reply("❌ ইউজার শনাক্ত করা যায়নি। আবার চেষ্টা করুন।");

    try {
      const targetName = getContactName(target);
      const image = await makeImage(sock, sender, pushName || "বন্ধু", target, targetName);
      return await sock.sendMessage(
        jid,
        {
          image,
          mimetype: "image/png",
          caption: `» 👑 ${AUTHOR} 👑\n───────────────\n» 😄 তোমাদের জন্য মজার Rainbow Photo Edit!\n» 👤 Name: ${targetName}\n» ✨ হাসি-ঠাট্টা চলুক, সম্মান বজায় থাকুক।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          ...(hasMention ? { mentions: [target] } : {})
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[GAY2 COMMAND ERROR]", error);
      return reply("❌ Photo Edit তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন।");
    }
  }
};
