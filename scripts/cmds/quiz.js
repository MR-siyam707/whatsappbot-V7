// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
// Bengali quiz game — WhatsApp adaptation

import axios from "axios";
import { getUser, updateUser } from "../../database/users.js";
import { AUTHOR } from "../../config.js";

const MAX_ATTEMPTS = 3;
const REWARD = 500;
const API_URL = "https://rubish-apihub.onrender.com/rubish/quiz-api?category=Bangla&apikey=rubish69";
const sessions = new Map();

function toBold(str) {
  return String(str ?? "").replace(/[A-Za-z0-9]/g, ch => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d400 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d41a + code - 97);
    return String.fromCodePoint(0x1d7ce + code - 48);
  });
}

function sessionKey(jid, senderJid) {
  return String(jid) + ":" + String(senderJid);
}

function footer() {
  return "───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
}

function questionText(data) {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🧠 বাংলা কুইজ
» 📌 প্রশ্ন: ${data.question}
» ${toBold("A")}) ${toBold(data.A)}
» ${toBold("B")}) ${toBold(data.B)}
» ${toBold("C")}) ${toBold(data.C)}
» ${toBold("D")}) ${toBold(data.D)}
» ✍️ উত্তর দিতে এই মেসেজে A / B / C / D লিখে রিপ্লাই দিন
» 🎯 সুযোগ: ${toBold(MAX_ATTEMPTS)} বার
───────────────
${footer()}`;
}

export default {
  config: {
    name: "quiz",
    aliases: ["banglaquiz"],
    version: "2.4.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "বাংলা কুইজ গেম (ফ্রি + কয়েন সিস্টেম)",
    longDescription: "বাংলা কুইজ খেলুন; সঠিক উত্তরে ৫০০ কয়েন পাবেন।",
    category: "game",
    guide: "{pn} অথবা {pn} h"
  },

  onStart: async ({ sock, jid, senderJid, args = [], message, reply }) => {
    if (String(args[0] || "").toLowerCase() === "h") {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🧠 কুইজ গাইড
» ➤ কমান্ড: ${toBold("quiz")}
» ➤ সঠিক উত্তর: +${toBold(REWARD)} কয়েন 💰
» ➤ ভুল উত্তরে কোনো কয়েন কাটা হবে না
» ➤ ০ কয়েন থাকলেও খেলতে পারবে 🎉
» ➤ চেষ্টার সুযোগ: ${toBold(MAX_ATTEMPTS)} বার
» ⚡ শুভকামনা
───────────────
${footer()}`);
    }

    try {
      const response = await axios.get(API_URL, { timeout: 20000 });
      const data = response.data;
      const answer = String(data?.answer || "").trim().toUpperCase();
      if (!data?.question || !["A", "B", "C", "D"].includes(answer) ||
          !["A", "B", "C", "D"].every(key => data[key] !== undefined)) {
        throw new Error("Quiz data invalid");
      }

      const sent = await sock.sendMessage(jid, { text: questionText(data) }, message ? { quoted: message } : {});
      const key = sessionKey(jid, senderJid);
      sessions.set(key, {
        messageId: sent?.key?.id,
        answer,
        attempts: 0,
        createdAt: Date.now()
      });
      if (sessions.size > 500) {
        const oldest = sessions.keys().next().value;
        sessions.delete(oldest);
      }
      return sent;
    } catch (error) {
      console.error("[QUIZ] WhatsApp error:", error?.message || error);
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ কুইজ লোড করা যায়নি
» 🔁 পরে আবার চেষ্টা করুন
───────────────
${footer()}`);
    }
  },

  onReply: async ({ sock, jid, senderJid, body, reply }) => {
    const key = sessionKey(jid, senderJid);
    const session = sessions.get(key);
    if (!session || Date.now() - session.createdAt > 10 * 60 * 1000) {
      sessions.delete(key);
      return reply("⌛ এই কুইজের সময় শেষ। নতুন কুইজ খেলতে ,quiz লিখুন।");
    }

    const userAnswer = String(body || "").trim().toUpperCase();
    if (!["A", "B", "C", "D"].includes(userAnswer)) {
      return reply(`» ⚠️ শুধুমাত্র ${toBold("A / B / C / D")} লিখে উত্তর দিন
» 🎯 বাকি সুযোগ: ${toBold(MAX_ATTEMPTS - session.attempts)} বার`);
    }

    if (userAnswer === session.answer) {
      sessions.delete(key);
      const user = await getUser(senderJid) || {};
      const money = Number(user.money || 0) + REWARD;
      await updateUser(senderJid, { money });
      if (session.messageId) {
        await sock.sendMessage(jid, { delete: { remoteJid: jid, fromMe: true, id: session.messageId } }).catch(() => {});
      }
      await reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🎉 অভিনন্দন!
» ✅ আপনার উত্তর সঠিক
» 💰 পেয়েছেন: +${toBold(REWARD)} কয়েন
» 🏦 মোট ব্যালেন্স: ${toBold(money)} কয়েন
───────────────
${footer()}`);
      return;
    }

    session.attempts += 1;
    const remaining = MAX_ATTEMPTS - session.attempts;
    if (remaining <= 0) {
      sessions.delete(key);
      if (session.messageId) {
        await sock.sendMessage(jid, { delete: { remoteJid: jid, fromMe: true, id: session.messageId } }).catch(() => {});
      }
      await reply(`» ❌ তিনবার ভুল হয়েছে
» 🗑️ কুইজটি সরিয়ে দেওয়া হয়েছে
» ✅ সঠিক উত্তর: ${toBold(session.answer)}
» ⚡ কোনো কয়েন কাটা হয়নি
───────────────
${footer()}`);
      return;
    }

    await reply(`» ❌ উত্তর ভুল হয়েছে
» 🎯 বাকি সুযোগ: ${toBold(remaining)} বার
» ✍️ কুইজের মেসেজে আবার A / B / C / D লিখে রিপ্লাই দিন
» ⚡ কোনো কয়েন কাটা হয়নি`);
  }
};
