// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// Existing Anime command updated for Baileys WhatsApp.
// Original Google Drive links and caption retained.

import axios from "axios";
import { AUTHOR } from "../../config.js";

const EXPECTED_AUTHOR = "𝐑𝐉 𝐬𝐢𝐲𝐚𝐦";

const links = [
  "https://drive.google.com/uc?id=18-qJqj0yJOe1DnqtKCtt2BA6aL4Lsu1V",
  "https://drive.google.com/uc?id=18_dfqfqJ7Izv_V39udjqHIhL9VNXJ9g8",
  "https://drive.google.com/uc?id=1AtMec3fO0qsocLBjbbAealc18pZeC8-3",
  "https://drive.google.com/uc?id=194QHUiobsj_4gWEnC1vJxQUMZjDz1J97",
  "https://drive.google.com/uc?id=18f4u2I-yIu6k1oZwurqJqfUlX9m13Yfi",
  "https://drive.google.com/uc?id=18phpGz_zhEGCOqouvqjrlvN7fOwxPO1S",
  "https://drive.google.com/uc?id=18SDweGtqRP07XHAZ78mLAJkTo1xg8xyO",
  "https://drive.google.com/uc?id=19RC6Qb5nfhTsQf3DRswH43jeJbNujk4w",
  "https://drive.google.com/uc?id=18Uj2jMSvnLcrt_CEt-6aAHcAchp9BZDr",
  "https://drive.google.com/uc?id=1A6ZnUeVgg_4Tcdk1zUiC7kPurAuCC1G8",
  "https://drive.google.com/uc?id=17Iz2LT8PksDU_J0oe_7vjxhSZ94rDCB-",
  "https://drive.google.com/uc?id=17GwnxijuRcwillJdh3j6V1zMwDQYW7sh",
  "https://drive.google.com/uc?id=18NTG35pSgG62HjcwYStMyqFKyLZZr44-",
  "https://drive.google.com/uc?id=17sXmHH3SuHjo3vK7WNlhDurfSUYhujpK",
  "https://drive.google.com/uc?id=18L_R_6WNGHUJecWPfIuTMPNxq-V1EAcQ",
  "https://drive.google.com/uc?id=18CMe0QbZQMHxVSuFpy6iAKtZ7ln5sBMh",
  "https://drive.google.com/uc?id=17kgktlBZxMlfY2tDOyhbWAXy9VT7v1hs",
  "https://drive.google.com/uc?id=17n7w5omJRNZz5Rt-D8Aa_1dy6jvZmObA",
  "https://drive.google.com/uc?id=17iLYInZF3fvnaPxIrghmZkesoFmTBMgP",
  "https://drive.google.com/uc?id=1B8eBVs6yEtwjtGqtROznYSR9P4kbVLYV",
  "https://drive.google.com/uc?id=1ADJiq0rVkJqI2b8CGaaiOW6EOC7gYl0d",
  "https://drive.google.com/uc?id=1ADjoiJt8uyfuGU9fSTP8CS5WNBRs7Yl3",
  "https://drive.google.com/uc?id=17VXDfR9FCQadHDaTgxCfZY__GtCGigDc",
  "https://drive.google.com/uc?id=19ZbhvqxQ9C9wi_ix9ghtrjggDNmbxda5",
  "https://drive.google.com/uc?id=1BLirFfDf1NOvVygV4Y9Vs5YjzsgubR4G",
  "https://drive.google.com/uc?id=1BBl0ZNDknIOldhXwnSoaYnSjJOFcbHfh",
  "https://drive.google.com/uc?id=1BGTYnjqwoLyFcbSgtYL3lHnUeg2Titg8",
  "https://drive.google.com/uc?id=188tNbHkrWHEV83Yi4oar4WmMFt6pr9xi",
  "https://drive.google.com/uc?id=17ciTd5xEe9LTg9qpmmv6XdFtuR-Zf0vA",
  "https://drive.google.com/uc?id=18pg1AphOv5hXdFBnQ7ZCcBzV6sFWDZ7N",
  "https://drive.google.com/uc?id=19WfOG5qDAeXwJq7Vhkhbix62VYTLXfzR",
  "https://drive.google.com/uc?id=17x_PrTSg12y-JFrG6ncERdQPjcWviFiM",
  "https://drive.google.com/uc?id=18NB5pdSAr4A5kL0hE5uJGZgZxxvLmCYm",
  "https://drive.google.com/uc?id=18iJTgtTuZsAtZ3dX7MYxTNM_HaFI4j0T",
  "https://drive.google.com/uc?id=1AIk2R8okqECAofSlFwhQXgGtWsqvv-TV",
  "https://drive.google.com/uc?id=195z7g6QzRELQmcmUE9ENT7E8-1DjvvXk",
  "https://drive.google.com/uc?id=1ATQuJ6Wkxy4UlbrmRY-0peyDqJ4pSgmX",
  "https://drive.google.com/uc?id=17KukJVRpSDTjVHdUgETAeM234BueSk4S",
  "https://drive.google.com/uc?id=1777G3gps_igQxFXVmJYFXs_DzCNB672s",
  "https://drive.google.com/uc?id=1ANjcA1xmzF8w6ilYYStgk4woCs4ntof6",
  "https://drive.google.com/uc?id=18-Np_hMb5qhmhgtzzKDD9Ntm_p8Gi2aD",
  "https://drive.google.com/uc?id=1Azc5n_6sRadjtwCgJcKgtOZxN2c77gdG",
  "https://drive.google.com/uc?id=1777G3gps_igQxFXVmJYFXs_DzCNB672s"
];

