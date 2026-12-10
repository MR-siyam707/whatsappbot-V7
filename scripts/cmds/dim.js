// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const BACKGROUND_URL = "https://i.postimg.cc/Wbt5GLY7/5674fba3a393f7578a73919569b5147f.jpg";
let backgroundCache = null;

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
  } catch {
    return jid;
  }
}

async function getAvatar(sock, jid) {
  const url = await sock.profilePictureUrl(jid, "image");
  if (!url) throw new Error("এই ইউজারের WhatsApp প্রোফাইল ছবি পাওয়া যায়নি।");
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 15000,
    maxContentLength: 8 * 1024 * 1024
  });
  const buffer = Buffer.from(response.data);
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new Error("প্রোফাইল ছবি পাওয়া যায়নি।");
  return loadImage(buffer);
}

async function getBackground() {
  if (backgroundCache) return backgroundCache;
  const response = await axios.get(BACKGROUND_URL, {
    responseType: "arraybuffer",
    timeout: 20000,
    maxContentLength: 12 * 1024 * 1024
  });
  const buffer = Buffer.from(response.data);
  if (!buffer.length || buffer.length > 12 * 1024 * 1024) throw new Error("Background image is invalid.");
  backgroundCache = await loadImage(buffer);
  return backgroundCache;
}

async function makeDimImage(sock, targetJid) {
  await registerCanvasFonts();
  const [avatar, background] = await Promise.all([getAvatar(sock, targetJid), getBackground()]);
  const canvas = createCanvas(background.width, background.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(background, 0, 0);

  const size = 150;
  const x = 100;
  const y = 60;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.clip();
  ctx.drawImage(avatar, x, y, size, size);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 + 3, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.font = getCanvasFont(28, "bold");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 4;
  ctx.strokeText("PURE DIM 😂", background.width / 2, background.height - 40);
  ctx.fillText("PURE DIM 😂", background.width / 2, background.height - 40);
  return canvas.toBuffer("image/png");
}

export default {
  config: {
    name: "dim",
    aliases: ["🥚"],
    version: "2.1-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    category: "fun",
    shortDescription: "Reply করা ব্যক্তির জন্য Dim meme তৈরি করে",
    longDescription: "WhatsApp profile photo দিয়ে মজার Dim meme বানায়।",
    guide: ",dim (কারও মেসেজে Reply দিন অথবা তাকে Mention করুন)"
  },

  onStart: async function ({ sock, message, jid, senderJid, senderAltJid, mentionedJid = [], reply }) {
    const context = getContextInfo(message);
    const quotedJid = context?.participantAlt || context?.participant;
    const mention = Array.isArray(mentionedJid)
      ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
      : "";
    const selectedJid = quotedJid || mention;

    if (!selectedJid) {
      return reply(
        `» 👑 ${AUTHOR} 👑\n───────────────\n» ⚠️ কাউকে Reply দিন!\n» অথবা WhatsApp Mention করুন।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const targetJid = await resolveJid(sock, selectedJid);
    const ownJids = [senderJid, senderAltJid].filter(Boolean).map(value => String(value).toLowerCase());
    if (ownJids.includes(String(targetJid).toLowerCase())) {
      return reply("🙄 নিজেকে Dim বানানো যাবে না! অন্য কাউকে Reply বা Mention দিন।");
    }

    try {
      await reply("» 👑 " + AUTHOR + " 👑\n───────────────\n» ⏳ Dim meme তৈরি হচ্ছে... একটু অপেক্ষা করুন।");
      const image = await makeDimImage(sock, targetJid);
      const contactCache = globalThis.whatsappContactNames;
      const targetName = contactCache instanceof Map
        ? (contactCache.get(String(targetJid).toLowerCase()) || targetJid.split("@")[0])
        : targetJid.split("@")[0];

      return await sock.sendMessage(
        jid,
        {
          image,
          mimetype: "image/png",
          caption: `» 👑 ${AUTHOR} 👑\n───────────────\n» 🥚 ${targetName}\n» 😂 PURE DIM!\n» ✨ হাসি-ঠাট্টা চলুক, সম্মান বজায় থাকুক।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          ...(mention ? { mentions: [targetJid] } : {})
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[DIM COMMAND ERROR]", error);
      return reply(
        error?.message?.includes("profile photo")
          ? "❌ এই ইউজারের WhatsApp প্রোফাইল ছবি পাওয়া যায়নি।"
          : "❌ Dim meme তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন।"
      );
    }
  }
};
