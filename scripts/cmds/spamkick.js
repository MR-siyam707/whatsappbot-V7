// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG } from "../../config.js";

const spamGroups = globalThis.whatsappSpamKickGroups ||
  (globalThis.whatsappSpamKickGroups = new Map());
const messageWindows = globalThis.whatsappSpamKickWindows ||
  (globalThis.whatsappSpamKickWindows = new Map());

const TIME_LIMIT = 80 * 1000;
const MESSAGE_LIMIT = 14;

function normalizeJid(value) {\n  return String(value || "").toLowerCase().replace(/:[0-9]+(?=@)/, "");\n}\n\nfunction isAdminParticipant(participant) {
  return participant?.admin === "admin" || participant?.admin === "superadmin";
}

function getParticipant(metadata, identities) {
  return (metadata?.participants || []).find(participant => {
    const ids = [
      participant.id,
      participant.lid,
      participant.phoneNumber
    ].filter(Boolean);
    return ids.some(id => identities.includes(normalizeJid(id)));
  });
}

function isCommandMessage(body) {
  const text = String(body || "").trim();
  if (!text) return false;

  const prefixes = [...new Set([
    CONFIG.PREFIX,
    ",", ".", "!", "/", "#"
  ].filter(Boolean))];

  return prefixes.some(prefix => text.startsWith(prefix));
}

async function getGroupMetadata(sock, jid) {
  return sock.groupMetadata(jid);
}

export default {
  config: {
    name: "spamkick",
    aliases: ["antispamkick"],
    version: "1.0.wa",
    author: AUTHOR,
    role: 0,
    groupOnly: true,
    countDown: 5,
    shortDescription: "Automatically remove group members who spam",
    longDescription: "৮০ সেকেন্ডে ১৪টির বেশি মেসেজ পাঠালে সদস্যকে গ্রুপ থেকে সরায়।",
    category: "GROUP",
    guide: ",spamkick on | off | settings"
  },

  onStart: async function ({ sock, jid, args = [], isGroup, permission, reply }) {
    if (!isGroup) return reply("❌ এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।");
    if (!permission?.groupAdmin && !permission?.owner) {
      return reply("🚫 শুধু গ্রুপ অ্যাডমিনরা Spam Kick চালু বা বন্ধ করতে পারবেন।");
    }

    const chatKey = String(jid);
    const action = String(args[0] || "settings").toLowerCase();

    if (action === "on") {
      spamGroups.set(chatKey, true);
      for (const key of messageWindows.keys()) {
        if (key.startsWith(chatKey + ":")) messageWindows.delete(key);
      }
      return reply(
        "✅ এই গ্রুপে Spam Kick চালু হয়েছে।\n\n" +
        "৮০ সেকেন্ডের মধ্যে ১৪টির বেশি মেসেজ পাঠালে সদস্যকে গ্রুপ থেকে সরানো হবে।"
      );
    }

    if (action === "off") {
      spamGroups.delete(chatKey);
      for (const key of messageWindows.keys()) {
        if (key.startsWith(chatKey + ":")) messageWindows.delete(key);
      }
      return reply("⏸️ এই গ্রুপে Spam Kick বন্ধ করা হয়েছে।");
    }

    if (action !== "settings") {
      return reply("ব্যবহার: ,spamkick on / off / settings");
    }

    return reply(
      "🛡️ SPAM KICK SETTINGS\n\n" +
      `Status: ${spamGroups.has(chatKey) ? "ON" : "OFF"}\n` +
      "Limit: ১৫টি মেসেজ\nসময়: ৮০ সেকেন্ড\n\n" +
      "চালু: ,spamkick on\nবন্ধ: ,spamkick off"
    );
  },

  onChat: async function ({ sock, message, jid, body, isGroup, senderJid, senderAltJid, permission, reply }) {
    if (!isGroup || !spamGroups.get(String(jid))) return;
    if (!senderJid || isCommandMessage(body)) return;

    const chatKey = String(jid);
    const senderKey = String(senderJid);
    const windowKey = chatKey + ":" + senderKey;

    try {
      const metadata = await getGroupMetadata(sock, jid);
      const senderIdentities = [
        senderJid,
        senderAltJid
      ].filter(Boolean).map(normalizeJid);

      const sender = getParticipant(metadata, senderIdentities);
      if (!sender) return;

      // গ্রুপ অ্যাডমিনদের মেসেজ কখনো গণনা বা মডারেট করা হবে না।
      if (isAdminParticipant(sender) || permission?.groupAdmin) {
        messageWindows.delete(windowKey);
        return;
      }

      const now = Date.now();
      let record = messageWindows.get(windowKey);

      if (!record || now - record.startedAt >= TIME_LIMIT) {
        record = { count: 1, startedAt: now, removing: false };
        messageWindows.set(windowKey, record);
        return;
      }

      record.count += 1;
      if (record.count <= MESSAGE_LIMIT || record.removing) {
        messageWindows.set(windowKey, record);
        return;
      }

      record.removing = true;
      messageWindows.set(windowKey, record);

      const botId = String(sock.user?.id || "").toLowerCase();
      const botLid = String(sock.user?.lid || "").toLowerCase();
      const botParticipant = getParticipant(metadata, [botId, botLid].filter(Boolean));

      if (!isAdminParticipant(botParticipant)) {
        console.warn("[spamkick] Bot is not a group administrator.");
        messageWindows.delete(windowKey);
        return;
      }

      const result = await sock.groupParticipantsUpdate(jid, [normalizeJid(senderJid)], "remove");
      const update = Array.isArray(result) ? result[0] : result;

      if (update?.status && !["200", 200].includes(update.status)) {
        throw new Error(`WhatsApp remove failed with status ${update.status}`);
      }

      messageWindows.delete(windowKey);

      const displayName = sender.name || sender.notify || "সদস্য";
      await sock.sendMessage(jid, {
        text: `🚫 ${displayName} অতিরিক্ত মেসেজ পাঠানোর কারণে গ্রুপ থেকে সরানো হয়েছে।\n🛡️ Spam Kick: ৮০ সেকেন্ডে ১৫টি মেসেজ`,
        mentions: [senderJid]
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[spamkick moderation]", error?.message || error);
      messageWindows.delete(windowKey);
      if (error?.message?.includes("remove failed")) {
        await reply("❌ সদস্যকে সরানো যায়নি। বটকে গ্রুপ অ্যাডমিন করে Remove Participants permission দিন।").catch(() => {});
      }
    }
  }
};
