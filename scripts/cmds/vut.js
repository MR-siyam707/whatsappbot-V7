// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG } from "../../config.js";

const scaryMessages = [
  "👻 হিহিহি... তুমি কি একটু আগে পেছনে কারও ছায়া দেখলে? ভয় পেয়ো না, ওটা শুধু তোমার কল্পনা হতে পারে! 😜",
  "🌙 রাত যত গভীর হচ্ছে, রহস্য তত বাড়ছে... জানালার বাইরে তাকানোর সাহস আছে? 👀",
  "🕯️ এই যে! আলোটা একবার ঝিলমিল করল না? নাকি তোমার চোখের ভুল? 👻",
  "😈 আমি কিন্তু সব জানি... তুমি এখন এই মেসেজটাই পড়ছ! হাহাহা! 😂",
  "👣 টুপ... টাপ... টুপ... মনে হচ্ছে কেউ আসছে! আরে না না, মজা করলাম! 🤣",
  "🦇 সাবধান! আজ রাতে তোমার স্বপ্নে এক ভদ্র ভূত দেখা করতে আসতে পারে! শুভরাত্রি! 👻",
  "🔮 রহস্যময় সংকেত পাওয়া গেছে... তোমার ভাগ্যে আজ এক কাপ চা আর অনেক হাসি আছে! ☕😂",
  "👻 বু-উ-উ! ভয় পেয়েছ? চিন্তা নেই, আমি ভদ্র ভূত—শুধু একটু দুষ্টুমি করি! 😁",
  "🌫️ কুয়াশার ভেতর কে যেন তোমার নাম ধরে ডাকল... আরে, সেটা হয়তো পাশের বাসার মানুষ! 😅",
  "🕸️ আজকের ভূতুড়ে ভবিষ্যদ্বাণী: তুমি এই মেসেজ দেখে হাসবে, তারপর আমাকে দোষ দেবে! 😂",
  "🪦 পুরোনো বাড়ির রহস্যময় দরজাটা নিজে থেকেই ক্যাঁচ করে খুলল... ভেতরে শুধু বিস্কুটের বয়াম! 🍪👻",
  "🧛‍♂️ মধ্যরাতের গোপন খবর: তোমার ফ্রিজে খাবার আছে, কিন্তু কেউ একজন শেষ পিজ্জার টুকরোটার দিকে তাকিয়ে আছে! 🍕"
];

const ghostTargets = new Set();
const cooldowns = new Map();
const COOLDOWN_MS = 60_000;

function unwrapMessage(message) {
  let current = message?.message || message;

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

function getContextInfo(message) {
  const content = unwrapMessage(message);
  const types = [
    "extendedTextMessage",
    "imageMessage",
    "videoMessage",
    "documentMessage",
    "audioMessage",
    "stickerMessage"
  ];

  for (const type of types) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }

  return null;
}

function getSelectedTarget(message, mentionedJid = []) {
  const info = getContextInfo(message);
  const quoted = info?.participantAlt || info?.participant;
  if (quoted) return quoted;

  const mention = (Array.isArray(mentionedJid) ? mentionedJid : [])
    .find(value => typeof value === "string" && value.includes("@"));

  if (mention) return mention;

  return info?.mentionedJid?.find(value =>
    typeof value === "string" && value.includes("@")
  ) || null;
}

function getTargetName(jid) {
  return jid?.split("@")[0] || "বন্ধু";
}

function getSenderIdentifiers(context) {
  const message = context.message;
  return [
    context.senderJid,
    context.senderAltJid,
    message?.key?.participant,
    message?.key?.participantAlt,
    message?.key?.remoteJidAlt
  ].filter(value => typeof value === "string" && value.includes("@"));
}

export default {
  config: {
    name: "vut",
    aliases: ["ghost", "spook", "scare"],
    version: "5.0.0",
    author: AUTHOR,
    countDown: 0,
    role: 0,
    category: "fun",
    description: {
      en: "Toggle funny ghost auto-replies for a selected WhatsApp user.",
      bn: "নির্বাচিত ব্যক্তির মেসেজে মজার ভূতুড়ে অটো-রিপ্লাই চালু বা বন্ধ করো।"
    },
    guide: "{pn} (কাউকে reply দিয়ে অথবা mention করে)"
  },

  onStart: async function ({ message, mentionedJid, reply }) {
    const targetJid = getSelectedTarget(message, mentionedJid);

    if (!targetJid) {
      return reply(
        "👻 যাকে ভূতুড়ে মজা দিতে চাও, তার মেসেজে Reply দিয়ে ,vut লিখো অথবা তাকে Mention করো।"
      );
    }

    const targetName = getTargetName(targetJid);

    if (ghostTargets.has(targetJid)) {
      ghostTargets.delete(targetJid);
      cooldowns.delete(targetJid);
      return reply(`😇 ${targetName}-এর ভূতুড়ে মোড বন্ধ করা হয়েছে।`);
    }

    ghostTargets.add(targetJid);
    cooldowns.delete(targetJid);

    return reply(
      `👻 ${targetName}-এর জন্য ভূতুড়ে মোড চালু হয়েছে! তার মেসেজে প্রতি ১ মিনিটে সর্বোচ্চ একবার মজার ভূতের রিপ্লাই যাবে। বন্ধ করতে আবার ,vut লিখো। 😈`
    );
  },

  onChat: async function ({ sock, message, body, jid, senderJid, senderAltJid }) {
    if (!message?.key || message.key.fromMe || !senderJid) return;
    if (!body || !String(body).trim()) return;

    // Command messages should not trigger a ghost reply.
    const prefix = CONFIG.PREFIX || ",";
    if (String(body).trim().startsWith(prefix)) return;

    const identifiers = getSenderIdentifiers({
      message,
      senderJid,
      senderAltJid
    });

    const targetJid = identifiers.find(value => ghostTargets.has(value));
    if (!targetJid) return;

    const now = Date.now();
    const lastSent = cooldowns.get(targetJid) || 0;
    if (now - lastSent < COOLDOWN_MS) return;

    const text = scaryMessages[Math.floor(Math.random() * scaryMessages.length)];
    cooldowns.set(targetJid, now);

    try {
      await sock.sendMessage(
        jid,
        { text },
        {
          quoted: message,
          ephemeralExpiration: undefined
        }
      );
    } catch (error) {
      // Ignore messages that WhatsApp no longer allows the bot to reply to.
      console.warn("[VUT] Could not send auto-reply:", error?.message || error);
    }
  }
};
