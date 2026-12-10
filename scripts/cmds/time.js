// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { once } from "node:events";
import ffmpegPath from "ffmpeg-static";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const TIME_ZONE = "Asia/Dhaka";
const WIDTH = 850;
const HEIGHT = 950;
const FRAME_COUNT = 12;

function getDhakaParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    hourCycle: "h12",
    minute: "2-digit",
    second: "2-digit",
    dayPeriod: "short"
  }).formatToParts(date);
  const get = type => parts.find(part => part.type === type)?.value;
  return {
    year: Number(get("year")),
    month: Number(get("month")) - 1,
    date: Number(get("day")),
    dayName: String(get("weekday")).toUpperCase(),
    timeStr: `${get("hour")}:${get("minute")}:${get("second")} ${get("dayPeriod") || ""}`.trim()
  };
}

function roundRect(ctx, x, y, w, h, r, fill = false, stroke = false) {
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
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function drawHeart(ctx, x, y, size, alpha = 0.16) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x, y + size / 4);
  ctx.quadraticCurveTo(x, y, x - size / 2, y);
  ctx.quadraticCurveTo(x - size, y, x - size, y + size / 2);
  ctx.quadraticCurveTo(x - size, y + size, x, y + size * 1.3);
  ctx.quadraticCurveTo(x + size, y + size, x + size, y + size / 2);
  ctx.quadraticCurveTo(x + size, y, x + size / 2, y);
  ctx.quadraticCurveTo(x, y, x, y + size / 4);
  const grad = ctx.createLinearGradient(x - size, y, x + size, y + size);
  grad.addColorStop(0, "#ff007f");
  grad.addColorStop(1, "#7900ff");
  ctx.fillStyle = grad;
  ctx.shadowColor = "#ff007f";
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.restore();
}

