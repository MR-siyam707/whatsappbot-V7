// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import moment from "moment-timezone";
import { AUTHOR, isOwner, isBotAdmin, normalizeWhatsAppId } from "../../config.js";
import {
  readWhitelist,
  writeWhitelist,
  resolveWhatsAppIdentities
} from "../../core/accessControl.js";

function displayName(jid) {
  const cache = globalThis.whatsappContactNames;
  if (cache instanceof Map) {
    const clean = String(jid).split(":")[0].toLowerCase();
    for (const [key, name] of cache.entries()) {
      if (String(key).split(":")[0].toLowerCase() === clean && name) return name;
    }
  }
  return String(jid).split("@")[0];
}

export default {
  config: {
    name: "whitelist",
    aliases: ["wl"],
    version: "2.1",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    description: "Manage whitelist IDs and whitelist mode",
    category: "owner",
    guide: "{pn} add <uid | @tag | reply>\\n{pn} remove <uid | @tag | reply>\\n{pn} list\\n{pn} on / off"
  },

  onStart: async function ({
    reply,
    args,
    mentionedJid,
    quotedSenderJid,
    senderJid,
    senderAltJid,
    sock,
    jid,
    isGroup
  }) {
    const action = String(args[0] || "").toLowerCase();
    const manager = isOwner(senderJid, senderAltJid) ||
      isBotAdmin(senderJid, senderAltJid);

    if (!manager) {
      return reply("⛔ শুধু Bot Admin / Owner Whitelist পরিচালনা করতে পারবেন।");
    }

    const whitelist = await readWhitelist();

    if (action === "add" || action === "-a") {
      let targets = [];
      if (Array.isArray(mentionedJid) && mentionedJid.length) targets = mentionedJid;
      else if (quotedSenderJid) targets = [quotedSenderJid];
      else targets = args.slice(1).filter(value =>
        /^\\d{5,20}$/.test(value) || value.includes("@")
      );

      if (!targets.length) {
        return reply("» ⚠️ UID দিন, কাউকে Tag করুন অথবা তার মেসেজে Reply দিন।");
      }

      const resolved = [];
      for (const target of targets) {
        resolved.push(...await resolveWhatsAppIdentities(sock, jid, isGroup, target));
      }

      const ids = [...new Set(resolved.map(normalizeWhatsAppId).filter(Boolean))];
      const added = ids.filter(uid => !whitelist.ids.includes(uid));
      whitelist.ids = [...new Set([...whitelist.ids, ...ids])];
      await writeWhitelist(whitelist);

      const lines = added.map(uid => `✅ ${displayName(uid)} (${uid})`);
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n───────────────\\n» ✅ 𝐀𝐝𝐝𝐞𝐝:\\n${lines.join("\\n") || "» এই UID আগে থেকেই Whitelist-এ আছে।"}\\n───────────────\\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    if (action === "remove" || action === "-r") {
      let targets = [];
      if (Array.isArray(mentionedJid) && mentionedJid.length) targets = mentionedJid;
      else if (quotedSenderJid) targets = [quotedSenderJid];
      else targets = args.slice(1).filter(value =>
        /^\\d{5,20}$/.test(value) || value.includes("@")
      );

      if (!targets.length) {
        return reply("» ⚠️ UID দিন, কাউকে Tag করুন অথবা তার মেসেজে Reply দিন।");
      }

      const resolved = [];
      for (const target of targets) {
        resolved.push(...await resolveWhatsAppIdentities(sock, jid, isGroup, target));
      }

      const ids = [...new Set(resolved.map(normalizeWhatsAppId).filter(Boolean))];
      const removed = ids.filter(uid => whitelist.ids.includes(uid));
      whitelist.ids = whitelist.ids.filter(uid => !ids.includes(uid));
      await writeWhitelist(whitelist);

      const lines = removed.map(uid => `✅ ${displayName(uid)} (${uid})`);
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n───────────────\\n» ✅ 𝐑𝐞𝐦𝐨𝐯𝐞𝐝:\\n${lines.join("\\n") || "» এই UID Whitelist-এ পাওয়া যায়নি।"}\\n───────────────\\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    if (action === "list" || action === "-l") {
      const lines = whitelist.ids.map((uid, index) =>
        `• ${index + 1}. ${displayName(uid)} (${uid})`
      );
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n───────────────\\n» 👑 𝐖𝐡𝐢𝐭𝐞𝐋𝐢𝐬𝐭 𝐔𝐬𝐞𝐫𝐬:\\n${lines.join("\\n") || "» ❌ 𝗡𝗢 𝗪𝗛𝗜𝗧𝗘𝗟𝗜𝗦𝗧 𝗨𝗦𝗘𝗥𝗦"}\\n───────────────\\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    if (action === "on" || action === "off") {
      whitelist.enabled = action === "on";
      await writeWhitelist(whitelist);

      const now = moment().tz("Asia/Dhaka");
      const msg = whitelist.enabled
        ? `👑  𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍  👑

𝆠፝𝐖𝐇𝐈𝐓𝐄 𝐋𝐈𝐒𝐓 𝐌𝐎𝐃𝐄 𝐄𝐍𝐀𝐁𝐋𝐄𝐃

🔐  𝆠፝𝐀𝐂𝐂𝐄𝐒𝐒 :
   𝆠፝এখন শুধু Bot Admin, Operator
   𝆠፝এবং Whitelist UID ব্যবহার করতে পারবে 👑`
        : `👑  𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍  👑

𝆠፝𝐖𝐇𝐈𝐓𝐄 𝐋𝐈𝐒𝐓 𝐌𝐎𝐃𝐄 𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃

🌐  𝆠፝এখন সবাই বট ব্যবহার করতে পারবে 🎉`;

      return reply(`${msg}

📅  𝆠፝𝐃𝐚𝐭𝐞 : ${now.format("DD MMMM YYYY")}
⏰  𝆠፝𝐓𝐢𝐦𝐞 : ${now.format("hh:mm A")}

👑  𝆠፝𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓 𝐁𝐎𝐓  👑`);
    }

    return reply("ব্যবহার: wl add / wl remove / wl list / wl on / wl off");
  }
};
