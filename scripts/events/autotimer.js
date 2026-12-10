// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp adaptation of the hourly Asia/Dhaka auto-time video system.

import fs from "fs-extra";
import path from "path";
import axios from "axios";
import moment from "moment-timezone";
import { CONFIG, AUTHOR } from "../../config.js";

const AUTHOR_LOCK = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const DATA_DIR = CONFIG.DATABASE_DIR;
const CACHE_DIR = path.join(CONFIG.ROOT_DIR, "cache", "autotimer");
const GROUPS_FILE = path.join(DATA_DIR, "autotimer-groups.json");
const STATE_FILE = path.join(DATA_DIR, "autotimer-state.json");
const TIMEZONE = "Asia/Dhaka";
const DELETE_AFTER_MS = 30 * 60 * 1000;
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;

const timerData = {
  "12:00 AM": { text: "🌌 রাত ১২টা বাজে ✦ নতুন দিনের জন্য এখনো জেগে আছো?🤨", url: "https://files.catbox.moe/rhamfo.mp4" },
  "01:00 AM": { text: "🌙 রাত ১টা বাজে ❖ গভীর রাত, এবার ঘুমিয়ে পড়ো সবাই 🤫", url: "https://files.catbox.moe/fo60go.mp4" },
  "02:00 AM": { text: "🖤 রাত ২টা বাজে ✧ কার কথা ভেবে জেগে আছো?🥺🥀", url: "https://files.catbox.moe/wpxoiz.mp4" },
  "03:00 AM": { text: "💤 রাত ৩টা বাজে ✪ এখনো জেগে আছো? হবু বউয়ের স্বপ্ন দেখছো নাকি 😂", url: "https://files.catbox.moe/lzdjnc.mp4" },
  "04:00 AM": { text: "🕌 ভোর ৪টা বাজে ✫ তাহাজ্জুদ কিংবা ফজরের প্রস্তুতি নাও 🤲", url: "https://files.catbox.moe/h11vzu.mp4" },
  "05:00 AM": { text: "🌅 ভোর ৫টা বাজে ✬ শুভ সকাল! নতুন দিনের শুভেচ্ছা, সারাদিন ভালো কাটুক☕", url: "https://files.catbox.moe/zuvn1n.mp4" },
  "06:00 AM": { text: "🌞 সকাল ৬টা বাজে ✭ ঘুম থেকে ওঠো, দেখো কত সকাল! 🌸", url: "https://tmpfiles.org/dl/weAaaCc17ZbR/catbox_1795555842743.mp4" },
  "07:00 AM": { text: "🍞 সকাল ৭টা বাজে ✮ জলদি ব্রেকফাস্ট করে নাও 🍳", url: "https://files.catbox.moe/660b76.mp4" },
  "08:00 AM": { text: "✨ সকাল ৮টা বাজে ✯ অলসতা ছেড়ে কাজে লেগে পড়ো 💪", url: "https://files.catbox.moe/n7ky6n.mp4" },
  "09:00 AM": { text: "🕘 সকাল ৯টা বাজে ✰ স্কুলে যাওয়ার সময় হয়ে গেছে 🫰🤨", url: "https://files.catbox.moe/tbmhwu.mp4" },
  "10:00 AM": { text: "☀️ সকাল ১০টা বাজে ❂ কেমন কাটছে সবার সকাল? পানি খেয়েছো? 💧", url: "https://tmpfiles.org/dl/wNA6arcS0ZuP/catbox_1795555809688.mp4" },
  "11:00 AM": { text: "😌 সকাল ১১টা বাজে ❃ কাজের ফাঁকে একটু জিরিয়ে নাও ✨", url: "https://tmpfiles.org/dl/wCAlaLcI0Jv5/catbox_1795555803285.mp4" },
  "12:00 PM": { text: "❤️ দুপুর ১২টা বাজে ❋ কার ক্রাশের মেসেজ আসার কথা এই সময়ে? 🥰", url: "https://files.catbox.moe/xmrihd.mp4" },
  "01:00 PM": { text: "🤲 দুপুর ১টা বাজে ✺ জোহরের নামাজ পড়ে নাও 🕌", url: "https://files.catbox.moe/f16gyx.mp4" },
  "02:00 PM": { text: "🍛 দুপুর ২টা বাজে ✹ পেটপুরে খাবার খেয়ে কার কার ঘুম পাচ্ছে? 😴", url: "https://files.catbox.moe/z5m6e5.mp4" },
  "03:00 PM": { text: "☀️ বিকেল ৩টা বাজে ✸ এক কাপ চা খেয়ে আবার কাজে ফোকাস করো ☕", url: "https://files.catbox.moe/kf5lwd.mp4" },
  "04:00 PM": { text: "🥀 বিকেল ৪টা বাজে ✷ আসরের নামাজ আদায় করে নাও 🤲", url: "https://files.catbox.moe/3zoeba.mp4" },
  "05:00 PM": { text: "🌆 বিকেল ৫টা বাজে ✶ বিকেলের মিষ্টি হাওয়া উপভোগ করো 🎶", url: "https://tmpfiles.org/dl/wLAdawcfoZS7/catbox_1795555680458.mp4" },
  "06:00 PM": { text: "🌇 সন্ধ্যা ৬টা বাজে ❁ ব্যস্ততা শেষে একটু আড্ডা দাও সবার সাথে 😄", url: "https://files.catbox.moe/1v6bt6.mp4" },
  "07:00 PM": { text: "🌃 সন্ধ্যা ৭টা বাজে ❀ মাগরিব শেষ, এবার পড়াশোনা বা কাজ করো ❤️", url: "https://files.catbox.moe/54a6z6.mp4" },
  "08:00 PM": { text: "🧖 রাত ৮টা বাজে ✿ আজকের বাকি কাজগুলো শেষ করে ফেলো 🎯", url: "https://files.catbox.moe/2pyaps.mp4" },
  "09:00 PM": { text: "🌙 রাত ৯টা বাজে ✾ রাতের খাবার খেয়ে নাও জলদি 😋", url: "https://files.catbox.moe/sz7tfg.mp4" },
  "10:00 PM": { text: "💤 রাত ১০টা বাজে ➤ এবার বিশ্রাম নিতে যাও 🌟", url: "https://files.catbox.moe/dhu2nu.mp4" },
  "11:00 PM": { text: "🌌 রাত ১১টা বাজে ◈ আজকের মতো দিন শেষ, শুভ রাত্রি! 🥰", url: "https://files.catbox.moe/or88xd.mp4" }
};

