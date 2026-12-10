// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp Welcome System - Telegram V7 design adapted for Baileys.

import fs from "fs-extra";
import path from "path";
import os from "node:os";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";
import { AUTHOR, CONFIG } from "../../config.js";
import { getGroup } from "../../database/groups.js";

const execFileAsync = promisify(execFile);
const WIDTH = 1280;
const HEIGHT = 720;
const FRAME_COUNT = 24;
const FRAME_RATE = 12;
const SPECIAL_GROUP_JID = process.env.SPECIAL_WELCOME_GROUP || "";
const CYCLE_FILE = path.join(CONFIG.DATABASE_DIR || "database", "welcome-cycle.json");

const palettes = [
  { a: "#00eaff", b: "#8b5cff", c: "#ff39c8", bg: "#080d22" },
  { a: "#ffb52e", b: "#ff3d7f", c: "#7c4dff", bg: "#160b1b" },
  { a: "#35ff9a", b: "#00b8ff", c: "#b5f7ff", bg: "#06191d" },
  { a: "#ff4d4d", b: "#ffb347", c: "#ff4fd8", bg: "#1c0913" },
  { a: "#d9f2ff", b: "#6d7cff", c: "#c45cff", bg: "#090d20" }
];

const SPECIAL_RULES = `📢 স্বাগতম @USER

『░⃟̎̎̎̎̐𝄞𝐅𝐑𝐈𝐄𝐍𝐃𝐒' 𝄟≛⃝𝐕𝐈𝐃𝐄𝐎≛⃝𝄟𝐁𝐎𝐗░⃟̎̎̎̎̐』

          📜 𝐕𝐈𝐃𝐄𝐎 𝐁𝐎𝐗 𝐑𝐔𝐋𝐄𝐒

⚠️ গ্রুপে থাকলে নিচের নিয়মগুলো অবশ্যই মেনে চলতে হবে।

1️⃣ শুধুমাত্র ভিডিও দেওয়া যাবে।
2️⃣ ১৮+ বা অশ্লীল কোনো ভিডিও/কনটেন্ট সম্পূর্ণ নিষিদ্ধ।
3️⃣ অপ্রয়োজনীয় মেনশন (@) অথবা স্পিকার সম্পূর্ণ নিষিদ্ধ।
4️⃣ ইনবক্সে বিরক্ত করা বা গ্রুপ থেকে ইনবক্সে ডাকা যাবে না।
5️⃣ গালাগালি, ঝগড়া, অপমানজনক ভাষা ও ধর্মীয়/রাজনৈতিক বিতর্ক নিষিদ্ধ।
6️⃣ স্প্যাম, ফ্লাড বা একই পোস্ট বারবার দেওয়া যাবে না।
7️⃣ অন্য গ্রুপ বা পেজের অযথা প্রচার নিষিদ্ধ।
8️⃣ একটি ভিডিওতে কমপক্ষে ৫টি রিয়্যাক্ট না হওয়া পর্যন্ত দ্বিতীয় ভিডিও দেওয়া নিষিদ্ধ।
9️⃣ অ্যাডমিন বা মডারেটরের সিদ্ধান্ত সবাইকে সম্মান করতে হবে।
🔟 কোনো সমস্যা হলে সরাসরি অ্যাডমিনের সাথে যোগাযোগ করুন।
1️⃣1️⃣ নিয়ম ভঙ্গ করলে কিক বা রিমুভ করা হতে পারে।

━━━━━━━━━━━━━━━━━━
𝗢𝗪𝗡𝗘𝗥 ➜ 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦`;

function asJid(value) {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";

  const candidates = [
    value.id,
    value.jid,
    value.phoneNumber,
    value.lid,
    value.participant,
    value.user?.id,
    value.id?._serialized,
    value._serialized
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    if (candidate && typeof candidate === "object" && typeof candidate._serialized === "string") {
      return candidate._serialized.trim();
    }
  }
  return "";
}

function normalizeJid(value) {
  return asJid(value).split(":")[0].trim().toLowerCase();
}

function getNumber(jid = "") {
  return asJid(jid).split("@")[0].split(":")[0];
}

