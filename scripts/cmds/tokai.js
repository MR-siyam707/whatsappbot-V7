// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp-compatible adaptation of the supplied tokai meme command.
import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR, isOwner } from "../../config.js";

const COOLDOWN_MS = 60 * 1000;
const CAPTIONS = [
  "ওই টোকাই! ডাস্টবিনে সোনা খুঁজতে খুঁজতে ময়লা হয়ে গেলি",
  "বস্তা হাতে নামছে টোকাই ভাই, কয় টাকার বোতল পাইলি?",
  "টোকাই লেভেল ৯৯৯+, পুরো এলাকার ডাস্টবিন তোর চেনা",
  "ডাস্টবিনের সামনে লাইন দিছে, মনে হয় অফার চলতাছে",
  "আজকের ইনকাম ২টা বোতল আর ১টা ছেঁড়া স্যান্ডেল",
  "ময়লার ওপর পিএইচডি করা ডক্টর তুই ভাই",
  "ময়লা ঘাঁটা শেষ হইলে একটু গোসল করিস",
  "টোকাইয়ের কনফিডেন্স দেখছোস, ডাস্টবিনও সেলাম দেয়",
  "রিসাইকেল কিং ঘোষণা করা হইলো তোরে",
  "একদিন বড় ডাস্টবিনের মালিক হওয়াই স্বপ্ন"
];
const TEMPLATE_URL = "https://i.imgur.com/fT00fF4.jpeg";
const REF = { w: 938, h: 763 };
const AVATAR = { x: 362, y: 18, size: 132 };
const lastUsed = new Map();
const normalizeJid = value => String(value || "").trim().replace(/:\\d+(?=@)/, "");
async function download(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer", timeout: 15000,
    headers: { "User-Agent": "Mozilla/5.0" }
  });
  return Buffer.from(response.data);
}
async function getAvatar(sock, jid) {
  try {
    let url = await sock.profilePictureUrl(jid, "image");
    if (url) return await loadImage(await download(url));
  } catch {}
  if (jid.endsWith("@lid")) {
    try {
      const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(jid);
      if (pn) {
        const url = await sock.profilePictureUrl(pn, "image");
        if (url) return await loadImage(await download(url));
      }
    } catch {}
  }
  return null;
}
async function getName(sock, groupJid, targetJid, fallback) {
  const cache = globalThis.whatsappContactNames;
  const key = normalizeJid(targetJid).toLowerCase();
  if (cache instanceof Map && cache.get(key)) return cache.get(key);
  if (groupJid?.endsWith("@g.us")) {
    try {
      const metadata = await sock.groupMetadata(groupJid);
      const participant = metadata.participants?.find(p =>
        [p.id, p.lid, p.phoneNumber].filter(Boolean).some(id => normalizeJid(id) === key)
      );
      if (participant?.name || participant?.notify) return participant.name || participant.notify;
    } catch {}
  }
  return fallback || targetJid.split("@")[0] || "বন্ধু";
}
export default {
  config: {
    name: "tokai", aliases: ["টোকাই"], version: "1.1.0", author: AUTHOR,
    role: "USER", shortDescription: "টোকাই টেমপ্লেট মিম তৈরি করে",
    longDescription: "Mention, reply অথবা নিজেকে দিয়ে টোকাই মিম তৈরি করে।",
    category: "FUN", usage: ",tokai @mention / reply", cooldown: 0
  },
  onStart: async ({ sock, jid, senderJid, senderAltJid, pushName, mentionedJid = [], quotedSenderJid, isGroup, reply }) => {
    const senderIsOwner = isOwner(senderJid, senderAltJid);
    const targetJid = normalizeJid(mentionedJid[0] || quotedSenderJid || senderJid);
    if (!targetJid) return reply("❌ যাকে মিম বানাতে চাও তাকে Mention বা Reply করো।");
    if (isOwner(targetJid)) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 👑 বসকে টোকাই বানানো যাবে না
» 🚫 অন্য কাউকে টার্গেট কর
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }
    const cooldownKey = normalizeJid(senderAltJid || senderJid);
    if (!senderIsOwner) {
      const now = Date.now(), last = lastUsed.get(cooldownKey) || 0;
      const wait = COOLDOWN_MS - (now - last);
      if (wait > 0) return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⏳ কুলডাউন চালু আছে
» ⏱️ ${Math.ceil(wait / 1000)} সেকেন্ড পর চেষ্টা কর
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
      lastUsed.set(cooldownKey, now);
    }
    try {
      const template = await loadImage(await download(TEMPLATE_URL));
      const avatar = await getAvatar(sock, targetJid);
      if (!avatar) throw new Error("এই WhatsApp ব্যবহারকারীর profile picture পাওয়া যায়নি।");
      const canvas = createCanvas(template.width, template.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(template, 0, 0);
      const sx = template.width / REF.w, sy = template.height / REF.h;
      const x = AVATAR.x * sx, y = AVATAR.y * sy, size = AVATAR.size * sx;
      ctx.save(); ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.closePath(); ctx.clip(); ctx.drawImage(avatar, x, y, size, size); ctx.restore();
      const name = await getName(sock, isGroup ? jid : "", targetJid, targetJid === senderJid ? pushName : "");
      const caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 👤 ${name}
» 🐸 ${CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)]}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return await sock.sendMessage(jid, {
        image: canvas.toBuffer("image/jpeg", 90),
        caption,
        mentions: [targetJid]
      });
    } catch (error) {
      console.error("[TOKAI]", error);
      if (!senderIsOwner) lastUsed.delete(cooldownKey);
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ ছবি বানাতে সমস্যা হয়েছে
» ⚠️ ${String(error.message || error).slice(0, 180)}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }
  }
};