const schedulers = new WeakMap();
const socketGroups = new WeakMap();

function readJson(file, fallback) {
  try {
    const value = fs.readJsonSync(file);
    return value && typeof value === "object" && !Array.isArray(value) ? value : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(file, value) {
  fs.ensureDirSync(path.dirname(file));
  const temp = file + ".tmp";
  fs.writeJsonSync(temp, value, { spaces: 2 });
  fs.moveSync(temp, file, { overwrite: true });
}

function isGroupJid(jid) {
  return typeof jid === "string" && jid.endsWith("@g.us");
}

function makeCaption(time, item) {
  return [
    "╭───────────────⭓",
    "│ ⏰ 𝗔𝗨𝗧𝗢 𝗧𝗜𝗠𝗘 𝗡𝗢𝗧𝗘",
    "├───────────────⭓",
    "│ 🕒 𝗧𝗜𝗠𝗘 : " + time.format("hh:00 A"),
    "│ 📅 𝗗𝗔𝗧𝗘 : " + time.format("DD-MM-YYYY"),
    "├───────────────⭓",
    "│ " + item.text,
    "├───────────────⭓",
    "│ 👑 𝆠" + AUTHOR_LOCK + " 👑",
    "╰───────────────⭓"
  ].join("\n");
}

function getState() {
  const state = readJson(STATE_FILE, { lastSent: {}, deleteQueue: [] });
  if (!state.lastSent || typeof state.lastSent !== "object") state.lastSent = {};
  if (!Array.isArray(state.deleteQueue)) state.deleteQueue = [];
  return state;
}

async function rememberGroup(sock, jid, groups) {
  if (!isGroupJid(jid)) return;
  let title = groups[jid]?.title || "WhatsApp Group";
  try {
    const metadata = await sock.groupMetadata(jid);
    title = metadata.subject || title;
  } catch (_) {}
  groups[jid] = { id: jid, title, updatedAt: Date.now() };
}

async function getVideoPath(item, key) {
  fs.ensureDirSync(CACHE_DIR);
  const safeKey = key.replace(/[^0-9-]/g, "_");
  const filePath = path.join(CACHE_DIR, "autotime_" + safeKey + ".mp4");
  try {
    if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) return filePath;
  } catch (_) {}

  const response = await axios.get(item.url, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxContentLength: MAX_VIDEO_BYTES,
    maxBodyLength: MAX_VIDEO_BYTES,
    headers: { "User-Agent": "Mozilla/5.0 WhatsAppAutoTimer/1.0" }
  });
  const buffer = Buffer.from(response.data);
  if (!buffer.length || buffer.length > MAX_VIDEO_BYTES) {
    throw new Error("Downloaded video is empty or exceeds WhatsApp's 64 MB limit");
  }
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

async function processDeleteQueue(sock, state) {
  const now = Date.now();
  const remaining = [];
  for (const item of state.deleteQueue) {
    if (!item?.jid || !item?.key?.id) continue;
    if (Number(item.deleteAt) > now) {
      remaining.push(item);
      continue;
    }
    try {
      await sock.sendMessage(item.jid, { delete: item.key });
    } catch (error) {
      console.warn("[AutoTimer] Delete failed:", error.message);
    }
  }
  if (remaining.length !== state.deleteQueue.length) {
    state.deleteQueue = remaining;
    saveJson(STATE_FILE, state);
  }
}

async function sendToGroup(sock, jid, item, time, key, videoPath, state, inProgress) {
  if (state.lastSent[jid] === key || inProgress.has(jid)) return;
  inProgress.add(jid);
  try {
    const buffer = await fs.readFile(videoPath);
    const sent = await sock.sendMessage(jid, {
      video: buffer,
      mimetype: "video/mp4",
      caption: makeCaption(time, item),
      gifPlayback: false
    });
    state.lastSent[jid] = key;
    if (sent?.key?.id) {
      state.deleteQueue.push({
        jid,
        key: sent.key,
        deleteAt: Date.now() + DELETE_AFTER_MS
      });
    }
    saveJson(STATE_FILE, state);
    console.log("[AutoTimer] Sent " + key + " to " + jid);
  } catch (error) {
    console.error("[AutoTimer Send Error] Group " + jid + ":", error.message);
  } finally {
    inProgress.delete(jid);
  }
}

function createScheduler(sock) {
  const groups = readJson(GROUPS_FILE, {});
  const state = getState();
  const inProgress = new Set();
  let tickRunning = false;

  const tick = async () => {
    if (tickRunning) return;
    tickRunning = true;
    try {
      await processDeleteQueue(sock, state);
      const now = moment().tz(TIMEZONE);
      if (Number(now.format("mm")) > 5) return;
      const label = now.format("hh:00 A");
      const item = timerData[label];
      if (!item) return;
      const key = now.format("YYYY-MM-DD-HH");
      const targets = Object.keys(groups).filter(isGroupJid);
      const pending = targets.filter(jid => state.lastSent[jid] !== key && !inProgress.has(jid));
      if (!pending.length) return;
      const videoPath = await getVideoPath(item, key);
      for (let i = 0; i < pending.length; i++) {
        await sendToGroup(sock, pending[i], item, now, key, videoPath, state, inProgress);
        if (i < pending.length - 1) await new Promise(resolve => setTimeout(resolve, 3000));
      }
    } catch (error) {
      console.error("[AutoTimer Tick Error]:", error.message);
    } finally {
      tickRunning = false;
    }
  };

  const interval = setInterval(() => {
    tick().catch(error => console.error("[AutoTimer Interval Error]:", error.message));
  }, 30000);
  if (typeof interval.unref === "function") interval.unref();
  tick().catch(error => console.error("[AutoTimer Startup Error]:", error.message));

  return {
    interval,
    groups,
    remember: async jid => {
      await rememberGroup(sock, jid, groups);
      saveJson(GROUPS_FILE, groups);
    },
    stop: () => clearInterval(interval)
  };
}

export default {
  config: {
    name: "autotimer",
    event: ["messages.upsert", "group-participants.update", "connection.update"],
    version: "1.0.0",
    author: AUTHOR,
    description: "Sends the scheduled hourly video note to known WhatsApp groups."
  },

  onStart: async ({ sock, data, eventName }) => {
    try {
      fs.ensureDirSync(DATA_DIR);
      fs.ensureDirSync(CACHE_DIR);

      let scheduler = schedulers.get(sock);
      if (!scheduler) {
        scheduler = createScheduler(sock);
        schedulers.set(sock, scheduler);
        socketGroups.set(sock, scheduler.groups);
        console.log("[AutoTimer] WhatsApp hourly timer loaded (Asia/Dhaka).");
      }

      if (eventName === "connection.update" && data?.connection === "close") {
        scheduler.stop();
        schedulers.delete(sock);
        socketGroups.delete(sock);
        return;
      }

      if (eventName === "messages.upsert") {
        for (const message of data?.messages || []) {
          const jid = message?.key?.remoteJid;
          if (isGroupJid(jid)) await scheduler.remember(jid);
        }
        return;
      }

      if (eventName === "group-participants.update" && isGroupJid(data?.id)) {
        const botJid = String(sock.user?.id || "").split(":")[0];
        const participants = (data.participants || []).map(value => String(value).split(":")[0]);
        if (data.action === "remove" && participants.includes(botJid)) {
          delete scheduler.groups[data.id];
          saveJson(GROUPS_FILE, scheduler.groups);
        } else if (data.action === "add") {
          await scheduler.remember(data.id);
        }
      }
    } catch (error) {
      console.error("[AutoTimer Event Error]:", error.message);
    }
  }
};
