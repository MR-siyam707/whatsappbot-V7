// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// TikSiyam - Random romantic video collection with reply-to-next support.

import axios from "axios";
import { randomUUID } from "node:crypto";
import { AUTHOR } from "../../config.js";

const VIDEO_URLS = [
  "https://files.catbox.moe/xl0h4m.mp4",
  "https://files.catbox.moe/vx11tu.mp4",
  "https://files.catbox.moe/es5aqy.mp4",
  "https://files.catbox.moe/ala5ta.mp4",
  "https://files.catbox.moe/5e84mz.mp4",
  "https://files.catbox.moe/ivqzxp.mp4",
  "https://files.catbox.moe/n5dczx.mp4",
  "https://files.catbox.moe/276dbr.mp4",
  "https://files.catbox.moe/v9yrv3.mp4",
  "https://files.catbox.moe/iwt921.mp4",
  "https://files.catbox.moe/pijiz9.mp4",
  "https://files.catbox.moe/1796y9.mp4",
  "https://files.catbox.moe/z4kamg.mp4",
  "https://files.catbox.moe/7hveso.mp4",
  "https://files.catbox.moe/dxnd4z.mp4",
  "https://files.catbox.moe/3uv5wj.mp4"
];

const CAPTIONS = [
  "🌙 কিছু মানুষ গল্পের মতো—বারবার পড়লেও পুরোনো লাগে না। ❤️",
  "✨ তোমার হাসিটুকুই হোক কারও দিনের সবচেয়ে সুন্দর মুহূর্ত। 💗",
  "🌸 ভালোবাসা মানে ছোট ছোট যত্নে হাজারটা অনুভূতি লুকিয়ে রাখা।",
  "💞 দূরত্ব যতই হোক, সুন্দর অনুভূতিগুলো মনেই থেকে যায়।",
  "🦋 কিছু মুহূর্ত ক্যামেরায় নয়, হৃদয়ে জমা থাকে।",
  "🌷 প্রিয় মানুষটির সাথে সাধারণ সময়ও অসাধারণ হয়ে ওঠে।",
  "💖 যেখানে সম্মান আর যত্ন আছে, সেখানেই ভালোবাসা সুন্দর।",
  "🌧️ এক কাপ চা, একটু গল্প—আর প্রিয় কারও উপস্থিতি।",
  "⭐ সুন্দর সম্পর্কের সবচেয়ে বড় ভাষা হলো বিশ্বাস।",
  "🥰 মন ভালো করার জন্য কখনো কখনো একটি সুন্দর মুহূর্তই যথেষ্ট।",
  "🌹 ভালোবাসা হোক শান্তির, সম্মানের আর হাসির।",
  "💌 কিছু অনুভূতি শব্দে নয়, নীরবতায় সবচেয়ে সুন্দর।",
  "🌻 প্রতিটি নতুন দিন কারও জীবনে নতুন হাসি নিয়ে আসুক।",
  "💫 যে মানুষ তোমার স্বপ্নকে সম্মান করে, তার যত্ন নিও।",
  "❤️ ভালোবাসা মানে পাশে থাকা, বোঝা আর সম্মান করা।",
  "🎀 আজকের ছোট্ট ভিডিওটি তোমার মুখে একটুখানি হাসি আনুক।"
];

const sessions = new Map();
const MAX_SESSIONS = 500;
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createSession() {
  return { remaining: shuffle(VIDEO_URLS), sent: 0, cycle: 1 };
}

function takeNext(session) {
  if (!session.remaining.length) {
    session.remaining = shuffle(VIDEO_URLS);
    session.cycle += 1;
  }
  const url = session.remaining.pop();
  session.sent += 1;
  return url;
}

function remember(messageId, session) {
  if (!messageId) return;
  sessions.set(messageId, session);
  while (sessions.size > MAX_SESSIONS) {
    sessions.delete(sessions.keys().next().value);
  }
}

async function removeMessage(sock, jid, key) {
  if (!key) return;
  try {
    await sock.sendMessage(jid, { delete: key });
  } catch (error) {
    console.warn("[TIKSIYAM] Loading message delete failed:", error.message);
  }
}

