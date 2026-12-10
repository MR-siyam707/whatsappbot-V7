// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { AUTHOR } from "../../config.js";

const API_CONFIG_URL = "https://raw.githubusercontent.com/shaonproject/Shaon/main/api.json";
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;

const categories = [
  ["video_islam", "🕌 1. ISLAM"],
  ["video_anime", "🎨 2. ANIME"],
  ["video_shairi", "📜 3. SHAIRI"],
  ["video_short", "🎬 4. SHORT"],
  ["video_sad", "😢 5. SAD"],
  ["video_status", "📱 6. STATUS"],
  ["video_football", "⚽ 7. FOOTBALL"],
  ["video_funny", "😂 8. FUNNY"],
  ["video_love", "❤️ 9. LOVE"],
  ["video_cpl", "💑 10. CPL"],
  ["video_baby", "👶 11. BABY"],
  ["video_freefire", "🔥 12. FREE FIRE"],
  ["video_lofi", "🎧 13. LOFI"],
  ["video_happy", "😊 14. HAPPY"],
  ["video_humaiyun", "📚 15. HUMAIYUN"],
  ["video_sex", "🔞 16. SEX (নসিহত ভিডিও)"],
  ["video_horny", "🔥 17. HORNY (নসিহত ভিডিও)"],
  ["video_item", "⭐ 18. ITEM (নসিহত ভিডিও)"],
  ["video_hot", "🥵 19. HOT (নসিহত ভিডিও)"],
  ["video_capcut", "📼 20. CAPCUT"]
];

const endpoints = {
  video_islam: "/video/islam",
  video_anime: "/video/anime",
  video_shairi: "/video/shairi",
  video_short: "/video/short",
  video_sad: "/video/sad",
  video_status: "/video/status",
  video_football: "/video/football",
  video_funny: "/video/funny",
  video_love: "/video/love",
  video_cpl: "/video/cpl",
  video_baby: "/video/baby",
  video_freefire: "/video/freefire",
  video_lofi: "/video/lofi",
  video_happy: "/video/happy",
  video_humaiyun: "/video/humaiyun",
  // Sensitive category names are intentionally redirected to Islamic advice.
  video_sex: "/video/islam",
  video_horny: "/video/islam",
  video_item: "/video/islam",
  video_hot: "/video/islam",
  video_capcut: "/video/capcut"
};

const pendingSelections = globalThis.shaonVideoSelections instanceof Map
  ? globalThis.shaonVideoSelections
  : (globalThis.shaonVideoSelections = new Map());

function sessionKey(jid, senderJid) {
  return String(jid) + ":" + String(senderJid);
}

function menuText() {
  const lines = categories.map(([key, label], index) => {
    const disabled = !endpoints[key];
    return `${label}${disabled ? " — বন্ধ" : ""}`;
  });

  return [
    "╭───•𝗠𝗥 𝗝𝗨𝗪𝗘𝗟•───╮",
    "",
    "━━ 𝚅𝙸𝙳𝙴𝙾 𝙼𝙴𝙽𝚄 ━━",
    ...lines,
    "",
    "━━━━━━━━━━━━━━━━",
    "যে ভিডিও দেখতে চান, ১–২০ এর মধ্যে নম্বর লিখে এই মেসেজের চ্যাটে পাঠান।",
    "বন্ধ ক্যাটাগরি থেকে ভিডিও পাঠানো হবে না।",
    "╰──𝙼𝚁 𝙹𝚄𝚆𝙴𝙻 𝙿𝚁𝙾𝙹𝙴𝙲𝚃──╯"
  ].join("\n");
}

