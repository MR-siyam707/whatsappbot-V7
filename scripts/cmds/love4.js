// AUTHOR: 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍
// Animated Love Gift Card — WhatsApp adaptation

import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { AUTHOR } from "../../config.js";

const WIDTH = 1000;
const HEIGHT = 620;
const FRAMES = 36;
const loveMessages = [
  "তুমি কি আমার হবে! 🌹 একান্তই আমার! 😌",
  "তোমাদের দুজনকে একসাথে দেখে মনে হচ্ছে প্রেমের সিনেমা শুরু হয়ে গেছে! 🎬😂",
  "তোমাকে দেখলে হার্টবিট ফোরজি স্পিডে দৌড়ায়! 🙈",
  "বিনা নোটিশে একে অপরের হৃদয়ে ক্রাশ খাওয়ার জন্য ধন্যবাদ! 🤭",
  "তোমরা দুজন একসাথে থাকলে কিউপিডও লজ্জা পাবে! 🏹😂",
  "তোমাদের জুটি দেখে সিঙ্গেলদের WiFi পর্যন্ত বন্ধ হয়ে যাচ্ছে! 📶🤣",
  "চাঁদ আর তারার মতো তোমাদের জুটিটাও বেশ মানিয়েছে! 🌙💖",
  "এমন জুটি সচরাচর দেখা যায় না, নজর লাগা থেকে সাবধান! 🧿",
  "একজন আরেকজনকে দেখে হাসে, আর আমরা বসে বসে প্রেমের হিসাব করি! 😂",
  "তোমাদের দুজনকে দেখে মনে হচ্ছে ভাগ্য নিজেই ম্যাচমেকিং করেছে! 💍",
  "তোমাদের কেমিস্ট্রি দেখে বিজ্ঞানীরাও গবেষণা শুরু করবে! 🧪💕",
  "দুজনের হাসি একসাথে হলে পৃথিবীটাও সুন্দর লাগে! 🌸"
];

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\\d+(?=@)/, "").toLowerCase();
}

function getQuotedParticipant(message) {
  let content = message?.message || message;
  for (let i = 0; i < 8 && content; i++) {
    const next = content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage"]) {
    const context = content?.[type]?.contextInfo;
    const participant = context?.participantAlt || context?.participant;
    if (participant) return participant;
  }
  return null;
}

async function getAvatar(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    if (!url) return null;
    const response = await fetch(url);
    if (!response.ok) return null;
    return await loadImage(Buffer.from(await response.arrayBuffer()));
  } catch {
    return null;
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawAvatar(ctx, avatar, cx, cy, radius, frame, reverse) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(frame * 0.13 * (reverse ? -1 : 1));
  const colors = ["#ffd700", "#ffffff", "#ff758f", "#ffd700"];
  colors.forEach((color, i) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8, i * Math.PI / 2, i * Math.PI / 2 + Math.PI * 0.7);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
  });
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max((radius * 2) / avatar.width, (radius * 2) / avatar.height);
    const w = avatar.width * scale;
    const h = avatar.height * scale;
    ctx.drawImage(avatar, cx - w / 2, cy - h / 2, w, h);
  } else {
    ctx.fillStyle = "#b83b70";
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 70px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("❤", cx, cy);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawFrame(ctx, frame, avatar1, avatar2, senderName, targetName, score) {
  const bg = ctx.createLinearGradient(frame * 3, 0, WIDTH - frame * 2, HEIGHT);
  bg.addColorStop(0, "#1a051d");
  bg.addColorStop(0.35, "#4a0e36");
  bg.addColorStop(0.7, "#7b113a");
  bg.addColorStop(1, "#240726");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  [[260, 290], [740, 290]].forEach(([x, y], i) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 260);
    glow.addColorStop(0, i ? "rgba(255,117,143,0.28)" : "rgba(255,77,148,0.28)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 260, y - 260, 520, 520);
  });

  roundedRect(ctx, 36, 36, WIDTH - 72, HEIGHT - 72, 32);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fill();
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe5ec";
  ctx.font = "bold 34px sans-serif";
  ctx.fillText("✨ SPECIAL LOVE GIFT CARD ✨", WIDTH / 2, 108);
  ctx.fillStyle = "#ffd166";
  ctx.font = "italic 19px sans-serif";
  ctx.fillText("A Token of Pure Affection & Endless Memories", WIDTH / 2, 140);

  drawAvatar(ctx, avatar1, 255, 290, 95, frame, false);
  drawAvatar(ctx, avatar2, 745, 290, 95, frame, true);

  const pulse = 1 + Math.sin(frame * 0.35) * 0.13;
  ctx.save();
  ctx.translate(500, 295);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#ff0a54";
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.bezierCurveTo(-75, -40, -38, -95, 0, -45);
  ctx.bezierCurveTo(38, -95, 75, -40, 0, 28);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#fff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(score + "%", 500, 292);
  ctx.font = "bold 12px sans-serif";
  ctx.fillStyle = "#ffe5ec";
  ctx.fillText("SOULMATES", 500, 310);

  const plates = [[senderName, 255, "💝 FROM"], [targetName, 745, "💖 TO MY SPECIAL ONE"]];
  for (const [name, x, label] of plates) {
    roundedRect(ctx, x - 145, 408, 290, 44, 22);
    ctx.fillStyle = "rgba(255,20,80,0.4)";
    ctx.fill();
    ctx.strokeStyle = "#ffd166";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(Array.from(String(name)).slice(0, 18).join(""), x, 436);
    ctx.fillStyle = "#ffb3c6";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(label, x, 475);
  }

  ctx.fillStyle = "#fff0f3";
  ctx.font = "italic 19px sans-serif";
  ctx.fillText("Every moment with you feels like the sweetest gift of my life.", 500, 530);
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("🎁 OFFICIAL LOVE GIFT • CREATED BY 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍", 500, 565);
}

