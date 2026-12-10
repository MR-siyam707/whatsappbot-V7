// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";
import { readData, writeData } from "../../database/index.js";

const DB_NAME = "notification_groups";
const PAGE_SIZE = 25;
const PAGE_TTL = 24 * 60 * 60 * 1000;
const replySessions = new Map();
let designIndex = 0;

function isBotAdmin(permission) {
  return Boolean(permission?.owner || permission?.botAdmin);
}

function makeList(groups, design) {
  const rows = groups.map((group, index) => {
    const title = String(group.title || "WhatsApp Group").replace(/[\\r\\n]/g, " ");
    if (design === 0) return (index + 1) + ". " + title;
    if (design === 1) return "┃ " + (index + 1) + " ➤ " + title;
    if (design === 2) return "〔 " + (index + 1) + " 〕" + title;
    return "» " + (index + 1) + ". " + title;
  });

  const headers = [
    "📜 𝐆𝐫𝐨𝐮𝐩 𝐋𝐢𝐬𝐭 📜\\n━━━━━━━━━━━━━━━━━",
    "╭─❖ 𝐕𝐈𝐏 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓 ❖─╮",
    "┏❖💠 𝐆𝐑𝐎𝐔𝐏 𝐏𝐀𝐍𝐄𝐋 💠❖┓",
    "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n───────────────\\n» 📜 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓:"
  ];
  const footers = [
    "━━━━━━━━━━━━━━━━━\\n👉 যে গ্রুপে যেতে চান, এই মেসেজে সেই সিরিয়াল নম্বর দিয়ে Reply দিন।",
    "╰────────❖────────╯\\n👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n🪬 পছন্দের সিরিয়াল নম্বর দিয়ে এই মেসেজে Reply দিন।",
    "┗━━❖━━━━━━━━━❖━━┛\\n👉 গ্রুপ নির্বাচন করতে সিরিয়াল নম্বর দিয়ে Reply দিন।",
    "───────────────\\n» 🔢 সিরিয়াল নম্বর দিয়ে Reply দিন!\\n───────────────\\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
  ];

  return headers[design] + "\\n\\n" + rows.join("\\n") + "\\n\\n" + footers[design];
}

async function registerCurrentGroup(sock, jid) {
  if (!jid?.endsWith("@g.us")) return;
  try {
    const groups = await readData(DB_NAME, {});
    const old = groups[jid] || {};
    let title = old.title || "WhatsApp Group";
    try {
      const metadata = await sock.groupMetadata(jid);
      title = metadata.subject || title;
    } catch {}
    groups[jid] = { id: jid, title, lastSeen: Date.now() };
    await writeData(DB_NAME, groups);
  } catch (error) {
    console.error("[JOIN] Group registration failed:", error?.message || error);
  }
}

