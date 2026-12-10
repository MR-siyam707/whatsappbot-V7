// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

if (!(globalThis.babaAutoTargets instanceof Map)) {
  globalThis.babaAutoTargets = new Map();
}

const titles = [
  "প্রেমের কাঙ্গাল 💔", "প্যারালাল জগতের লুচু 🦉", "জাতীয় ছ্যাঁকা খোর 🍳",
  "নোটিফিকেশনের রাজা 🕶️", "ফাঁকে পড়ে সিঙ্গেল 🐸", "ডিজিটাল মজনু 📱",
  "লুকানো ক্রাশের ভিকটিম 💘", "প্যাড়া মাস্টার ৩০০০ ⚡", "ফেসবুকের বিখ্যাত ফাপরবাজ 📢",
  "চিপাগলির লেজেন্ড 😼", "অনলাইন ভণ্ড সাধু 🧙‍♂️", "ক্রাশের বড় ভাই/বোন 🤣",
  "ফেসবুকের কিপটা সম্রাট 🪙", "সিঙ্গেল সমাজের সভাপতি 👑", "ফেসবুক সেলিব্রিটি (মনে মনে) 🌟",
  "প্রেম প্রস্তাব প্রত্যাখ্যাত ভুক্তভোগী 🥀", "ইনবক্সের বিরতিহীন ডিস্টারবার 📩",
  "চিল মানসিকতার পাগল 🤪", "ফেসবুকের রহস্যময় প্রাণী 🦖", "সবজান্তা শমসের 🧠",
  "টিকটক লেভেল সেলিব্রিটি 💃", "রাতের আঁধারের পেঁচা 🦉", "চা-খোর সম্রাট ☕"
];

const predictions = [
  "খুব শীঘ্রই তোমার জীবনে একটা বিড়াল ঢুকে প্যান্ট নষ্ট করবে! 🐱",
  "আগামী ২৪ ঘণ্টার মধ্যে তুমি একটা বিশাল লেভেলের বাঁশ খাইতে যাচ্ছো! 🎍",
  "তোমার ক্রাশ আগামী কাল ভুল করে তোমায় 'আই লাভ ইউ' পাঠিয়ে ফেলবে! 💌",
  "আজ রাতে স্বপ্ন দেখবে তুমি আকাশে উড়ছো, কিন্তু সকালে উঠে দেখবে খাট থেকে পড়ে গেছো! 🛌",
  "খুব দ্রুত তোমার পকেটে ৫০ টাকা পাওয়া যাবে যা তুমি ভুলেই গিয়েছিলে! 💸",
  "আজকের পর থেকে ফোনের ব্যাটারি সবসময় ভুল সময়ে শেষ হবে! 🔋",
  "ভবিষ্যতে তুমি অনেক বড় ধনী হবে—\n তবে শুধু Free Fire এর ডায়মন্ডের দিক দিয়ে! 💎😆",
  "তোমার ফেসবুক আইডিতে খুব দ্রুত এক হাজার রিঅ্যাক্ট আসার সম্ভাবনা আছে (স্বপ্নে)! 💤",
  "আগামী সপ্তাহে তুমি রাস্তায় চলতে গিয়ে বিখ্যাত কারও জুতোয় পা দিয়ে ফেলবে! 👟",
  "খুব শিগগির তোমার ফোনে একটা আজব অচেনা নম্বর থেকে মিসকল আসবে! 📞",
  "তোমার বন্ধু আগামীকালে তোমায় একটা ফ্রিতে বিরিয়ানি খাওয়াতে পারে! 🍲",
  "তোমার কপালে চরম লেভেলের প্যারা লেখা আছে, সাবধানে থেকো! ⚠️",
  "আজ রাতে ঘুমানোর সময় তোমার মশা মারার ব্যাট নষ্ট হয়ে যাবে! 🦟",
  "তোমার ক্রাশ অন্য কারও সাথে চ্যাট করতে গিয়ে তোমাকে দুর্ঘটনাবশত স্ক্রিনশট পাঠাবে! 📸",
  "চা খেতে গিয়ে তোমার শার্টে গরম চা পড়ে একটা বিশ্বমানচিত্র তৈরি হবে! ☕",
  "তোমার কপাল এতোই ভালো যে আগামী ১ বছর তোমার কোনো সিঙ্গেল থাকার ভয় নেই! ❤️",
  "আজ রাত ৩টায় তোমার মনে হবে বিরিয়ানি খাওয়া দরকার কিন্তু ফ্রিজে কিছুই পাবে না! 🍗",
  "তুমি জলদি একটা ট্রল পেজের মেইন ভিকটিম হতে যাচ্ছো! 🎭"
];

