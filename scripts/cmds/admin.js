// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, isOwner, isBotAdmin, normalizeWhatsAppId } from "../../config.js";
import { readOperators, writeOperators } from "../../core/accessControl.js";

function uniqueIds(values) {
  return [...new Set(values.map(value => normalizeWhatsAppId(value)).filter(Boolean))];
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
    name: "admin",
    aliases: ["operator"],
    version: "3.5",
    author: AUTHOR,
    countDown: 5,
    role: 2,
    description: "Add, remove and list premium operators",
    category: "box chat",
    guide: "{pn} add @tag/reply/uid\n{pn} remove @tag/reply/uid\n{pn} list"
  },

  onStart: async function ({ reply, args, senderJid, senderAltJid, mentionedJid, quotedSenderJid }) {
    const action = String(args[0] || "").toLowerCase();
    const owner = isOwner(senderJid, senderAltJid) || isBotAdmin(senderJid, senderAltJid);

    if (action === "list" || action === "-l") {
      const operators = await readOperators();
      if (!operators.length) {
        return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ 𝗡𝗢 𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥𝗦 𝗙𝗢𝗨𝗡𝗗 📭\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
      }

      const lines = operators.map((uid, index) =>
        `» ${index + 1}. 👑 ${displayName(uid)}\n» 🆔 𝗨𝗜𝗗: ${uid}\n───────────────`
      );
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚙️ 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥 𝗟𝗜𝗦𝗧\n───────────────\n${lines.join("\n")}\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    if (action !== "add" && action !== "-a" && action !== "remove" && action !== "-r") {
      return reply("ব্যবহার: admin add @tag / admin remove @tag / admin list");
    }

    if (!owner) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝗔𝗖𝗖𝗘𝗦𝗦 𝗗𝗘𝗡𝗜𝗘𝗗
» ⚠️ 𝗢𝗡𝗟𝗬 𝗦𝗜𝗬𝗔𝗠 𝗢𝗪𝗡𝗘𝗥
» ✅ 𝗖𝗔𝗡 𝗠𝗔𝗡𝗔𝗚𝗘 𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥𝗦
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
    }

    let targets = [];
    if (Array.isArray(mentionedJid) && mentionedJid.length) targets = mentionedJid;
    else if (quotedSenderJid) targets = [quotedSenderJid];
    else targets = args.slice(1).filter(value => /^\d{5,20}$/.test(value) || value.includes("@"));

    targets = uniqueIds(targets);
    if (!targets.length) {
      return reply("» ⚠️ ইউজারকে Tag করুন, তার মেসেজে Reply দিন অথবা UID লিখুন।");
    }

    const operators = await readOperators();
    const changed = [];
    const unchanged = [];

    for (const uid of targets) {
      const index = operators.findIndex(item => item === uid);
      if (action === "add" || action === "-a") {
        if (index === -1) {
          operators.push(uid);
          changed.push(uid);
        } else unchanged.push(uid);
      } else {
        if (index !== -1) {
          operators.splice(index, 1);
          changed.push(uid);
        } else unchanged.push(uid);
      }
    }

    await writeOperators(operators);
    const adding = action === "add" || action === "-a";
    const heading = adding ? "𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥 𝗔𝗗𝗗𝗘𝗗" : "𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥 𝗥𝗘𝗠𝗢𝗩𝗘𝗗";
    const lines = [
      ...changed.map(uid => `» ${adding ? "✅" : "❌"} ${displayName(uid)} — ${uid}`),
      ...unchanged.map(uid => `» ⚠️ ${displayName(uid)} — ${uid} (${adding ? "Already Operator" : "Not Operator"})`)
    ];

    return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ${heading}\n${lines.join("\n")}\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
  }
};
