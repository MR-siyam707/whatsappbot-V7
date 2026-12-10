// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import os from "node:os";
import axios from "axios";
import { spawn } from "node:child_process";
import { once } from "node:events";
import ffmpegPath from "ffmpeg-static";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR, CONFIG, MAIN_SETTINGS } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function glassPanel(ctx, x, y, width, height, accent = "#50e6ff", phase = 0, lightIndex = 0) {
  const pulse = 0.5 + 0.5 * Math.sin((phase * Math.PI * 2) + lightIndex * 0.9);
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18 + pulse * 32;
  roundedRect(ctx, x, y, width, height, 28);
  ctx.fillStyle = "rgba(8, 15, 31, 0.88)";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundedRect(ctx, x, y, width, height, 28);
  ctx.strokeStyle = `rgba(255,255,255,${0.20 + pulse * 0.25})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 3);
  ctx.lineTo(x + width - 28, y + 3);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 10 + pulse * 22;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, value, x, y, size, color = "#ffffff", bold = false, align = "left", maxWidth) {
  ctx.save();
  ctx.font = getCanvasFont(size, bold ? "bold" : "normal");
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 5;
  ctx.fillText(String(value), x, y, maxWidth);
  ctx.restore();
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${days}d ${hours}h ${minutes}m ${secs}s`;
}

function plainOwnerName(value) {
  return [...String(value || "SIYAM-HASAN")].map(char => {
    const cp = char.codePointAt(0);
    if (cp >= 0x1D400 && cp <= 0x1D419) return String.fromCharCode(65 + cp - 0x1D400);
    if (cp >= 0x1D41A && cp <= 0x1D433) return String.fromCharCode(97 + cp - 0x1D41A);
    if (cp >= 0x1D7CE && cp <= 0x1D7D7) return String.fromCharCode(48 + cp - 0x1D7CE);
    return char;
  }).join("");
}

