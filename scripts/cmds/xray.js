// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

const XRAY_URL = "https://i.ibb.co.com/bRYqX9ms/Picsart-26-05-17-11-24-23-181.jpg";

function unwrapMessage(message) {
  let current = message?.message || message;

  for (let i = 0; i < 8 && current; i++) {
    const next =
      current.ephemeralMessage?.message ||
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
  const types = [
    "extendedTextMessage",
    "imageMessage",
    "videoMessage",
    "documentMessage",
    "audioMessage",
    "stickerMessage"
  ];

  for (const type of types) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }

  return null;
}

function getTargetJid(message, jid, mentionedJid = [], args = []) {
  const info = getContextInfo(message);
  const quoted = info?.participantAlt || info?.participant;
  if (quoted) return quoted;

  const mention =
    (Array.isArray(mentionedJid) && mentionedJid.find(value =>
      typeof value === "string" && value.includes("@")
    )) ||
    info?.mentionedJid?.find(value =>
      typeof value === "string" && value.includes("@")
    );

  if (mention) return mention;

  const rawNumber = (Array.isArray(args) ? args.join("") : String(args || ""))
    .replace(/[^0-9]/g, "");

  if (rawNumber.length >= 7 && rawNumber.length <= 15) {
    return rawNumber + "@s.whatsapp.net";
  }

  if (message?.key?.participant) return message.key.participant;

  const remoteJid = message?.key?.remoteJid || jid;
  if (remoteJid && !remoteJid.endsWith("@g.us")) return remoteJid;

  return null;
}

async function resolvePhoneJid(sock, targetJid) {
  if (!targetJid?.endsWith("@lid")) return targetJid;

  try {
    const mapped = await sock.signalRepository?.lidMapping?.getPNForLID?.(targetJid);
    if (typeof mapped === "string" && mapped.endsWith("@s.whatsapp.net")) {
      return mapped;
    }
  } catch (error) {
    console.warn("[XRAY] Could not resolve LID:", error?.message || error);
  }

  return targetJid;
}

async function fetchBuffer(url, label) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    throw new Error(`${label}_DOWNLOAD_FAILED_${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

function drawCover(ctx, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
}

export default {
  config: {
    name: "xray",
    aliases: ["এক্সরে"],
    version: "1.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    category: "fun",
    description: {
      en: "Show someone's xray",
      bn: "কারো xray দেখাও"
    },
    guide: "{pn} (reply to a user's message or mention them)"
  },

  onStart: async function ({ sock, message, jid, reply, mentionedJid, args }) {
    try {
      const selectedJid = getTargetJid(message, jid, mentionedJid, args);

      if (!selectedJid) {
        return reply("❌ | কাউকে Reply করুন অথবা Mention করুন!");
      }

      const targetJid = await resolvePhoneJid(sock, selectedJid);
      const avatarUrl = await sock.profilePictureUrl(targetJid, "image");

      if (!avatarUrl) {
        throw new Error("TARGET_HAS_NO_PROFILE_PHOTO");
      }

      const [baseBuffer, avatarBuffer] = await Promise.all([
        fetchBuffer(XRAY_URL, "XRAY_BASE"),
        fetchBuffer(avatarUrl, "AVATAR")
      ]);

      const [baseImg, avatarImg] = await Promise.all([
        loadImage(baseBuffer),
        loadImage(avatarBuffer)
      ]);

      const width = baseImg.width;
      const height = baseImg.height;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      ctx.drawImage(baseImg, 0, 0, width, height);

      const frameX = 1000;
      const frameY = 0;
      const frameW = 1000;
      const frameH = 2000;

      drawCover(ctx, avatarImg, frameX, frameY, frameW, frameH);

      const output = canvas.toBuffer("image/jpeg", 0.92);

      await sock.sendMessage(
        jid,
        { image: output, mimetype: "image/jpeg" },
        { quoted: message }
      );
    } catch (error) {
      console.error("[XRAY COMMAND ERROR]", error);

      const errorText = error?.message === "TARGET_HAS_NO_PROFILE_PHOTO"
        ? "❌ | ওই ইউজারের WhatsApp প্রোফাইলে কোনো ছবি পাওয়া যায়নি।"
        : "❌ | Xray তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।";

      await reply(errorText);
    }
  }
};
