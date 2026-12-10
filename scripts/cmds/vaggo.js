// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const predictions = {
  life: [
    "✨ তোমার সামনে নতুন অভিজ্ঞতার দরজা খুলবে।",
    "🌈 জীবনের একটি ছোট সিদ্ধান্ত তোমাকে নতুন পথে নিয়ে যাবে।",
    "🚀 তুমি ধৈর্য ধরে এগোলে নিজের লক্ষ্য পূরণ করতে পারবে।",
    "🌟 অপ্রত্যাশিত একটি সুযোগ তোমার দিনটাকে বিশেষ করে তুলবে।",
    "🧭 নতুন কিছু শেখার মধ্যেই তোমার পরবর্তী সাফল্যের সূত্র লুকিয়ে আছে।",
    "🎯 তুমি যে কাজটি পিছিয়ে রাখছ, সেটিই হতে পারে তোমার নতুন শুরু।",
    "🌻 সামনে এমন কিছু দিন আসবে, যেগুলো মনে রাখার মতো হবে।"
  ],
  child: [
    "👶 ভবিষ্যতে তোমার পরিবারে ছোট্ট একজন নতুন সদস্য আসতে পারে—যে হবে খুব কৌতূহলী!",
    "🧸 তোমার ভবিষ্যৎ পরিবারের ছোট্ট সদস্যটি হয়তো ছবি আঁকতে ভালোবাসবে।",
    "🎓 তোমার ভবিষ্যৎ সন্তান পড়াশোনায় নিজের আলাদা পরিচয় তৈরি করতে পারে।",
    "🎵 তোমার ভবিষ্যৎ পরিবারের কেউ গান বা শিল্পে দারুণ আগ্রহী হতে পারে।",
    "🌱 তোমার ভবিষ্যৎ সন্তান প্রকৃতি ও প্রাণীদের ভালোবাসবে।",
    "⚽ তোমার ভবিষ্যৎ পরিবারের ছোট্ট সদস্যটি খেলাধুলায় উৎসাহী হতে পারে।"
  ],
  friendship: [
    "🤝 তোমার জীবনে এমন একজন বন্ধু আসবে, যে কঠিন সময়েও পাশে থাকবে।",
    "💬 পুরোনো কোনো বন্ধুর সঙ্গে আবার দারুণ বন্ধুত্ব তৈরি হতে পারে।",
    "🌟 তোমার বন্ধুমহলে একজন খুব মজার মানুষ আছে, যে তোমাকে প্রায়ই হাসাবে।",
    "🎉 বন্ধুর সঙ্গে করা একটি পরিকল্পনা তোমার স্মরণীয় অভিজ্ঞতা হবে।",
    "🧩 তোমার সবচেয়ে ভালো বন্ধু হতে পারে এমন কেউ, যার সঙ্গে প্রথমে তোমার খুব একটা মিল ছিল না।",
    "☀️ তোমার আন্তরিক ব্যবহার নতুন বন্ধুত্বের পথ খুলে দেবে।"
  ],
  talent: [
    "🧠 তোমার ভেতরে লুকিয়ে আছে একজন সৃজনশীল মানুষ।",
    "✍️ তুমি শব্দের জাদুকর, একদিন তোমার লেখা মানুষকে অনুপ্রাণিত করবে।",
    "🎨 ছবি আঁকা, গান বা লেখালেখির মধ্যে তোমার বিশেষ প্রতিভা লুকিয়ে থাকতে পারে।",
    "🔍 তুমি সমস্যা সমাধানে অন্যদের চেয়ে আলাদা দৃষ্টিভঙ্গি দেখাতে পারো।",
    "🌟 নতুন দক্ষতা শেখার মাধ্যমে তুমি সবাইকে চমকে দিতে পারবে।",
    "📚 জটিল বিষয় সহজে বোঝানোর ক্ষমতা তোমার মধ্যে আছে।"
  ],
  luck: [
    "🍀 তোমার জন্য শুভ সংখ্যা: ৭, ১৪, ২১",
    "💙 নীল রং তোমার জন্য সৌভাগ্যের প্রতীক!",
    "📅 এই সপ্তাহে একটি দিন তোমার জন্য বিশেষ হয়ে উঠতে পারে।",
    "🌞 শুক্রবার তোমার ভাগ্যবান দিন হতে পারে।",
    "🌷 একটি ছোট ভালো কাজ তোমার দিনটাকে সুন্দর করে তুলবে।",
    "🔢 ৩ সংখ্যাটি আজ তোমার জন্য লাকি!"
  ],
  wealth: [
    "💰 নতুন কিছু শেখার মাধ্যমে ভবিষ্যতে ভালো আয়ের সুযোগ তৈরি হবে।",
    "📈 তোমার একটি সৃজনশীল আইডিয়া একদিন বড় সাফল্য আনতে পারে।",
    "🪙 পরিকল্পনা করে চললে অর্থ সঞ্চয়ে তুমি ভালো করবে।",
    "💡 তোমার বুদ্ধি ও পরিশ্রমই হতে পারে ভবিষ্যৎ সাফল্যের চাবিকাঠি।",
    "🚀 নিজের দক্ষতা কাজে লাগিয়ে তুমি নতুন সুযোগ পেতে পারো।",
    "🎯 ধৈর্য ধরে লক্ষ্য ঠিক রাখলে আর্থিকভাবে এগিয়ে যেতে পারবে।"
  ],
  pastLife: [
    "🌌 পূর্বজন্মে তুমি হয়তো ছিলে এক রাজ্যের গল্পকার।",
    "📜 তোমার পূর্বজন্মের গল্পে ছিল এক রহস্যময় পুরোনো গ্রন্থাগার।",
    "🎨 পূর্বজন্মে তুমি হয়তো ছিলে একজন শিল্পী, যার ছবি সবাই পছন্দ করত।",
    "🌿 তোমার পূর্বজন্মের কাহিনিতে ছিল প্রকৃতি আর ভ্রমণের টান।",
    "⚓ পূর্বজন্মে তুমি হয়তো দূরদেশে ঘুরে বেড়ানো এক অভিযাত্রী ছিলে।",
    "🎼 তোমার পূর্বজন্মের গল্পে সুর আর সংগীতের বিশেষ ভূমিকা ছিল।"
  ]
};

