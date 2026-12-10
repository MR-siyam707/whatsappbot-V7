// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, isOwner, isBotAdmin, normalizeWhatsAppId } from "../../config.js";
import {
  readOperatorEntries,
  writeOperatorEntries,
  resolveWhatsAppIdentities
} from "../../core/accessControl.js";

function displayName(identities, savedName = "") {
  if (savedName && !/^\\d+$/.test(savedName)) return savedName;
  const cache = globalThis.whatsappContactNames;
  if (cache instanceof Map) {
    for (const identity of identities) {
      const clean = String(identity).split(":")[0].toLowerCase();
      for (const [key, name] of cache.entries()) {
        if (String(key).split(":")[0].toLowerCase() === clean && name) return name;
      }
    }
  }
  const phone = identities.find(id => id.endsWith("@s.whatsapp.net"));
  const lid = identities.find(id => id.endsWith("@lid"));
  return savedName || (phone || lid || identities[0] || "Unknown").split("@")[0];
}

function formatEntry(entry, index) {
  const identities = entry.aliases || [entry.id];
  const phoneJid = identities.find(id => id.endsWith("@s.whatsapp.net"));
  const lidJid = identities.find(id => id.endsWith("@lid"));
  const number = phoneJid ? phoneJid.split("@")[0] : "Not available";
  const uid = lidJid ? lidJid.split("@")[0] : "Not available";
  const name = displayName(identities, entry.name);

  return [
    `» ${index + 1}. 👑 ${name}`,
    `» 📱 𝗡𝗨𝗠𝗕𝗘𝗥: ${number}`,
    `» 🆔 𝗨𝗜𝗗: ${uid}`,
    `» 🔑 𝗜𝗗: ${entry.id}`,
    "───────────────"
  ].join("\n");
}

export default {
  config: {
    name: "admin",
    aliases: ["operator"],
    version: "3.5",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    description: "Add, remove and list premium operators",
    category: "box chat",
    guide: "{pn} add @tag/reply/uid\n{pn} remove @tag/reply/uid\n{pn} list"
  },

  onStart: async function ({
    reply,
    args,
    senderJid,
    senderAltJid,
    mentionedJid,
    quotedSenderJid,
    sock,
    jid,
    isGroup
  }) {
    const action = String(args[0] || "").toLowerCase();
    const owner = isOwner(senderJid, senderAltJid) ||
      isBotAdmin(senderJid, senderAltJid);

    if (action === "list" || action === "-l") {
      const entries = await readOperatorEntries();
      let enriched = false;
      for (const entry of entries) {
        const resolved = await resolveWhatsAppIdentities(sock, jid, isGroup, entry.id);
        const aliases = [...new Set([...entry.aliases, ...resolved])];
        if (aliases.length !== entry.aliases.length) {
          entry.aliases = aliases;
          enriched = true;
        }
      }
      if (enriched) await writeOperatorEntries(entries);
      if (!entries.length) {
        return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ 𝗡𝗢 𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥𝗦 𝗙𝗢𝗨𝗡𝗗 📭\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
      }

      const lines = entries.map(formatEntry);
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
    if (Array.isArray(mentionedJid) && mentionedJid.length) {
      targets = mentionedJid;
    } else if (quotedSenderJid) {
      targets = [quotedSenderJid];
    } else {
      targets = args.slice(1).filter(value =>
        /^\d{5,20}$/.test(value) || value.includes("@")
      );
    }

    targets = [...new Set(targets.map(normalizeWhatsAppId).filter(Boolean))];
    if (!targets.length) {
      return reply("» ⚠️ ইউজারকে Tag করুন, তার মেসেজে Reply দিন অথবা UID লিখুন।");
    }

    let entries = await readOperatorEntries();
    const changed = [];
    const unchanged = [];

    for (const target of targets) {
      const aliases = await resolveWhatsAppIdentities(sock, jid, isGroup, target);
      const matchingIndex = entries.findIndex(entry =>
        entry.aliases.some(id => aliases.includes(id))
      );

      if (action === "add" || action === "-a") {
        if (matchingIndex >= 0) {
          const existing = entries[matchingIndex];
          existing.aliases = [...new Set([...existing.aliases, ...aliases])];
          existing.name = existing.name || displayName(aliases);
          unchanged.push(existing);
        } else {
          const phone = aliases.find(id => id.endsWith("@s.whatsapp.net"));
          const lid = aliases.find(id => id.endsWith("@lid"));
          const primary = phone || lid || aliases[0];
          const entry = {
            id: primary,
            aliases,
            name: displayName(aliases)
          };
          entries.push(entry);
          changed.push(entry);
        }
      } else if (matchingIndex >= 0) {
        changed.push(entries[matchingIndex]);
        entries.splice(matchingIndex, 1);
      } else {
        unchanged.push({ id: target, aliases: [target], name: "" });
      }
    }

    await writeOperatorEntries(entries);
    const adding = action === "add" || action === "-a";
    const heading = adding ? "𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥 𝗔𝗗𝗗𝗘𝗗" : "𝗢𝗣𝗘𝗥𝗔𝗧𝗢𝗥 𝗥𝗘𝗠𝗢𝗩𝗘𝗗";
    const lines = [
      ...changed.map(entry => `» ${adding ? "✅" : "❌"} ${displayName(entry.aliases, entry.name)} — ${entry.id}`),
      ...unchanged.map(entry => `» ⚠️ ${displayName(entry.aliases, entry.name)} — ${entry.id} (${adding ? "Already Operator" : "Not Operator"})`)
    ];

    return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ${heading}\n${lines.join("\n")}\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`);
  }
};