const captions = [
  `=「𝐏𝐑𝐄𝐅𝐈𝐗-𝐄𝐕𝐄𝐍𝐓」= 
--❖(✷‿𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓‿✷)❖--
✢━━━━━━━━━━━━━━━✢
🎌🏴‍☠️♡-𝐀𝐍𝐈𝐌𝐄-𝐕𝐈𝐃𝐄𝐎-♡🏴‍☠️🎌
✢━━━━━━━━━━━━━━━✢
(✷‿𝐎𝐖𝐍𝐄𝐑:-‿𝐃𝐒-𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍✷)`
];

const MAX_SIZE = 50 * 1024 * 1024;

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

async function downloadVideo(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxRedirects: 10,
    maxContentLength: MAX_SIZE,
    headers: { "User-Agent": "Mozilla/5.0" }
  });
  const buffer = Buffer.from(response.data);
  const type = String(response.headers["content-type"] || "").toLowerCase();
  const prefix = buffer.subarray(0, 100).toString("utf8").trimStart().toLowerCase();
  if (!buffer.length || buffer.length > MAX_SIZE || type.includes("text/html") ||
      prefix.startsWith("<!doctype html") || prefix.startsWith("<html")) {
    throw new Error("Google Drive থেকে বৈধ ভিডিও পাওয়া যায়নি।");
  }
  return buffer;
}

async function sendAnimeVideo({ sock, jid, reply, previousIndex = -1 }) {
  const pool = shuffle(links.map((url, index) => ({ url, index })))
    .filter(item => item.index !== previousIndex)
    .slice(0, 6);
  let lastError;
  for (const item of pool) {
    try {
      const video = await downloadVideo(item.url);
      const caption = `「 ${captions[Math.floor(Math.random() * captions.length)]} 」\n\n⏭️ পরের ভিডিও পেতে এই ভিডিওতে Reply দিয়ে লিখুন: next`;
      return await sock.sendMessage(jid, {
        video,
        mimetype: "video/mp4",
        caption
      });
    } catch (error) {
      lastError = error;
      console.error("[anime] video source failed:", error.message);
    }
  }
  await reply("❌ ভিডিও পাঠাতে সমস্যা হয়েছে! সম্ভবত Google Drive লিংকটি কাজ করছে না।");
  if (lastError) console.error("[anime] all video sources failed:", lastError.message);
}

export default {
  config: {
    name: "anime",
    aliases: ["sad", "animevideo"],
    version: "2.1.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Anime video sender",
    longDescription: "Sends a random anime video with the supplied caption.",
    category: "media",
    usage: ".anime"
  },

  onStart: async function ({ sock, jid, reply }) {
    if (AUTHOR !== EXPECTED_AUTHOR) {
      return reply("❌ AUTHOR LOCKED FILE - Modification Detected!");
    }
    await reply("⏳ Anime ভিডিও লোড হচ্ছে...");
    return sendAnimeVideo({ sock, jid, reply });
  },

  onReply: async function ({ sock, jid, reply, body, Reply }) {
    if (!/^next$/i.test(String(body || "").trim())) {
      return reply("⏭️ পরের Anime ভিডিও পেতে শুধু *next* লিখুন।");
    }
    const previousIndex = Number(Reply?.metadata?.videoIndex ?? -1);
    return sendAnimeVideo({ sock, jid, reply, previousIndex });
  }
};
