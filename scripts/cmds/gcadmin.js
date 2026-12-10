// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

const adminSessions = new Map();

function normalizeJid(value) {
  return String(value || "").trim().replace(/:\\d+(?=@)/, "").toLowerCase();
}

function getQuotedParticipant(message) {
  const content = message?.message || {};
  const types = [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ];
  for (const type of types) {
    const context = content[type]?.contextInfo;
    if (context?.participant) return context.participant;
    if (context?.participantAlt) return context.participantAlt;
  }
  return null;
}

function getTargetJid({ message, mentionedJid = [], args = [], senderJid }) {
  const quoted = getQuotedParticipant(message);
  if (quoted) return normalizeJid(quoted);

  const mentioned = mentionedJid.find(value =>
    typeof value === "string" && value.includes("@")
  );
  if (mentioned) return normalizeJid(mentioned);

  const value = args.find(item => String(item).includes("@")) || args[0];
  if (value) {
    const raw = String(value).trim();
    if (raw.includes("@")) return normalizeJid(raw);
    const digits = raw.replace(/\\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) {
      return `${digits}@s.whatsapp.net`;
    }
  }

  return normalizeJid(senderJid);
}

function getParticipantName(sock, participant) {
  return participant?.notify ||
    participant?.name ||
    sock.contacts?.[participant?.id]?.name ||
    sock.store?.contacts?.[participant?.id]?.name ||
    participant?.id?.split("@")[0] ||
    "Unknown";
}

function isAdmin(participant) {
  return ["admin", "superadmin"].includes(participant?.admin);
}

async function getMetadata(sock, jid) {
  return sock.groupMetadata(jid);
}

async function getAdminList(sock, jid, reply) {
  try {
    const metadata = await getMetadata(sock, jid);
    const adminParticipants = (metadata.participants || []).filter(isAdmin);

    if (adminParticipants.length === 0) {
      return reply("❌ এই গ্রুপে কোনো অ্যাডমিন খুঁজে পাওয়া যায়নি।");
    }

    let msg = `👑 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑

✦ 𝗚𝗥𝗢𝗨𝗣 𝗔𝗗𝗠𝗜𝗡 𝗟𝗜𝗦𝗧

`;

    const currentAdmins = [];
    for (let index = 0; index < adminParticipants.length; index++) {
      const participant = adminParticipants[index];
      const name = getParticipantName(sock, participant);
      msg += `${index + 1}. ${name}\n`;
      currentAdmins.push({
        id: normalizeJid(participant.id),
        name
      });
    }

    msg += `
━━━━━━━━━━━━
💡 অ্যাডমিন রিমুভ করতে লিখুন:
gcremove [নাম্বার]

✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`;

    const sent = await reply(msg);
    adminSessions.set(jid, currentAdmins);
    while (adminSessions.size > 200) {
      adminSessions.delete(adminSessions.keys().next().value);
    }
    return sent;
  } catch (error) {
    console.error("[GCADMIN] Could not load admin list:", error);
    return reply("❌ অ্যাডমিন তালিকা লোড করতে সমস্যা হয়েছে।");
  }
}

