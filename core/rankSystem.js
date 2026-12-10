// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readData, writeData } from "../database/index.js";
import { getConfiguredRole } from "../config.js";
import { registerCanvasFonts, getCanvasFont } from "./canvasFonts.js";

const DB_NAME = "rank-system";
const XP_PER_LEVEL = 5;
let storeCache = null;
let saveQueue = Promise.resolve();
const seenMessages = globalThis.rjRankSeenMessages instanceof Set
  ? globalThis.rjRankSeenMessages
  : (globalThis.rjRankSeenMessages = new Set());

function normalizeJid(value) {
  return String(value || "").trim().toLowerCase().replace(/:[0-9]+(?=@)/, "");
}

export function levelFromXP(xp) {
  const safeXP = Math.max(0, Number(xp) || 0);
  return Math.floor((1 + Math.sqrt(1 + (8 * safeXP) / XP_PER_LEVEL)) / 2);
}

export function xpForLevel(level) {
  const safeLevel = Math.max(0, Number(level) || 0);
  return Math.ceil((safeLevel * (safeLevel + 1) * XP_PER_LEVEL) / 2);
}

async function getStore() {
  if (!storeCache) {
    const saved = await readData(DB_NAME, {});
    storeCache = {
      users: saved?.users && typeof saved.users === "object" ? saved.users : {},
      groups: saved?.groups && typeof saved.groups === "object" ? saved.groups : {}
    };
  }
  return storeCache;
}

async function persistStore(store) {
  saveQueue = saveQueue.then(() => writeData(DB_NAME, store)).catch(error => {
    console.error("[RANK] Database save failed:", error);
  });
  return saveQueue;
}

function nameFromContext(context) {
  return String(context.pushName || context.message?.pushName || "").trim();
}

export async function recordRankMessage(context) {
  const messageId = context.message?.key?.id;
  const sender = normalizeJid(context.senderJid || context.senderUid);
  if (!sender || context.message?.key?.fromMe) return null;

  const uniqueKey = messageId ? `${context.jid}:${messageId}` : "";
  if (uniqueKey && seenMessages.has(uniqueKey)) return null;
  if (uniqueKey) {
    seenMessages.add(uniqueKey);
    if (seenMessages.size > 5000) seenMessages.delete(seenMessages.values().next().value);
  }

  const store = await getStore();
  const previous = store.users[sender] || {};
  const oldXP = Math.max(0, Number(previous.xp) || 0);
  const oldLevel = levelFromXP(oldXP);
  const newXP = oldXP + 1;
  const name = nameFromContext(context) || previous.name || "WhatsApp User";

  store.users[sender] = {
    ...previous,
    jid: sender,
    name,
    xp: newXP,
    messages: Math.max(0, Number(previous.messages) || 0) + 1,
    lastSeen: Date.now()
  };

  await persistStore(store);
  return { user: store.users[sender], oldLevel, newLevel: levelFromXP(newXP) };
}

export async function getRankStats(jid) {
  const store = await getStore();
  const key = normalizeJid(jid);
  const user = store.users[key] || { jid: key, name: "WhatsApp User", xp: 0, messages: 0 };
  const xp = Math.max(0, Number(user.xp) || 0);
  const level = levelFromXP(xp);
  const sorted = Object.values(store.users).sort((a, b) =>
    (Number(b.xp) || 0) - (Number(a.xp) || 0)
  );
  const index = sorted.findIndex(item => normalizeJid(item.jid) === key);
  const currentLevelXP = xpForLevel(level);
  const nextLevelXP = xpForLevel(level + 1);
  const progress = nextLevelXP > currentLevelXP
    ? Math.max(0, Math.min(1, (xp - currentLevelXP) / (nextLevelXP - currentLevelXP)))
    : 0;

  return {
    user,
    xp,
    level,
    rank: index >= 0 ? index + 1 : sorted.length + 1,
    totalUsers: sorted.length,
    messages: Math.max(0, Number(user.messages) || 0),
    currentLevelXP,
    nextLevelXP,
    remainingXP: Math.max(0, nextLevelXP - xp),
    progress
  };
}

