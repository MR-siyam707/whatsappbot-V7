// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const BACKGROUND_URL = "https://i.ibb.co/HpXZtX2t/fd52b9bc7357.jpg";
function getTarget(context, args = []) {
  const info = context.message.message?.extendedTextMessage?.contextInfo;
  const quoted = info?.participant || info?.participantAlt;
  if (quoted) return quoted;
  if (context.mentionedJid?.[0]) return context.mentionedJid[0];
  const number = args.find(value => /^\\d{7,15}$/.test(value));
  return number ? `${number}@s.whatsapp.net` : context.senderJid;
}
async function avatar(sock, jid) {
  try { return await loadImage(await sock.profilePictureUrl(jid, "image")); } catch { return null; }
}
function drawCircle(ctx, img, x, y, radius, label) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
  if (img) ctx.drawImage(img, x - radius, y - radius, radius * 2, radius * 2);
  else { ctx.fillStyle = "#777"; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2); ctx.fillStyle = "#fff"; ctx.font = getCanvasFont(24, "bold"); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText((label || "U").charAt(0).toUpperCase(), x, y); }
  ctx.restore();
}
async function nameFor(context, jid) {
  if (jid === context.senderJid) return context.pushName || "User";
  const key = String(jid).replace(/:[0-9]+(?=@)/, "").toLowerCase();
  return globalThis.whatsappContactNames?.get(key) || key.split("@")[0] || "User";
}
export default {
  config: { name: "propose", aliases: ["প্রপোজ"], version: "3.1", author: AUTHOR, countDown: 10, role: 0, category: "fun", description: "Create a fun propose card with two WhatsApp profile pictures.", guide: "{pn} (reply / mention)" },
  async onStart(context) {
    const { sock, jid, message, reply, args = [] } = context;
    await registerCanvasFonts();
    const senderName = await nameFor(context, context.senderJid);
    const targetJid = getTarget(context, args);
    const targetName = await nameFor(context, targetJid);
    try {
      const [bg, senderAvatar, targetAvatar] = await Promise.all([
        loadImage(BACKGROUND_URL), avatar(sock, context.senderJid), avatar(sock, targetJid)
      ]);
      const canvas = createCanvas(bg.width, bg.height), ctx = canvas.getContext("2d");
      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
      drawCircle(ctx, senderAvatar, 335, 370, 42, senderName);
      drawCircle(ctx, targetAvatar, 185, 310, 42, targetName);
      const caption = `» 👑 ${AUTHOR} 👑\n───────────────\n» 💍 𝗣𝗥𝗢𝗣𝗢𝗦𝗘\n» 👤 ${senderName}\n» 👀 ${targetName}\n» 🌹 মজার প্রপোজ কার্ড তৈরি হয়েছে! ❤\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return await sock.sendMessage(jid, { image: canvas.toBuffer("image/png"), caption, mentions: [...new Set([context.senderJid, targetJid])] }, { quoted: message });
    } catch (error) {
      console.error("[PROPOSE ERROR]", error);
      return reply("» ⚠️ কার্ড তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    }
  }
};
