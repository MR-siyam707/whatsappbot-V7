// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const REACTION_EMOJIS = ["😀","😃","😄","😁","😆","😅","😂","🙂","🙃","😉","😊","😇","🥰","😍","🤩","😘","😗","☺️","😚","😙","🥲","😋","😛","😜","🤪","😝","🤑","🤗","🤭","🫢","🫣","🤫","🤔","🫡","🤐","🤨","😐","😑","😶","🫥","😏","😒","🙄","😬","🤥","😌","😔","😪","🤤","😴","😷","🤒","🤕","🤢","🤮","🤧","🥵","🥶","🥴","😵","🤯","🤠","🥳","🥸","😎","🤓","🧐","😕","🫤","😟","🙁","☹️","😮","😯","😲","😳","🥺","😦","😧","😨","😰","😥","😢","😭","😱","😖","😣","😞","😓","😩","😫","🥱","😤","😡","😠","🤬","😈","👿","💀","☠️","💩","🤡","👹","👺","👻","👽","👾","🤖","🎃","😺","😸","😹","😻","😼","😽","🙀","😿","😾","🫶","🤲","👐","🙌","👏","🙏","🤝","👍","👎","👊","✊","🤛","🤜","🤞","✌️","🤟","🤘","👌","🤌","🤏","🫳","🫴","👈","👉","👆","👇","☝️","✋","🤚","🖐️","🖖","👋","🤙","💪","🦾","🦿","🦵","🦶","👂","🦻","👃","🧠","🫀","🫁","🦷","🦴","👀","👁️","👅","👄","💋","🩸","❤️","🧡","💛","💚","💙","💜","🤎","🖤","🤍","💔","❤️‍🔥","❤️‍🩹","💖","💗","💓","💞","💕","💘","💝","💟","❣️","💌","💢","💥","💫","💦","💨","🕳️","💣"];
const ROYAL_EMOJIS = ["👑","💎","🏆","🌟","✨","🔥","❤️","💖","🦁","🥇","🚀","🎖️","🫡","🪄","⚜️","🏅","💫"];
const lastReactionByChat = new Map();
const errorLogAt = new Map();

function pickDifferent(list, chatId) {
  if (!list.length) return null;
  const key = String(chatId);
  const previous = lastReactionByChat.get(key);
  const choices = list.length > 1 ? list.filter(item => item !== previous) : list;
  const selected = choices[Math.floor(Math.random() * choices.length)];
  lastReactionByChat.set(key, selected);
  return selected;
}

function logReactionError(chatId, error) {
  const key = String(chatId);
  const now = Date.now();
  if (now - (errorLogAt.get(key) || 0) < 60000) return;
  errorLogAt.set(key, now);
  console.warn("[AUTO REACT]", error?.message || error);
}

export default {
  config: {
    name: "autoreact",
    aliases: ["areact", "auto-react"],
    version: "1.0.0-wa",
    author: AUTHOR,
    role: 0,
    category: "SYSTEM",
    shortDescription: "Incoming WhatsApp messages-এ random emoji reaction",
    longDescription: "সাধারণ মেসেজে random emoji এবং Owner/Bot Admin/Group Admin-এর মেসেজে royal emoji reaction দেয়।",
    guide: ",autoreact"
  },

  onStart: async function ({ reply }) {
    return reply("✨ Auto React চালু আছে। নতুন মেসেজে স্বয়ংক্রিয় emoji reaction দেওয়া হবে।");
  },

  onChat: async function ({ sock, message, jid, permission }) {
    if (!sock || !message?.key?.id || !jid || message.key.fromMe) return;
    if (jid === "status@broadcast" || message.message?.protocolMessage ||
        message.message?.reactionMessage || message.message?.senderKeyDistributionMessage) return;

    try {
      const isAdmin = Boolean(
        permission?.owner || permission?.botAdmin || permission?.groupAdmin
      );
      const preferred = isAdmin ? ROYAL_EMOJIS : REACTION_EMOJIS;
      const emoji = pickDifferent(preferred, jid);
      if (!emoji) return;

      await sock.sendMessage(jid, {
        react: {
          text: emoji,
          key: message.key
        }
      });
    } catch (error) {
      logReactionError(jid, error);
    }
  }
};
