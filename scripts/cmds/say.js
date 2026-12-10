// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import { AUTHOR } from "../../config.js";

const GOOGLE_TTS_URL = "https://translate.google.com/translate_tts";
const MAX_TEXT_LENGTH = 1800;
const CHUNK_LENGTH = 160;

function unwrapQuoted(content) {
  let current = content;
  for (let i = 0; i < 8 && current; i++) {
    const next =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}

function extractQuotedText(quotedMessage) {
  const content = unwrapQuoted(quotedMessage);
  if (!content) return "";

  return String(
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    ""
  ).trim();
}

function splitText(text, maxLength = CHUNK_LENGTH) {
  const words = String(text).trim().split(/\s+/);
  const chunks = [];
  let current = "";

  for (const word of words) {
    if (!word) continue;

    if (word.length > maxLength) {
      if (current) chunks.push(current);
      current = "";
      for (let i = 0; i < word.length; i += maxLength) {
        chunks.push(word.slice(i, i + maxLength));
      }
      continue;
    }

    const next = current ? current + " " + word : word;
    if (next.length > maxLength && current) {
      chunks.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

async function getSpeechChunk(text, language) {
  const response = await axios.get(GOOGLE_TTS_URL, {
    params: {
      ie: "UTF-8",
      q: text,
      tl: language,
      client: "tw-ob"
    },
    responseType: "arraybuffer",
    timeout: 30000,
    headers: {
      "User-Agent": "Mozilla/5.0"
    },
    maxContentLength: 8 * 1024 * 1024
  });

  const buffer = Buffer.from(response.data);
  if (!buffer.length) throw new Error("Google TTS returned an empty audio file.");
  return buffer;
}

export default {
  config: {
    name: "say",
    aliases: ["ট্রান্সলেট", "speak"],
    version: "2.1.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "লেখাকে ভয়েস মেসেজে রূপান্তর",
    longDescription: "লেখা অথবা Reply করা টেক্সট Google TTS দিয়ে WhatsApp voice message হিসেবে পাঠায়।",
    category: "media",
    guide: "{pn} <text> অথবা {pn} en <text> — কোনো মেসেজে Reply করেও ব্যবহার করা যাবে"
  },

  onStart: async function ({ sock, message, jid, args, quotedMessage, reply }) {
    let language = "bn";
    let text = "";

    if (args[0] && /^[a-z]{2}$/i.test(args[0])) {
      language = args[0].toLowerCase();
      text = args.slice(1).join(" ").trim() || extractQuotedText(quotedMessage);
    } else {
      text = args.join(" ").trim() || extractQuotedText(quotedMessage);
    }

    if (!text) {
      return reply(
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" +
        "───────────────\n" +
        "» 📖 SAY যেকোনো লেখা\n" +
        "» 🌍 SAY EN English Text\n" +
        "» কোনো মেসেজে Reply করে ,say লিখলেও হবে।\n" +
        "───────────────\n" +
        "» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
      );
    }

    if (text.length > MAX_TEXT_LENGTH) {
      return reply("⚠️ সর্বোচ্চ " + MAX_TEXT_LENGTH + " অক্ষরের লেখা ভয়েসে রূপান্তর করা যাবে।");
    }

    const waiting = await sock.sendMessage(jid, {
      text: "🎙️ Voice generating... একটু অপেক্ষা করুন।"
    }, { quoted: message });

    try {
      const chunks = splitText(text);
      const audioParts = [];

      for (const chunk of chunks) {
        audioParts.push(await getSpeechChunk(chunk, language));
      }

      const audioBuffer = Buffer.concat(audioParts);

      await sock.sendMessage(jid, {
        audio: audioBuffer,
        mimetype: "audio/mpeg",
        ptt: true
      }, { quoted: message });

    } catch (error) {
      console.error("[SAY COMMAND ERROR]", error);
      await reply(
        "» ❌ Voice তৈরি করা যায়নি।\n" +
        "» ভাষার কোড বা লেখাটি পরীক্ষা করে আবার চেষ্টা করুন।"
      );
    } finally {
      if (waiting?.key) {
        try {
          await sock.sendMessage(jid, { delete: waiting.key });
        } catch {}
      }
    }
  }
};
