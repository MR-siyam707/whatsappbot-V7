// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const characters = [
  "এই মানুষটা বাইরে খুব সাহসী, কিন্তু হঠাৎ লাইট বন্ধ হলে একটু সতর্ক হয়ে যায়! 👻🤣",
  "চরিত্র বিশ্লেষণ: ১০০% মজার মানুষ, ০% সিরিয়াসনেস! 🤡😂",
  "ইনবক্সে কথা শুরু করে 'হাই' দিয়ে, তারপর গল্পের শেষ খুঁজে পাওয়া যায় না! 💬🤣",
  "অন্যের খাবার দেখলে তার ক্ষুধা অটোমেটিক বেড়ে যায়! 🍛🤤😂",
  "নিজেকে সিনেমার হিরো ভাবে, আর বন্ধুরা তাকে কমেডি স্টার বলে! 🎬🤣",
  "গ্রুপের সবচেয়ে বড় পরিকল্পনাবিদ—কাজ শুরু করার সময় হলেই বিরতি নেয়! 📝😴",
  "দেখতে শান্ত, কিন্তু মাথার ভেতর সারাক্ষণ দুষ্টু আইডিয়া ঘোরে! 😈✨",
  "পড়ার সময় ছাড়া প্রায় সব সময় অনলাইনে পাওয়া যায়! 📚😂",
  "নিজেকে খুব চালাক ভাবে, কিন্তু বন্ধুরা তার সব প্ল্যান ধরে ফেলে! 🕵️🤣",
  "তার প্রধান প্রতিভা: পাঁচ মিনিটের গল্পকে পঞ্চাশ মিনিটে নিয়ে যাওয়া! 🗣️😂",
  "ফ্রি বিরিয়ানি শুনলে সবার আগে হাজির! 🍖🏃🤣",
  "হাসির পরিবেশ তৈরি করতে এই মানুষটার জুড়ি নেই! 😄🎉",
  "গ্রুপে ঢুকেই এমন রিঅ্যাক্ট দেয়, যেন পুরো গ্রুপের দায়িত্ব তার! 😂🔥",
  "তার মুড আবহাওয়ার মতো—কখন রোদ, কখন বৃষ্টি কেউ জানে না! 🌦️🤣",
  "কাজের কথা বললে ব্যস্ত, আড্ডার কথা বললে ফুল অ্যাক্টিভ! ☕😂",
  "নিজের জোকসে নিজেই সবচেয়ে বেশি হাসে! 🤣",
  "সবাই যখন চুপ, তখনই তার মাথায় নতুন গল্প আসে! 🎭😂",
  "চরিত্রের রিপোর্ট: বন্ধুবান্ধবের আড্ডার নির্ভরযোগ্য বিনোদন! 🌟",
  "তার বিশেষ ক্ষমতা হলো একসঙ্গে অনেক কিছু ভাবা, কিন্তু কোনোটাই শেষ না করা! 🌀🤣",
  "গ্রুপে এলে নীরবতা থাকে না—কিছু না কিছু মজার ঘটনা ঘটেই! 🎉😹"
];

function unwrapMessage(message) {
  let content = message?.message || message;
  for (let i = 0; i < 8 && content; i++) {
    const next =
      content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.viewOnceMessageV2Extension?.message ||
      content.documentWithCaptionMessage?.message;
    if (!next) break;
    content = next;
  }
  return content;
}

function getQuotedParticipant(message) {
  const content = unwrapMessage(message);
  const types = [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ];
  for (const type of types) {
    const info = content?.[type]?.contextInfo;
    const target = info?.participantAlt || info?.participant;
    if (target) return target;
  }
  return null;
}

function displayNumber(jid) {
  return String(jid || "").split("@")[0].split(":")[0] || "Unknown";
}

export default {
  config: {
    name: "sk",
    aliases: ["ইসকেন", "scan", "vondo"],
    version: "1.0.5-wa",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "গ্রুপ মেম্বারদের মজার চরিত্র বিশ্লেষণ",
    longDescription: "নিজেকে অথবা Reply/Mention করা সদস্যকে মজার স্ক্যান রিপোর্ট দেয়।",
    category: "fun",
    guide: "{pn} — নিজের; Reply বা Mention করে {pn} লিখুন"
  },

  onStart: async function ({ sock, message, jid, senderJid, pushName, mentionedJid = [], reply }) {
    try {
      let targetJid = getQuotedParticipant(message);
      if (!targetJid && Array.isArray(mentionedJid)) {
        targetJid = mentionedJid.find(value => typeof value === "string" && value.includes("@")) || null;
      }
      if (!targetJid) targetJid = senderJid || message?.key?.participant || jid;

      let targetName = targetJid === senderJid
        ? (pushName || displayNumber(targetJid))
        : displayNumber(targetJid);

      if (jid?.endsWith("@g.us")) {
        try {
          const metadata = await sock.groupMetadata(jid);
          const participant = metadata.participants?.find(item =>
            [item.id, item.lid, item.phoneNumber].filter(Boolean).some(id =>
              String(id).split(":")[0].toLowerCase() === String(targetJid).split(":")[0].toLowerCase()
            )
          );
          if (participant?.name || participant?.notify) {
            targetName = participant.name || participant.notify;
          }
        } catch {}
      }

      const report = characters[Math.floor(Math.random() * characters.length)];
      const text =
        "🔍 স্ক্যান রিপোর্ট 🔍\n\n" +
        "👤 নাম: " + targetName + "\n" +
        "🆔 ID: " + displayNumber(targetJid) + "\n" +
        "📝 রিপোর্ট: " + report + "\n\n😂👏";

      await sock.sendMessage(
        jid,
        { text, mentions: [targetJid] },
        { quoted: message }
      );
    } catch (error) {
      console.error("[SK COMMAND ERROR]", error);
      await reply("স্ক্যানার মেশিন একটু জ্যাম হয়ে গেছে ভাই! আবার ট্রাই কর। 🛠️🤣");
    }
  }
};
