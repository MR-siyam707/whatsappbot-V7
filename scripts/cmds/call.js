// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { AUTHOR, MAIN_OWNER, BOT_ADMIN_IDS } from "../../config.js";
import { readData, writeData } from "../../database/index.js";

const LOCKED_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

function normalizeJid(value) {
  if (!value) return "";
  const id = String(value).trim().toLowerCase().replace(/:[0-9]+(?=@)/, "");
  if (id.includes("@")) return id;
  const digits = id.replace(/\D/g, "");
  return digits ? (digits.startsWith("0") ? "88" + digits.slice(1) : digits) + "@s.whatsapp.net" : "";
}

function getAdminJids() {
  const owners = Array.isArray(MAIN_OWNER) ? MAIN_OWNER : [MAIN_OWNER];
  const admins = Array.isArray(BOT_ADMIN_IDS) ? BOT_ADMIN_IDS : [BOT_ADMIN_IDS];
  return [...new Set([...owners, ...admins].map(normalizeJid).filter(Boolean))];
}

function getContextInfo(message) {
  const content = message?.message || {};
  return content.extendedTextMessage?.contextInfo ||
    content.imageMessage?.contextInfo || content.videoMessage?.contextInfo ||
    content.documentMessage?.contextInfo || content.audioMessage?.contextInfo ||
    content.stickerMessage?.contextInfo || null;
}

function getMedia(message) {
  const content = message?.message || {};
  const media = content.imageMessage || content.videoMessage ||
    content.audioMessage || content.documentMessage || content.stickerMessage;
  if (!media) return null;
  return { mimetype: media.mimetype || "application/octet-stream", fileName: media.fileName || "attachment" };
}

async function forwardMedia(sock, destination, message) {
  const media = getMedia(message);
  if (!media) return null;
  const buffer = await downloadMediaMessage(message, "buffer", {});
  const payload = { mimetype: media.mimetype };
  if (media.mimetype.startsWith("image/")) payload.image = buffer;
  else if (media.mimetype.startsWith("video/")) payload.video = buffer;
  else if (media.mimetype.startsWith("audio/")) payload.audio = buffer;
  else if (message.message?.stickerMessage) payload.sticker = buffer;
  else { payload.document = buffer; payload.fileName = media.fileName; }
  return sock.sendMessage(destination, payload);
}

function cleanText(value, limit = 3500) {
  return String(value || "").trim().slice(0, limit);
}