async function fetchVideo(sock, jid, key, quotedMessage, reply) {
  const endpoint = endpoints[key];
  if (!endpoint) {
    return reply("🔒 এই ক্যাটাগরিটি এখানে চালু নেই। অন্য নম্বর বেছে নিন।");
  }

  let loading;
  try {
    loading = await sock.sendMessage(jid, { text: "🔄 ভিডিও লোড হচ্ছে, একটু অপেক্ষা করুন..." }, { quoted: quotedMessage });

    const apiConfig = await axios.get(API_CONFIG_URL, {
      timeout: 20000,
      maxContentLength: 1024 * 1024
    });
    const baseApi = String(apiConfig.data?.api || "").trim();
    if (!/^https?:\/\//i.test(baseApi)) {
      throw new Error("ভিডিও API address পাওয়া যায়নি।");
    }

    const videoApiUrl = baseApi.replace(/\/$/, "") + endpoint;
    const apiResponse = await axios.get(videoApiUrl, {
      timeout: 30000,
      maxContentLength: 2 * 1024 * 1024
    });

    const videoDataUrl = apiResponse.data?.data || apiResponse.data?.url;
    const totalCount = apiResponse.data?.count ?? "N/A";
    const videoTitle = apiResponse.data?.title || "Here is your video";

    if (typeof videoDataUrl !== "string" || !/^https?:\/\//i.test(videoDataUrl)) {
      throw new Error("API থেকে ভিডিও লিংক পাওয়া যায়নি।");
    }

    const videoResponse = await axios.get(videoDataUrl, {
      responseType: "arraybuffer",
      timeout: 120000,
      maxContentLength: MAX_VIDEO_BYTES,
      maxBodyLength: MAX_VIDEO_BYTES
    });

    const videoBuffer = Buffer.from(videoResponse.data);
    if (!videoBuffer.length || videoBuffer.length > MAX_VIDEO_BYTES) {
      throw new Error("ভিডিও ফাইলের সাইজ গ্রহণযোগ্য নয়।");
    }

    const isAdviceCategory = ["video_sex", "video_horny", "video_item", "video_hot"].includes(key);
    await sock.sendMessage(jid, {
      video: videoBuffer,
      mimetype: "video/mp4",
      caption: isAdviceCategory
        ? "🌿 নসিহত ও সচেতনতামূলক ভিডিও\nনিজেকে ভালো রাখুন, ভালো পথে থাকুন।\n" + videoTitle
        : "🟡" + videoTitle + "\n𝚃𝙾𝚃𝙰𝙻 𝚅𝙸𝙳𝙴𝙾: " + totalCount + "\n𝙰 𝙿 𝙸  𝗠𝗥 卝 𝗝𝚄𝗪𝙴𝗟🎀"
    }, { quoted: quotedMessage });
  } catch (error) {
    console.error("[SHAON VIDEO ERROR]", error);
    await reply("❌ ভিডিও আনতে সমস্যা হয়েছে অথবা API কাজ করছে না।");
  } finally {
    if (loading?.key) {
      try {
        await sock.sendMessage(jid, { delete: loading.key });
      } catch {}
    }
  }
}

export default {
  config: {
    name: "shaon",
    aliases: ["shaonvideo", "trendingvideo"],
    version: "1.0.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "ক্যাটাগরি অনুযায়ী ট্রেন্ডিং ভিডিও",
    longDescription: "মেনু থেকে নম্বর বেছে WhatsApp-এ ভিডিও নিন।",
    category: "media",
    guide: "{pn} — মেনু খুলুন, এরপর ১–২০ নম্বর পাঠান"
  },

  onStart: async function ({ jid, senderJid, sock, message }) {
    pendingSelections.set(sessionKey(jid, senderJid), {
      createdAt: Date.now()
    });
    return sock.sendMessage(jid, { text: menuText() }, { quoted: message });
  },

  onChat: async function ({ jid, senderJid, body, sock, message, reply }) {
    const key = sessionKey(jid, senderJid);
    const session = pendingSelections.get(key);
    if (!session) return;

    if (Date.now() - session.createdAt > 10 * 60 * 1000) {
      pendingSelections.delete(key);
      return;
    }

    const text = String(body || "").trim();
    if (!/^\d{1,2}$/.test(text)) return;

    const number = Number(text);
    if (number < 1 || number > categories.length) return;

    pendingSelections.delete(key);
    const categoryKey = categories[number - 1][0];
    return fetchVideo(sock, jid, categoryKey, message, reply);
  }
};
