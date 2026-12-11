import { createCanvas, loadImage } from "@napi-rs/canvas";

const TEMPLATE_URL = "https://i.imgur.com/hUgBlU3.jpeg";
const REF_W = 1536;
const REF_H = 1024;
const LEFT = { x: 426, y: 474, rx: 164, ry: 166 };
const RIGHT = { x: 1115, y: 475, rx: 166, ry: 166 };

const CAPTIONS = [
  "তুমি পাশে থাকলেই দিনটা সুন্দর লাগে 💖",
  "হাজার ভিড়েও আমার চোখ শুধু তোমাকেই খোঁজে 💕",
  "তোমার হাসিতেই আমার সব ক্লান্তি দূর হয়ে যায় 🥰",
  "হাতটা ধরো, অনেক দূর হাঁটতে চাই তোমার সাথে 🌹",
  "তুমি আমার সবচেয়ে প্রিয় অভ্যাস ❤️",
  "মন খারাপের দিনেও তুমি আমার শান্তি 🫶",
  "ভোরের আলো আর রাতের তারা—সবকিছুতেই তুমি 🌙",
  "তুমি থাকলে আর কিছুই চাওয়ার থাকে না 💗",
  "ছোট্ট এই জীবনে তুমিই সবচেয়ে বড় পাওয়া 💍",
  "তোমার চোখেই আমার সব সুখ খুঁজে পাই ✨",
  "কথা কম, ভালোবাসা বেশি—শুধু তোমার জন্য 💘",
  "আজ, কাল, চিরদিন—আমার পছন্দ শুধুই তুমি 💋"
];

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\\d+(?=@)/, "").toLowerCase();
}

function getMentionedJids(value) {
  return Array.isArray(value)
    ? [...new Set(value.map(normalizeJid).filter(item => item.endsWith("@s.whatsapp.net") || item.endsWith("@lid")))]
    : [];
}

async function getImage(url, timeout = 20000) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return loadImage(Buffer.from(await response.arrayBuffer()));
}

async function getAvatar(sock, jid) {
  try {
    if (typeof sock.profilePictureUrl !== "function") return null;
    const url = await sock.profilePictureUrl(jid, "image");
    return url ? await getImage(url, 15000) : null;
  } catch (error) {
    console.warn("[LOVE3] Avatar unavailable:", error?.message || error);
    return null;
  }
}

function getContactName(sock, jid, fallback) {
  const contact = sock?.store?.contacts?.[jid] || sock?.contacts?.[jid] || {};
  return String(contact.name || contact.notify || contact.verifiedName || fallback || jid.split("@")[0] || "Friend")
    .replace(/[\r\n]/g, " ").trim().slice(0, 36);
}

function drawAvatar(ctx, image, point, sx, sy) {
  const cx = point.x * sx;
  const cy = point.y * sy;
  const rx = point.rx * sx;
  const ry = point.ry * sy;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (image) {
    const scale = Math.max((rx * 2) / image.width, (ry * 2) / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ctx.drawImage(image, cx - width / 2, cy - height / 2, width, height);
  } else {
    ctx.fillStyle = "#f7b7c9";
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", cx, cy);
  }
  ctx.restore();
}

function drawName(ctx, name, x, y, maxWidth) {
  const text = String(name || "Friend").replace(/[\r\n]/g, " ").trim().slice(0, 32);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 8;
  let size = 58;
  do {
    ctx.font = "bold " + size + "px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 24);
  ctx.lineWidth = Math.max(5, size * 0.12);
  ctx.strokeStyle = "rgba(35, 12, 28, 0.92)";
  ctx.strokeText(text, x, y, maxWidth);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}

async function makeLoveCard(sock, firstJid, secondJid) {
  const [template, firstAvatar, secondAvatar] = await Promise.all([
    getImage(TEMPLATE_URL),
    getAvatar(sock, firstJid),
    getAvatar(sock, secondJid)
  ]);

  const width = template.width || REF_W;
  const height = template.height || REF_H;
  const sx = width / REF_W;
  const sy = height / REF_H;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(template, 0, 0, width, height);
  drawAvatar(ctx, firstAvatar, LEFT, sx, sy);
  drawAvatar(ctx, secondAvatar, RIGHT, sx, sy);

  const firstName = getContactName(sock, firstJid, "You");
  const secondName = getContactName(sock, secondJid, "Friend");
  const labelY = Math.min(height - 70, 760 * sy);
  drawName(ctx, firstName, LEFT.x * sx, labelY, 390 * sx);
  drawName(ctx, secondName, RIGHT.x * sx, labelY, 390 * sx);

  return { buffer: canvas.toBuffer("image/png"), firstName, secondName };
}

export default {
  config: {
    name: "love3",
    aliases: ["love"],
    version: "1.1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 40,
    role: 0,
    shortDescription: "BF & GF love banner",
    longDescription: "Creates a high-resolution love banner for you and a mentioned or replied user.",
    category: "banner",
    guide: "{pn} @mention অথবা কারও মেসেজে reply"
  },

  onStart: async function ({ sock, jid, senderJid, mentionedJid = [], message, reply }) {
    const targets = getMentionedJids(mentionedJid);
    const quoted = message?.message?.extendedTextMessage?.contextInfo?.participant ||
      message?.message?.imageMessage?.contextInfo?.participant ||
      message?.message?.videoMessage?.contextInfo?.participant;
    const targetJid = targets[0] || normalizeJid(quoted);

    if (!targetJid || targetJid === normalizeJid(senderJid)) {
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ একজনকে মেনশন করো অথবা তার মেসেজে reply দাও\n» 📌 উদাহরণ: love3 @mention\n───────────────");
    }

    try {
      const firstJid = normalizeJid(senderJid);
      const secondJid = targetJid;
      const { buffer, firstName, secondName } = await makeLoveCard(sock, firstJid, secondJid);
      const caption = "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" +
        "💞 @" + firstJid.split("@")[0] + "  ×  @" + secondJid.split("@")[0] + "\n" +
        CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)];
      return await sock.sendMessage(jid, {
        image: buffer,
        mimetype: "image/png",
        caption,
        mentions: [firstJid, secondJid]
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[LOVE3] WhatsApp error:", error?.message || error);
      return reply("❌ Love3 কার্ড তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করো।");
    }
  }
};