function seededNumber(seed, min, max, offset) {
  let hash = 0;
  const value = String(seed) + ":" + offset;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return min + (hash % (max - min + 1));
}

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

function getTargetFromReply(message) {
  const content = unwrapMessage(message);
  const types = ["extendedTextMessage", "imageMessage", "videoMessage", "documentMessage", "audioMessage", "stickerMessage"];
  for (const type of types) {
    const info = content?.[type]?.contextInfo;
    if (info?.participantAlt || info?.participant) return info.participantAlt || info.participant;
  }
  return null;
}

function getTargetName(jid) {
  return jid?.split("@")[0] || "বন্ধু";
}

export default {
  config: {
    name: "vaggo",
    aliases: ["fate"],
    version: "2.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    category: "fun",
    description: { en: "🔮 ব্যক্তিগত ভাগ্য গণনা সিস্টেম" },
    guide: "{pn} [নাম/আইডি] (ঐচ্ছিক)"
  },

  onStart: async function ({ sock, message, jid, args, mentionedJid, senderJid, reply }) {
    try {
      let targetJid = getTargetFromReply(message);
      if (!targetJid && Array.isArray(mentionedJid)) {
        targetJid = mentionedJid.find(value => typeof value === "string" && value.includes("@")) || null;
      }

      let targetName;
      let seed;

      if (targetJid) {
        seed = targetJid;
        targetName = getTargetName(targetJid);
      } else if (args?.[0] && /^\d+$/.test(args[0])) {
        seed = args[0];
        targetJid = args[0] + "@s.whatsapp.net";
        targetName = getTargetName(targetJid);
      } else if (args?.length) {
        targetName = args.join(" ");
        seed = targetName.toLowerCase();
      } else {
        targetJid = senderJid || message?.key?.participant || jid;
        seed = targetJid || message?.pushName || "বন্ধু";
        targetName = message?.pushName || getTargetName(targetJid);
      }

      const selected = Object.entries(predictions).map(([category, list], index) => {
        const pick = seededNumber(seed, 0, list.length - 1, index);
        return list[pick];
      });

      const finalMessage =
        `🔮 ${targetName}, তোমার ভাগ্য বলছে...\n\n` +
        selected.join("\n\n") +
        "\n\n✨ এটি শুধু মজার ছলে বানানো কাল্পনিক ভাগ্য গণনা—ভবিষ্যৎ নির্ধারণ করে না।";

      await sock.sendMessage(jid, { text: finalMessage }, { quoted: message });
    } catch (error) {
      console.error("[VAGGO COMMAND ERROR]", error);
      await reply("🔮 আজ ভাগ্য গণনায় সমস্যা হচ্ছে, পরে আবার চেষ্টা করো...");
    }
  }
};
