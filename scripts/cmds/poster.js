// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";
import { registerCanvasFonts, getCanvasFont } from "../../core/canvasFonts.js";

const BACKGROUND_URL = "https://files.catbox.moe/vu57u2.jpg";
const CRIMES = ["রাত ৩টায় একা একা নুডুলস রান্না করে খাওয়া!", "চ্যাটগ্রুপে সারাদিন শুধু 'হুম' আর 'ওহ' মেসেজ দেওয়া!", "সবাইকে পাম দিয়ে কাজ করিয়ে চম্পট দেওয়া!", "পোস্টে লাইক না দিয়ে কমেন্টে গিয়ে ফাজলামো করা!", "অন্যের সিঙ্গেল লাইফে আগুন লাগিয়ে নিজে কিউট সেজে থাকা!", "গ্রুপের সবার গোপন ক্রাশের খবর ফাঁস করে দেওয়া!", "ফেসবুকে ডিএসএলআর পিক দিয়ে বাস্তবে না চেনা যাওয়া!"];
const REWARDS = ["৫০,০০০,০০০ টাকা ও ১ কাপ লাল চা ☕", "১ বস্তা আলু ও ২টা কাঁচামরিচ 🌶️", "১টি ফ্রিতে বিয়ের দাওয়াত 🍗", "১০০ টাকা মোবাইল রিচার্জ 📱", "১টি অরিজিনাল রসগোল্লা 🧆"];
const pick = list => list[Math.floor(Math.random() * list.length)];
function getTarget({ message, senderJid, mentionedJid }, args) {
  const info = message.message?.extendedTextMessage?.contextInfo;
  const quoted = info?.participant || info?.participantAlt;
  if (quoted) return quoted;
  if (mentionedJid?.[0]) return mentionedJid[0];
  const number = args.find(value => /^\d{7,15}$/.test(value));
  return number ? `${number}@s.whatsapp.net` : senderJid;
}
async function getAvatar(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    const response = await axios.get(url, { responseType: "arraybuffer", timeout: 12000, maxContentLength: 8 * 1024 * 1024 });
    return Buffer.from(response.data);
  } catch { return null; }
}
function fitText(ctx, text, maxWidth, size, minSize) {
  let current = size;
  do { ctx.font = getCanvasFont(current, "bold"); if (ctx.measureText(text).width <= maxWidth) break; current -= 2; } while (current >= minSize);
}
function wrapText(ctx, text, maxWidth) {
  const lines = []; let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
async function makePoster(name, userJid, avatarBuffer) {
  await registerCanvasFonts();
  const width = 900, height = 1200, canvas = createCanvas(width, height), ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#f1dfb5"); bg.addColorStop(.5, "#d6bd8c"); bg.addColorStop(1, "#b99b68");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(75,48,20,${Math.random() * .045})`; ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2); }
  ctx.strokeStyle = "#382719"; ctx.lineWidth = 24; ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = "#80633e"; ctx.lineWidth = 5; ctx.strokeRect(43, 43, width - 86, height - 86);
  ctx.textAlign = "center"; ctx.fillStyle = "#382719"; ctx.font = getCanvasFont(100, "bold"); ctx.fillText("WANTED", width / 2, 165);
  ctx.font = getCanvasFont(34, "bold"); ctx.fillText("DEAD OR ALIVE", width / 2, 220);
  const px = 190, py = 270, pw = 520, ph = 480;
  let loaded = false;
  if (avatarBuffer) try {
    const avatar = await loadImage(avatarBuffer), scale = Math.max(pw / avatar.width, ph / avatar.height);
    const sw = pw / scale, sh = ph / scale;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip(); ctx.filter = "sepia(0.75) contrast(1.15)";
    ctx.drawImage(avatar, (avatar.width - sw) / 2, (avatar.height - sh) / 2, sw, sh, px, py, pw, ph); ctx.restore(); loaded = true;
  } catch {}
  if (!loaded) { ctx.fillStyle = "#8b7655"; ctx.fillRect(px, py, pw, ph); ctx.fillStyle = "#f1dfb5"; ctx.font = getCanvasFont(150, "bold"); ctx.fillText((name || "?").trim().charAt(0).toUpperCase(), width / 2, 540); }
  ctx.strokeStyle = "#382719"; ctx.lineWidth = 12; ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = "#382719"; ctx.textAlign = "center";
  const safeName = String(name || "Unknown").replace(/[\r\n]/g, " ").slice(0, 48);
  fitText(ctx, safeName, 780, 56, 28); ctx.fillText(safeName, width / 2, 820);
  ctx.font = getCanvasFont(28, "bold"); ctx.fillText("ID: " + userJid.split("@")[0], width / 2, 865);
  ctx.fillText("CRIME", width / 2, 925);
  ctx.font = getCanvasFont(25); const crime = pick(CRIMES);
  wrapText(ctx, crime, 760).slice(0, 2).forEach((line, i) => ctx.fillText(line, width / 2, 965 + i * 32));
  ctx.font = getCanvasFont(28, "bold"); ctx.fillText("REWARD", width / 2, 1060);
  const reward = pick(REWARDS); fitText(ctx, reward, 760, 26, 20); ctx.fillText(reward, width / 2, 1105);
  return { buffer: canvas.toBuffer("image/png"), crime, reward };
}
export default {
  config: { name: "poster", aliases: ["পোস্টার", "po", "আসামি", "wanted"], version: "2.5.0", author: AUTHOR, countDown: 5, role: 0, category: "fun", description: "Generate a funny wanted poster for a WhatsApp user.", guide: "{pn} (reply / mention / number / empty)" },
  async onStart(context) {
    const { sock, jid, message, senderJid, pushName, args = [], reply } = context;
    const targetJid = getTarget(context, args);
    const waiting = await reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⏳ 𝗣𝗹𝗲𝗮𝘀𝗲 𝗪𝗮𝗶𝘁...\n» 🥵 আসামি ধরা পড়েছে!\n» 🫣 ওয়ান্টেড পোস্টার তৈরি হচ্ছে...\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
    try {
      const key = String(targetJid).replace(/:[0-9]+(?=@)/, "");
      const name = key === senderJid ? (pushName || "User") : (globalThis.whatsappContactNames?.get(key.toLowerCase()) || key.split("@")[0]);
      const avatar = await getAvatar(sock, key);
      const { buffer, crime, reward } = await makePoster(name, key, avatar);
      const caption = `» 👑 ${AUTHOR} 👑\n───────────────\n🚨 𝐖𝐀𝐍𝐓𝐄𝐃 𝐂𝐑𝐈𝐌𝐈𝐍𝐀𝐋 🚨\n\n👤 𝐀𝐬𝐚𝐦𝐢 : @${key.split("@")[0]}\n🆔 𝐈𝐃 : ${key.split("@")[0]}\n💰 𝐏𝐮𝐫𝐨𝐬𝐤𝐚𝐫 : ${reward}\n📝 𝐎𝐩𝐨𝐫𝐚𝐝𝐡 :\n${crime}\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return await sock.sendMessage(jid, { image: buffer, caption, mentions: [key] }, { quoted: message });
    } catch (error) {
      console.error("[POSTER ERROR]", error);
      return reply("» ❌ পোস্টার তৈরি করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      if (waiting?.key?.id) try { await sock.sendMessage(jid, { delete: waiting.key }); } catch {}
    }
  }
};
