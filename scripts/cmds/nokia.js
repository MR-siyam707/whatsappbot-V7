// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

function unwrapMessage(message) {
  let current = message?.message || message;
  for (let i = 0; i < 8 && current; i++) {
    const next =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getContextInfo(message) {
  const content = unwrapMessage(message);
  for (const type of [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ]) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

function getTargetJid(message, jid, args = [], mentionedJid = [], senderJid) {
  const context = getContextInfo(message);
  const quoted = context?.participantAlt || context?.participant;
  if (quoted) return quoted;

  const mention = Array.isArray(mentionedJid)
    ? mentionedJid.find(value => typeof value === "string" && value.includes("@"))
    : null;
  if (mention) return mention;

  const number = String(args.join("")).replace(/[^0-9]/g, "");
  if (number.length >= 7 && number.length <= 15) return number + "@s.whatsapp.net";

  return senderJid || message?.key?.participant || jid;
}

async function resolveTargetJid(sock, targetJid) {
  if (!String(targetJid).endsWith("@lid")) return targetJid;
  try {
    const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(targetJid);
    if (pn) return pn;
  } catch (error) {
    console.warn("[NOKIA] LID mapping failed:", error?.message || error);
  }
  return targetJid;
}

async function getAvatarBuffer(sock, jid) {
  const url = await sock.profilePictureUrl(jid, "image");
  if (!url) throw new Error("এই ইউজারের WhatsApp প্রোফাইল ছবি পাওয়া যায়নি।");
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 20000,
    maxContentLength: 12 * 1024 * 1024
  });
  return Buffer.from(response.data);
}

async function makeNokiaImage(sourceBuffer) {
  // Popcat Nokia effect API ব্যবহার; API ব্যর্থ হলে স্থানীয় Nokia LCD effect fallback।
  try {
    const imageUrl = "https://api.popcat.xyz/v2/nokia?image=" +
      encodeURIComponent("data:image/jpeg;base64," + sourceBuffer.toString("base64"));
    const response = await axios.get(imageUrl, {
      responseType: "arraybuffer",
      timeout: 30000,
      maxContentLength: 15 * 1024 * 1024
    });
    const buffer = Buffer.from(response.data);
    const type = String(response.headers["content-type"] || "");
    if (buffer.length && type.startsWith("image/")) return buffer;
  } catch (error) {
    console.warn("[NOKIA] Remote effect unavailable, using local effect:", error?.message || error);
  }

  const image = await loadImage(sourceBuffer);
  const size = 512;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");

  const scale = Math.max(size / image.width, size / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  ctx.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);

  const pixels = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = Math.round(
      0.299 * pixels.data[i] +
      0.587 * pixels.data[i + 1] +
      0.114 * pixels.data[i + 2]
    );
    pixels.data[i] = Math.round(gray * 0.58);
    pixels.data[i + 1] = Math.min(255, Math.round(gray * 1.08 + 18));
    pixels.data[i + 2] = Math.round(gray * 0.48);
  }
  ctx.putImageData(pixels, 0, 0);

  ctx.fillStyle = "rgba(8, 45, 22, 0.20)";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(12, 35, 18, 0.22)";
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  for (let x = 0; x < size; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  ctx.strokeStyle = "#1a2b1c";
  ctx.lineWidth = 18;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.fillStyle = "#d5f6b5";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NOKIA", size / 2, size - 28);

  return canvas.toBuffer("image/png");
}

export default {
  config: {
    name: "nokia",
    aliases: ["nok"],
    version: "2.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    category: "FUN",
    shortDescription: "WhatsApp প্রোফাইল ছবিতে Nokia screen effect",
    longDescription: "নিজের, Reply করা, Mention করা অথবা নম্বর দেওয়া ইউজারের প্রোফাইল ছবিতে Nokia effect তৈরি করে।",
    guide: ",nokia | কারও মেসেজে Reply দিয়ে ,nokia | ,nokia @mention | ,nokia 8801XXXXXXXXX"
  },

  onStart: async function ({ sock, message, jid, args = [], mentionedJid = [], senderJid, pushName, reply }) {
    try {
      const selected = getTargetJid(message, jid, args, mentionedJid, senderJid);
      const targetJid = await resolveTargetJid(sock, selected);
      if (!targetJid) return reply("❌ ইউজার শনাক্ত করা যায়নি।");

      const sourceBuffer = await getAvatarBuffer(sock, targetJid);
      const output = await makeNokiaImage(sourceBuffer);

      let displayName = targetJid.split("@")[0];
      if (targetJid === senderJid && pushName) {
        displayName = pushName;
      } else if (jid?.endsWith("@g.us")) {
        try {
          const metadata = await sock.groupMetadata(jid);
          const participant = (metadata.participants || []).find(item =>
            [item.id, item.lid, item.phoneNumber].filter(Boolean).includes(targetJid)
          );
          displayName = participant?.name || participant?.notify || participant?.verifiedName || displayName;
        } catch {}
      }

      await sock.sendMessage(
        jid,
        {
          image: output,
          mimetype: "image/png",
          caption: `» 👑 ${AUTHOR} 👑
───────────────
» 📱 Here is ${displayName}
» 🥚 Nokia screen effect!
» 👤 User: ${targetJid.split("@")[0]}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[NOKIA COMMAND ERROR]", error);
      await reply(
        "» 👑 " + AUTHOR + " 👑\n───────────────\n» ❌ Nokia effect তৈরি করা যায়নি।\n» 🧑‍🚀 " +
        String(error?.message || "প্রোফাইল ছবি বা API-তে সমস্যা হয়েছে।").slice(0, 180) +
        "\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
      );
    }
  }
};
