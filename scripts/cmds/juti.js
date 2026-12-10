import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

const TEMPLATE_URL = "https://i.imgur.com/R339POP.jpeg";
const W = 1254;
const H = 1254;
const LEFT = { x: 482, y: 359, r: 92 };
const RIGHT = { x: 784, y: 359, r: 92 };
const CAPTIONS = [
  "😂 জুটি মানেই হাসি, গল্প আর সুন্দর মুহূর্ত!",
  "🥰 একসাথে থাকুক বন্ধুত্ব আর সম্মান!",
  "✨ দুজনের জন্য রইল অনেক শুভকামনা!",
  "🌸 হাসিখুশি থাকুক এই জুটি, প্রতিটি দিন!"
];

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\d+(?=@)/, "").toLowerCase();
}
function fitText(ctx, text, maxWidth, startSize) {
  let size = startSize;
  do {
    ctx.font = "bold " + size + "px sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 16);
  return size;
}
async function avatar(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    const response = await fetch(url);
    if (!response.ok) return null;
    return await loadImage(Buffer.from(await response.arrayBuffer()));
  } catch { return null; }
}
async function background() {
  try {
    const response = await axios.get(TEMPLATE_URL, { responseType: "arraybuffer", timeout: 20000 });
    return await loadImage(Buffer.from(response.data));
  } catch { return null; }
}
function drawAvatar(ctx, image, point) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(point.x, point.y, point.r, 0, Math.PI * 2);
  ctx.clip();
  if (image) ctx.drawImage(image, point.x - point.r, point.y - point.r, point.r * 2, point.r * 2);
  else {
    ctx.fillStyle = "#f7b7c9";
    ctx.fillRect(point.x - point.r, point.y - point.r, point.r * 2, point.r * 2);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 58px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", point.x, point.y);
  }
  ctx.restore();
}
function getContactName(sock, jid, fallback) {
  const contact = sock?.store?.contacts?.[jid] || sock?.contacts?.[jid] || {};
  return contact.name || contact.notify || contact.verifiedName || fallback || jid.split("@")[0];
}
function drawName(ctx, name, x, y) {
  const safe = String(name || "বন্ধু").replace(/[\r\n]/g, " ").trim().slice(0, 32);
  ctx.save();
  ctx.fillStyle = "rgba(35, 15, 30, 0.78)";
  ctx.beginPath();
  ctx.roundRect(x - 150, y - 32, 300, 64, 18);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const size = fitText(ctx, safe, 270, 34);
  ctx.font = "bold " + size + "px sans-serif";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 3;
  ctx.fillText(safe, x, y, 270);
  ctx.restore();
}
export default {
  config: {
    name: "juti",
    aliases: ["juti"],
    version: "3.1-wa",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 15,
    role: 0,
    shortDescription: "Two-person fun banner",
    longDescription: "Creates a banner for two explicitly mentioned group members.",
    category: "banner",
    guide: "{pn} @person1 @person2"
  },
  onStart: async ({ sock, jid, mentionedJid = [], message, reply }) => {
    const ids = [...new Set((Array.isArray(mentionedJid) ? mentionedJid : []).map(normalizeJid).filter(id => id.includes("@")))];
    if (ids.length < 2) {
      return reply("⚠️ ব্যানার বানাতে দুজনকেই @মেনশন করুন।\nউদাহরণ: ,juti @প্রথমজন @দ্বিতীয়জন");
    }
    const [one, two] = ids.slice(0, 2);
    try {
      const [bg, av1, av2] = await Promise.all([background(), avatar(sock, one), avatar(sock, two)]);
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");
      if (bg) ctx.drawImage(bg, 0, 0, W, H);
      else {
        const gradient = ctx.createLinearGradient(0, 0, W, H);
        gradient.addColorStop(0, "#ffd2df");
        gradient.addColorStop(1, "#8f456f");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);
      }
      drawAvatar(ctx, av1, LEFT);
      drawAvatar(ctx, av2, RIGHT);
      drawName(ctx, getContactName(sock, one, "প্রথম বন্ধু"), LEFT.x, 520);
      drawName(ctx, getContactName(sock, two, "দ্বিতীয় বন্ধু"), RIGHT.x, 520);
      const buffer = canvas.toBuffer("image/png");
      return await sock.sendMessage(jid, {
        image: buffer,
        mimetype: "image/png",
        caption: "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" + CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)],
        mentions: [one, two]
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[JUTI] WhatsApp error:", error?.message || error);
      return reply("❌ Juti ব্যানার তৈরি করা যায়নি। পরে আবার চেষ্টা করুন।");
    }
  }
};