async function createAnimatedInfoVideo(data, profile) {
  const width = 1500;
  const height = 1050;
  const frameCount = 12;

  if (!ffmpegPath) {
    throw new Error("FFmpeg binary is unavailable on this server.");
  }

  const ffmpeg = spawn(ffmpegPath, [
    "-hide_banner",
    "-loglevel", "error",
    "-f", "rawvideo",
    "-pixel_format", "rgba",
    "-video_size", `${width}x${height}`,
    "-framerate", "10",
    "-i", "pipe:0",
    "-an",
    "-c:v", "libx264",
    "-preset", "ultrafast",
    "-tune", "stillimage",
    "-crf", "24",
    "-pix_fmt", "yuv420p",
    "-movflags", "frag_keyframe+empty_moov",
    "-f", "mp4",
    "pipe:1"
  ], { stdio: ["pipe", "pipe", "pipe"] });

  const output = [];
  let errorOutput = "";
  ffmpeg.stdout.on("data", chunk => output.push(chunk));
  ffmpeg.stderr.on("data", chunk => { errorOutput += chunk.toString(); });

  const finished = new Promise((resolve, reject) => {
    ffmpeg.once("error", reject);
    ffmpeg.once("close", code => {
      if (code === 0) resolve();
      else reject(new Error(errorOutput.trim() || `FFmpeg exited with code ${code}`));
    });
  });

  try {
    for (let frame = 0; frame < frameCount; frame++) {
      const canvas = drawInfoCard(data, profile, frame / frameCount);
      const rgba = canvas.getContext("2d").getImageData(0, 0, width, height).data;
      const rawFrame = Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength);
      if (!ffmpeg.stdin.write(rawFrame)) await once(ffmpeg.stdin, "drain");
    }
    ffmpeg.stdin.end();
    await finished;
    return Buffer.concat(output);
  } catch (error) {
    ffmpeg.kill("SIGKILL");
    throw error;
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "N/A";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function drawInfoCard(data, profile, phase = 0) {
  const width = 1500;
  const height = 1050;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.lang = "bn";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#050916");
  bg.addColorStop(0.48, "#10172d");
  bg.addColorStop(1, "#080b18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glowA = ctx.createRadialGradient(260, 120, 20, 260, 120, 560);
  glowA.addColorStop(0, "rgba(0,220,255,0.28)");
  glowA.addColorStop(1, "rgba(0,220,255,0)");
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(1300, 850, 20, 1300, 850, 520);
  glowB.addColorStop(0, "rgba(177,75,255,0.24)");
  glowB.addColorStop(1, "rgba(177,75,255,0)");
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  // Animated neon dashes orbit the full outer frame.
  ctx.save();
  roundedRect(ctx, 24, 24, width - 48, height - 48, 42);
  ctx.strokeStyle = "rgba(78,225,255,0.30)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.setLineDash([190, 470]);
  ctx.lineDashOffset = -phase * 6600;
  ctx.strokeStyle = "#b8fbff";
  ctx.lineWidth = 8;
  ctx.shadowColor = "#20dfff";
  ctx.shadowBlur = 32;
  ctx.stroke();
  ctx.setLineDash([90, 570]);
  ctx.lineDashOffset = phase * 6600;
  ctx.strokeStyle = "#c88bff";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#bd79ff";
  ctx.shadowBlur = 25;
  ctx.stroke();
  ctx.restore();

  glassPanel(ctx, 58, 54, 1384, 150, "#36e6ff", phase, 0);
  text(ctx, "NIJHUM WHATSAPP BOT", 100, 112, 58, "#ffffff", true);
  text(ctx, "ULTRA SYSTEM • LIVE HOST INFORMATION", 104, 164, 25, "#65eaff", true);

  // Bright orbiting daylight rings around the profile photo.
  const cx = 1190;
  const cy = 455;
  const radius = 188;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 15, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(70,232,255,0.30)";
  ctx.lineWidth = 7;
  ctx.stroke();
  for (let ring = 0; ring < 3; ring++) {
    const startAngle = phase * Math.PI * 2 + ring * (Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 15 + ring * 5, startAngle, startAngle + Math.PI * 0.72);
    ctx.strokeStyle = ring === 1 ? "#ffffff" : (ring === 2 ? "#c88bff" : "#46e8ff");
    ctx.lineWidth = ring === 1 ? 8 : 6;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 24 + 18 * (0.5 + 0.5 * Math.sin(phase * Math.PI * 2 + ring));
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  if (profile) {
    const scale = Math.max((radius * 2) / profile.width, (radius * 2) / profile.height);
    const sw = profile.width * scale;
    const sh = profile.height * scale;
    ctx.drawImage(profile, cx - sw / 2, cy - sh / 2, sw, sh);
  } else {
    ctx.fillStyle = "#1d3150";
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    text(ctx, "BOT", cx, cy, 76, "#ffffff", true, "center");
  }
  ctx.restore();

  glassPanel(ctx, 940, 690, 500, 245, "#bd79ff", phase, 8);
  text(ctx, data.botName, 1190, 750, 34, "#ffffff", true, "center", 430);
  text(ctx, "OWNER  •  " + data.ownerPlain, 1190, 810, 29, "#ffffff", false, "center", 440);
  text(ctx, "BOT NUMBER  •  " + data.botNumber, 1190, 860, 23, "#ffffff", true, "center", 440);
  text(ctx, "PREFIX  •  " + data.prefix, 1190, 902, 23, "#69f3ff", true, "center");

  const cards = [
    { x: 58, y: 240, w: 405, h: 205, title: "RUN TIME", lines: [data.uptime, "PROCESS ID  •  " + data.pid], color: "#32e6ff" },
    { x: 485, y: 240, w: 405, h: 205, title: "MEMORY USAGE", lines: ["HEAP  •  " + data.heapUsed + " / " + data.heapTotal, "RSS  •  " + data.rss], color: "#ffbd59" },
    { x: 58, y: 470, w: 405, h: 205, title: "CPU & HOST", lines: ["CORES  •  " + data.cores, "LOAD  •  " + data.cpuLoad], color: "#76f0a4" },
    { x: 485, y: 470, w: 405, h: 205, title: "RUNTIME", lines: ["NODE  •  " + data.node, "PLATFORM  •  " + data.platform + " / " + data.arch], color: "#c28aff" },
    { x: 58, y: 700, w: 405, h: 205, title: "CONNECTION", lines: [data.connection, "SESSION  •  " + data.session], color: "#ff75b8" },
    { x: 485, y: 700, w: 405, h: 205, title: "LIVE DETAILS", lines: ["PING  •  " + data.ping + " ms", "TIME  •  " + data.dateTime], color: "#ffe16b" }
  ];

  for (let cardIndex = 0; cardIndex < cards.length; cardIndex++) {
    const card = cards[cardIndex];
    glassPanel(ctx, card.x, card.y, card.w, card.h, card.color, phase, cardIndex + 1);
    text(ctx, card.title, card.x + 28, card.y + 48, 27, card.color, true);
    text(ctx, card.lines[0], card.x + 28, card.y + 105, 25, "#ffffff", true, "left", card.w - 56);
    text(ctx, card.lines[1], card.x + 28, card.y + 155, 21, "#ffffff", true, "left", card.w - 56);
  }

  text(ctx, "POWERED BY SIYAM HASAN", 750, 990, 28, "#ffffff", true, "center");
  text(ctx, "SMART GLASS • REAL-TIME WHATSAPP BOT DASHBOARD", 750, 1020, 17, "#72eaff", true, "center");

  return canvas;
}

export default {
  config: {
    name: "upinfo",
    aliases: ["botinfo", "hostinfo"],
    version: "16.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: { en: "Premium WhatsApp bot host information card" },
    longDescription: { en: "Show WhatsApp connection, host, runtime, memory and system information." },
    category: "system",
    guide: "{pn}"
  },

  onStart: async function ({ sock, message, jid, reply }) {
    try {
      await registerCanvasFonts();

      const startedAt = Date.now();
      const memory = process.memoryUsage();
      const cpu = os.cpus();
      const botId = String(sock.user?.id || "");
      const botNumber = botId.split("@")[0].split(":")[0] || "Not connected";
      const dateTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date());

      let profile = null;
      const profileSources = [
        "https://tmpfiles.org/dl/wjAUI54nXPhD/catbox_1796900020258.jpg"
      ];

      // If the supplied temporary image link is unavailable, use the bot's
      // current WhatsApp profile photo as a reliable visual fallback.
      try {
        const imageResponse = await axios.get(profileSources[0], {
          responseType: "arraybuffer",
          timeout: 30000,
          maxContentLength: 12 * 1024 * 1024,
          maxBodyLength: 12 * 1024 * 1024,
          maxRedirects: 8,
          headers: {
            "User-Agent": "Mozilla/5.0",
            Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
          }
        });
        const imageBuffer = Buffer.from(imageResponse.data);
        profile = await loadImage(imageBuffer);
        console.info("[UPINFO] Loaded custom profile image:", imageResponse.request?.res?.responseUrl || profileSources[0]);
      } catch (imageError) {
        console.warn("[UPINFO] Custom profile image failed; trying WhatsApp bot photo:", imageError.message);
      }

      if (!profile && sock.user?.id && typeof sock.profilePictureUrl === "function") {
        try {
          const botPhotoUrl = await sock.profilePictureUrl(sock.user.id, "image");
          const imageResponse = await axios.get(botPhotoUrl, {
            responseType: "arraybuffer",
            timeout: 20000,
            maxContentLength: 12 * 1024 * 1024,
            maxBodyLength: 12 * 1024 * 1024,
            headers: { "User-Agent": "Mozilla/5.0" }
          });
          profile = await loadImage(Buffer.from(imageResponse.data));
          console.info("[UPINFO] Loaded WhatsApp bot profile photo as fallback.");
        } catch (fallbackError) {
          console.warn("[UPINFO] WhatsApp profile photo fallback failed:", fallbackError.message);
        }
      }

      const data = {
        botName: MAIN_SETTINGS.bot_name || "WhatsApp Bot",
        owner: MAIN_SETTINGS.owner_name || "Owner",
        ownerPlain: plainOwnerName(MAIN_SETTINGS.owner_name || "SIYAM-HASAN"),
        botNumber,
        prefix: CONFIG.PREFIX || ",",
        uptime: formatUptime(process.uptime()),
        pid: process.pid,
        heapUsed: formatBytes(memory.heapUsed),
        heapTotal: formatBytes(memory.heapTotal),
        rss: formatBytes(memory.rss),
        cores: cpu.length,
        cpuLoad: os.loadavg().map(value => value.toFixed(2)).join(" / "),
        node: process.version,
        platform: os.platform(),
        arch: os.arch(),
        connection: sock.user ? "CONNECTED • WHATSAPP ONLINE" : "NOT CONNECTED",
        session: sock.user ? "ACTIVE" : "WAITING",
        ping: Number.isFinite(Number(message?.messageTimestamp)) && Number(message.messageTimestamp) > 0
          ? Math.max(0, Date.now() - Number(message.messageTimestamp) * 1000)
          : 0,
        dateTime
      };

      const animation = await createAnimatedInfoVideo(data, profile);
      await sock.sendMessage(
        jid,
        {
          video: animation,
          mimetype: "video/mp4",
          gifPlayback: true,
          caption:
            "⚡ NIJHUM WHATSAPP BOT • SYSTEM INFO\n" +
            "🟢 Connection: " + data.connection + "\n" +
            "⏱️ Uptime: " + data.uptime + "\n" +
            "🧠 RAM (RSS): " + data.rss + "\n" +
            "⚙️ Node.js: " + data.node + "\n" +
            "👑 Owner: " + data.owner
        },
        { quoted: message }
      );
      console.info("[UPINFO] Card generated by", AUTHOR, "in", Date.now() - startedAt, "ms");
    } catch (error) {
      console.error("[UPINFO COMMAND ERROR]", error);
      if (typeof reply === "function") {
        return reply("❌ Upinfo কার্ড তৈরি করতে সমস্যা হয়েছে: " + String(error.message || error).slice(0, 180));
      }
      return sock.sendMessage(jid, { text: "❌ Upinfo কার্ড তৈরি করতে সমস্যা হয়েছে।" }, { quoted: message });
    }
  }
};
