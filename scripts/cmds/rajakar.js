// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const BACKGROUND_URL = "https://files.catbox.moe/vu57u2.jpg";
function targetFromContext({ message, senderJid, mentionedJid }, args = []) {
  const quoted = message.message?.extendedTextMessage?.contextInfo;
  const quotedParticipant = quoted?.participant || quoted?.participantAlt;
  if (quotedParticipant) return quotedParticipant;
  if (Array.isArray(mentionedJid) && mentionedJid[0]) return mentionedJid[0];
  const number = args.find(value => /^\\d{7,15}$/.test(value));
  if (number) return `${number}@s.whatsapp.net`;
  return senderJid;
}
async function displayName(sock, jid, fallback = "User") {
  const key = String(jid || "").replace(/:[0-9]+(?=@)/, "");
  const cached = globalThis.whatsappContactNames?.get(key.toLowerCase());
  if (cached) return cached;
  try {
    const number = key.split("@")[0];
    if (key.endsWith("@s.whatsapp.net")) return number;
  } catch {}
  return fallback;
}
async function createCard(sock, targetJid) {
  await registerCanvasFonts();
  const name = await displayName(sock, targetJid);
  const [bg, avatar] = await Promise.all([
    loadImage(BACKGROUND_URL),
    sock.profilePictureUrl(targetJid, "image").then(loadImage).catch(() => null)
  ]);
  const canvas = createCanvas(bg.width, bg.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
  const size = 120, x = canvas.width - size - 75, y = canvas.height / 2 - size / 2 - 15;
  ctx.save();
  ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); ctx.clip();
  if (avatar) ctx.drawImage(avatar, x, y, size, size);
  else { ctx.fillStyle = "#24243a"; ctx.fillRect(x, y, size, size); ctx.fillStyle = "#fff"; ctx.font = getCanvasFont(48, "bold"); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(name.charAt(0).toUpperCase(), x + size / 2, y + size / 2); }
  ctx.restore();
  return { buffer: canvas.toBuffer("image/png"), name };
}
export default {
  config: { name: "rajakar", aliases: ["রাজাকার", "rk"], version: "12.0.5", author: AUTHOR, countDown: 5, role: 0, category: "fun", description: "Create a funny rajakar image for a WhatsApp user.", guide: "{pn} (reply / mention / number)" },
  async onStart(context) {
    const { sock, jid, senderJid, message, mentionedJid = [], args = [], reply } = context;
    const target = targetFromContext(context);
    const targetJid = target || (/^\d{7,15}$/.test(args[0] || "") ? `${args[0]}@s.whatsapp.net` : senderJid);
    const action = String(args[0] || "").toLowerCase();
    if (action === "info") return reply(`👤 User: ${targetJid.split("@")[0]}\n🆔 JID: ${targetJid}`);
    try {
      const { buffer, name } = await createCard(sock, targetJid);
      const caption = `» 👑 ${AUTHOR} 👑\n───────────────\n» 🥚 এই যে দেখেন আমাদের নতুন রাজাকার: @${targetJid.split("@")[0]}\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return sock.sendMessage(jid, { image: buffer, caption, mentions: [targetJid] }, { quoted: message });
    } catch (error) {
      console.error("[RAJAKAR ERROR]", error);
      return reply("» ❌ ছবি তৈরি করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    }
  }
};
