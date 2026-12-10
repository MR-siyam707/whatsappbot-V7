// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import moment from "moment-timezone";
import { AUTHOR, normalizeWhatsAppId } from "../../config.js";
import { readWhitelist, writeWhitelist } from "../../core/accessControl.js";

function normalizeTarget(value) {
  return normalizeWhatsAppId(value);
}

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
    version: "2.0",
    author: AUTHOR,
    countDown: 5,
    role: 2,
    description: "Manage whitelist IDs and whitelist mode",
    category: "owner",
    guide: "{pn} add <uid | @tag | reply>\n{pn} remove <uid | @tag | reply>\n{pn} list\n{pn} on / off"
  },

  onStart: async function ({ reply, args, mentionedJid, quotedSenderJid }) {
    const action = String(args[0] || "").toLowerCase();
    const whitelist = await readWhitelist();

    if (action === "add" || action === "-a") {
      let targets = [];
      if (Array.isArray(mentionedJid) && mentionedJid.length) targets = mentionedJid;
      else if (quotedSenderJid) targets = [quotedSenderJid];
      else targets = args.slice(1).filter(value => /^\\d{5,20}$/.test(value) || value.includes("@"));

      targets = [...new Set(targets.map(normalizeTarget).filter(Boolean))];
      if (!targets.length) return reply("» ⚠️ UID দিন, কাউকে Tag করুন অথবা তার মেসেজে Reply দিন।");

      const added = [];
      const exists = [];
      for (const uid of targets) {
        if (whitelist.ids.includes(uid)) exists.push(uid);
        else {
          whitelist.ids.push(uid);
          added.push(uid);
        }
      }
      await writeWhitelist(whitelist);

      const lines = [
        ...added.map(uid => `✅ ${displayName(uid)} (${uid})`),
        ...exists.map(uid => `⚠️ ${displayName(uid)} (${uid}) — Already Whitelisted`)
      ];
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✅ 𝐀𝐝𝐝𝐞𝐝 / 𝐀𝐥𝐫𝐞𝐚𝐝𝐲:\n${lines.join("\n")}\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    if (action === "remove" || action === "-r") {
      let targets = [];
      if (Array.isArray(mentionedJid) && mentionedJid.length) targets = mentionedJid;
      else if (quotedSenderJid) targets = [quotedSenderJid];
      else targets = args.slice(1).filter(value => /^\\d{5,20}$/.test(value) || value.includes("@"));

      targets = [...new Set(targets.map(normalizeTarget).filter(Boolean))];
      if (!targets.length) return reply("» ⚠️ UID দিন, কাউকে Tag করুন অথবা তার মেসেজে Reply দিন।");

      const removed = [];
      const missing = [];
      for (const uid of targets) {
        const index = whitelist.ids.indexOf(uid);
        if (index >= 0) {
          whitelist.ids.splice(index, 1);
          removed.push(uid);
        } else missing.push(uid);
      }
      await writeWhitelist(whitelist);

      const lines = [
        ...removed.map(uid => `✅ ${displayName(uid)} (${uid})`),
        ...missing.map(uid => `⚠️ ${displayName(uid)} (${uid}) — Not Whitelisted`)
      ];
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✅ 𝐑𝐞𝐦𝐨𝐯𝐞𝐝 / 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝:\n${lines.join("\n")}\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    if (action === "list" || action === "-l") {
      const lines = whitelist.ids.map((uid, index) =>
        `• ${index + 1}. ${displayName(uid)} (${uid})`
      );
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 👑 𝐖𝐡𝐢𝐭𝐞𝐋𝐢𝐬𝐭 𝐔𝐬𝐞𝐫𝐬:\n${lines.join("\n") || "» ❌ 𝗡𝗢 𝗪𝗛𝗜𝗧𝗘𝗟𝗜𝗦𝗧 𝗨𝗦𝗘𝗥𝗦"}\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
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
