// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { WAMessageStubType } from "@whiskeysockets/baileys";
import { AUTHOR } from "../../config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "cache");
const DATA_FILE = path.join(DATA_DIR, "protect.json");

async function readData() {
  try {
    await fs.ensureDir(DATA_DIR);
    if (!(await fs.pathExists(DATA_FILE))) await fs.writeJson(DATA_FILE, {});
    return await fs.readJson(DATA_FILE);
  } catch { return {}; }
}
async function writeData(data) {
  await fs.ensureDir(DATA_DIR);
  await fs.writeJson(DATA_FILE, data, { spaces: 2 });
}
async function getAdmins(sock, jid) {
  const metadata = await sock.groupMetadata(jid);
  return metadata.participants || [];
}
function isAdmin(participants, user) {
  const id = String(user || "").replace(/:[0-9]+(?=@)/, "");
  return participants.some(p => {
    const candidate = String(p.id || p.jid || "").replace(/:[0-9]+(?=@)/, "");
    return candidate === id && (p.admin === "admin" || p.admin === "superadmin" || p.isAdmin);
  });
}

export default {
  config: {
    name: "protect", aliases: ["titleprotect"], version: "3.1",
    author: AUTHOR, countDown: 1, role: 0, category: "group",
    description: "Protect the WhatsApp group title from unauthorized changes.",
    guide: "{pn} on/off"
  },

  async onStart({ sock, jid, isGroup, senderJid, args, reply }) {
    if (!isGroup) return reply("» ⚠️ এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।");
    let participants;
    try { participants = await getAdmins(sock, jid); }
    catch { return reply("» ❌ গ্রুপের তথ্য পাওয়া যায়নি।"); }
    if (!isAdmin(participants, senderJid)) return reply("» ❌ শুধু গ্রুপ অ্যাডমিন Protect চালু বা বন্ধ করতে পারবেন।");
    const action = String(args[0] || "").toLowerCase();
    const data = await readData();
    if (action === "on") {
      let metadata;
      try { metadata = await sock.groupMetadata(jid); }
      catch { return reply("» ❌ গ্রুপের বর্তমান নাম পড়া যায়নি।"); }
      data[jid] = { enabled: true, title: metadata.subject || "", warnings: {} };
      await writeData(data);
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🛡️ 𝗣𝗥𝗢𝗧𝗘𝗖𝗧 𝗘𝗡𝗔𝗕𝗟𝗘𝗗\n» 🔒 𝗚𝗿𝗼𝘂𝗽 𝗧𝗶𝘁𝗹𝗲 𝗟𝗼𝗰𝗸𝗲𝗱\n» ⚠️ নাম পরিবর্তনে Warning\n» 🚪 দ্বিতীয়বার পরিবর্তনে Kick\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
    }
    if (action === "off") {
      delete data[jid];
      await writeData(data);
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🔓 𝗣𝗥𝗢𝗧𝗘𝗖𝗧 𝗗𝗜𝗦𝗔𝗕𝗟𝗘𝗗\n» 💥 𝗚𝗿𝗼𝘂𝗽 𝗧𝗶𝘁𝗹𝗲 𝗟𝗼𝗰𝗸 𝗢𝗙𝗙\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
    }
    return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗨𝗦𝗔𝗚𝗘\n» 📌 ,protect on\n» 📌 ,protect off\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
  },

  async onChat({ sock, message, jid, isGroup }) {
    if (!isGroup || !message?.messageStubType) return;
    const subjectChange = WAMessageStubType?.GROUP_CHANGE_SUBJECT;
    if (subjectChange == null || message.messageStubType !== subjectChange) return;
    const actor = message.key?.participant || message.participant || "";
    if (!actor) return;
    const data = await readData();
    const protect = data[jid];
    if (!protect?.enabled) return;

    let participants;
    try { participants = await getAdmins(sock, jid); }
    catch { return; }
    if (isAdmin(participants, actor)) {
      protect.title = String(message.messageStubParameters?.[0] || protect.title || "");
      await writeData(data);
      return;
    }

    const botJid = sock.user?.id;
    if (!isAdmin(participants, botJid)) return;
    try {
      await sock.groupUpdateSubject(jid, protect.title || "");
    } catch (error) {
      console.error("[Protect Restore Title Error]", error);
      return;
    }

    const key = String(actor).replace(/:[0-9]+(?=@)/, "");
    protect.warnings ||= {};
    const name = globalThis.whatsappContactNames?.get(key.toLowerCase()) || key.split("@")[0];
    if (!protect.warnings[key]) {
      protect.warnings[key] = true;
      await writeData(data);
      await sock.sendMessage(jid, { text: `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 👤 𝗨𝘀𝗲𝗿: @${key.split("@")[0]}\n» ⚠️ 𝗪𝗔𝗥𝗡𝗜𝗡𝗚\n» 🚫 গ্রুপের নাম পরিবর্তন করা নিষেধ।\n» 📛 আবার পরিবর্তন করলে গ্রুপ থেকে Kick করা হবে।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, mentions: [actor] });
      return;
    }
    try {
      await sock.groupParticipantsUpdate(jid, [actor], "remove");
      await sock.sendMessage(jid, { text: `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 👤 𝗨𝘀𝗲𝗿: @${key.split("@")[0]}\n» 🚫 দ্বিতীয়বার গ্রুপের নাম পরিবর্তন করায়\n» 👢 গ্রুপ থেকে Kick করা হয়েছে।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, mentions: [actor] });
    } catch (error) {
      console.error("[Protect Kick Error]", error);
      await sock.sendMessage(jid, { text: "» ❌ Kick করা যায়নি। বটকে গ্রুপে Admin permission দিন।" });
    }
  }
};
