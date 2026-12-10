// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
// WhatsApp adaptation of the supplied random2 video command.
import axios from "axios";
import { AUTHOR } from "../../config.js";

const MAX_VIDEO_BYTES = 64 * 1024 * 1024;
const FOOTER = "───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";

function toBold(value) {
  return String(value ?? "").replace(/[A-Za-z0-9]/g, ch => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d400 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d41a + code - 97);
    return String.fromCodePoint(0x1d7ce + code - 48);
  });
}

async function getVideo() {
  const apiResponse = await axios.get("https://raw.githubusercontent.com/shaonproject/Shaon/main/api.json", { timeout: 15000 });
  const base = apiResponse.data?.api;
  if (!base) throw new Error("API লিংক পাওয়া যায়নি।");
  const response = await axios.get(base.replace(/\/$/, "") + "/video/random", { timeout: 20000 });
  if (!response.data?.url) throw new Error("র‍্যান্ডম ভিডিওর লিংক পাওয়া যায়নি।");
  const videoResponse = await axios.get(response.data.url, {
    responseType: "arraybuffer",
    timeout: 90000,
    maxContentLength: MAX_VIDEO_BYTES,
    maxBodyLength: MAX_VIDEO_BYTES,
    headers: { "User-Agent": "Mozilla/5.0" },
    validateStatus: status => status >= 200 && status < 300
  });
  const video = Buffer.from(videoResponse.data);
  const contentType = String(videoResponse.headers["content-type"] || "").toLowerCase();
  if (!video.length || video.length > MAX_VIDEO_BYTES || contentType.includes("text/html") || contentType.includes("application/json")) {
    throw new Error("ভিডিও ফাইলটি সঠিক নয় অথবা ৬৪ MB সীমা অতিক্রম করেছে।");
  }
  return { video, count: response.data.count ?? 0, name: response.data.name || "Unknown" };
}

export default {
  config: {
    name: "random2",
    aliases: ["random"],
    version: "11.9.7",
    author: AUTHOR,
    role: "USER",
    shortDescription: "Random love story video",
    longDescription: "API থেকে একটি random video এনে WhatsApp-এ পাঠায়।",
    category: "VIDEO",
    usage: "{pn}",
    cooldown: 5
  },
  onStart: async ({ sock, jid, message, reply }) => {
    try {
      const { video, count, name } = await getVideo();
      const caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🎬 ${toBold("SPECIAL RANDOM MIX")}
» 👤 ${toBold("Added by")}: ${toBold(name)}
» 🎞️ ${toBold("TOTAL VIDEO")}: ${toBold(count)}
${FOOTER}`;
      return await sock.sendMessage(jid, { video, mimetype: "video/mp4", caption, fileName: "random2.mp4" }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[RANDOM2]", error?.message || error);
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ ${error.message || "কমান্ডটি চালাতে সমস্যা হয়েছে"}
» 🔁 পরে আবার চেষ্টা করুন
${FOOTER}`);
    }
  }
};