async function createAnimatedMp4({ sock, senderJid, targetJid, senderName, targetName, score }) {
  if (!ffmpegPath) throw new Error("FFmpeg binary is unavailable");
  const [avatar1, avatar2] = await Promise.all([
    getAvatar(sock, senderJid),
    getAvatar(sock, targetJid)
  ]);
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "wa-love4-"));
  const outputPath = path.join(tempDir, "love4.mp4");
  try {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    for (let frame = 0; frame < FRAMES; frame++) {
      drawFrame(ctx, frame, avatar1, avatar2, senderName, targetName, score);
      await fs.writeFile(path.join(tempDir, `frame-${String(frame).padStart(3, "0")}.png`), canvas.toBuffer("image/png"));
    }
    await new Promise((resolve, reject) => {
      const proc = spawn(ffmpegPath, [
        "-y", "-loglevel", "error", "-framerate", "12",
        "-i", path.join(tempDir, "frame-%03d.png"),
        "-vf", "scale=1000:620:flags=lanczos,format=yuv420p",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "24",
        "-movflags", "+faststart", outputPath
      ]);
      let errorText = "";
      proc.stderr.on("data", chunk => { errorText += chunk.toString(); });
      proc.on("error", reject);
      proc.on("close", code => code === 0 ? resolve() : reject(new Error(errorText || `FFmpeg exited with code ${code}`)));
    });
    return await fs.readFile(outputPath);
  } finally {
    await fs.remove(tempDir).catch(() => {});
  }
}

export default {
  config: {
    name: "love4",
    aliases: ["lo3"],
    version: "2.0.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Animated romantic Love Gift Card",
    longDescription: "Creates an animated love gift video with profile pictures, names and a random Bengali message.",
    category: "love",
    guide: "{pn} [@mention | reply]"
  },

  onStart: async function ({ sock, message, jid, senderJid, mentionedJid = [], pushName, reply }) {
    let targetJid = getQuotedParticipant(message);
    if (!targetJid && Array.isArray(mentionedJid)) {
      targetJid = mentionedJid.find(value => typeof value === "string" && value.includes("@"));
    }
    if (!targetJid) return reply("🙆 তাকে লাভ গিফট পাঠাতে চাইলে কাউকে @মেনশন করো অথবা তার মেসেজে রিপ্লাই দাও 💖");
    targetJid = normalizeJid(targetJid);
    const sender = normalizeJid(senderJid);
    if (!targetJid || !sender) return reply("❌ WhatsApp user শনাক্ত করা যায়নি। আবার চেষ্টা করো।");
    if (targetJid === sender) return reply("🙄 নিজেকে নিজে লাভ গিফট দেওয়া যায় না! 💋");

    try {
      const names = globalThis.whatsappContactNames instanceof Map ? globalThis.whatsappContactNames : null;
      const senderName = String(pushName || names?.get(sender) || sender.split("@")[0]).slice(0, 30);
      const targetName = String(names?.get(targetJid) || targetJid.split("@")[0]).slice(0, 30);
      const score = Math.floor(Math.random() * 16) + 85;
      const randomMessage = loveMessages[Math.floor(Math.random() * loveMessages.length)];
      const video = await createAnimatedMp4({ sock, senderJid: sender, targetJid, senderName, targetName, score });
      return await sock.sendMessage(jid, {
        video,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: `╭ 𝐋𝐎𝐕𝐄 𝐆𝐈𝐅𝐓 𝐂𝐀𝐑𝐃 ╮\n┃ 💖 𝐅𝐫𝐨𝐦: ${senderName}\n┃ 💝 𝐓𝐨: ${targetName}\n┃ 💞 𝐋𝐨𝐯𝐞 𝐌𝐚𝐭𝐜𝐡: ${score}%\n╰───────────────╯\n${randomMessage}\n\n👑 OWNER: SIYAM HASAN`,
        mentions: [sender, targetJid]
      }, { quoted: message });
    } catch (error) {
      console.error("[LOVE4] WhatsApp command error:", error);
      return reply("❌ Animated Love Gift Card তৈরি করতে সমস্যা হয়েছে। প্রোফাইল ছবি বা GIF/ভিডিও encoder পরীক্ষা করে আবার চেষ্টা করো।");
    }
  }
};