function isBotJid(jid, botJid) {
  return Boolean(normalizeJid(jid) && normalizeJid(jid) === normalizeJid(botJid));
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function displayName(name, jid) {
  const clean = String(name || "").trim();
  return clean || getNumber(jid) || "Unknown";
}

async function nextWelcomeCycle(groupJid) {
  await fs.ensureDir(path.dirname(CYCLE_FILE));
  let state = {};
  try {
    const parsed = await fs.readJson(CYCLE_FILE);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) state = parsed;
  } catch {}

  const index = Number.isInteger(state[groupJid]) && state[groupJid] >= 0 ? state[groupJid] : 0;
  state[groupJid] = index + 1;
  const tempFile = CYCLE_FILE + ".tmp";
  await fs.writeJson(tempFile, state, { spaces: 2 });
  await fs.move(tempFile, CYCLE_FILE, { overwrite: true });

  return {
    index,
    mediaType: index % 2 === 0 ? "gif" : "image",
    palette: palettes[index % palettes.length],
    designIndex: index % 4
  };
}

async function downloadImage(url) {
  if (!url) return null;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > 10 * 1024 * 1024) throw new Error("Invalid image size");
    return await loadImage(buffer);
  } catch (error) {
    console.error("[WELCOME] Image download error:", error.message);
    return null;
  }
}

async function getProfileImage(sock, jid) {
  try {
    if (!jid) return null;
    const url = await sock.profilePictureUrl(jid, "image");
    return await downloadImage(url);
  } catch {
    return null;
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAvatar(ctx, image, x, y, radius, palette, phase, seed, fallbackText) {
  ctx.save();
  const pulse = Math.sin(phase * 0.48 + seed) * 8;
  const ringRadius = radius + 14 + pulse;
  const gradient = ctx.createLinearGradient(x - ringRadius, y - ringRadius, x + ringRadius, y + ringRadius);
  gradient.addColorStop(0, palette.a);
  gradient.addColorStop(0.5, palette.b);
  gradient.addColorStop(1, palette.c);
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 28 + Math.abs(pulse);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  if (image) {
    const scale = Math.max((radius * 2) / image.width, (radius * 2) / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  } else {
    ctx.fillStyle = "#17223d";
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = getCanvasFont(76, "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(fallbackText || "?").trim().charAt(0).toUpperCase(), x, y);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,.98)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, radius + 1, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 64; i++) {
    const angle = (Math.PI * 2 * i) / 64 + phase * 0.075;
    const wave = 8 + Math.abs(Math.sin(i * 1.7 + phase * 0.52 + seed)) * 26;
    const inner = radius + 25 + pulse;
    ctx.strokeStyle = i % 2 === 0 ? palette.a : palette.c;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * (inner + wave), y + Math.sin(angle) * (inner + wave));
    ctx.stroke();
  }
  ctx.restore();
}

function fitText(ctx, text, maxWidth, startSize, minSize = 20) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = getCanvasFont(size, "bold");
    if (ctx.measureText(text).width <= maxWidth) break;
    size--;
  }
  return size;
}

function drawName(ctx, name, x, y, palette, maxWidth = 300) {
  const clean = String(name || "Unknown").replace(/\s+/g, " ").trim();
  const words = clean.split(" ");
  const lines = [];
  let line = "";
  ctx.font = getCanvasFont(30, "bold");
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length > 2) {
    lines.length = 2;
    let last = lines[1];
    while (last.length > 3 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    lines[1] = last + "…";
  }
  const startY = y - ((lines.length - 1) * 19);
  lines.forEach((part, index) => {
    const size = fitText(ctx, part, maxWidth, 30, 20);
    ctx.font = getCanvasFont(size, "bold");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = palette.a;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0,0,0,.9)";
    ctx.strokeText(part, x, startY + index * 38, maxWidth);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(part, x, startY + index * 38, maxWidth);
  });
  ctx.shadowBlur = 0;
}

