import axios from "axios";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import { AUTHOR } from "../../config.js";

const GIFS = [
  "https://i.postimg.cc/yxDKkJyH/02d4453f3eb0a76a87148433395b3ec3.gif",
  "https://i.postimg.cc/nLTf2Kdx/1483589602-6b6484adddd5d3e70b9eaaaccdf6867e.gif",
  "https://i.postimg.cc/Wpyjxnsb/574fcc797b21e-1533876813029926506824.gif",
  "https://i.postimg.cc/xdsT8SVL/kiss-anime.gif"
];

function quotedJid(message) {
  let content = message?.message || message;
  for (let i = 0; i < 8 && content; i++) {
    const next = content.ephemeralMessage?.message || content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message || content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  for (const type of ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage"]) {
    const info = content?.[type]?.contextInfo;
    if (info?.participantAlt || info?.participant) return info.participantAlt || info.participant;
  }
  return null;
}

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\d+(?=@)/, "").toLowerCase();
}

function convertGif(gif, dir) {
  return new Promise(async (resolve, reject) => {
    const input = path.join(dir, "kiss.gif");
    const output = path.join(dir, "kiss.mp4");
    try {
      await fs.writeFile(input, gif);
      const proc = spawn(ffmpegPath, ["-y", "-loglevel", "error", "-i", input,
        "-vf", "fps=15,scale=512:-2:flags=lanczos,format=yuv420p",
        "-movflags", "+faststart", "-an", "-c:v", "libx264", output]);
      let stderr = "";
      proc.stderr.on("data", chunk => { stderr += chunk.toString(); });
      proc.on("error", reject);
      proc.on("close", async code => {
        if (code !== 0) return reject(new Error(stderr || "GIF conversion failed"));
        try { resolve(await fs.readFile(output)); } catch (error) { reject(error); }
      });
    } catch (error) { reject(error); }
  });
}

export default {
  config: {
    name: "kiss",
    aliases: ["kis"],
    version: "1.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: "Send a kiss GIF to a mentioned or replied user",
    longDescription: "Sends a randomly selected kiss animation.",
    category: "love",
    guide: "{pn} [@mention | reply]"
  },

  onStart: async ({ sock, jid, mentionedJid = [], message, reply }) => {
    const target = normalizeJid(
      quotedJid(message) ||
      (Array.isArray(mentionedJid) ? mentionedJid.find(value => typeof value === "string" && value.includes("@")) : null)
    );
    if (!target) return reply("༻﹡﹡﹡﹡﹡﹡﹡༺\n\nএকজনকে মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিন ❗\n\n༻﹡﹡﹡﹡﹡﹡﹡༺");

    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wa-kiss-"));
    try {
      if (!ffmpegPath) throw new Error("FFmpeg is unavailable");
      const url = GIFS[Math.floor(Math.random() * GIFS.length)];
      const response = await axios.get(url, {
        responseType: "arraybuffer", timeout: 25000, maxContentLength: 12 * 1024 * 1024
      });
      const mp4 = await convertGif(Buffer.from(response.data), dir);
      return await sock.sendMessage(jid, {
        video: mp4,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: "⚝──⭒─⭑─⭒──⚝\n\n@" + target.split("@")[0] + ", 𝐁𝐚𝐞 𝐠𝐢𝐯𝐞 𝐦𝐞 𝐚 𝐬𝐰𝐞𝐞𝐭 𝐤𝐢𝐬𝐬 💞\n\n⚝──⭒─⭑─⭒──⚝",
        mentions: [target]
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[KISS] WhatsApp error:", error?.message || error);
      return reply("❌ Kiss GIF পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।");
    } finally {
      await fs.remove(dir).catch(() => {});
    }
  }
};