export default {
  config: {
    name: "call",
    aliases: ["callad", "called"],
    version: "5.2.0-wa",
    author: AUTHOR,
    countDown: 5,
    role: "USER",
    shortDescription: "Send a report directly to WhatsApp admins",
    longDescription: "Send text or media to WhatsApp admins. Admin replies return to the original chat.",
    category: "support",
    guide: "{p}call আপনার মেসেজ | মিডিয়াতে Reply দিয়ে {p}call"
  },

  onStart: async function ({ sock, message, jid, senderJid, senderAltJid, pushName, isGroup, args, reply }) {
    if (LOCKED_AUTHOR !== "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍" || !this.config.author) return reply("⛔ ফাইল লক করা আছে।");
    const adminJids = getAdminJids();
    if (!adminJids.length) return reply("❌ config.js-এ Owner/Admin নম্বর সেট করা নেই।");

    const media = getMedia(message);
    const quotedContext = getContextInfo(message);
    const quoted = quotedContext?.quotedMessage;
    const hasQuotedMedia = Boolean(quoted && (quoted.imageMessage || quoted.videoMessage || quoted.audioMessage || quoted.documentMessage || quoted.stickerMessage));
    const text = cleanText(args.join(" ") || message?.message?.conversation || message?.message?.extendedTextMessage?.text || "");

    if (!text && !media && !hasQuotedMedia) {
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n📌 CALL GUIDE\n• {p}call আপনার মেসেজ লিখুন\n• ছবি/ভিডিও/ভয়েসে Reply দিয়ে {p}call লিখুন\n• Admin-এর ইনবক্সে রিপোর্ট যাবে\n• Admin রিপোর্টে Reply দিলে উত্তর এই চ্যাটে ফিরে আসবে\n───────────────\n» 🧚‍♀️ NIJHUM BOT");
    }

    let groupName = "PRIVATE";
    if (isGroup) {
      try { groupName = (await sock.groupMetadata(jid)).subject || "Unknown Group"; }
      catch { groupName = "Unknown Group"; }
    }

    const senderName = pushName || String(senderJid || "").split("@")[0] || "User";
    const reportText =
      "╭─❖ 📩 𝗡𝗘𝗪 𝗖𝗔𝗟𝗟 𝗥𝗘𝗣𝗢𝗥𝗧 ❖─╮\n" +
      "👤 নাম: " + senderName + "\n🆔 WhatsApp ID: " + senderJid +
      "\n👥 চ্যাট: " + groupName + "\n🆔 Chat JID: " + jid +
      "\n───────────────\n💭 মেসেজ:\n" + (text || "📎 মিডিয়া সংযুক্ত") +
      "\n───────────────\n↩️ এই রিপোর্ট মেসেজে Reply দিলে উত্তর মূল চ্যাটে যাবে।";

    const results = await Promise.allSettled(adminJids.map(async adminJid => {
      const sent = await sock.sendMessage(adminJid, { text: reportText });
      const route = { originJid: jid, senderJid, senderAltJid: senderAltJid || "", adminJid, senderName, groupName, createdAt: Date.now() };
      const routes = readData("callReplies", {});
      routes[sent.key.id] = route;
      await writeData("callReplies", routes);

      if (media) {
        const mediaSent = await forwardMedia(sock, adminJid, message);
        if (mediaSent?.key?.id) {
          const latest = readData("callReplies", {});
          latest[mediaSent.key.id] = route;
          await writeData("callReplies", latest);
        }
      } else if (hasQuotedMedia) {
        const quotedMessage = {
          key: { remoteJid: jid, id: quotedContext.stanzaId, participant: quotedContext.participant },
          message: quoted
        };
        const mediaSent = await forwardMedia(sock, adminJid, quotedMessage);
        if (mediaSent?.key?.id) {
          const latest = readData("callReplies", {});
          latest[mediaSent.key.id] = route;
          await writeData("callReplies", latest);
        }
      }
    }));

    const delivered = results.filter(item => item.status === "fulfilled").length;
    if (!delivered) {
      console.error("[CALL] Admin delivery failures:", results.filter(x => x.status === "rejected").map(x => x.reason?.message));
      return reply("❌ কোনো Admin-এর WhatsApp Inbox-এ রিপোর্ট পাঠানো যায়নি। Admin নম্বর/WhatsApp সংযোগ যাচাই করুন।");
    }
    return reply("✅ রিপোর্ট " + delivered + " জন WhatsApp Admin-এর ইনবক্সে পাঠানো হয়েছে।\n↩️ Admin ওই রিপোর্টে Reply দিলেই উত্তর এই " + (isGroup ? "গ্রুপে" : "চ্যাটে") + " ফিরে আসবে।");
  },

  onChat: async function ({ sock, message, senderJid, senderAltJid, body }) {
    try {
      if (!message || !senderJid) return;
      const adminJids = getAdminJids();
      const quotedId = getContextInfo(message)?.stanzaId;
      if (!quotedId) return;

      const routes = readData("callReplies", {});
      const route = routes[quotedId];
      if (!route) return;

      if (!adminJids.includes(normalizeJid(senderJid)) && !adminJids.includes(normalizeJid(senderAltJid))) return;
      if (![normalizeJid(senderJid), normalizeJid(senderAltJid)].includes(normalizeJid(route.adminJid))) return;

      const text = cleanText(body || "", 3500);
      const hasMedia = Boolean(getMedia(message));
      if (text) {
        await sock.sendMessage(route.originJid, {
          text: "╭─❖ 📬 𝗔𝗗𝗠𝗜𝗡 𝗥𝗘𝗣𝗟𝗬 ❖─╮\n\n" + text + "\n\n╰─ 🤖 NIJHUM SUPPORT ─╯"
        });
      }
      if (hasMedia) await forwardMedia(sock, route.originJid, message);
      if (!text && !hasMedia) await sock.sendMessage(route.originJid, { text: "📬 Admin একটি উত্তর পাঠিয়েছেন।" });

      await sock.sendMessage(senderJid, { text: "✅ উত্তর মূল চ্যাটে পাঠানো হয়েছে।" });
      delete routes[quotedId];
      await writeData("callReplies", routes);
    } catch (error) {
      console.error("[CALL REPLY ERROR]", error);
      try { await sock.sendMessage(senderJid, { text: "❌ উত্তর পাঠানো যায়নি। আবার চেষ্টা করুন।" }); } catch {}
    }
  }
};
