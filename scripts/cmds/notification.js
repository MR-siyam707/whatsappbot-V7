// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";
import { readData, writeData } from "../../database/index.js";
import { downloadMediaMessage } from "@whiskeysockets/baileys";

const DB_NAME = "notification_groups";
const DELAY_PER_GROUP = 250;
const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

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
  for (const type of [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ]) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

function getMediaType(message) {
  const content = unwrapMessage(message);
  for (const type of ["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"]) {
    if (content?.[type]) return type;
  }
  return null;
}

function getMediaCaption(message) {
  const content = unwrapMessage(message);
  return content?.imageMessage?.caption ||
    content?.videoMessage?.caption ||
    content?.documentMessage?.caption ||
    "";
}

async function getMediaBuffer(sock, source) {
  const type = getMediaType(source);
  if (!type) return null;

  const buffer = await downloadMediaMessage(
    source,
    "buffer",
    {},
    {
      logger: sock.logger,
      reuploadRequest: sock.updateMediaMessage
    }
  );

  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw new Error("মিডিয়া ডাউনলোড করা যায়নি");
  }
  if (buffer.length > MAX_MEDIA_BYTES) {
    throw new Error("মিডিয়ার আকার ২৫ MB-এর বেশি");
  }

  const content = unwrapMessage(source);
  const media = content[type];
  const mimetype = media?.mimetype || "application/octet-stream";
  const caption = getMediaCaption(source);

  if (type === "imageMessage") return { image: buffer, mimetype, ...(caption ? { caption } : {}) };
  if (type === "videoMessage") return { video: buffer, mimetype, ...(caption ? { caption } : {}) };
  if (type === "audioMessage") return { audio: buffer, mimetype, ptt: Boolean(media?.ptt) };
  if (type === "documentMessage") return {
    document: buffer,
    mimetype,
    fileName: media?.fileName || "admin-notice",
    ...(caption ? { caption } : {})
  };
  if (type === "stickerMessage") return { sticker: buffer };
  return null;
}

function makeNotice(messageText, hasMedia) {
  return "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" +
    "───────────────\n» 📢 𝗔𝗱𝗺𝗶𝗻 𝗡𝗼𝘁𝗶𝗰𝗲\n───────────────\n" +
    (messageText || (hasMedia ? "» 📎 𝗔𝗱𝗺𝗶𝗻 𝗠𝗲𝗱𝗶𝗮 𝗡𝗼𝘁𝗶𝗰𝗲" : "")) +
    "\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
}

export default {
  config: {
    name: "notification",
    aliases: ["notify", "noti"],
    version: "1.0.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 10,
    category: "OWNER",
    shortDescription: "Registered WhatsApp groups-এ Admin notice পাঠানো",
    longDescription: "যেসব গ্রুপে বট মেসেজ পেয়েছে, সেখানে Owner/Bot Admin-এর টেক্সট বা মিডিয়া নোটিশ পাঠায়।",
    guide: ",notification <message> অথবা মিডিয়ায় Reply দিয়ে ,notification"
  },

  // role 0 রাখা হয়েছে যাতে সাধারণ গ্রুপ মেসেজে গ্রুপ রেজিস্টার হয়।
  // Broadcast permission নিচে onStart-এ আলাদাভাবে Owner/Bot Admin দিয়ে যাচাই করা হয়।
  onChat: async function ({ isGroup, jid, message }) {
    if (!isGroup || !jid?.endsWith("@g.us") || message?.key?.fromMe) return;

    try {
      const groups = await readData(DB_NAME, {});
      const old = groups[jid] || {};
      groups[jid] = {
        id: jid,
        title: old.title || "WhatsApp Group",
        lastSeen: Date.now()
      };
      await writeData(DB_NAME, groups);
    } catch (error) {
      console.error("[NOTIFICATION] Group registration failed:", error?.message || error);
    }
  },

  onStart: async function ({ sock, message, jid, args = [], permission, reply }) {
    if (!permission?.botAdmin && !permission?.owner) {
      return reply("⛔ এই নোটিশ পাঠানোর অনুমতি শুধু Owner/Bot Admin-এর আছে।");
    }

    const messageText = args.join(" ").trim();
    const contextInfo = getContextInfo(message);
    const sources = [];

    if (getMediaType(message)) sources.push(message);

    if (contextInfo?.quotedMessage && contextInfo?.stanzaId) {
      const quotedSource = {
        key: {
          remoteJid: jid,
          id: contextInfo.stanzaId,
          fromMe: false,
          ...(contextInfo.participant ? { participant: contextInfo.participant } : {})
        },
        message: contextInfo.quotedMessage
      };
      if (getMediaType(quotedSource)) sources.push(quotedSource);
    }

    if (!messageText && !sources.length) {
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✍️ মেসেজ লিখুন অথবা কোনো মিডিয়ায় Reply দিয়ে ,notification লিখুন।");
    }

    let mediaPayloads = [];
    try {
      for (const source of sources) {
        const payload = await getMediaBuffer(sock, source);
        if (payload) mediaPayloads.push(payload);
      }
    } catch (error) {
      console.error("[NOTIFICATION] Media preparation failed:", error);
      return reply("❌ মিডিয়া প্রস্তুত করা যায়নি: " + (error?.message || "Unknown error"));
    }

    const groups = await readData(DB_NAME, {});
    let participating = {};
    try {
      participating = await sock.groupFetchAllParticipating();
    } catch (error) {
      console.error("[NOTIFICATION] Could not fetch joined groups:", error);
      return reply("❌ বটের বর্তমান গ্রুপ তালিকা পাওয়া যায়নি।");
    }

    const joined = new Set(Object.keys(participating || {}));
    const targets = Object.values(groups).filter(group =>
      group?.id && joined.has(group.id)
    );

    const stale = Object.keys(groups).filter(id => !joined.has(id));
    for (const id of stale) delete groups[id];
    if (stale.length) await writeData(DB_NAME, groups);

    if (!targets.length) {
      return reply("⚠️ এখনো কোনো সক্রিয় গ্রুপ রেজিস্টার হয়নি। বটকে গ্রুপে অন্তত একটি মেসেজ পেতে হবে।");
    }

    await reply(
      "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🚀 Target: " +
      targets.length + " groups\n» ⏳ নোটিশ পাঠানো হচ্ছে..."
    );

    const noticeText = makeNotice(messageText, mediaPayloads.length > 0);
    let success = 0;
    let failed = 0;
    const failures = [];

    for (const group of targets) {
      try {
        await sock.sendMessage(group.id, { text: noticeText });
        for (const payload of mediaPayloads) {
          await sock.sendMessage(group.id, payload);
        }
        success++;
      } catch (error) {
        failed++;
        failures.push({
          title: group.title || group.id,
          error: String(error?.message || "Send failed").slice(0, 140)
        });
      }
      await sleep(DELAY_PER_GROUP);
    }

    let result =
      "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n" +
      "» ✨ Success: " + success + " groups\n" +
      "» ⚠️ Failed: " + failed + " groups";

    if (failures.length) {
      result += "\n───────────────\n" +
        failures.slice(0, 10).map(item => "• " + item.title + ": " + item.error).join("\n");
      if (failures.length > 10) result += "\n• এবং আরও " + (failures.length - 10) + "টি";
    }

    result += "\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
    return reply(result);
  }
};