export async function setRankupEnabled(groupJid, enabled) {
  const store = await getStore();
  store.groups[normalizeJid(groupJid)] = { rankup: Boolean(enabled) };
  await persistStore(store);
}

export async function isRankupEnabled(groupJid) {
  const store = await getStore();
  return store.groups[normalizeJid(groupJid)]?.rankup === true;
}

export async function resolveRankTarget(context) {
  const message = context.message || {};
  let targetJid = "";
  let name = "";

  let quotedContext = null;
  let content = message.message;
  for (let i = 0; i < 8 && content; i++) {
    const next = content.ephemeralMessage?.message || content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message || content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage"]) {
    if (content?.[type]?.contextInfo) {
      quotedContext = content[type].contextInfo;
      break;
    }
  }

  if (quotedContext?.participant || quotedContext?.participantAlt) {
    targetJid = quotedContext.participantAlt || quotedContext.participant;
  } else if (Array.isArray(context.mentionedJid) && context.mentionedJid.length) {
    targetJid = context.mentionedJid[0];
  } else if (context.args?.[0]) {
    const raw = String(context.args[0]).replace(/^@/, "");
    if (raw.includes("@")) targetJid = raw;
    else if (/^\+?[0-9]{7,15}$/.test(raw)) targetJid = raw.replace(/\D/g, "") + "@s.whatsapp.net";
  } else {
    targetJid = context.senderJid || context.senderUid;
    name = nameFromContext(context);
  }

  if (!targetJid) return null;

  const rawTarget = normalizeJid(targetJid);
  try {
    const mapped = await context.sock.signalRepository?.lidMapping?.getPNForLID?.(rawTarget);
    if (mapped) targetJid = mapped;
  } catch {}

  targetJid = normalizeJid(targetJid);
  const cache = globalThis.whatsappContactNames;
  if (cache instanceof Map) {
    name = name || cache.get(targetJid) || cache.get(rawTarget) || "";
  }

  if (!name && context.isGroup) {
    try {
      const metadata = await context.sock.groupMetadata(context.jid);
      const participant = metadata.participants?.find(item =>
        normalizeJid(item.id) === targetJid || normalizeJid(item.lid) === rawTarget
      );
      name = participant?.name || participant?.notify || participant?.verifiedName || "";
    } catch {}
  }

  if (!name && typeof context.sock.getName === "function") {
    try { name = await context.sock.getName(targetJid); } catch {}
  }

  const store = await getStore();
  name = name || store.users[targetJid]?.name || store.users[rawTarget]?.name || "";
  return { jid: targetJid, name: String(name || "WhatsApp User").trim() };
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

function drawText(ctx, value, x, y, size, color, bold = false, align = "left", maxWidth) {
  ctx.save();
  ctx.font = getCanvasFont(size, bold ? "bold" : "normal");
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fillText(String(value), x, y, maxWidth);
  ctx.restore();
}

export async function createRankCard(sock, target, stats, options = {}) {
  await registerCanvasFonts();
  const width = 1500;
  const height = 1000;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.lang = "bn";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#050817");
  bg.addColorStop(0.52, "#10162d");
  bg.addColorStop(1, "#050b16");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  for (const [x, y, color] of [[180, 160, "rgba(0,220,255,0.20)"], [1320, 820, "rgba(191,90,255,0.20)"]]) {
    const glow = ctx.createRadialGradient(x, y, 10, x, y, 520);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  roundedRect(ctx, 28, 28, width - 56, height - 56, 38);
  ctx.fillStyle = "rgba(5,12,28,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(57,226,255,0.65)";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#27dfff";
  ctx.shadowBlur = 22;
  ctx.stroke();
  ctx.shadowBlur = 0;

  drawText(ctx, options.title || "CYBER • PROFILE RANK", 85, 105, 48, "#ffffff", true);
  drawText(ctx, "NIJHUM WHATSAPP BOT  •  LIVE EXPERIENCE SYSTEM", 90, 158, 22, "#64eaff", true);

  const avatarX = 105, avatarY = 245, avatarSize = 300;
  let avatar = null;
  try {
    const url = await sock.profilePictureUrl(target.jid, "image");
    if (url) avatar = await loadImage(url);
  } catch {}

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2 + 16, 0, Math.PI * 2);
  ctx.strokeStyle = "#40eaff";
  ctx.lineWidth = 9;
  ctx.shadowColor = "#40eaff";
  ctx.shadowBlur = 28;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max(avatarSize / avatar.width, avatarSize / avatar.height);
    const sw = avatar.width * scale, sh = avatar.height * scale;
    ctx.drawImage(avatar, avatarX + (avatarSize - sw) / 2, avatarY + (avatarSize - sh) / 2, sw, sh);
  } else {
    ctx.fillStyle = "#172744";
    ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    drawText(ctx, (target.name || "U").charAt(0).toUpperCase(), avatarX + avatarSize / 2, avatarY + avatarSize / 2, 112, "#65edff", true, "center");
  }
  ctx.restore();

  const safeName = String(target.name || stats.user.name || "WhatsApp User").slice(0, 34);
  drawText(ctx, safeName, 500, 310, 54, "#ffffff", true, "left", 880);
  drawText(ctx, target.jid.includes("@lid") ? "WHATSAPP MEMBER • PRIVATE ID" : "WHATSAPP MEMBER • VERIFIED JID", 505, 370, 22, "#62eaff", true);
  drawText(ctx, `GLOBAL RANK  #${stats.rank}  /  ${Math.max(stats.totalUsers, 1)}`, 505, 445, 34, "#ffe17a", true);

  const cards = [
    { x: 500, y: 500, w: 420, h: 145, label: "EXPERIENCE POINTS", value: stats.xp.toLocaleString("en-US") + " XP", color: "#39e5ff" },
    { x: 955, y: 500, w: 420, h: 145, label: "CURRENT LEVEL", value: "LEVEL " + stats.level, color: "#d29aff" },
    { x: 500, y: 675, w: 420, h: 145, label: "MESSAGES COUNTED", value: stats.messages.toLocaleString("en-US"), color: "#ff83bb" },
    { x: 955, y: 675, w: 420, h: 145, label: "NEXT LEVEL", value: stats.remainingXP.toLocaleString("en-US") + " XP LEFT", color: "#9af0b1" }
  ];

  for (const card of cards) {
    roundedRect(ctx, card.x, card.y, card.w, card.h, 24);
    ctx.fillStyle = "rgba(17,29,55,0.9)";
    ctx.fill();
    ctx.strokeStyle = card.color;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawText(ctx, card.label, card.x + 28, card.y + 42, 20, "#b8c9e8", true);
    drawText(ctx, card.value, card.x + 28, card.y + 98, 35, card.color, true, "left", card.w - 50);
  }

  drawText(ctx, "LEVEL PROGRESS", 110, 875, 23, "#ffffff", true);
  drawText(ctx, Math.floor(stats.progress * 100) + "%", 1380, 875, 23, "#67eaff", true, "right");
  roundedRect(ctx, 110, 910, 1280, 28, 14);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fill();
  const fillWidth = Math.max(0, 1280 * stats.progress);
  if (fillWidth > 0) {
    roundedRect(ctx, 110, 910, Math.max(18, fillWidth), 28, 14);
    const bar = ctx.createLinearGradient(110, 0, 1390, 0);
    bar.addColorStop(0, "#27dfff");
    bar.addColorStop(0.55, "#a77bff");
    bar.addColorStop(1, "#ff83bb");
    ctx.fillStyle = bar;
    ctx.fill();
  }
  drawText(ctx, "REAL STATS • XP IS EARNED FROM MESSAGES", 750, 970, 17, "#8fa8c8", true, "center");

  return canvas.toBuffer("image/png");
}

export function isConfiguredAdmin(...ids) {
  return getConfiguredRole(...ids) >= 2;
}