function drawFrame(ctx, frame, data) {
  const { palette, addedBy, newcomer, memberNo, photos, designIndex } = data;
  const t = frame;
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, palette.bg);
  bg.addColorStop(0.55, "#10152f");
  bg.addColorStop(1, "#070914");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 12; i++) {
    const x = (i * 137 + t * 13) % WIDTH;
    const y = 40 + (i % 4) * 175;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 145);
    glow.addColorStop(0, palette.b + "55");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 145, y - 145, 290, 290);
  }

  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = palette.a;
  ctx.fillStyle = palette.c;
  ctx.lineWidth = 4;
  if (designIndex % 4 === 0) {
    for (let i = 0; i < 9; i++) {
      const offset = (i * 170 + t * 7) % (WIDTH + 220);
      ctx.beginPath(); ctx.moveTo(offset - 110, 55); ctx.lineTo(offset + 80, HEIGHT - 55); ctx.stroke();
    }
  } else if (designIndex % 4 === 1) {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(WIDTH / 2, HEIGHT / 2, 120 + i * 75 + Math.sin(t / 5 + i) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (designIndex % 4 === 2) {
    for (let i = 0; i < 14; i++) {
      const x = (i * 103 + 45) % WIDTH; const y = (i * 71 + 55) % HEIGHT;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.strokeRect(-18, -18, 36, 36); ctx.restore();
    }
  } else {
    for (let x = 75; x < WIDTH; x += 95) for (let y = 75; y < HEIGHT; y += 95) {
      ctx.beginPath(); ctx.arc(x, y, 3 + Math.abs(Math.sin(t / 5 + x)) * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor = palette.a; ctx.shadowBlur = 30;
  const border = ctx.createLinearGradient(20, 20, WIDTH - 20, HEIGHT - 20);
  border.addColorStop(0, palette.a); border.addColorStop(0.5, "#ffffff"); border.addColorStop(1, palette.c);
  ctx.strokeStyle = border; ctx.lineWidth = 16;
  roundedRect(ctx, 18, 18, WIDTH - 36, HEIGHT - 36, 42); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 3;
  if (designIndex % 2 === 0) { roundedRect(ctx, 40, 40, WIDTH - 80, HEIGHT - 80, 30); ctx.stroke(); }
  else { ctx.setLineDash([26, 14]); roundedRect(ctx, 42, 42, WIDTH - 84, HEIGHT - 84, 52); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();

  const positions = [[245, 640, 1035], [300, 640, 980], [245, 640, 1035], [330, 640, 950]][designIndex % 4];
  const [addedX, groupX, newcomerX] = positions;
  drawAvatar(ctx, photos.addedBy, addedX, 190, 82, palette, t, 0.2, addedBy);
  drawAvatar(ctx, photos.group, groupX, 190, 82, palette, t, 1.8, "G");
  drawAvatar(ctx, photos.newcomer, newcomerX, 190, 82, palette, t, 3.4, newcomer);

  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffffff";
  ctx.shadowColor = palette.b; ctx.shadowBlur = 18; ctx.font = getCanvasFont(35, "bold");
  ctx.fillText("＋", (addedX + groupX) / 2, 190); ctx.fillText("＋", (groupX + newcomerX) / 2, 190);
  ctx.shadowBlur = 0;

  drawName(ctx, addedBy, addedX, 355, palette, 330);
  ctx.font = getCanvasFont(30, "bold"); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.shadowColor = palette.b; ctx.shadowBlur = 12; ctx.fillText("GROUP", groupX, 355); ctx.shadowBlur = 0;
  drawName(ctx, newcomer, newcomerX, 355, palette, 330);

  const titleText = ["WELCOME", "WELCOME!", "HELLO!", "NEW MEMBER!"][designIndex % 4];
  const titleSize = fitText(ctx, titleText, 850, 112, 72);
  ctx.font = getCanvasFont(titleSize, "bold"); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = palette.a; ctx.shadowBlur = 30; ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff";
  ctx.strokeText(titleText, WIDTH / 2, 475);
  const titleGradient = ctx.createLinearGradient(230, 415, 1050, 525);
  titleGradient.addColorStop(0, "#ffffff"); titleGradient.addColorStop(0.45, palette.a); titleGradient.addColorStop(1, palette.c);
  ctx.fillStyle = titleGradient; ctx.fillText(titleText, WIDTH / 2, 475); ctx.shadowBlur = 0;

  ctx.fillStyle = "rgba(3,8,22,.92)"; ctx.strokeStyle = palette.b; ctx.lineWidth = 4;
  roundedRect(ctx, 135, 555, 1010, 115, 24); ctx.fill(); ctx.stroke();
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = getCanvasFont(27, "bold"); ctx.fillStyle = "#ffffff";
  ctx.fillText("ADDED BY  •  " + addedBy, WIDTH / 2, 592, 950);
  ctx.fillStyle = palette.a; ctx.font = getCanvasFont(25, "bold");
  const footer = String(memberNo).endsWith(" JOINED") ? "TOTAL JOINED  •  " + memberNo : "MEMBER #" + memberNo;
  ctx.fillText(footer, WIDTH / 2, 635, 950);
}

async function createWelcomeMedia(data, mediaType) {
  await registerCanvasFonts();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "rj-welcome-"));
  try {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");
    if (mediaType === "gif" && ffmpegPath) {
      for (let frame = 0; frame < FRAME_COUNT; frame++) {
        drawFrame(ctx, frame, data);
        await fs.writeFile(path.join(tempDir, `frame-${String(frame).padStart(3, "0")}.png`), canvas.toBuffer("image/png"));
      }
      const gifPath = path.join(tempDir, "welcome.mp4");
      await execFileAsync(ffmpegPath, [
        "-y", "-framerate", String(FRAME_RATE), "-i", path.join(tempDir, "frame-%03d.png"),
        "-vf", "fps=12,scale=1280:-1:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-movflags", "+faststart", "-an", gifPath
      ], { timeout: 60000, maxBuffer: 10 * 1024 * 1024 });
      return { buffer: await fs.readFile(gifPath), mimetype: "video/mp4", animated: true };
    }
    drawFrame(ctx, 0, data);
    return { buffer: canvas.toBuffer("image/png"), mimetype: "image/png", animated: false };
  } finally {
    await fs.remove(tempDir).catch(() => {});
  }
}

async function sendBotJoinNotice(sock, groupJid, groupName, memberCount) {
  const prefix = CONFIG.PREFIX || "/";
  const caption =
    `✨ 𝗕𝗢𝗧 𝗖𝗢𝗡𝗡𝗘𝗖𝗧𝗘𝗗 ✨\n━━━━━━━━━━━━━━━━━━\n👋 হ্যালো সবাই!\n\n🤖 আমি ${CONFIG.BOT_NAME}\n❤️ আমাকে গ্রুপে Add করার জন্য ধন্যবাদ।\n\n📌 𝗚𝗥𝗢𝗨𝗣 𝗜𝗡𝗙𝗢\n» 👥 MEMBERS: ${memberCount}\n» 🏷️ GROUP: ${groupName}\n» 🤖 PREFIX: ${prefix}\n\n📖 𝗚𝗘𝗧 𝗦𝗧𝗔𝗥𝗧𝗘𝗗\n» ${prefix}help — সকল কমান্ড দেখুন\n» ${prefix}bot — বটের তথ্য দেখুন\n\n👑 𝗢𝗪𝗡𝗘𝗥 : 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦\n🌸 সবাইকে স্বাগতম!`;
  try {
    await sock.sendMessage(groupJid, { image: { url: randomItem(["https://i.imgur.com/y5a5BBP.jpeg", "https://i.imgur.com/586Aq55.jpeg"]) }, caption });
  } catch (error) {
    console.error("[WELCOME] Bot join image failed:", error.message);
    await sock.sendMessage(groupJid, { text: caption });
  }
}

async function sendMemberWelcome({ sock, groupJid, participant, groupName, memberCount, adderJid, cycle }) {
  let userName = displayName(await sock.getName?.(participant).catch?.(() => ""), participant);
  let adderName = adderJid ? displayName(await sock.getName?.(adderJid).catch?.(() => ""), adderJid) : "Unknown";
  const [groupImage, userImage, adderImage] = await Promise.all([
    getProfileImage(sock, groupJid), getProfileImage(sock, participant), getProfileImage(sock, adderJid)
  ]);

  const data = {
    palette: cycle.palette,
    designIndex: cycle.designIndex,
    addedBy: adderName,
    newcomer: userName,
    memberNo: memberCount || "—",
    photos: { addedBy: adderImage, group: groupImage, newcomer: userImage }
  };

  const caption =
    "🎉 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎 𝐎𝐔𝐑 𝐆𝐑𝐎𝐔𝐏 🎉\n\n" +
    "🌸 নতুন একজন সদস্য আমাদের পরিবারের সাথে যুক্ত হয়েছে!\n\n" +
    `👤 𝐍𝐄𝐖 𝐌𝐄𝐌𝐁𝐄𝐑: ${userName}\n` +
    `➕ 𝐀𝐃𝐃𝐄𝐃 𝐁𝐘: ${adderName}\n` +
    `👥 𝐆𝐑𝐎𝐔𝐏: ${groupName}\n` +
    `🔢 𝐌𝐄𝐌𝐁𝐄𝐑 𝐍𝐎: ${memberCount || "—"}\n\n` +
    "━━━━━━━━━━━━━━━\n💖 তোমাদের সবাইকে আমাদের ছোট্ট পরিবারে স্বাগতম!\n" +
    "✨ সবার সাথে ভালো ব্যবহার করবে এবং গ্রুপের নিয়ম মেনে চলবে।\n🦋 𝐄𝐍𝐉𝐎𝐘 𝐘𝐎𝐔𝐑 𝐒𝐓𝐀𝐘!\n" +
    "━━━━━━━━━━━━━━━\n👑 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦";

  let media;
  try {
    media = await createWelcomeMedia(data, cycle.mediaType);
  } catch (error) {
    console.error("[WELCOME] Media generation failed:", error.message);
    media = await createWelcomeMedia(data, "image");
  }

  // WhatsApp GIFs are sent as MP4 video messages with gifPlayback enabled.
  // Sending an MP4 buffer under the "image" key makes Baileys reject the media,
  // after which the event handler can only deliver its text fallback.
  if (media.animated && media.mimetype === "video/mp4") {
    try {
      await sock.sendMessage(groupJid, {
        video: media.buffer,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption,
        mentions: [participant]
      });
      console.info("[WELCOME] Animated welcome GIF-style video sent:", participant);
      return;
    } catch (animatedError) {
      console.error("[WELCOME] Animated media send failed; falling back to welcome image:", animatedError.message);
      // Keep the welcome card visible even if WhatsApp rejects the animated MP4.
      media = await createWelcomeMedia(data, "image");
    }
  }

  await sock.sendMessage(groupJid, {
    image: media.buffer,
    mimetype: "image/png",
    caption,
    mentions: [participant]
  });
  console.info("[WELCOME] Welcome image sent:", participant);
}

export default {
  config: {
    name: "welcome",
    event: "group-participants.update",
    version: "4.0.0",
    author: AUTHOR,
    description: "Animated GIF / image welcome card for new WhatsApp group members"
  },

  onStart: async ({ sock, data }) => {
    if (!data || data.action !== "add" || !data.id) return;
    const groupJid = asJid(data.id);
    if (!groupJid.endsWith("@g.us")) return;

    const participants = (Array.isArray(data.participants) ? data.participants : [])
      .map(asJid)
      .filter(jid => jid && (jid.endsWith("@s.whatsapp.net") || jid.endsWith("@lid")));

    if (!participants.length) {
      console.warn("[WELCOME] Add event had no usable participant JIDs:", JSON.stringify(data.participants));
      return;
    }

    try {
      let groupName = "WhatsApp Group";
      let memberCount = 0;
      try {
        const metadata = await sock.groupMetadata(groupJid);
        groupName = metadata.subject || groupName;
        memberCount = metadata.participants?.length || 0;
      } catch (error) {
        console.error("[WELCOME] Metadata error:", error.message);
      }

      const botJid = asJid(sock.user?.id);
      const botAdded = participants.some(participant => isBotJid(participant, botJid));
      if (botAdded) await sendBotJoinNotice(sock, groupJid, groupName, memberCount);

      const groupSettings = await getGroup(groupJid);
      if (groupSettings?.welcome === false) return;

      const adderJid = asJid(data.author);
      if (SPECIAL_GROUP_JID && groupJid === SPECIAL_GROUP_JID) {
        for (const participant of participants) {
          if (isBotJid(participant, botJid)) continue;
          await sock.sendMessage(groupJid, {
            text: SPECIAL_RULES.replace("USER", getNumber(participant)),
            mentions: [participant]
          });
        }
        return;
      }

      const newMembers = participants.filter(participant => !isBotJid(participant, botJid));
      if (!newMembers.length) return;

      const cycle = await nextWelcomeCycle(groupJid);
      for (let index = 0; index < newMembers.length; index++) {
        const participant = newMembers[index];
        try {
          await sendMemberWelcome({
            sock, groupJid, participant, groupName,
            memberCount: memberCount ? memberCount - newMembers.length + index + 1 : 0,
            adderJid, cycle: {
              ...cycle,
              mediaType: index === 0 ? cycle.mediaType : "image"
            }
          });
        } catch (error) {
          console.error(`[WELCOME] Failed for ${participant}:`, error.message);
          try {
            await sock.sendMessage(groupJid, {
              text: `🎉 Welcome @${getNumber(participant)}! গ্রুপে স্বাগতম।`,
              mentions: [participant]
            });
          } catch (sendError) {
            console.error("[WELCOME] Text fallback failed:", sendError.message);
          }
        }
      }
    } catch (error) {
      console.error("[WELCOME EVENT ERROR]:", error);
    }
  }
};
