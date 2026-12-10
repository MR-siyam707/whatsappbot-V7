// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
// Sigma attitude video — WhatsApp adaptation

import axios from "axios";
import { AUTHOR } from "../../config.js";

const LINKS = [
  "https://i.imgur.com/8sHM2J9.mp4",
  "https://i.imgur.com/0T0g9FM.mp4",
  "https://i.imgur.com/MpbxZ6H.mp4",
  "https://i.imgur.com/QBPgnPo.mp4",
  "https://i.imgur.com/p8hsZGn.mp4",
  "https://i.imgur.com/PMRxDxn.mp4",
  "https://i.imgur.com/5xoQ2BX.mp4",
  "https://i.imgur.com/awQDVnp.mp4",
  "https://i.imgur.com/oASqo3W.mp4",
  "https://i.imgur.com/91iwAjC.mp4",
  "https://i.imgur.com/nhIyCLK.mp4",
  "https://i.imgur.com/QDZrSQe.mp4",
  "https://i.imgur.com/jzsPtVU.mp4",
  "https://i.imgur.com/2q4zxkb.mp4",
  "https://i.imgur.com/QwirofD.mp4",
  "https://i.imgur.com/aLTUk1s.mp4",
  "https://i.imgur.com/pAWp7pZ.mp4",
  "https://i.imgur.com/Wdm7cEy.mp4",
  "https://i.imgur.com/wlODXWS.mp4",
  "https://i.imgur.com/Gl1FKx8.mp4",
  "https://i.imgur.com/AK1slO1.mp4",
  "https://i.imgur.com/cVozsr0.mp4",
  "https://i.imgur.com/wWB16bB.mp4",
  "https://i.imgur.com/6j38Yae.mp4",
  "https://i.imgur.com/bmh61Gw.mp4",
  "https://i.imgur.com/MvFLaMG.mp4",
  "https://i.imgur.com/VD5DHR0.mp4",
  "https://i.imgur.com/0VtAZEy.mp4",
  "https://i.imgur.com/tlmdTK5.mp4",
  "https://i.imgur.com/jrYsuf3.mp4"
];
const MOODS = [
  "𝐀𝐭𝐭𝐢𝐭𝐮𝐝𝐞 𝐌𝐨𝐝𝐞 😎",
  "𝐒𝐚𝐯𝐚𝐠𝐞 𝐕𝐢𝐛𝐞𝐬 🔥",
  "𝐒𝐢𝐥𝐞𝐧𝐭 𝐊𝐢𝐥𝐥𝐞𝐫 🖤",
  "𝐋𝐨𝐧𝐞 𝐖𝐨𝐥𝐟 🐺",
  "𝐊𝐢𝐧𝐠 𝐌𝐢𝐧𝐝𝐬𝐞𝐭 👑"
];
const MAX_SIZE = 25 * 1024 * 1024;
const MAX_TRIES = 6;

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function frame(lines) {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
${lines.map(line => "» " + line).join("\n")}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}
function caption(index) {
  return frame([
    "😈 𝐒𝐈𝐆𝐌𝐀 𝐕𝐈𝐃𝐄𝐎",
    `🎬 ভিডিও: ${index}/${LINKS.length}`,
    `⚡ মুড: ${pick(MOODS)}`
  ]);
}
async function getVideo(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxContentLength: MAX_SIZE,
    maxBodyLength: MAX_SIZE,
    headers: {
      "User-Agent": "Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36",
      "Referer": "https://imgur.com/",
      "Accept": "video/mp4,video/*;q=0.9,*/*;q=0.8"
    }
  });
  const data = Buffer.from(response.data);
  const type = String(response.headers["content-type"] || "").toLowerCase();
  if (!data.length || data.length > MAX_SIZE || (type.includes("text/html")) ||
      (data.length > 12 && data.toString("ascii", 4, 8) !== "ftyp")) {
    throw new Error("Invalid MP4 response");
  }
  return data;
}

export default {
  config: {
    name: "sigma",
    aliases: [],
    version: "1.3.0-wa",
    author: AUTHOR,
    role: 0,
    countDown: 5,
    shortDescription: "Sigma attitude video",
    longDescription: "র‍্যান্ডম Sigma attitude ভিডিও পাঠায়।",
    category: "video",
    guide: "{pn}"
  },
  onStart: async ({ sock, jid, message, reply }) => {
    const wait = await sock.sendMessage(jid, {
      text: frame(["⏳ Sigma ভিডিও লোড হচ্ছে", "একটু অপেক্ষা করুন..."])
    }, message ? { quoted: message } : {}).catch(() => null);

    let video = null;
    let usedIndex = -1;
    for (const url of shuffle(LINKS).slice(0, MAX_TRIES)) {
      try {
        video = await getVideo(url);
        usedIndex = LINKS.indexOf(url) + 1;
        break;
      } catch (error) {
        console.warn("[SIGMA] Video source failed:", error?.message || error);
      }
    }

    if (wait?.key?.id) {
      await sock.sendMessage(jid, {
        delete: { remoteJid: jid, fromMe: true, id: wait.key.id }
      }).catch(() => {});
    }
    if (!video) {
      return reply(frame(["❌ Sigma ভিডিও পাঠানো যায়নি", "পরে আবার চেষ্টা করুন।"]));
    }
    try {
      return await sock.sendMessage(jid, {
        video,
        mimetype: "video/mp4",
        caption: caption(usedIndex)
      }, message ? { quoted: message } : {});
    } catch (error) {
      console.error("[SIGMA] WhatsApp send error:", error?.message || error);
      return reply(frame(["❌ ভিডিও পাঠানো যায়নি", "পরে আবার চেষ্টা করুন।"]));
    }
  }
};
