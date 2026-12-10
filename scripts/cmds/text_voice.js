// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { AUTHOR, getConfiguredRole } from "../../config.js";

const cooldowns = new Map();
const COOLDOWN_TIME = 3 * 60 * 1000;

// Always enabled. This automatic voice feature has no OFF switch.
globalThis.SiyamVoiceStatus = true;

const voiceMap = {
  "bot": "https://files.catbox.moe/gzq54t.mp3",
  "টুকি": "https://files.catbox.moe/e8ebel.mp3",
  "কপি বট": "https://files.catbox.moe/4vmyke.mp4",
  "bishwas": "https://files.catbox.moe/5ymyo5.mp4",
  "বিশ্বাস": "https://files.catbox.moe/5ymyo5.mp4",
  "bye": "https://files.catbox.moe/fdqh2m.mp3"
};

function normalizeText(value) {
  return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
}

function isAdmin(context) {
  return getConfiguredRole(
    context.senderJid,
    context.senderUid,
    context.senderAltJid
  ) >= 2;
}

async function sendVoice(context, trigger, audioUrl) {
  const { sock, jid, message, reply } = context;
  const senderID = String(context.senderUid || context.senderJid || jid);
  const admin = isAdmin(context);
  const now = Date.now();
  const lastUsed = cooldowns.get(senderID);

  if (!admin && lastUsed && now - lastUsed < COOLDOWN_TIME) return;
  if (!admin) cooldowns.set(senderID, now);

  try {
    const response = await axios.get(audioUrl, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 15 * 1024 * 1024,
      maxBodyLength: 15 * 1024 * 1024
    });

    const media = Buffer.from(response.data);
    if (!media.length) throw new Error("Empty voice response");

    if (/\.mp4(?:$|[?#])/i.test(audioUrl)) {
      await sock.sendMessage(
        jid,
        { video: media, mimetype: "video/mp4" },
        { quoted: message }
      );
    } else {
      await sock.sendMessage(
        jid,
        { audio: media, mimetype: "audio/mpeg", ptt: false },
        { quoted: message }
      );
    }
  } catch (error) {
    console.error("[TEXT_VOICE] Send failed:", error?.message || error);
    if (typeof reply === "function") {
      await reply("❌ ভয়েস পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।");
    }
  }
}

export default {
  config: {
    name: "text_voice",
    aliases: ["textvoice"],
    version: "4.4.2",
    author: AUTHOR,
    countDown: 0,
    role: 0,
    shortDescription: { en: "Always-on automatic text voice replies" },
    longDescription: { en: "Replies with audio/video for supported plain-text triggers. Users have a 3-minute cooldown; configured admins bypass it." },
    category: "system",
    guide: "{pn}"
  },

  onStart: async function ({ reply }) {
    return reply("🔊 Text voice স্বয়ংক্রিয়ভাবে চালু আছে। বন্ধ করার কোনো কমান্ড নেই।");
  },

  onChat: async function (context) {
    if (!context?.message || !context?.senderJid) return;
    if (context.message?.key?.fromMe) return;

    const input = normalizeText(context.body);
    if (!input) return;

    if (input === "voicehelp") {
      const triggers = Object.keys(voiceMap);
      const help = [
        "🛡️ ［ 𝗩𝗢𝗜𝗖𝗘 𝗛𝗘𝗟𝗣 ］",
        "",
        ...triggers.map((trigger, index) => `${index + 1}. ${trigger}`),
        "",
        "🤖 𝗕𝗢𝗧: 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧",
        "👑 𝗢𝗪𝗡𝗘𝗥: 𝗦𝗜𝗬𝗔𝗠 𝗛𝗔𝗦𝗔𝗡",
        `📊 𝗧𝗢𝗧𝗔𝗟 𝗩𝗢𝗜𝗖𝗘𝗦: ${triggers.length}`
      ].join("\n");
      return context.sock.sendMessage(
        context.jid,
        { text: help },
        { quoted: context.message }
      );
    }

    // Ignore prefixed commands: only plain text trigger phrases play media.
    const prefixes = [",", "/", "!", "."];
    if (prefixes.some(prefix => input.startsWith(prefix))) return;

    const audioUrl = voiceMap[input];
    if (!audioUrl) return;

    return sendVoice(context, input, audioUrl);
  }
};
