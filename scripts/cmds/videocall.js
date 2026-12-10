// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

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

function getTargetJid(message, jid, args = [], mentionedJid = []) {
  const info = getContextInfo(message);
  const quoted = info?.participantAlt || info?.participant;

  if (quoted) return quoted;

  const mention = (
    Array.isArray(mentionedJid)
      ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
      : null
  ) || info?.mentionedJid?.find(value =>
    typeof value === "string" && value.includes("@")
  );

  if (mention) return mention;

  const number = (Array.isArray(args) ? args.join("") : String(args || ""))
    .replace(/[^0-9]/g, "");

  if (number.length >= 7 && number.length <= 15) {
    return number + "@s.whatsapp.net";
  }

  // If no target is specified in a group, use the command sender.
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
    console.warn("[VIDEOCALL] Could not resolve LID:", error?.message || error);
  }

  return targetJid;
}

async function getAvatar(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    if (!url) return null;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) return null;

    return await loadImage(Buffer.from(await response.arrayBuffer()));
  } catch {
    return null;
  }
}

function drawCover(ctx, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight
  );
  ctx.restore();
}

function roundRectPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawAvatarPlaceholder(ctx, name, x, y, width, height) {
  ctx.fillStyle = "#475569";
  ctx.fillRect(x, y, width, height);
  const initial = String(name || "U").trim().slice(0, 1).toUpperCase() || "U";
  ctx.fillStyle = "#ffffff";
  ctx.font = getCanvasFont(100, "bold");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initial, x + width / 2, y + height / 2);
  ctx.textBaseline = "alphabetic";
}

function drawPhoneIcon(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-18, -22);
  ctx.lineTo(-6, -22);
  ctx.lineTo(-2, -10);
  ctx.lineTo(-9, -3);
  ctx.bezierCurveTo(-4, 8, 4, 16, 15, 21);
  ctx.lineTo(22, 14);
  ctx.lineTo(34, 18);
  ctx.lineTo(34, 30);
  ctx.bezierCurveTo(34, 33, 31, 35, 28, 35);
  ctx.bezierCurveTo(0, 35, -35, 0, -35, -28);
  ctx.bezierCurveTo(-35, -31, -33, -34, -30, -34);
  ctx.lineTo(-18, -22);
  ctx.closePath();
  ctx.fill();
}

function drawMicIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, -22);
  ctx.lineTo(10, -22);
  ctx.arcTo(20, -12, 10, 0, 10);
  ctx.lineTo(-10, 0);
  ctx.arcTo(-20, -12, -10, -22, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(0, 32);
  ctx.moveTo(-12, 32);
  ctx.lineTo(12, 32);
  ctx.stroke();
  ctx.restore();
}

function drawCameraIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(-22, -16, 32, 32, 6);
  else ctx.rect(-22, -16, 32, 32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.lineTo(24, -16);
  ctx.lineTo(24, 16);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function getDisplayName(jid, fallback = "WhatsApp User") {
  return jid?.split("@")[0] || fallback;
}

function drawVideoCallCard(senderName, targetName, senderImg, targetImg) {
  const width = 1080;
  const height = 1920;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.lang = "bn";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#26364a");
  background.addColorStop(1, "#080d18");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#ffffff";
  ctx.font = getCanvasFont(54, "bold");
  ctx.textAlign = "center";
  ctx.fillText(targetName, width / 2, 115, width - 80);

  ctx.fillStyle = "#e5e7eb";
  ctx.font = getCanvasFont(32);
  ctx.fillText("VIDEO CALL", width / 2, 170);

  // Main target portrait is rendered sharply without a blur filter.
  const photoX = 55;
  const photoY = 245;
  const photoWidth = 970;
  const photoHeight = 1320;
  ctx.save();
  roundRectPath(ctx, photoX, photoY, photoWidth, photoHeight, 34);
  ctx.clip();
  if (targetImg) {
    drawCover(ctx, targetImg, photoX, photoY, photoWidth, photoHeight);
  } else {
    drawAvatarPlaceholder(ctx, targetName, photoX, photoY, photoWidth, photoHeight);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 5;
  roundRectPath(ctx, photoX, photoY, photoWidth, photoHeight, 34);
  ctx.stroke();

  // Sender's picture-in-picture is also kept clear and high resolution.
  const pipWidth = 285;
  const pipHeight = 390;
  const pipX = width - pipWidth - 85;
  const pipY = 285;
  ctx.save();
  roundRectPath(ctx, pipX, pipY, pipWidth, pipHeight, 26);
  ctx.clip();
  if (senderImg) {
    drawCover(ctx, senderImg, pipX, pipY, pipWidth, pipHeight);
  } else {
    drawAvatarPlaceholder(ctx, senderName, pipX, pipY, pipWidth, pipHeight);
  }
  ctx.restore();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  roundRectPath(ctx, pipX, pipY, pipWidth, pipHeight, 26);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = getCanvasFont(30, "bold");
  ctx.textAlign = "left";
  ctx.fillText(senderName, pipX, pipY + pipHeight + 48, pipWidth);

  const buttonY = height - 190;
  const spacing = 190;
  const centerX = width / 2;
  const positions = [centerX - spacing, centerX, centerX + spacing];

  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.arc(positions[0], buttonY, 76, 0, Math.PI * 2);
  ctx.fill();
  drawMicIcon(ctx, positions[0], buttonY, "#ffffff");

  ctx.fillStyle = "#e53950";
  ctx.beginPath();
  ctx.arc(positions[1], buttonY, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(positions[1], buttonY);
  ctx.rotate((135 * Math.PI) / 180);
  drawPhoneIcon(ctx, "#ffffff");
  ctx.restore();

  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.arc(positions[2], buttonY, 76, 0, Math.PI * 2);
  ctx.fill();
  drawCameraIcon(ctx, positions[2], buttonY, "#ffffff");

  return canvas.toBuffer("image/png");
}

export default {
  config: {
    name: "videocall",
    aliases: ["vcall"],
    version: "1.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    category: "fun",
    description: {
      en: "Fake video call screen with you and target",
      bn: "তুমি আর target এর ফেক ভিডিও কল স্ক্রিন"
    },
    guide: "{pn} (কাউকে reply দিয়ে অথবা mention করে নির্বাচন করো)"
  },

  onStart: async function ({ sock, message, jid, args, mentionedJid, senderJid, reply }) {
    try {
      await registerCanvasFonts();

      const selectedJid = getTargetJid(message, jid, args, mentionedJid);
      if (!selectedJid) {
        return reply("❌ | কাউকে Reply করুন অথবা Mention করুন!");
      }

      const targetJid = await resolvePhoneJid(sock, selectedJid);
      const actualSenderJid = await resolvePhoneJid(sock, senderJid || message?.key?.participant || jid);

      if (!targetJid || !actualSenderJid) {
        return reply("❌ | Sender বা target-এর WhatsApp ID পাওয়া যায়নি।");
      }

      const senderName = message?.pushName || getDisplayName(actualSenderJid, "You");
      const targetName = getDisplayName(targetJid);
      const [senderImg, targetImg] = await Promise.all([
        getAvatar(sock, actualSenderJid),
        getAvatar(sock, targetJid)
      ]);

      const image = drawVideoCallCard(senderName, targetName, senderImg, targetImg);

      await sock.sendMessage(
        jid,
        {
          image,
          mimetype: "image/png",
          caption: "📹 Video call with " + targetName
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[VIDEOCALL COMMAND ERROR]", error);
      await reply("❌ | ভিডিও কল স্ক্রিন তৈরি করতে সমস্যা হয়েছে।");
    }
  }
};