export default {
  config: {
    name: "join",
    aliases: ["grouplist", "groups"],
    version: "1.0.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "পরিচিত গ্রুপের তালিকা ও ইনভাইট লিংক",
    longDescription: "বটের পরিচিত WhatsApp গ্রুপের তালিকা দেখায় এবং নির্বাচিত গ্রুপের ইনভাইট লিংক দেয়।",
    category: "OWNER",
    guide: ",join — তারপর তালিকার মেসেজে সিরিয়াল নম্বর দিয়ে Reply দিন।"
  },

  onChat: async function ({ sock, jid, isGroup }) {
    if (isGroup) await registerCurrentGroup(sock, jid);
  },

  onStart: async function ({ sock, jid, senderJid, permission, reply }) {
    if (!isBotAdmin(permission)) {
      return reply("❌ শুধু Bot Owner/Admin এই কমান্ড ব্যবহার করতে পারবেন।");
    }

    let participating;
    try {
      participating = await sock.groupFetchAllParticipating();
    } catch (error) {
      console.error("[JOIN] Could not fetch joined groups:", error);
      return reply("❌ বটের গ্রুপ তালিকা পাওয়া যায়নি।");
    }

    const joinedIds = new Set(Object.keys(participating || {}));
    const groupsData = await readData(DB_NAME, {});
    const groups = Object.values(groupsData || {})
      .filter(group => group?.id && joinedIds.has(group.id))
      .map(group => ({
        id: group.id,
        title: participating[group.id]?.subject || group.title || "WhatsApp Group",
        lastSeen: group.lastSeen || 0
      }))
      .sort((a, b) => b.lastSeen - a.lastSeen)
      .slice(0, PAGE_SIZE);

    // Keep the database aligned with groups the bot is still a member of.
    const cleaned = {};
    for (const group of groups) cleaned[group.id] = groupsData[group.id];
    for (const id of joinedIds) {
      if (!cleaned[id] && participating[id]) {
        cleaned[id] = {
          id,
          title: participating[id].subject || "WhatsApp Group",
          lastSeen: Date.now()
        };
      }
    }
    await writeData(DB_NAME, cleaned);

    const availableGroups = Object.values(cleaned)
      .filter(group => group?.id && joinedIds.has(group.id))
      .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))
      .slice(0, PAGE_SIZE);

    if (!availableGroups.length) {
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n───────────────\\n» ❌ বটের কোনো পরিচিত WhatsApp গ্রুপ পাওয়া যায়নি।\\n» বটকে গ্রুপে যুক্ত করে সেখানে মেসেজ আসতে দিন।");
    }

    const design = designIndex;
    designIndex = (designIndex + 1) % 4;
    const sent = await reply(makeList(availableGroups, design));
    const messageId = sent?.key?.id;

    if (messageId) {
      replySessions.set(messageId, {
        jid,
        author: senderJid,
        groups: availableGroups,
        createdAt: Date.now()
      });
      while (replySessions.size > 200) {
        replySessions.delete(replySessions.keys().next().value);
      }
    }
    return sent;
  },

  onReply: async function ({ sock, jid, senderJid, body, permission, quotedMessageId, reply }) {
    const session = replySessions.get(quotedMessageId);
    if (!session || session.jid !== jid) return;
    if (Date.now() - session.createdAt > PAGE_TTL) {
      replySessions.delete(quotedMessageId);
      return reply("⌛ এই গ্রুপ তালিকার মেয়াদ শেষ। আবার ,join লিখুন।");
    }

    if (senderJid !== session.author) {
      return reply("❌ এই তালিকাটি যিনি তৈরি করেছেন, শুধু তিনিই সিরিয়াল নির্বাচন করতে পারবেন।");
    }
    if (!isBotAdmin(permission)) {
      return reply("❌ শুধু Bot Owner/Admin এই তালিকা ব্যবহার করতে পারবেন।");
    }

    const selection = String(body || "").trim();
    if (!/^\\d+$/.test(selection)) {
      return reply("⚠️ তালিকার সিরিয়াল নম্বর দিয়ে Reply দিন।");
    }

    const index = Number(selection) - 1;
    const target = session.groups[index];
    if (!Number.isInteger(index) || index < 0 || !target) {
      return reply("❌ ভুল সিরিয়াল নম্বর। তালিকার মধ্যে থাকা নম্বর দিন।");
    }

    try {
      // Baileys only exposes a group invite code when this bot has permission.
      const inviteCode = await sock.groupInviteCode(target.id);
      if (!inviteCode) throw new Error("Invite code unavailable");
      const inviteLink = "https://chat.whatsapp.com/" + inviteCode;

      return reply(
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\\n───────────────\\n» ✅ নির্বাচিত গ্রুপ: " +
        String(target.title || "WhatsApp Group") +
        "\\n» 🔗 গ্রুপে Join করার লিংক:\\n" + inviteLink +
        "\\n───────────────\\n» ℹ️ লিংকটি খুলে Join/Request করতে হবে। বট কাউকে অনুমতি ছাড়া জোর করে গ্রুপে যুক্ত করতে পারে না।"
      );
    } catch (error) {
      console.error("[JOIN] Invite link creation failed:", target.id, error?.message || error);
      return reply("❌ এই গ্রুপের ইনভাইট লিংক তৈরি করা যায়নি। বটকে ওই গ্রুপে Admin করুন এবং Invite via link permission নিশ্চিত করুন।");
    }
  }
};
