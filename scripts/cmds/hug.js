// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { randomUUID } from "node:crypto";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const BACKGROUND_FILE = path.join(os.tmpdir(), "rj-siyam-hug-background.png");
const BACKGROUND_URL = "https://drive.google.com/uc?export=download&id=1D5g9o1ICiqw4TmjsRg2g6dBGb2Pkg1EH";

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
  if (!jid.endsWith("@lid")) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID?.(jid) || jid;
  } catch {
    return jid;
  }
}

async function getBackground() {
  try {
    if (await fs.pathExists(BACKGROUND_FILE)) {
      try {
        return await loadImage(BACKGROUND_FILE);
      } catch {
        await fs.remove(BACKGROUND_FILE);
      }
    }

    const response = await axios.get(BACKGROUND_URL, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 12 * 1024 * 1024
    });
    const buffer = Buffer.from(response.data);
    if (!buffer.length || buffer.length > 12 * 1024 * 1024) return null;
    const image = await loadImage(buffer);
    await fs.writeFile(BACKGROUND_FILE, buffer);
    return image;
  } catch (error) {
    console.warn("[HUG] Background download failed:", error.message);
    return null;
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
    return await loadImage(Buffer.from(response.data));
  } catch {
    return null;
  }
}

function drawAvatar(ctx, image, name, x, y, size) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (image) {
    const scale = Math.max(size / image.width, size / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ctx.drawImage(image, x + (size - width) / 2, y + (size - height) / 2, width, height);
  } else {
    ctx.fillStyle = "#e8a6c8";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initial = Array.from(String(name || "?").trim())[0] || "?";
    ctx.fillText(initial.toUpperCase(), x + size / 2, y + size / 2);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 + 3, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
}

async function makeHugImage(sock, senderJid, senderName, targetJid, targetName) {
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
    gradient.addColorStop(0, "#ffd6e7");
    gradient.addColorStop(1, "#b8d9ff");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "bold 90px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("♥", width / 2, height / 2 + 30);
  }

  const scale = Math.min(width / 512, height / 512);
  const [firstAvatar, secondAvatar] = await Promise.all([
    getAvatar(sock, senderJid),
    getAvatar(sock, targetJid)
  ]);

  drawAvatar(ctx, firstAvatar, senderName, 320 * scale, 100 * scale, 150 * scale);
  drawAvatar(ctx, secondAvatar, targetName, 280 * scale, 280 * scale, 130 * scale);

  return canvas.toBuffer("image/png");
}

function getStylishCaption(name) {
  return `» 👑 ${AUTHOR} 👑
───────────────
» 🤗 ${name} তোমাকে
» 🫶 জড়িয়ে ধরে হাগ দিলাম
───────────────
» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

export default {
  config: {
    name: "hug",
    aliases: ["আলিঙ্গন"],
    version: "3.1.2-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "কাউকে হাগ কার্ড পাঠান 🥰",
    longDescription: "Reply অথবা WhatsApp mention করা ব্যক্তির জন্য Hug image তৈরি করে।",
    category: "canvas",
    guide: ",hug (কারও মেসেজে Reply দিন অথবা তাকে Mention করুন)"
  },

  onStart: async function ({ sock, message, jid, senderJid, senderAltJid, pushName, mentionedJid = [], reply }) {
    const context = getContextInfo(message);
    const quotedJid = context?.participantAlt || context?.participant;
    const mentioned = Array.isArray(mentionedJid)
      ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
      : "";
    const hasReply = Boolean(quotedJid);
    const hasMention = Boolean(mentioned);
    let targetJid = await resolveTarget(sock, quotedJid || mentioned || senderAltJid || senderJid);

    if (!hasReply && !hasMention) {
      return reply(
        `» 👑 ${AUTHOR} 👑\n───────────────\n» 🥺 যাকে হাগ দিতে চান,\n» তার মেসেজে Reply দিয়ে ,hug লিখুন।\n» অথবা তাকে WhatsApp Mention করুন।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const ownJids = [senderJid, senderAltJid].filter(Boolean).map(value => String(value).toLowerCase());
    if (ownJids.includes(String(targetJid).toLowerCase())) {
      return reply("নিজেকে হাগ দেওয়ার বদলে অন্য কাউকে Reply বা Mention দিয়ে ,hug দিন 🤗");
    }

    try {
      const contactCache = globalThis.whatsappContactNames;
      const targetName = contactCache instanceof Map
        ? (contactCache.get(String(targetJid).toLowerCase()) || String(targetJid).split("@")[0])
        : String(targetJid).split("@")[0];
      const image = await makeHugImage(
        sock,
        senderAltJid || senderJid,
        pushName || "বন্ধু",
        targetJid,
        targetName
      );

      const caption = getStylishCaption(targetName);
      return await sock.sendMessage(
        jid,
        {
          image,
          mimetype: "image/png",
          caption,
          ...(hasMention ? { mentions: [targetJid] } : {})
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[HUG COMMAND ERROR]", error);
      return reply("» 👑 " + AUTHOR + " 👑\n───────────────\n» ❌ হাগ ছবিটি তৈরি করতে সমস্যা হয়েছে।\n» কারণ: " + String(error?.message || "অজানা সমস্যা").slice(0, 180));
    }
  }
};
