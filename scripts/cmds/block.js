// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { AUTHOR, CONFIG } from "../../config.js";

const LOCKED_AUTHOR = "☘፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const dataPath = path.join(CONFIG.DATABASE_DIR, "realblock.json");

let blockList = [];
const lastListMsg = new Map();

function normalizeJid(value) {
  if (!value || typeof value !== "string") return null;
  return value.trim().replace(/:\\d+(?=@)/, "").toLowerCase();
}

function toWhatsAppJid(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (raw.includes("@")) return normalizeJid(raw);
  const digits = raw.replace(/\\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return `${digits}@s.whatsapp.net`;
}

async function load() {
  try {
    await fs.ensureDir(CONFIG.DATABASE_DIR);
    if (await fs.pathExists(dataPath)) {
      const data = await fs.readJson(dataPath);
      blockList = Array.isArray(data)
        ? [...new Set(data.map(toWhatsAppJid).filter(Boolean))]
        : [];
    } else {
      blockList = [];
      await fs.writeJson(dataPath, blockList, { spaces: 2 });
    }
  } catch (error) {
    console.error("[BLOCK] Could not load block list:", error?.message || error);
    blockList = [];
  }
}

async function save() {
  try {
    await fs.ensureDir(CONFIG.DATABASE_DIR);
    await fs.writeJson(dataPath, blockList, { spaces: 2 });
  } catch (error) {
    console.error("[BLOCK] Could not save block list:", error?.message || error);
    throw error;
  }
}

async function realBlock(sock, jid, status) {
  try {
    if (typeof sock.updateBlockStatus !== "function") {
      return { error: "WhatsApp block API is not supported by this Baileys connection." };
    }
    await sock.updateBlockStatus(jid, status ? "block" : "unblock");
    return { success: true };
  } catch (error) {
    return { error };
  }
}

function getTargetJid({ message, mentionedJid, args }) {
  const quoted = message?.message?.extendedTextMessage?.contextInfo?.participant ||
    message?.message?.imageMessage?.contextInfo?.participant ||
    message?.message?.videoMessage?.contextInfo?.participant ||
    message?.message?.documentMessage?.contextInfo?.participant;
  if (quoted) return toWhatsAppJid(quoted);

  const mentioned = Array.isArray(mentionedJid)
    ? mentionedJid.find(id => typeof id === "string" && id.includes("@"))
    : null;
  if (mentioned) return toWhatsAppJid(mentioned);

  const possible = args.find(value => /^\\+?[\\d\\s()-]+$/.test(String(value)));
  return possible ? toWhatsAppJid(possible) : null;
}

function getUserName(jid, message) {
  const cache = globalThis.whatsappContactNames;
  const name = cache instanceof Map
    ? cache.get(normalizeJid(jid))
    : null;
  if (name) return name;
  if (jid === normalizeJid(message?.key?.participant) ||
      jid === normalizeJid(message?.key?.remoteJid)) {
    return message?.pushName || "Unknown";
  }
  return jid?.split("@")[0] || "Unknown";
}

function formatFooter() {
  return "» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
}

function successMessage(title, targetName, targetID) {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ${title}
───────────────
» 👤 𝐍𝐀𝐌𝐄 : ${targetName}
» 🆔 𝐔𝐈𝐃 : ${targetID}
» 🚫 𝐓𝐎𝐓𝐀𝐋 𝐁𝐋𝐎𝐂𝐊𝐄𝐃 : ${blockList.length}
───────────────
${formatFooter()}`;
}

async function unblockFromList({ sock, jid, message, quotedMessageId, reply }) {
  const stored = lastListMsg.get(quotedMessageId);
  if (!stored || stored.jid !== jid) return;
  const body = String(message?.message?.conversation ||
    message?.message?.extendedTextMessage?.text || "").trim();
  if (!/^\\d+$/.test(body)) return;

  const index = Number(body) - 1;
  if (index < 0 || index >= stored.list.length) return;

  const targetID = stored.list[index];
  const targetName = stored.names[index] || targetID.split("@")[0];
  const result = await realBlock(sock, targetID, false);

  if (result.error) {
    return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐔𝐍𝐁𝐋𝐎𝐂𝐊 𝐅𝐀𝐈𝐋𝐄𝐃
───────────────
» 👤 𝐍𝐀𝐌𝐄 : ${targetName}
» 🆔 𝐔𝐈𝐃 : ${targetID}
───────────────
${formatFooter()}`);
  }

  blockList = blockList.filter(id => normalizeJid(id) !== normalizeJid(targetID));
  await save();
  lastListMsg.delete(quotedMessageId);

  return reply(successMessage("✅ 𝐔𝐍𝐁𝐋𝐎𝐂𝐊𝐄𝐃 𝐒𝐔𝐂𝐂𝐄𝐒𝐒", targetName, targetID));
}