function drawTeddy(ctx, x, y, scale, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#ff99bb";
  ctx.shadowColor = "#ff007f";
  ctx.shadowBlur = 12 + 8 * (0.5 + 0.5 * Math.sin(phase * Math.PI * 2));
  for (const earX of [-22, 22]) {
    ctx.beginPath();
    ctx.arc(earX, -22, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 5, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#000000";
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(-9, -5, 3.5, 0, Math.PI * 2);
  ctx.arc(9, -5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCalendarFrame(data, avatar, phase) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.lang = "en";

  const bg = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 80, WIDTH / 2, HEIGHT / 2, 650);
  bg.addColorStop(0, "#1a0b2e");
  bg.addColorStop(0.52, "#11051f");
  bg.addColorStop(1, "#05010a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const pulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
  const sideGlow = ctx.createLinearGradient(0, 0, WIDTH, 0);
  sideGlow.addColorStop(0, `rgba(0,255,204,${0.10 + pulse * 0.18})`);
  sideGlow.addColorStop(0.08, "rgba(0,255,204,0)");
  sideGlow.addColorStop(0.92, "rgba(255,0,127,0)");
  sideGlow.addColorStop(1, `rgba(255,0,127,${0.10 + pulse * 0.18})`);
  ctx.fillStyle = sideGlow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 24 + pulse * 30;
  ctx.strokeStyle = "#8a9ba8";
  ctx.lineWidth = 13;
  roundRect(ctx, 34, 34, WIDTH - 68, HEIGHT - 68, 38, false, true);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.globalAlpha = 0.65 + pulse * 0.3;
  ctx.lineWidth = 3;
  roundRect(ctx, 45, 45, WIDTH - 90, HEIGHT - 90, 30, false, true);
  ctx.restore();

  // Larger circular profile photo with five smooth, softly glowing color segments.
  const avX = 126;
  const avY = 166;
  const avR = 66;
  const ringRadius = avR + 15;
  const ringColors = ["#39E6FF", "#7C83FF", "#C77DFF", "#FF75B8", "#58F0C4"];

  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, ringRadius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(220,245,255,0.16)";
  ctx.lineWidth = 11;
  ctx.stroke();

  ringColors.forEach((color, index) => {
    const segmentLength = 0.86;
    const rotation = phase * Math.PI * 2;
    const startAngle = rotation + index * (Math.PI * 2 / ringColors.length);
    const lightPulse = 0.72 + 0.28 * Math.sin(phase * Math.PI * 2 + index * 0.9);
    ctx.beginPath();
    ctx.arc(avX, avY, ringRadius, startAngle, startAngle + segmentLength);
    ctx.strokeStyle = color;
    ctx.globalAlpha = lightPulse;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 + lightPulse * 9;
    ctx.stroke();
  });
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max((avR * 2) / avatar.width, (avR * 2) / avatar.height);
    const w = avatar.width * scale;
    const h = avatar.height * scale;
    ctx.drawImage(avatar, avX - w / 2, avY - h / 2, w, h);
  } else {
    ctx.fillStyle = "#351044";
    ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = getCanvasFont(36, "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("USER", avX, avY);
  }
  ctx.restore();

  ctx.save();
  ctx.font = getCanvasFont(46, "bold");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#00ffff";
  ctx.shadowBlur = 22 + pulse * 18;
  ctx.fillText(data.timeStr, 500, 166, 570);
  ctx.restore();

  ctx.save();
  ctx.font = getCanvasFont(54, "bold");
  ctx.fillStyle = "#ff007f";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#ff007f";
  ctx.shadowBlur = 18 + pulse * 24;
  ctx.fillText(data.dayName, WIDTH / 2, 260, 650);
  ctx.restore();

  const monthName = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ][data.month];

  ctx.save();
  ctx.font = getCanvasFont(36, "bold");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 10;
  ctx.fillText(`${data.date} ${monthName} ${data.year}`, WIDTH / 2, 330, 650);
  ctx.restore();

  const weekDays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const headerY = 405;
  const cellWidth = 92;
  const startX = (WIDTH - 7 * cellWidth) / 2 + cellWidth / 2;

  ctx.save();
  ctx.font = getCanvasFont(29, "bold");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  weekDays.forEach((day, index) => {
    ctx.fillStyle = (index === 0 || index === 6) ? "#ff3366" : "#00ffcc";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10 + pulse * 12;
    ctx.fillText(day, startX + index * cellWidth, headerY);
  });
  ctx.restore();

  // UTC date arithmetic avoids server timezone affecting the Dhaka calendar.
  const firstDay = new Date(Date.UTC(data.year, data.month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(data.year, data.month + 1, 0)).getUTCDate();
  const gridStartY = 475;
  const rowHeight = 58;
  let dayCount = 1;

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 7; col++) {
      const cellIndex = row * 7 + col;
      if (cellIndex < firstDay || dayCount > daysInMonth) continue;
      const x = startX + col * cellWidth;
      const y = gridStartY + row * rowHeight;

      if (dayCount === data.date) {
        const datePulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2 + Math.PI / 2);
        ctx.save();
        ctx.globalAlpha = 0.72 + datePulse * 0.28;
        ctx.fillStyle = "#ffff00";
        ctx.shadowColor = "#ffff00";
        ctx.shadowBlur = 20 + datePulse * 34;
        ctx.beginPath();
        ctx.arc(x, y, 36 + datePulse * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.fillStyle = "#000000";
        ctx.font = getCanvasFont(40, "bold");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(dayCount, x, y);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.font = getCanvasFont(36, "bold");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "#000000";
        ctx.shadowBlur = 8;
        ctx.fillText(dayCount, x, y);
        ctx.restore();
      }
      dayCount++;
    }
    if (dayCount > daysInMonth) break;
  }

  drawHeart(ctx, 105, 565, 28, 0.14);
  drawHeart(ctx, 745, 565, 28, 0.14);
  drawTeddy(ctx, 88, 88, 0.65, phase);
  drawTeddy(ctx, 762, 88, 0.65, phase);
  drawTeddy(ctx, 88, 862, 0.65, phase);
  drawTeddy(ctx, 762, 862, 0.65, phase);

  ctx.save();
  ctx.font = getCanvasFont(38, "bold");
  ctx.fillStyle = "#00ffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#00ffff";
  ctx.shadowBlur = 16 + pulse * 20;
  ctx.fillText("SIYAM HASAN", WIDTH / 2, HEIGHT - 82);
  ctx.restore();

  return canvas;
}

async function renderAnimatedCard(baseTime, avatar) {
  if (!ffmpegPath) throw new Error("FFmpeg is not available.");
  const ffmpeg = spawn(ffmpegPath, [
    "-hide_banner", "-loglevel", "error",
    "-f", "rawvideo", "-pixel_format", "rgba",
    "-video_size", `${WIDTH}x${HEIGHT}`,
    "-framerate", "2", "-i", "pipe:0",
    "-an", "-c:v", "libx264", "-preset", "ultrafast",
    "-tune", "stillimage", "-crf", "25",
    "-pix_fmt", "yuv420p", "-movflags", "frag_keyframe+empty_moov",
    "-f", "mp4", "pipe:1"
  ], { stdio: ["pipe", "pipe", "pipe"] });

  const chunks = [];
  let stderr = "";
  ffmpeg.stdout.on("data", chunk => chunks.push(chunk));
  ffmpeg.stderr.on("data", chunk => { stderr += chunk.toString(); });

  const finished = new Promise((resolve, reject) => {
    ffmpeg.once("error", reject);
    ffmpeg.once("close", code => code === 0
      ? resolve()
      : reject(new Error(stderr.trim() || `FFmpeg exited with code ${code}`)));
  });

  try {
    for (let i = 0; i < FRAME_COUNT; i++) {
      const frameTime = new Date(baseTime.getTime() + i * 500);
      const data = getDhakaParts(frameTime);
      const canvas = drawCalendarFrame(data, avatar, i / FRAME_COUNT);
      const pixels = canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT).data;
      const frame = Buffer.from(pixels.buffer, pixels.byteOffset, pixels.byteLength);
      if (!ffmpeg.stdin.write(frame)) await once(ffmpeg.stdin, "drain");
    }
    ffmpeg.stdin.end();
    await finished;
    return Buffer.concat(chunks);
  } catch (error) {
    ffmpeg.kill("SIGKILL");
    throw error;
  }
}

