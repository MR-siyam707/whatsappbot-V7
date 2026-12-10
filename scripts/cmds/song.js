// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import fs from "fs-extra";
import os from "os";
import path from "path";
import { randomUUID } from "crypto";
import { pipeline } from "stream/promises";
import { AUTHOR } from "../../config.js";

const BASE_URL = "https://honeysee-api.vqx.workers.dev";
const MAX_AUDIO_BYTES = 64 * 1024 * 1024;

function extractVideoId(value) {
  const text = String(value || "").trim();
  const match = text.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] || null;
}

async function searchYouTube(query) {
  const response = await axios.get("https://www.youtube.com/results", {
    params: { search_query: query },
    headers: { "User-Agent": "Mozilla/5.0" },
    timeout: 30000,
    responseType: "text"
  });

  const matches = [...String(response.data).matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
  const videoId = [...new Set(matches.map(item => item[1]))][0];
  if (!videoId) return null;

  return {
    id: videoId,
    url: "https://www.youtube.com/watch?v=" + videoId
  };
}

async function downloadAudio(videoUrl, filePath) {
  const response = await axios.get(BASE_URL + "/down", {
    params: { url: videoUrl, format: "m4a" },
    responseType: "stream",
    timeout: 120000,
    maxContentLength: Infinity,
    maxBodyLength: Infinity
  });

  const contentType = String(response.headers["content-type"] || "").toLowerCase();
  const contentLength = Number(response.headers["content-length"] || 0);

  if (contentType.includes("text/html") || contentType.includes("application/json")) {
    response.data.destroy();
    throw new Error("ডাউনলোড সার্ভিস অডিও ফাইল দেয়নি।");
  }
  if (contentLength > MAX_AUDIO_BYTES) {
    response.data.destroy();
    throw new Error("অডিও ফাইলটি ৬৪ MB-এর বেশি।");
  }

  let received = 0;
  response.data.on("data", chunk => {
    received += chunk.length;
    if (received > MAX_AUDIO_BYTES) {
      response.data.destroy(new Error("অডিও ফাইলটি ৬৪ MB-এর বেশি।"));
    }
  });

  await pipeline(response.data, fs.createWriteStream(filePath));
  const stats = await fs.stat(filePath);
  if (stats.size < 1024) throw new Error("অডিও ডাউনলোড সম্পূর্ণ হয়নি।");
}

export default {
  config: {
    name: "song",
    aliases: ["sing"],
    version: "9.3.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "Search and send a YouTube audio track",
    longDescription: "YouTube থেকে অডিও খুঁজে WhatsApp-এ পাঠায়।",
    category: "media",
    guide: "{pn} <গানের নাম/YouTube link>"
  },

  onStart: async function ({ sock, message, jid, args = [], reply }) {
    const query = args.join(" ").trim();
    if (!query) return reply("⚠️ গানের নাম বা YouTube link দিন।\nউদাহরণ: ,song name");

    let videoId = extractVideoId(query);
    let statusMessage;
    let filePath;

    try {
      statusMessage = await sock.sendMessage(
        jid,
        { text: "🎧 গান খোঁজা হচ্ছে..." },
        { quoted: message }
      );

      if (!videoId) {
        const found = await searchYouTube(query);
        if (!found) throw new Error("গানটি খুঁজে পাওয়া যায়নি।");
        videoId = found.id;
      }

      filePath = path.join(os.tmpdir(), "whatsapp-song-" + randomUUID() + ".m4a");
      await downloadAudio("https://www.youtube.com/watch?v=" + videoId, filePath);

      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
        statusMessage = null;
      }

      const title = query.length > 180 ? query.slice(0, 177) + "..." : query;
      const caption =
        "🎵 SONG DOWNLOADED\n\n" +
        "📌 Title: " + title + "\n" +
        "🔗 Link: https://www.youtube.com/watch?v=" + videoId + "\n" +
        "👑 𝗢𝗪𝗡𝗘𝗥 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

      await sock.sendMessage(
        jid,
        {
          audio: fs.createReadStream(filePath),
          mimetype: "audio/mp4",
          fileName: "song.m4a",
          ptt: false
        },
        { quoted: message }
      );

      // Audio is sent as a WhatsApp audio message; send its details separately.
      await sock.sendMessage(jid, { text: caption }, { quoted: message });
    } catch (error) {
      console.error("[SONG COMMAND ERROR]", error.response?.data || error);
      if (statusMessage?.key) {
        await sock.sendMessage(jid, { delete: statusMessage.key }).catch(() => {});
      }
      await reply("❌ গান ডাউনলোড বা পাঠানো যায়নি।\nকারণ: " + String(error.message || "অজানা সমস্যা").slice(0, 250));
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
    }
  }
};
