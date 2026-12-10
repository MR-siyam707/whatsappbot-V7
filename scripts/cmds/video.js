// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "os";
import path from "path";
import { randomUUID } from "crypto";
import { pipeline } from "stream/promises";
import { AUTHOR } from "../../config.js";

const VIDEO_API_BASE = "https://eryxenx.agi.bd/api/video";
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;

async function searchVideo(query) {
  const response = await axios.get("https://www.youtube.com/results", {
    params: { search_query: query },
    headers: { "User-Agent": "Mozilla/5.0" },
    timeout: 30000,
    responseType: "text"
  });

  const html = response.data;
  const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
  const first = matches.find(match => match[1])?.[1];
  if (!first) return null;

  const titleMatch = html.match(/"videoId":"[a-zA-Z0-9_-]{11}"[^]*?"title":\{"runs":\[\{"text":"((?:\\.|[^"\\])*)"/);
  let title = "YouTube Video";
  if (titleMatch?.[1]) {
    try {
      title = JSON.parse('"' + titleMatch[1] + '"');
    } catch {
      title = titleMatch[1];
    }
  }

  return {
    id: first,
    title,
    url: "https://www.youtube.com/watch?v=" + first
  };
}

async function fetchVideoInfo(videoUrl) {
  const response = await axios.get(VIDEO_API_BASE, {
    params: { url: videoUrl },
    timeout: 60000
  });

  const data = response.data;
  if (!data?.success || !data?.downloadUrl) {
    throw new Error(data?.error || "ডাউনলোড লিংক পাওয়া যায়নি।");
  }

  const parsed = new URL(data.downloadUrl);
  if (parsed.protocol !== "https:") {
    throw new Error("ডাউনলোড সার্ভিস নিরাপদ HTTPS লিংক দেয়নি।");
  }

  return data;
}

async function streamDownloadToFile(downloadUrl, filePath) {
  const response = await axios.get(downloadUrl, {
    responseType: "stream",
    timeout: 300000,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
    }
  });

  const contentType = String(response.headers["content-type"] || "").toLowerCase();
  const contentLength = Number(response.headers["content-length"] || 0);

  if (!contentType.includes("video") && !contentType.includes("octet-stream")) {
    response.data.destroy();
    throw new Error("ডাউনলোড সার্ভিস থেকে সঠিক ভিডিও ফাইল পাওয়া যায়নি।");
  }
  if (contentLength > MAX_VIDEO_BYTES) {
    response.data.destroy();
    throw new Error("ভিডিওটি WhatsApp-এর ৬৪ MB সীমা অতিক্রম করেছে।");
  }

  let received = 0;
  response.data.on("data", chunk => {
    received += chunk.length;
    if (received > MAX_VIDEO_BYTES) {
      response.data.destroy(new Error("ভিডিওটি WhatsApp-এর ৬৪ MB সীমা অতিক্রম করেছে।"));
    }
  });

  try {
    await pipeline(response.data, fs.createWriteStream(filePath));
  } catch (error) {
    await fs.remove(filePath).catch(() => {});
    throw error;
  }

  const stats = await fs.stat(filePath);
  if (stats.size < 1024) {
    await fs.remove(filePath);
    throw new Error("ভিডিও ডাউনলোড সম্পূর্ণ হয়নি।");
  }
}

function getErrorMessage(error) {
  const raw = error.response?.data;
  if (raw && typeof raw === "object" && !Buffer.isBuffer(raw)) {
    return raw.error || raw.message || error.message;
  }
  if (typeof raw === "string" && raw.length < 300) return raw;
  return error.message || "অজানা সমস্যা হয়েছে।";
}

export default {
  config: {
    name: "video",
    aliases: ["videos", "ytvideo"],
    version: "2.2.1",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: { en: "Search and send a YouTube video" },
    longDescription: { en: "Search for a video and send the downloaded video directly in WhatsApp." },
    category: "media",
    guide: "{pn} <video name>"
  },

  onStart: async function ({ sock, message, jid, args, reply }) {
    const query = (args || []).join(" ").trim();
    if (!query) {
      return reply("❌ ভিডিওর নাম লিখুন।\n📌 উদাহরণ: ,video Let Me Love You");
    }

    let statusMessage;
    let filePath;

    try {
      statusMessage = await sock.sendMessage(
        jid,
        { text: "🔍 YouTube-এ ভিডিও খোঁজা হচ্ছে...\n📌 " + query },
        { quoted: message }
      );

      const video = await searchVideo(query);
      if (!video) throw new Error("আপনার সার্চের সঙ্গে মিলে এমন ভিডিও পাওয়া যায়নি।");

      await sock.sendMessage(
        jid,
        { text: "🎬 ভিডিও পাওয়া গেছে!\n📖 " + video.title + "\n⬇️ ডাউনলোড হচ্ছে..." },
        { quoted: message }
      );

      const info = await fetchVideoInfo(video.url);
      filePath = path.join(os.tmpdir(), "whatsapp-video-" + randomUUID() + ".mp4");
      await streamDownloadToFile(info.downloadUrl, filePath);

      const title = String(info.title || video.title || "Unknown").slice(0, 180);
      const caption =
        "━━━━━━━━━━━━━━━━━━\n" +
        "🎬 𝗩𝗜𝗗𝗘𝗢 𝗥𝗘𝗔𝗗𝗬\n" +
        "━━━━━━━━━━━━━━━━━━\n" +
        "📖 𝗧𝗜𝗧𝗟𝗘: " + title + "\n" +
        "🔗 𝗦𝗢𝗨𝗥𝗖𝗘: YouTube\n" +
        "🖌️ 𝗕𝗬: 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍\n" +
        "━━━━━━━━━━━━━━━━━━";

      const videoStream = fs.createReadStream(filePath);
      await sock.sendMessage(
        jid,
        {
          video: videoStream,
          mimetype: "video/mp4",
          caption,
          fileName: "video.mp4"
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[VIDEO COMMAND ERROR]", error.response?.data || error);
      await reply("❌ ভিডিও ডাউনলোড/পাঠানো যায়নি।\nকারণ: " + getErrorMessage(error));
    } finally {
      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
      }
      if (filePath) await fs.remove(filePath).catch(() => {});
    }
  }
};