async function getUserAvatar(sock, senderJid) {
  if (!senderJid || !sock.profilePictureUrl) return null;
  try {
    const url = await sock.profilePictureUrl(senderJid, "image");
    if (!url) return null;
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Profile picture request failed: ${response.status}`);
    return await loadImage(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.warn("[TIME] User profile picture unavailable:", error?.message || error);
    return null;
  }
}

export default {
  config: {
    name: "time",
    aliases: ["clock", "calendar"],
    version: "1.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: { en: "Live Dhaka clock and monthly calendar card" },
    longDescription: { en: "Shows a glowing live clock, calendar and the sender's WhatsApp profile picture." },
    category: "fun",
    guide: "{pn}"
  },

  onStart: async function ({ sock, message, jid, senderJid, reply }) {
    try {
      await registerCanvasFonts();
      const ownerJid = senderJid || message?.key?.participant || jid;
      const avatar = await getUserAvatar(sock, ownerJid);
      const animation = await renderAnimatedCard(new Date(), avatar);
      await sock.sendMessage(
        jid,
        { video: animation, mimetype: "video/mp4", gifPlayback: true },
        { quoted: message }
      );
    } catch (error) {
      console.error("[TIME COMMAND ERROR]", error);
      await reply("❌ সময় ও ক্যালেন্ডার কার্ড তৈরি করতে সমস্যা হয়েছে!");
    }
  }
};
