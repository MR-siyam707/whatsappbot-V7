// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { AUTHOR, CONFIG } from "../../config.js";
import { getCommands } from "../../core/commandHandler.js";

const startTime = Date.now();

function getUptime() {
  const total = Math.floor((Date.now() - startTime) / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${days}𝐝 ${hours}𝐡 ${minutes}𝐦 ${seconds}𝐬`;
}

function getCommandStats() {
  const registry = getCommands();
  const unique = [...new Map(
    [...(registry || new Map()).values()].map(command => [
      command.config?.name,
      command
    ]).filter(([name]) => Boolean(name))
  ).values()];

  const categories = {};
  for (const command of unique) {
    const category = String(command.config.category || "others").trim().toUpperCase();
    categories[category] = (categories[category] || 0) + 1;
  }

  return { total: unique.length, categories };
}

export default {
  config: {
    name: "start",
    aliases: ["home"],
    version: "5.0-wa",
    author: AUTHOR,
    role: 0,
    shortDescription: "Show the WhatsApp bot welcome menu",
    longDescription: "বটের স্বাগতম বার্তা, স্ট্যাটাস এবং Help/Commands ব্যবহারের নির্দেশনা দেখায়।",
    category: "SYSTEM",
    guide: ",start"
  },

  onStart: async ({ reply, pushName, senderJid, prefix = CONFIG.PREFIX || "," }) => {
    const { total, categories } = getCommandStats();
    const categoryText = Object.keys(categories).sort().map(category =>
      `┃ 📂 ${category} : ${categories[category]}\n`
    ).join("");

    const now = new Date();
    const date = now.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Dhaka"
    });
    const time = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Dhaka"
    });
    const memory = Math.round(process.memoryUsage().rss / 1024 / 1024);

    return reply(
`╭━━━━━━━━━━━━━━━━━━╮
┃   💎 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎
┃    🤖 𝐑𝐉-𝐒𝐈𝐘𝐀𝐌 𝐁𝐎𝐓
╰━━━━━━━━━━━━━━━━━━╯

🌸 𝐇𝐞𝐥𝐥𝐨, ${pushName || "User"}!
✨ 𝐖𝐞𝐥𝐜𝐨𝐦𝐞 𝐭𝐨 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩 𝐁𝐨𝐭.

╭━〔 👤 𝐔𝐒𝐄𝐑 〕━╮
┃ 🆔 𝐈𝐃 : ${senderJid || "Unknown"}
╰━━━━━━━━━━━━━╯

╭━〔 🤖 𝐁𝐎𝐓 〕━╮
┃ 🟢 𝐒𝐭𝐚𝐭𝐮𝐬 : 𝐎𝐧𝐥𝐢𝐧𝐞
┃ ⏱️ 𝐔𝐩𝐭𝐢𝐦𝐞 : ${getUptime()}
┃ 🧠 𝐌𝐞𝐦𝐨𝐫𝐲 : ${memory} 𝐌𝐁
┃ 📚 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : ${total}
╰━━━━━━━━━━━━━╯

╭━〔 📅 𝐒𝐘𝐒𝐓𝐄𝐌 〕━╮
┃ 📆 𝐃𝐚𝐭𝐞 : ${date}
┃ ⏰ 𝐓𝐢𝐦𝐞 : ${time}
┃ 🌐 𝐙𝐨𝐧𝐞 : 𝐀𝐬𝐢𝐚/𝐃𝐡𝐚𝐤𝐚
╰━━━━━━━━━━━━━━╯

╭━〔 📂 𝐂𝐀𝐓𝐄𝐆𝐎𝐑𝐈𝐄𝐒 〕━╮
${categoryText || "┃ No categories loaded\n"}╰━━━━━━━━━━━━━━━━━━╯

╭━━━━━━━━━━━━━━━━━━╮
┃ 👑 𝐎𝐰𝐧𝐞𝐫 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
┃ 💎 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩 𝐁𝐨𝐭
╰━━━━━━━━━━━━━━━━━━╯

📚 𝐇𝐄𝐋𝐏 : ${prefix}help
⚡ 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒 : ${prefix}help
📂 𝐂𝐀𝐓𝐄𝐆𝐎𝐑𝐈𝐄𝐒 : ${prefix}help categories
ℹ️ 𝐀𝐁𝐎𝐔𝐓 : ${prefix}help about`
    );
  }
};