const luckyItems = [
  "ভাঙা চামচ 🥄", "পুরোনো মোজা 🧦", "পঁচা ডিম 🥚", "প্লাস্টিকের বোতল 🍾",
  "ছেঁড়া জুতো 👟", "মশারি 🕸️", "জং ধরা পেরেক 📌", "কাঁচা মরিচ 🌶️",
  "ফুটো হওয়া বালতি 🪣", "বন্ধ হওয়া ঘড়ি ⏰", "পুরোনো দেওয়াশলাই 🧨",
  "খালি ডালের কোটা 🫙", "ছেঁড়া হেডফোন 🎧", "কাচের মার্বেল 🔮",
  "এক টাকার ফুটো কয়েন 🪙", "প্লাস্টিকের চিরুনি 🪮", "মরিচা ধরা চাবি 🔑",
  "ময়লার ঝুড়ি 🗑️", "ভাঙা পাওয়ার ব্যাংক 🔋", "শুকনো লেবু 🍋"
];

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function getQuotedParticipant(message, jid) {
  const content = message?.message || {};
  const info =
    content.extendedTextMessage?.contextInfo ||
    content.imageMessage?.contextInfo ||
    content.videoMessage?.contextInfo ||
    content.documentMessage?.contextInfo;
  if (info?.participant) return info.participant;
  if (info?.remoteJid && info.remoteJid !== jid) return info.remoteJid;
  return null;
}

async function runBabaPrediction(sock, jid, message, senderName, targetName) {
  const randomTitle = randomItem(titles);
  const randomPrediction = randomItem(predictions);
  const randomLuckyItem = randomItem(luckyItems);
  const loveScore = Math.floor(Math.random() * 101);

  const magicResponse =
`🔮 » 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
━━━━━━━━━━━━━━━━━━

👤 𝗖 𝗢 𝗥: ${senderName}
🎯 𝗧𝗔𝗥𝗚𝗘𝗧: ${targetName}

🛡️ গোপন টাইটেল: ${randomTitle}
❤️ লাভ মিটার: ${loveScore}%
🍀 লাকি আইটেম: ${randomLuckyItem}

📜 ভবিষ্যতের বাণী:
» ${randomPrediction}

━━━━━━━━━━━━━━━━━━
🏆 » 𝐍𝐈𝐉𝐇𝐔𝐌-𝐂𝐇𝐀𝐓-𝗕𝗢𝗧 ⚡`;

  return sock.sendMessage(jid, { text: magicResponse }, message?.key ? { quoted: message } : {});
}

export default {
  config: {
    name: "baba",
    aliases: ["bhobisshot", "babaon", "babaoff"],
    version: "4.0.0-wa",
    author: AUTHOR,
    role: 0,
    category: "FUN",
    shortDescription: "Magical Fortune Predictor & Auto Target 🔮",
    longDescription: "Random মজার ভবিষ্যৎবাণী এবং নির্দিষ্ট সদস্যের জন্য auto prediction mode।",
    guide: ",baba | কোনো মেসেজে reply দিয়ে ,baba | reply দিয়ে ,baba on | ,baba off"
  },

  onStart: async function ({ sock, message, jid, args = [], pushName, commandName, reply }) {
    const aliasAction = String(commandName || "").toLowerCase();
    const subCommand = String(args[0] || (aliasAction === "babaon" ? "on" : aliasAction === "babaoff" ? "off" : "")).toLowerCase();
    const senderName = pushName || "COMMANDER USER";

    if (subCommand === "on") {
      const targetId = getQuotedParticipant(message, jid);
      if (!targetId) {
        return reply("⚠️ যাকে অটো টার্গেট করতে চান তার মেসেজে Reply দিয়ে ,baba on লিখুন!");
      }

      const targetName = String(message?.message?.extendedTextMessage?.contextInfo?.participant || "TARGET USER");
      globalThis.babaAutoTargets.set(targetId, { targetName, chatJid: jid });
      return reply(`✅ [ ${targetName} ] এর জন্য বাবা সিয়ামের অটো ভবিষ্যৎবাণী মোড চালু করা হলো!`);
    }

    if (subCommand === "off") {
      const targetId = getQuotedParticipant(message, jid);
      if (targetId && globalThis.babaAutoTargets.has(targetId)) {
        globalThis.babaAutoTargets.delete(targetId);
        return reply("❌ এই সদস্যের অটো ভবিষ্যৎবাণী মোড বন্ধ করা হলো।");
      }
      if (globalThis.babaAutoTargets.size) {
        globalThis.babaAutoTargets.clear();
      }
      return reply("❌ সব রানিং অটো ভবিষ্যৎবাণী মোড বন্ধ করা হলো।");
    }

    let targetName = senderName;
    const targetId = getQuotedParticipant(message, jid);
    if (targetId) {
      const cache = globalThis.whatsappContactNames;
      targetName = (cache instanceof Map && cache.get(targetId)) || targetId.split("@")[0];
    }

    return runBabaPrediction(sock, jid, message, senderName, targetName);
  },

  onChat: async function ({ sock, message, jid, senderJid, senderAltJid, pushName }) {
    if (!message?.key?.id || message.key.fromMe) return;
    const targets = globalThis.babaAutoTargets;
    const ids = [senderJid, senderAltJid].filter(Boolean);
    let targetData = null;
    for (const id of ids) {
      if (targets.has(id)) {
        targetData = targets.get(id);
        break;
      }
    }
    if (!targetData) return;

    try {
      await runBabaPrediction(
        sock,
        jid,
        message,
        pushName || "User",
        targetData.targetName || pushName || "User"
      );
    } catch (error) {
      console.error("[BABA] Auto prediction error:", error?.message || error);
    }
  }
};
