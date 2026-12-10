// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";
import path from "path";
import { CONFIG, AUTHOR } from "../../config.js";

function unwrapMessage(message) {
  let content = message?.message || message;
  for (let i = 0; i < 8 && content; i++) {
    const next =
      content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.viewOnceMessageV2Extension?.message ||
      content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  return content;
}

function getQuotedParticipant(message) {
  const content = unwrapMessage(message);
  for (const type of [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ]) {
    const info = content?.[type]?.contextInfo;
    const target = info?.participantAlt || info?.participant;
    if (target) return target;
  }
  return null;
}

async function resolvePhoneJid(sock, jid) {
  if (!jid || !String(jid).endsWith("@lid")) return jid;
  try {
    return await sock.signalRepository?.lidMapping?.getPNForLID?.(jid) || jid;
  } catch {
    return jid;
  }
}

export default {
  config: {
    name: "sen",
    aliases: ["sendfile"],
    version: "1.0.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 2,
    shortDescription: "কমান্ড ফাইল TXT হিসেবে পাঠানো",
    longDescription: "কমান্ড ফাইলকে TXT ডকুমেন্ট হিসেবে নিজের চ্যাট বা Reply করা ব্যক্তিকে পাঠায়।",
    category: "owner",
    guide: "{pn} filename.js — Reply করলে সেই ব্যক্তির ইনবক্সে পাঠাবে"
  },

  onStart: async function ({ sock, message, jid, args, reply }) {
    const fileName = args.join(" ").trim();

    if (!fileName) {
      return reply("❌ | ফাইলের নাম লিখুন।\nউদাহরণ: ,sen test.js");
    }

    if (
      !fileName.endsWith(".js") ||
      path.basename(fileName) !== fileName ||
      fileName.includes("/") ||
      fileName.includes("\\") ||
      fileName.includes("\0")
    ) {
      return reply("❌ | শুধু কমান্ড ফোল্ডারের একটি .js ফাইলের নাম দেওয়া যাবে।");
    }

    const filePath = path.join(CONFIG.COMMAND_DIR, fileName);

    try {
      const stat = await fs.stat(filePath).catch(() => null);
      if (!stat?.isFile()) {
        return reply(`❌ | ফাইল পাওয়া যায়নি: ${fileName}`);
      }

      const fileContent = await fs.readFile(filePath);
      const txtName = fileName.slice(0, -3) + ".txt";
      const quotedParticipant = getQuotedParticipant(message);
      let destination = jid;

      if (jid.endsWith("@g.us") && quotedParticipant) {
        destination = await resolvePhoneJid(sock, quotedParticipant);
      }

      await sock.sendMessage(destination, {
        document: fileContent,
        mimetype: "text/plain",
        fileName: txtName,
        caption: `📁 ${txtName}`
      }, destination === jid ? { quoted: message } : {});

      if (destination !== jid) {
        return reply("✅ | ফাইলটি Reply করা ব্যক্তির WhatsApp ইনবক্সে পাঠানো হয়েছে।");
      }
    } catch (error) {
      console.error("[SEN COMMAND ERROR]", error);
      return reply("❌ | ফাইল পাঠানো যায়নি: " + String(error?.message || error));
    }
  }
};
