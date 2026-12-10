// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import dns from "node:dns/promises";
import net from "node:net";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import ffmpegPath from "ffmpeg-static";
import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { AUTHOR } from "../../config.js";

const MAX_INPUT_BYTES = 50 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 32 * 1024 * 1024;

function unwrapMessage(message) {
  let current = message?.message || message;
  for (let i = 0; i < 8 && current; i++) {
    const next = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function getMediaType(message) {
  const content = unwrapMessage(message);
  for (const type of ["videoMessage", "audioMessage"]) {
    if (content?.[type]) return type;
  }
  return null;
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

function isPrivateAddress(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168);
  }
  if (net.isIPv6(address)) {
    const value = address.toLowerCase();
    return value === "::1" || value === "::" || value.startsWith("fc") ||
      value.startsWith("fd") || value.startsWith("fe80:") ||
      value.startsWith("::ffff:127.") || value.startsWith("::ffff:10.");
  }
  return true;
}

async function validateUrl(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("সঠিক ভিডিও URL দিন।");
  }
  if (!["http:", "https:"].includes(parsed.protocol) ||
      !parsed.hostname || parsed.username || parsed.password) {
    throw new Error("শুধু বৈধ HTTP/HTTPS ভিডিও URL ব্যবহার করুন।");
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    throw new Error("এই URL ব্যবহার করা যাবে না।");
  }
  const addresses = net.isIP(host)
    ? [{ address: host }]
    : await dns.lookup(host, { all: true }).catch(() => []);
  if (!addresses.length || addresses.some(item => isPrivateAddress(item.address))) {
    throw new Error("এই URL-এর সার্ভার ঠিকানা নিরাপদ নয়।");
  }
  return parsed.href;
}

async function downloadUrl(url, destination) {
  const safeUrl = await validateUrl(url);
  const response = await axios.get(safeUrl, {
    responseType: "stream",
    timeout: 60000,
    maxRedirects: 0,
    maxContentLength: MAX_INPUT_BYTES,
    headers: { "User-Agent": "Mozilla/5.0 WhatsAppBot/1.0" },
    validateStatus: status => status >= 200 && status < 300
  });
  const length = Number(response.headers["content-length"] || 0);
  if (length > MAX_INPUT_BYTES) {
    response.data.destroy();
    throw new Error("ভিডিও/অডিও ফাইল ৫০ MB-এর বেশি হতে পারবে না।");
  }
  let received = 0;
  response.data.on("data", chunk => {
    received += chunk.length;
    if (received > MAX_INPUT_BYTES) {
      response.data.destroy(new Error("ফাইল ৫০ MB-এর বেশি।"));
    }
  });
  await pipeline(response.data, fs.createWriteStream(destination));
  if ((await fs.stat(destination)).size < 1024) {
    throw new Error("ডাউনলোড করা ফাইলটি খালি বা অসম্পূর্ণ।");
  }
}

async function convertToMp3(inputPath, outputPath) {
  if (!ffmpegPath) throw new Error("FFmpeg পাওয়া যায়নি।");
  await new Promise((resolve, reject) => {
    const process = spawn(ffmpegPath, [
      "-hide_banner", "-loglevel", "error", "-y",
      "-i", inputPath, "-vn", "-codec:a", "libmp3lame",
      "-q:a", "2", "-f", "mp3", outputPath
    ], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    process.stderr.on("data", chunk => {
      stderr = (stderr + chunk.toString()).slice(-3000);
    });
    process.once("error", reject);
    process.once("close", code => {
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || "FFmpeg দিয়ে MP3 তৈরি করা যায়নি।"));
    });
  });
  const stats = await fs.stat(outputPath);
  if (!stats.size || stats.size > MAX_OUTPUT_BYTES) {
    throw new Error("তৈরি হওয়া MP3 ফাইলের আকার সীমার বাইরে।");
  }
}

export default {
  config: {
    name: "mp3",
    aliases: ["convertmp3"],
    version: "1.0.2-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "ভিডিও/অডিও থেকে MP3 তৈরি",
    longDescription: "ভিডিও URL দিন অথবা ভিডিও/অডিওতে Reply দিয়ে MP3 বানান।",
    category: "media",
    guide: ",mp3 <video_url> অথবা ভিডিও/অডিওতে Reply দিয়ে ,mp3"
  },

  onStart: async function ({ sock, message, jid, args = [], reply }) {
    const workId = randomUUID();
    const inputPath = path.join(os.tmpdir(), "wa-mp3-" + workId + ".input");
    const outputPath = path.join(os.tmpdir(), "wa-mp3-" + workId + ".mp3");
    let statusMessage;

    try {
      const context = getContextInfo(message);
      const currentType = getMediaType(message);
      let source = currentType ? message : null;
      if (!source && context?.quotedMessage && getMediaType({ message: context.quotedMessage })) {
        source = {
          key: {
            remoteJid: jid,
            id: context.stanzaId,
            fromMe: false,
            ...(context.participant ? { participant: context.participant } : {})
          },
          message: context.quotedMessage
        };
      }

      const url = args.join(" ").trim();
      if (!url && !source) {
        return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ ভিডিও URL দিন অথবা ভিডিও/অডিওতে Reply দিয়ে ,mp3 লিখুন।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
      }
      if (url && source) {
        // URL takes priority when both are supplied.
        source = null;
      }

      statusMessage = await sock.sendMessage(
        jid,
        { text: "» 🎧 MP3 PROCESSING...\n» ⏳ অনুগ্রহ করে অপেক্ষা করুন।" },
        { quoted: message }
      );

      if (url) {
        await downloadUrl(url, inputPath);
      } else {
        const buffer = await downloadMediaMessage(
          source, "buffer", {},
          { logger: sock.logger, reuploadRequest: sock.updateMediaMessage }
        );
        if (!Buffer.isBuffer(buffer) || !buffer.length) {
          throw new Error("রিপ্লাই করা মিডিয়া ডাউনলোড করা যায়নি।");
        }
        if (buffer.length > MAX_INPUT_BYTES) {
          throw new Error("মিডিয়া ৫০ MB-এর বেশি।");
        }
        await fs.writeFile(inputPath, buffer);
      }

      await convertToMp3(inputPath, outputPath);
      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
        statusMessage = null;
      }

      await sock.sendMessage(
        jid,
        {
          audio: await fs.readFile(outputPath),
          mimetype: "audio/mpeg",
          fileName: "converted-audio.mp3",
          ptt: false
        },
        { quoted: message }
      );
      await sock.sendMessage(
        jid,
        { text: "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🔊 MP3 IS READY ✅\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧" },
        { quoted: message }
      );
    } catch (error) {
      console.error("[MP3 COMMAND ERROR]", error?.response?.data || error);
      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
      }
      await reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ MP3 তৈরি করা যায়নি।\n» কারণ: " + String(error?.message || "অজানা সমস্যা").slice(0, 220));
    } finally {
      await fs.remove(inputPath).catch(() => {});
      await fs.remove(outputPath).catch(() => {});
    }
  }
};
