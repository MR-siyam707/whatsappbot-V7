// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG } from "../../config.js";

function normalizeJid(value = "") {
  return String(value || "").trim().toLowerCase().replace(/:[0-9]+(?=@)/, "");
}

function participantIds(participant) {
  return [participant?.id, participant?.lid, participant?.phoneNumber]
    .filter(Boolean).map(normalizeJid);
}

function isAdmin(participant) {
  return ["admin", "superadmin"].includes(participant?.admin);
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export default {
  config: {
    name: "kickall",
    aliases: ["allkick"],
    version: "1.0.0",
    author: AUTHOR,
    role: 1,
    groupOnly: true,
    countDown: 30,
    shortDescription: "গ্রুপের সাধারণ সদস্যদের সরান",
    longDescription: "Bot Admin ও গ্রুপ Admin-দের বাদ দিয়ে বাকি সদস্যদের একে একে গ্রুপ থেকে সরান।",
    category: "GROUP MANAGEMENT",
    guide: ",kickall"
  },

  onStart: async function ({ sock, jid, reply, isGroup }) {
    if (!isGroup || !jid?.endsWith("@g.us")) {
      return reply("⚠️ এই কমান্ডটি শুধুমাত্র WhatsApp গ্রুপে ব্যবহার করা যাবে।");
    }

    try {
      const metadata = await sock.groupMetadata(jid);
      const participants = metadata.participants || [];
      const botIds = [sock.user?.id, sock.user?.lid, sock.user?.phoneNumber]
        .filter(Boolean).map(normalizeJid);
      const botParticipant = participants.find(participant =>
        participantIds(participant).some(id => botIds.includes(id))
      );

      if (!isAdmin(botParticipant)) {
        return reply("❌ Kickall চালাতে বটকে এই গ্রুপের Admin করতে হবে।");
      }

      const configuredBotAdmins = (CONFIG.BOT_ADMIN_IDS || CONFIG.BOT_ADMINS || [])
        .map(normalizeJid);

      const targets = participants.filter(participant => {
        if (!participant?.id || isAdmin(participant)) return false;
        const ids = participantIds(participant);
        if (ids.some(id => botIds.includes(id))) return false;
        if (ids.some(id => configuredBotAdmins.includes(id))) return false;
        return true;
      });

      if (!targets.length) {
        return reply("ℹ️ সরানোর মতো কোনো সাধারণ সদস্য পাওয়া যায়নি। Admin ও Bot Admin-রা নিরাপদে আছেন।");
      }

      await reply(
        `⚠️ Kickall শুরু হয়েছে। মোট ${targets.length} জন সাধারণ সদস্যকে একে একে সরানো হবে। গ্রুপ Admin ও Bot Admin-রা বাদ থাকবেন।`
      );

      let removed = 0;
      let failed = 0;

      for (const participant of targets) {
        try {
          // প্রতিটি সদস্যকে আলাদাভাবে সরানো হয়, যাতে ব্যর্থতা হলেও পরের জন চলতে পারে।
          await sock.groupParticipantsUpdate(jid, [participant.id], "remove");
          removed++;
        } catch (error) {
          failed++;
          console.error("[KICKALL] Could not remove participant:", participant.id, error?.message || error);
        }
        await wait(500);
      }

      return reply(
        `✅ Kickall সম্পন্ন।\n\n👥 লক্ষ্য সদস্য: ${targets.length}\n🚪 সফলভাবে সরানো: ${removed}\n❌ ব্যর্থ: ${failed}\n🛡️ গ্রুপ Admin ও Bot Admin-দের বাদ রাখা হয়েছে।`
      );
    } catch (error) {
      console.error("[KICKALL] Failed:", error);
      return reply("❌ Kickall চালানো যায়নি। বটের Admin permission এবং গ্রুপের অবস্থা পরীক্ষা করুন।");
    }
  }
};