export default {
  config: {
    name: "block",
    version: "3.1",
    author: AUTHOR,
    aliases: ["unblock"],
    countDown: 3,
    role: 2,
    description: { en: "Real WhatsApp block/unblock" },
    category: "admin"
  },

  onStart: async function ({ sock, message, args, mentionedJid, jid, senderJid, reply }) {
    if (LOCKED_AUTHOR !== "☘፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍") {
      throw new Error("Author lock validation failed.");
    }

    await load();

    if (String(args[0] || "").toLowerCase() === "list") {
      if (blockList.length === 0) {
        return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📭 𝐁𝐋𝐎𝐂𝐊 𝐋𝐈𝐒𝐓 𝐄𝐌𝐏𝐓𝐘
───────────────
${formatFooter()}`);
      }

      let msg = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🚫 𝐓𝐎𝐓𝐀𝐋 𝐁𝐋𝐎𝐂𝐊𝐄𝐃 : ${blockList.length}
───────────────\n`;
      const names = [];

      for (let i = 0; i < blockList.length; i++) {
        const targetID = blockList[i];
        const name = getUserName(targetID, message);
        names.push(name);
        msg += `» ${i + 1}. ${name}\n   🆔 ${targetID}\n`;
      }

      msg += `───────────────
» 𝐔𝐍𝐁𝐋𝐎𝐂𝐊: এই মেসেজে রিপ্লাই দিয়ে সিরিয়াল নম্বর পাঠাও।
───────────────
${formatFooter()}`;

      const sent = await reply(msg);
      const sentId = sent?.key?.id;
      if (sentId) {
        lastListMsg.set(sentId, {
          jid,
          list: [...blockList],
          names
        });
        while (lastListMsg.size > 200) {
          lastListMsg.delete(lastListMsg.keys().next().value);
        }
      }
      return sent;
    }

    const isUnblock = ["un", "unblock"].includes(String(args[0] || "").toLowerCase());
    const targetArgs = isUnblock ? args.slice(1) : args;
    const targetID = getTargetJid({ message, mentionedJid, args: targetArgs });

    if (!targetID) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ 𝐖𝐑𝐎𝐍𝐆 𝐔𝐒𝐀𝐆𝐄
───────────────
» 𝐑𝐞𝐩𝐥𝐲 / 𝐌𝐞𝐧𝐭𝐢𝐨𝐧 / 𝐏𝐇𝐎𝐍𝐄 𝐍𝐔𝐌𝐁𝐄𝐑
» 𝐔𝐧𝐛𝐥𝐨𝐜𝐤: ,block un [number]
» 𝐋𝐢𝐬𝐭: ,block list
───────────────
${formatFooter()}`);
    }

    const selfJid = normalizeJid(sock.user?.id);
    const sender = normalizeJid(senderJid);
    const target = normalizeJid(targetID);

    if (target === sender) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐂𝐀𝐍𝐍𝐎𝐓 𝐁𝐋𝐎𝐂𝐊 𝐘𝐎𝐔𝐑𝐒𝐄𝐋𝐅
───────────────
${formatFooter()}`);
    }

    if (target === selfJid) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐂𝐀𝐍𝐍𝐎𝐓 𝐁𝐋𝐎𝐂𝐊
» 🦋 𝐓𝐇𝐄 𝐁𝐎𝐓
───────────────
${formatFooter()}`);
    }

    if (target.endsWith("@g.us")) {
      return reply("❌ গ্রুপকে ব্লক করা যাবে না। একজন WhatsApp ব্যবহারকারীকে টার্গেট করো।");
    }

    const targetName = getUserName(targetID, message);

    if (isUnblock) {
      const result = await realBlock(sock, targetID, false);
      if (result.error) {
        return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐔𝐍𝐁𝐋𝐎𝐂𝐊 𝐅𝐀𝐈𝐋𝐄𝐃
───────────────
» 👤 𝐍𝐀𝐌𝐄 : ${targetName}
» 🆔 𝐔𝐈𝐃 : ${targetID}
───────────────
${formatFooter()}`);
      }
      blockList = blockList.filter(id => normalizeJid(id) !== target);
      await save();
      return reply(successMessage("✅ 𝐔𝐍𝐁𝐋𝐎𝐂𝐊𝐄𝐃 𝐒𝐔𝐂𝐂𝐄𝐒𝐒", targetName, targetID));
    }

    if (blockList.some(id => normalizeJid(id) === target)) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐁𝐋𝐎𝐂𝐊𝐄𝐃
───────────────
» 👤 𝐍𝐀𝐌𝐄 : ${targetName}
» 🆔 𝐔𝐈𝐃 : ${targetID}
───────────────
${formatFooter()}`);
    }

    const result = await realBlock(sock, targetID, true);
    if (result.error) {
      return reply(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐁𝐋𝐎𝐂𝐊 𝐅𝐀𝐈𝐋𝐄𝐃
───────────────
» 👤 𝐍𝐀𝐌𝐄 : ${targetName}
» 🆔 𝐔𝐈𝐃 : ${targetID}
───────────────
${formatFooter()}`);
    }

    blockList.push(targetID);
    await save();
    return reply(successMessage("✅ 𝐁𝐋𝐎𝐂𝐊𝐄𝐃 𝐒𝐔𝐂𝐂𝐄𝐒𝐒", targetName, targetID));
  },

  onReply: async function (context) {
    await load();
    return unblockFromList(context);
  }
};
