// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

const BACKGROUND_URL = "https://i.imgur.com/ReWuiwU.jpg";
const LOVE_WIDTH = 466;
const LOVE_HEIGHT = 659;

function getMentionedJids(mentionedJid) {
  return Array.isArray(mentionedJid)
    ? mentionedJid.filter(value => typeof value === "string" && value.includes("@"))
    : [];
}

function normalizeJid(jid) {
  return String(jid || "").trim().replace(/:\d+(?=@)/, "").toLowerCase();
}

async function getAvatar(sock, jid) {
  try {
    if (!jid || typeof sock.profilePictureUrl !== "function") return null;
    const url = await sock.profilePictureUrl(jid, "image");
    if (!url) return null;
    const response = await fetch(url);
    if (!response.ok) return null;
    return await loadImage(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.warn("[LOVE3] Could not load WhatsApp profile picture:", error?.message || error);
    return null;
  }
}

async function getBackground() {
  try {
    const response = await fetch(BACKGROUND_URL);
    if (!response.ok) throw new Error(`Background returned HTTP ${response.status}`);
    return await loadImage(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.warn("[LOVE3] Could not load original background image:", error?.message || error);
    return null;
  }
}

function drawNameLabel(ctx, value, x, y) {
  const name = String(value || "Friend").replace(/[\\r\\n]/g, " ").trim().slice(0, 22);
  ctx.save();
  ctx.fillStyle = "rgba(35, 15, 30, 0.78)";
  ctx.beginPath();
  ctx.roundRect(x - 105, y - 18, 210, 36, 12);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = 20;
  do {
    ctx.font = "bold " + size + "px sans-serif";
    if (ctx.measureText(name).width <= 190) break;
    size -= 1;
  } while (size > 12);
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 2;
  ctx.fillText(name, x, y, 190);
  ctx.restore();
}

function contactName(sock, jid, fallback) {
  try {
    const contact = sock?.store?.contacts?.[jid] || sock?.contacts?.[jid] || {};
    return contact.name || contact.notify || contact.verifiedName || fallback || "Friend";
  } catch { return fallback || "Friend"; }
}

function drawCircleAvatar(ctx, avatar, x, y, size, fallbackText) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatar) {
    ctx.drawImage(avatar, x, y, size, size);
  } else {
    ctx.fillStyle = "#f7b7c9";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 38px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fallbackText || "❤", x + size / 2, y + size / 2);
  }
  ctx.restore();
}

async function bal(sock, one, two) {
  const [avone, avtwo, background] = await Promise.all([
    getAvatar(sock, one),
    getAvatar(sock, two),
    getBackground()
  ]);

  const canvas = createCanvas(LOVE_WIDTH, LOVE_HEIGHT);
  const ctx = canvas.getContext("2d");

  if (background) {
    ctx.drawImage(background, 0, 0, LOVE_WIDTH, LOVE_HEIGHT);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, LOVE_WIDTH, LOVE_HEIGHT);
    gradient.addColorStop(0, "#ffb6c9");
    gradient.addColorStop(1, "#8e315f");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, LOVE_WIDTH, LOVE_HEIGHT);
  }

  drawCircleAvatar(ctx, avone, 150, 76, 110, "❤");
  drawCircleAvatar(ctx, avtwo, 245, 305, 100, "❤");
  drawNameLabel(ctx, contactName(sock, one, "You"), 205, 220);
  drawNameLabel(ctx, contactName(sock, two, "Friend"), 295, 430);

  return canvas.toBuffer("image/png");
}

export default {
  config: {
    name: "love3",
    aliases: ["us"],
    version: "1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: "we together",
    longDescription: "",
    category: "love",
    guide: {
      vi: "{pn} [@tag]",
      en: "{pn} [@tag]"
    }
  },

  onStart: async function ({ sock, message, senderJid, mentionedJid, jid, reply }) {
    const mention = getMentionedJids(mentionedJid);

    if (mention.length === 0) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🙈 কাউকে মেনশন না করলে
» 🙄 প্রেম করবা কার সাথে
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    let one;
    let two;
    let caption;

    if (mention.length === 1) {
      one = senderJid;
      two = mention[0];
      caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 👩‍❤️‍👨 শুধু তুমি আর আমি,
» 🥱 বাকি সব ফাউল প্রানী
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
    } else {
      one = mention[1];
      two = mention[0];
      caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 💖 দুইজনের কী যে পিরীত!
» 🌹 সারা জীবন যেন এভাবেই কাটায়! 😉
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
    }

    one = normalizeJid(one);
    two = normalizeJid(two);

    if (!one || !two) {
      return reply("❌ WhatsApp user শনাক্ত করা যায়নি। আবার মেনশন করে চেষ্টা করো।");
    }

    try {
      const image = await bal(sock, one, two);
      return await sock.sendMessage(
        jid,
        {
          image,
          mimetype: "image/png",
          caption,
          mentions: [...new Set([one, two])]
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[LOVE3] Command failed:", error);
      return reply("❌ Love3 ছবি তৈরি বা পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করো।");
    }
  }
};