async function removeAdminByIndex(sock, jid, reply, index) {
  const session = adminSessions.get(jid);

  if (!session || session.length === 0) {
    return reply("⚠️ অনুগ্রহ করে আগে 'gcadminlist' লিখে তালিকাটি সচল করুন।");
  }

  if (!Number.isInteger(index) || index < 0 || index >= session.length) {
    return reply("⚠️ ভুল নাম্বার! তালিকা অনুযায়ী সঠিক নাম্বারটি দিন।");
  }

  const targetAdmin = session[index];

  try {
    await sock.groupParticipantsUpdate(jid, [targetAdmin.id], "demote");
    session.splice(index, 1);

    return reply(
`👑 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

✅ 𝗦𝗨𝗖𝗖𝗘𝗦𝗦
➥ 𝗥𝗲𝗺𝗼𝘃𝗲𝗱 𝗙𝗿𝗼𝗺 𝗚𝗿𝗼𝘂𝗽 𝗔𝗱𝗺𝗶𝗻
👤 ${targetAdmin.name}

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  } catch (error) {
    console.error("[GCADMIN] Demote failed:", error);
    return reply(
`👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

❌ 𝗙𝗔𝗜𝗟𝗘𝗗
➥ 𝗨𝗻𝗮𝗯𝗹𝗲 𝘁𝗼 𝗥𝗲𝗺𝗼𝘃𝗲 𝗔𝗱𝗺𝗶𝗻
🔒 🇨🇭𝗲𝗰𝗸 𝗕𝗼𝘁 𝗣𝗲𝗿𝗺𝗶𝘀𝘀𝗶𝗼𝗻

💡 【 👑-𝐒𝐈𝐘𝐀𝐌-👑 】⚠️ এই সদস্যকে Remove করা গেল না!
🚫 Bot Admin নেই অথবা যাকে Remove করা হচ্ছে তার ক্ষমতা বটের চেয়ে বেশি।

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  }
}

async function addAdmin(sock, jid, reply, targetJid) {
  try {
    const metadata = await getMetadata(sock, jid);
    const target = (metadata.participants || []).find(item =>
      [item.id, item.lid, item.phoneNumber]
        .filter(Boolean)
        .some(value => normalizeJid(value) === normalizeJid(targetJid))
    );

    if (!target) {
      return reply("❌ এই সদস্যকে গ্রুপে খুঁজে পাওয়া যায়নি।");
    }

    const name = getParticipantName(sock, target);
    await sock.groupParticipantsUpdate(jid, [target.id], "promote");

    return reply(
`👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

✅ 𝗦𝗨𝗖𝗖𝗘𝗦𝗦
➥ 𝗣𝗿𝗼𝗺𝗼𝘁𝗲𝗱 𝘁𝗼 𝗚𝗿𝗼𝘂𝗽 𝗔𝗱𝗺𝗶𝗻
👤 ${name}

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  } catch (error) {
    console.error("[GCADMIN] Promote failed:", error);
    return reply(
`👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝗔𝗡 👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

❌ 𝗙𝗔𝗜𝗟𝗘𝗗
➥ 𝗕𝗼𝘁 𝗶𝘀 𝗻𝗼𝘁 𝗮𝗻 𝗔𝗱𝗺𝗶𝗻
🔒 𝗚𝗿𝗮𝗻𝘁 𝗔𝗱𝗺𝗶𝗻 𝗣𝗲𝗿𝗺𝗶𝘀𝘀𝗶𝗼𝗻 𝗙𝗶𝗿𝘀𝘁

💡 [ মনে রাখুন ]: বটের এই কমান্ডটি কাজ করার জন্য অবশ্যই বটকে প্রথমে ওই গ্রুপের এডমিন (Admin) বানাতে হবে।

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  }
}

async function removeAdmin(sock, jid, reply, targetJid) {
  try {
    const metadata = await getMetadata(sock, jid);
    const target = (metadata.participants || []).find(item =>
      [item.id, item.lid, item.phoneNumber]
        .filter(Boolean)
        .some(value => normalizeJid(value) === normalizeJid(targetJid))
    );

    if (!target) {
      return reply("❌ এই সদস্যকে গ্রুপে খুঁজে পাওয়া যায়নি।");
    }

    const name = getParticipantName(sock, target);
    await sock.groupParticipantsUpdate(jid, [target.id], "demote");

    return reply(
`👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝗦𝗔𝗡 👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

✅ 𝗦𝗨𝗖𝗖𝗘𝗦𝗦
➥ 𝗥𝗲𝗺𝗼𝘃𝗲𝗱 𝗙𝗿𝗼𝗺 𝗚𝗿𝗼𝘂𝗽 𝗔𝗱𝗺𝗶𝗻
👤 ${name}

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  } catch (error) {
    console.error("[GCADMIN] Demote failed:", error);
    return reply(
`👑 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝗔𝗦𝗔𝗡 👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

❌ 𝗙𝗔𝗜𝗟𝗘𝗗
➥ 𝗨𝗻𝗮𝗯𝗹𝗲 𝘁𝗼 𝗥𝗲𝗺𝗼𝘃𝗲 𝗔𝗱𝗺𝗶𝗻
🔒 🇨🇭𝗲𝗰𝗸 𝗕𝗼𝘁 𝗣𝗲𝗿𝗺𝗶𝘀𝘀𝗶 OR 𝗠𝗶𝘀𝘀𝗶𝗼𝗻

💡 【 👑-𝐒𝐈𝐘𝐀𝐌-👑 】⚠️ এই সদস্যকে Remove করা গেল না!
🚫 Bot Admin নেই
🔰 অথবা যাকে Remove করা হচ্ছে, সে 🔰এডমিন🔰তার ক্ষমতা 💠Bot-এর চেয়ে বেশি✅।
✅ আগে Bot-কে Admin দিন, তারপর আবার চেষ্টা করুন।

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  }
}

export default {
  config: {
    name: "gcadmin",
    aliases: ["groupadmin", "admingc", "admingroup", "gcadminlist", "gcremove"],
    version: "2.0",
    author: AUTHOR,
    countDown: 5,
    role: 1,
    groupOnly: true,
    shortDescription: "Manage group admins with list and remove features",
    category: "box chat",
    guide: {
      en: "{p}{n} add [uid/mention/reply/self] | {p}{n} remove [uid/mention/reply/self]\n{p}gcadminlist - Show admin list\n{p}gcremove [number] - Remove admin by list number"
    }
  },

  onStart: async function ({
    sock, message, jid, isGroup, args, commandName,
    mentionedJid = [], senderJid, reply
  }) {
    if (!isGroup || !jid?.endsWith("@g.us")) {
      return reply("❌ এই কমান্ড শুধু WhatsApp গ্রুপে কাজ করবে।");
    }

    const invoked = String(commandName || "gcadmin").toLowerCase();

    if (invoked === "gcadminlist") {
      return getAdminList(sock, jid, reply);
    }

    if (invoked === "gcremove") {
      const index = Number.parseInt(args[0], 10) - 1;
      return removeAdminByIndex(sock, jid, reply, index);
    }

    const cmd = String(args[0] || "").toLowerCase();
    const target = getTargetJid({
      message,
      mentionedJid,
      args: args.slice(1),
      senderJid
    });

    if (cmd === "list") {
      return getAdminList(sock, jid, reply);
    }

    if (cmd === "add" || cmd === "-a") {
      return addAdmin(sock, jid, reply, target);
    }

    if (cmd === "remove" || cmd === "-r") {
      return removeAdmin(sock, jid, reply, target);
    }

    return reply(
`👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 ⇢ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑

✦ 𝗔𝗗𝗠𝗜𝗡 𝗠𝗔𝗡𝗔𝗚𝗘𝗥

⚠️ 𝗜𝗡𝗩𝗔𝗟𝗜𝗗 𝗖𝗢𝗠𝗠𝗔𝗡𝗗

➥ gcadmin add @user
➥ gcadmin remove @user
➥ gcadminlist (অ্যাডমিন তালিকা দেখতে)
➥ gcremove [নাম্বার] (তালিকা থেকে অ্যাডমিন সরাতে)

💡 [ ব্যবহারের নিয়ম ]:
গ্রুপে কাউকে এডমিন বানাতে চাইলে 'gcadmin add' লিখে মেনশন বা রিপ্লাই করুন। অ্যাডমিনদের তালিকা দেখতে 'gcadminlist' লিখুন এবং তালিকা থেকে বাদ দিতে 'gcremove [নাম্বার]' লিখুন।

━━━━━━━━━━━━
✦ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
    );
  }
};
