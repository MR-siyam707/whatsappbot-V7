// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const DEFAULT_AVATAR_URL = "https://i.ibb.co/3pQ0X4G/default-avatar.png";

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

  const number = (Array.isArray(args) ? args.join("") : String(args || ""))
    .replace(/[^0-9]/g, "");

  if (number.length >= 7 && number.length <= 15) {
    return number + "@s.whatsapp.net";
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
    console.warn("[WISH] Could not resolve LID:", error?.message || error);
  }

  return targetJid;
}

async function fetchBuffer(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    throw new Error("IMAGE_DOWNLOAD_FAILED_" + response.status);
  }

  return Buffer.from(await response.arrayBuffer());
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

function getNameFromJid(jid) {
  return jid?.split("@")[0] || "Dear Friend";
}

export default {
  config: {
    name: "wish",
    aliases: ["ws"],
    version: "3.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    category: "fun",
    description: {
      en: "Generate a HD Birthday Wish Card",
      bn: "HD জন্মদিনের শুভেচ্ছা কার্ড তৈরি করে"
    },
    guide: "{pn}ws [@mention | reply to a message | leave blank]"
  },

  onStart: async function ({ sock, message, jid, reply, mentionedJid, args, senderJid }) {
    try {
      await registerCanvasFonts();

      const selectedJid = getTargetJid(message, jid, mentionedJid, args);
      const targetJid = selectedJid
        ? await resolvePhoneJid(sock, selectedJid)
        : (senderJid || message?.key?.participant || jid);

      if (!targetJid) {
        return reply("❌ | কাউকে Reply করুন অথবা Mention করুন!");
      }

      const isSelf = !getContextInfo(message)?.participant &&
        !(Array.isArray(mentionedJid) && mentionedJid.length) &&
        !(Array.isArray(args) && args.length);

      const senderName = message?.pushName || "Your Friend";
      const targetName = isSelf
        ? senderName
        : getNameFromJid(targetJid);

      let avatarImage = null;

      try {
        const avatarUrl = await sock.profilePictureUrl(targetJid, "image");
        if (avatarUrl) {
          avatarImage = await loadImage(await fetchBuffer(avatarUrl));
        }
      } catch (error) {
        console.log("[WISH] Target avatar unavailable:", error?.message || error);
      }

      if (!avatarImage) {
        try {
          avatarImage = await loadImage(await fetchBuffer(DEFAULT_AVATAR_URL));
        } catch {
          // A neutral generated avatar is used if the fallback URL is unavailable.
          const fallback = createCanvas(400, 400);
          const fallbackCtx = fallback.getContext("2d");
          fallbackCtx.fillStyle = "#28103D";
          fallbackCtx.fillRect(0, 0, 400, 400);
          fallbackCtx.fillStyle = "#FFD700";
          fallbackCtx.font = getCanvasFont(180, "bold");
          fallbackCtx.textAlign = "center";
          fallbackCtx.textBaseline = "middle";
          fallbackCtx.fillText("?", 200, 200);
          avatarImage = await loadImage(fallback.toBuffer("image/png"));
        }
      }

      const canvas = createCanvas(1200, 850);
      const ctx = canvas.getContext("2d");
      ctx.lang = "bn";

      const bgGrad = ctx.createRadialGradient(600, 425, 100, 600, 425, 750);
      bgGrad.addColorStop(0, "#3A0057");
      bgGrad.addColorStop(0.5, "#1F0033");
      bgGrad.addColorStop(1, "#0A0012");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1200, 850);

      for (let i = 0; i < 110; i++) {
        const x = Math.random() * 1200;
        const y = Math.random() * 850;
        const size = Math.random() * 3.5 + 1;
        const alpha = Math.random() * 0.8 + 0.2;
        const colors = ["#FFD700", "#FF69B4", "#00FFFF", "#FFFFFF", "#FF4500"];
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
        ctx.globalAlpha = alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.lineWidth = 22;
      const borderGrad = ctx.createLinearGradient(0, 0, 1200, 850);
      borderGrad.addColorStop(0, "#FFD700");
      borderGrad.addColorStop(0.2, "#FFF8DC");
      borderGrad.addColorStop(0.5, "#DAA520");
      borderGrad.addColorStop(0.8, "#FFD700");
      borderGrad.addColorStop(1, "#B8860B");
      ctx.strokeStyle = borderGrad;
      ctx.strokeRect(25, 25, 1150, 800);

      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.strokeRect(40, 40, 1120, 770);

      const centerX = 600;
      const centerY = 290;
      const avatarRadius = 155;

      ctx.save();
      ctx.shadowColor = "#FFD700";
      ctx.shadowBlur = 40;
      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius + 15, 0, Math.PI * 2);
      ctx.fillStyle = borderGrad;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius + 5, 0, Math.PI * 2);
      ctx.fillStyle = "#0A0012";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius, 0, Math.PI * 2);
      ctx.clip();
      drawCover(ctx, avatarImage, centerX - avatarRadius, centerY - avatarRadius, avatarRadius * 2, avatarRadius * 2);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";

      ctx.font = getCanvasFont(50, "bold");
      ctx.fillStyle = "#FFD700";
      ctx.shadowColor = "rgba(255, 215, 0, 0.9)";
      ctx.shadowBlur = 20;
      ctx.fillText("HAPPY BIRTHDAY", 600, 510);

      ctx.font = getCanvasFont(65, "bold");
      const nameGrad = ctx.createLinearGradient(0, 530, 1200, 600);
      nameGrad.addColorStop(0, "#FFFFFF");
      nameGrad.addColorStop(0.3, "#FFF8DC");
      nameGrad.addColorStop(0.7, "#FFD700");
      nameGrad.addColorStop(1, "#FF8C00");
      ctx.fillStyle = nameGrad;
      ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
      ctx.shadowBlur = 25;
      ctx.fillText(targetName.toUpperCase(), 600, 595, 1080);

      ctx.font = getCanvasFont(28, "bold");
      ctx.fillStyle = "#E0E6ED";
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.shadowBlur = 10;
      ctx.fillText("WISHING YOU A DAY FILLED WITH LOVE, JOY & HAPPINESS!", 600, 660, 1080);

      ctx.beginPath();
      ctx.moveTo(300, 700);
      ctx.lineTo(900, 700);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255, 215, 0, 0.6)";
      ctx.stroke();

      ctx.font = getCanvasFont(26, "bold");
      ctx.fillStyle = "#00FFFF";
      ctx.shadowColor = "rgba(0, 255, 255, 0.8)";
      ctx.shadowBlur = 12;
      ctx.fillText("OWNER ➜ SIYAM-HASAN", 600, 760);

      const output = canvas.toBuffer("image/png");

      const wishText =
        "🎉✦ 𝗛𝗔𝗣𝗣𝗬 𝗕𝗜𝗥𝗧𝗛𝗗𝗔𝗬 ✦\n\n" +
        "❖ Dear " + targetName + ",\n\n" +
        "আজকের দিনটি তোমার জীবনের অন্যতম সুন্দর একটি দিন।\n" +
        "শুভ জন্মদিন! 🎂\n\n" +
        "◈ তোমার প্রতিটি স্বপ্ন পূরণ হোক।\n" +
        "◈ জীবন ভরে উঠুক সুখ, শান্তি ও সফলতায়।\n" +
        "◈ প্রতিটি নতুন দিন বয়ে আনুক আনন্দ ও আশীর্বাদ।\n\n" +
        "🤲 আল্লাহ তোমাকে সুস্থতা, দীর্ঘ নেক হায়াত,\n" +
        "হালাল রিজিক ও সুন্দর ভবিষ্যৎ দান করুন। আমীন।\n\n" +
        "✦ 𝗠𝗮𝗻𝘆 𝗛𝗮𝗽𝗽𝘆 𝗥𝗲𝘁𝘂𝗿𝗻𝘀 𝗢𝗳 𝗧𝗵𝗲 𝗗𝗮𝘆 ✦\n\n" +
        "— 𝗕𝗲𝘀𝘁 𝗪𝗶𝘀𝗵𝗲𝘀\n" + senderName + "\n\n" +
        "👑  𝗢𝗪𝗡𝗘𝗥 ➜ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑";

      await sock.sendMessage(
        jid,
        { image: output, mimetype: "image/png", caption: wishText },
        { quoted: message }
      );
    } catch (error) {
      console.error("[WISH COMMAND ERROR]", error);
      await reply("❌ বার্থডে উইশ কার্ড তৈরি করতে সমস্যা হয়েছে! পরে আবার চেষ্টা করুন।");
    }
  }
};
