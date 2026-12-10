// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
// Petpet GIF — WhatsApp adaptation

import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { AUTHOR } from "../../config.js";

function getQuotedParticipant(message) {
  let content = message?.message || message;
  for (let i = 0; i < 8 && content; i++) {
    const next = content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage"]) {
    const info = content?.[type]?.contextInfo;
    const participant = info?.participantAlt || info?.participant;
    if (participant) return participant;
  }
  return null;
}

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\d+(?=@)/, "").toLowerCase();
}

export default {
  config: {
    name: "pet",
    aliases: ["petpet"],
    version: "1.1-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Pet a user",
    longDescription: "Creates a petpet GIF using a mentioned or replied user's WhatsApp profile picture.",
    category: "fun",
    guide: "{pn} [@mention | reply]"
  },

  onStart: async ({ sock, jid, senderJid, mentionedJid = [], message, reply }) => {
    const targetJid = normalizeJid(
      getQuotedParticipant(message) ||
      (Array.isArray(mentionedJid) ? mentionedJid.find(value => typeof value === "string" && value.includes("@")) : null)
    );

    if (!targetJid) {
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ যাকে পেট করতে চান তাকে @মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিন!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
    }

    try {
      const avatarUrl = await sock.profilePictureUrl(targetJid, "image");
      if (!avatarUrl) throw new Error("Profile picture unavailable");
      const petUrl = "https://api.popcat.xyz/pet?image=" + encodeURIComponent(avatarUrl);
      const response = await axios.get(petUrl, {
        responseType: "arraybuffer",
        timeout: 30000,
        maxContentLength: 12 * 1024 * 1024,
        headers: { "User-Agent": "Mozilla/5.0" }
      });
      const gif = Buffer.from(response.data);
      const contentType = String(response.headers["content-type"] || "").toLowerCase();
      if (!gif.length || contentType.includes("text/html") || contentType.includes("application/json")) {
        throw new Error("Pet GIF API returned an invalid response");
      }
      if (!ffmpegPath) throw new Error("FFmpeg binary is unavailable");
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "wa-pet-"));
      let video;
      try {
        const gifPath = path.join(tempDir, "pet.gif");
        const mp4Path = path.join(tempDir, "pet.mp4");
        await fs.writeFile(gifPath, gif);
        await new Promise((resolve, reject) => {
          const proc = spawn(ffmpegPath, [
            "-y", "-loglevel", "error", "-i", gifPath,
            "-vf", "fps=15,scale=512:-2:flags=lanczos,format=yuv420p",
            "-movflags", "+faststart", "-an", "-c:v", "libx264", mp4Path
          ]);
          let stderr = "";
          proc.stderr.on("data", chunk => { stderr += chunk.toString(); });
          proc.on("error", reject);
          proc.on("close", code => code === 0 ? resolve() : reject(new Error(stderr || "FFmpeg conversion failed")));
        });
        video = await fs.readFile(mp4Path);
      } finally {
        await fs.remove(tempDir).catch(() => {});
      }

      const name = globalThis.whatsappContactNames instanceof Map
        ? globalThis.whatsappContactNames.get(targetJid)
        : null;
      return await sock.sendMessage(jid, {
        video,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🐾 𝗣𝗘𝗧 𝗣𝗘𝗧\n» 🐱 ${name || targetJid.split("@")[0]}-কে কিউট একটা আদর দেওয়া হলো!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        mentions: [targetJid]
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[PET] WhatsApp command error:", error?.message || error);
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ পেট GIF তৈরি করতে সমস্যা হয়েছে!\n» 🔁 পরে আবার চেষ্টা করুন\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
    }
  }
};