async function downloadVideo(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 120000,
    maxContentLength: MAX_VIDEO_BYTES,
    maxBodyLength: MAX_VIDEO_BYTES,
    headers: { "User-Agent": "Mozilla/5.0" },
    validateStatus: status => status >= 200 && status < 300
  });

  const buffer = Buffer.from(response.data);
  const contentType = String(response.headers["content-type"] || "").toLowerCase();

  if (!buffer.length || buffer.length > MAX_VIDEO_BYTES) {
    throw new Error("ভিডিওটি খালি অথবা ৬৪ MB সীমার বেশি।");
  }
  if (contentType.includes("text/html") || contentType.includes("application/json")) {
    throw new Error("Catbox থেকে ভিডিও ফাইল পাওয়া যায়নি।");
  }
  return buffer;
}

async function sendNext({ sock, jid, message, session }) {
  let loading;
  try {
    loading = await sock.sendMessage(
      jid,
      { text: "⏳ 𝗧𝗜𝗞𝗦𝗜𝗧𝗔𝗠 𝗟𝗢𝗔𝗗𝗜𝗡𝗚...\n💗 তোমার জন্য সুন্দর একটি ভিডিও প্রস্তুত হচ্ছে।" },
      message ? { quoted: message } : {}
    );

    const url = takeNext(session);
    const video = await downloadVideo(url);
    const caption = CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)] +
      "\n\n━━━━━━━━━━━━━━━━━━\n" +
      "🎀 𝗧𝗜𝗞𝗦𝗜𝗧𝗔𝗠 𝗩𝗜𝗗𝗘𝗢\n" +
      "💌 পরের ভিডিও পেতে এই ভিডিওতে Reply করে লিখো: next\n" +
      "🔢 ভিডিও: " + session.sent + " / ১৬" +
      (session.remaining.length === 0 ? "\n🔄 পরের বার নতুন র‍্যান্ডম রাউন্ড শুরু হবে।" : "") +
      "\n━━━━━━━━━━━━━━━━━━";

    const sent = await sock.sendMessage(
      jid,
      {
        video,
        mimetype: "video/mp4",
        caption,
        fileName: "tiksiyam-" + randomUUID().slice(0, 8) + ".mp4"
      },
      message ? { quoted: message } : {}
    );

    if (sent?.key?.id) remember(sent.key.id, session);
    return sent;
  } catch (error) {
    console.error("[TIKSIYAM] Video send failed:", error.response?.status || "", error.message);
    await sock.sendMessage(
      jid,
      { text: "❌ ভিডিওটি এখন পাঠানো যাচ্ছে না। একটু পরে আবার চেষ্টা করো।" },
      message ? { quoted: message } : {}
    ).catch(() => {});
    return null;
  } finally {
    await removeMessage(sock, jid, loading?.key);
  }
}

export default {
  config: {
    name: "tiksiyam",
    aliases: ["tiksit", "sitam"],
    version: "1.0.0",
    author: AUTHOR,
    countDown: 3,
    role: 0,
    shortDescription: { en: "Send random romantic Catbox videos" },
    longDescription: { en: "Send one random video at a time. Reply next to a video to get another without repeats until all 16 are sent." },
    category: "fun",
    guide: "{pn}"
  },

  onStart: async ({ sock, jid, message }) => {
    const session = createSession();
    return sendNext({ sock, jid, message, session });
  },

  onReply: async ({ sock, jid, message, quotedMessageId, body, reply }) => {
    if (String(body || "").trim().toLowerCase() !== "next") {
      return reply("➡️ পরের ভিডিও পেতে আগের TikSiyam ভিডিওতে Reply করে শুধু next লিখো।");
    }

    const session = sessions.get(quotedMessageId);
    if (!session) {
      return reply("❌ এই ভিডিওর সেশন পাওয়া যায়নি। আবার ,tiksiyam লিখে শুরু করো।");
    }

    return sendNext({ sock, jid, message, session });
  }
};
