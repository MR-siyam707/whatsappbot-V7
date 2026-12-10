// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR } from "../../config.js";

function getDhakaDateTime() {
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka"
  });
  const time = now.toLocaleTimeString("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  return { date, time };
}

function makeByeMessage() {
  const { date, time } = getDhakaDateTime();

  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📅 ${date}
» ⏰ ${time}
───────────────
আমি 🤖 𝆠፝𝐍𝐈𝐉𝐇𝗨𝐌-𝐂𝐇𝐀𝐓-𝐁𝐎𝐓 🤖👋 আমাকে ব্যবহার করার জন্য ধন্যবাদ। আলবিদা সবাই! আমি এখন গ্রুপ থেকে বের হচ্ছি...😞
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

function makeErrorMessage() {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ বের হতে পারলাম না!
» 🛠️ কোনো সমস্যা হয়েছে অথবা বটের অনুমতি নেই।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

function normalizeGroupJid(value) {
  const jid = String(value || "").trim().toLowerCase();
  return /^\d+-\d+@g\.us$/.test(jid) ? jid : "";
}

async function leaveOneGroup(sock, groupJid) {
  let farewellSent = false;
  let leaveError = null;

  try {
    await sock.sendMessage(groupJid, { text: makeByeMessage() });
    farewellSent = true;
  } catch (error) {
    console.error("[OUT] Farewell message failed:", groupJid, error?.message || error);
  }

  try {
    await sock.groupLeave(groupJid);
    return { success: true, farewellSent };
  } catch (error) {
    leaveError = error;
    console.error("[OUT] Group leave failed:", groupJid, error?.message || error);
    return { success: false, farewellSent, error: leaveError };
  }
}

export default {
  config: {
    name: "out",
    aliases: ["outall"],
    version: "2.0.1",
    author: AUTHOR,
    countDown: 5,
    role: 2,
    shortDescription: "বটকে বর্তমান বা সব গ্রুপ থেকে বের করে দেওয়া",
    longDescription: "বর্তমান/নির্দিষ্ট গ্রুপ অথবা outall দিয়ে বটকে সব গ্রুপ থেকে বের করে দিন।",
    category: "OWNER",
    guide: "{pn} [groupJid optional] অথবা {pn}all"
  },

  onStart: async function ({ sock, message, jid, senderJid, args = [], commandName, reply, isGroup }) {
    const action = String(commandName || "out").toLowerCase();

    // ,outall ইনবক্স বা গ্রুপ—দুই জায়গা থেকেই সব গ্রুপে কাজ করবে।
    if (action === "outall" || String(args[0] || "").toLowerCase() === "outall") {
      let groups;

      try {
        groups = await sock.groupFetchAllParticipating();
      } catch (error) {
        console.error("[OUTALL] Could not fetch participating groups:", error);
        return reply("❌ গ্রুপের তালিকা পাওয়া যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
      }

      const groupJids = Object.keys(groups || {}).filter(groupJid =>
        normalizeGroupJid(groupJid)
      );

      if (!groupJids.length) {
        return reply("ℹ️ বট বর্তমানে কোনো WhatsApp গ্রুপে যুক্ত নেই।");
      }

      // প্রথমে কমান্ড দেওয়া চ্যাটে ফলাফল পাঠানো হবে; ইনবক্সে কমান্ড দিলেও কাজ করবে।
      await reply(
        `⚠️ OUTALL শুরু হয়েছে। মোট ${groupJids.length}টি গ্রুপ থেকে বট বের হয়ে যাবে।`
      ).catch(() => {});

      let success = 0;
      let failed = 0;
      let farewellSent = 0;

      for (const groupJid of groupJids) {
        const result = await leaveOneGroup(sock, groupJid);
        if (result.success) success++;
        else failed++;
        if (result.farewellSent) farewellSent++;
      }

      const summary =
        `✅ OUTALL সম্পন্ন।\n\n` +
        `📦 মোট গ্রুপ: ${groupJids.length}\n` +
        `👋 সফলভাবে Leave: ${success}\n` +
        `📨 বিদায় মেসেজ পাঠানো: ${farewellSent}\n` +
        `❌ Leave ব্যর্থ: ${failed}`;

      // কমান্ডটি গ্রুপে চালালে বট ইতিমধ্যে সেই গ্রুপ ছেড়ে থাকতে পারে,
      // তাই রিপোর্ট পাঠানোর জন্য ইনবক্সে পাঠানোর চেষ্টা করা হয়।
      const ownerJid = senderJid || jid;
      try {
        await sock.sendMessage(ownerJid, { text: summary });
      } catch {
        await reply(summary).catch(() => {});
      }

      return;
    }

    // ,out <groupJid> দিলে ইনবক্স থেকেও নির্দিষ্ট গ্রুপ ছাড়তে পারবে।
    const suppliedTarget = args[0] ? normalizeGroupJid(args[0]) : "";
    if (args[0] && !suppliedTarget) {
      return reply("⚠️ সঠিক WhatsApp Group JID দিন। উদাহরণ: ,out 123456789-123456@g.us");
    }

    const targetGroup = suppliedTarget || (isGroup ? jid : "");

    if (!targetGroup) {
      return reply(
        "⚠️ ইনবক্স থেকে বর্তমান ব্যক্তিগত চ্যাট Leave করা যায় না। নির্দিষ্ট গ্রুপ ছাড়তে ,out <GroupJID> অথবা সব গ্রুপ ছাড়তে ,outall লিখুন।"
      );
    }

    try {
      const result = await leaveOneGroup(sock, targetGroup);

      if (!result.success) {
        return reply(makeErrorMessage());
      }

      // বর্তমান গ্রুপ থেকে বের হলে সেখানে আর follow-up পাঠানো সম্ভব নয়।
      if (targetGroup !== jid) {
        return reply("✅ বটকে নির্দিষ্ট গ্রুপ থেকে সফলভাবে বের করে দেওয়া হয়েছে।");
      }
    } catch (error) {
      console.error("[OUT] Command failed:", error);
      return reply(makeErrorMessage());
    }
  }
};
