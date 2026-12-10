// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WARNING: লেখকের নাম পরিবর্তন করলে এই ফাইল Disable হবে।

import { AUTHOR, CONFIG } from "../../config.js";
import { getCommands } from "../../core/commandHandler.js";

const GIF_URLS = [
  "https://i.imgur.com/Xw6JTfn.gif",
  "https://i.imgur.com/mW0yjZb.gif",
  "https://i.imgur.com/KQBcxOV.gif"
];

const CATEGORY_EMOJIS = {
  system: "⚙️", economy: "💰", moderation: "🛡️", fun: "🎮", others: "📁"
};
const PAGE_SIZE = 90;
const helpPages = new Map();

const fancyFont = (str = "") => {
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",
    I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",
    Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",
    Y:"𝐘",Z:"𝐙",a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",
    h:"𝐡",i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",o:"𝐨",p:"𝐩",
    q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",v:"𝐯",w:"𝐰",x:"𝐱",y:"𝐲",z:"𝐳"
  };
  return String(str).replace(/[A-Za-z]/g, c => map[c] || c);
};

const cleanCategory = value => String(value || "others").toLowerCase();

function uniqueCommandList() {
  const registry = getCommands();
  return [...new Map(
    [...registry.values()]
      .filter(cmd => cmd?.config?.name)
      .map(cmd => [String(cmd.config.name).toLowerCase(), cmd])
  ).values()].sort((a, b) =>
    String(a.config.name).localeCompare(String(b.config.name))
  );
}

function buildPage(commands, page, total, prefix, category = "") {
  const start = page * PAGE_SIZE;
  const selected = commands.slice(start, start + PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(commands.length / PAGE_SIZE));
  let text =
`┏━━━━━━━━━━━━━━━━━━┓
       📜 𝐂𝐌𝐃 𝐇𝐔𝐁
┗━━━━━━━━━━━━━━━━━━┛

🔧 Prefix : ${prefix}
📊 Total Commands : ${total}
📃 This List : ${commands.length}
📑 Page : ${page + 1}/${totalPages}
${category ? "📂 Category : " + category.toUpperCase() + "\\n" : ""}━━━━━━━━━━━━━━━━━━

`;
  selected.forEach((cmd, index) => {
    text += `${String(start + index + 1).padStart(3, "0")}. ➥ ${fancyFont(cmd.config.name)}\\n`;
  });
  text +=
` 
━━━━━━━━━━━━━━━━━━
✨ Details: ${prefix}help <command>
📂 Categories: ${prefix}help categories
${page + 1 < totalPages ? "➡️ পরের ৯০টি কমান্ডের জন্য এই মেসেজে Reply করে next লিখো।" : "✅ সব কমান্ডের তালিকা শেষ।"}
✍️ Author : 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

👑 OWNER INBOX:
https://wa.me/8801789138157

➕ ADD BOT:
গ্রুপে বট যুক্ত করতে গ্রুপের অ্যাডমিনকে বটের নম্বর দিয়ে Add করতে হবে।
`;
  return text;
}

async function sendNextPage({ sock, jid, quotedMessageId, reply, body }) {
  const state = helpPages.get(quotedMessageId);
  if (!state) return reply("❌ এই Help List-এর পেজের তথ্য পাওয়া যায়নি। আবার ,help লিখো।");

  if (String(body || "").trim().toLowerCase() !== "next") {
    return reply("➡️ পরের ৯০টি কমান্ড দেখতে এই Help List-এ Reply করে শুধু next লিখো।");
  }

  const nextPage = state.page + 1;
  if (nextPage * PAGE_SIZE >= state.commands.length) {
    return reply("✅ এই Help List-এর সব কমান্ড দেখানো হয়েছে।");
  }

  const nextText = buildPage(
    state.commands, nextPage, state.total, state.prefix, state.category
  );

  // Remove the previous page only after confirming the next page can be sent.
  const sent = await sock.sendMessage(jid, { text: nextText });
  if (sent?.key?.id) {
    helpPages.set(sent.key.id, { ...state, page: nextPage });
  }

  try {
    await sock.sendMessage(jid, {
      delete: { remoteJid: jid, fromMe: true, id: quotedMessageId }
    });
  } catch (error) {
    console.warn("[HELP] Could not delete previous page:", error.message);
  }

  helpPages.delete(quotedMessageId);
  return sent;
}

export default {
  config: {
    name: "help",
    aliases: ["commands", "menu"],
    version: "6.5",
    author: AUTHOR,
    role: "USER",
    shortDescription: "Show all commands in 90-command reply pages",
    longDescription: "সব কমান্ডের মোট সংখ্যা ও ৯০টি করে পেজ দেখায়।",
    category: "SYSTEM",
    usage: ",help [command name]"
  },

  onStart: async ({ sock, jid, event, reply, args = [], prefix = CONFIG.PREFIX || "," }) => {
    const allCommands = getCommands();
    if (!allCommands || allCommands.size === 0) return reply("❌ কোনো Command পাওয়া যায়নি!");

    const uniqueCommands = uniqueCommandList();
    const categories = {};
    for (const cmd of uniqueCommands) {
      const category = cleanCategory(cmd.config.category);
      (categories[category] ||= []).push(cmd.config.name);
    }

    const requested = String(args[0] || "").toLowerCase();

    if (requested === "about") {
      return reply(
        "🤖 RJ-SIYAM WHATSAPP BOT\\n\\n" +
        "📦 Version: 5.0.0\\n✍️ Author: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦\\n" +
        "⚙️ Command system: Active\\n\\n📚 সব কমান্ড দেখতে " + prefix + "help লিখো।"
      );
    }

    if (requested === "categories") {
      const categoryText = Object.keys(categories).sort().map(category =>
        `${CATEGORY_EMOJIS[category] || "📁"} ${category} — ${categories[category].length} commands\\n   ${prefix}help ${category}`
      ).join("\\n\\n");
      return reply("📂 COMMAND CATEGORIES\\n\\n" + categoryText + "\\n\\nযে Category দেখতে চাও, উপরের কমান্ডটি পাঠাও।");
    }

    const selectedCategory = categories[requested] ? requested : null;
    if (args[0] && !["all", "next", "back"].includes(requested) &&
        !/^\\d+$/.test(requested) && !selectedCategory) {
      const cmdName = requested.replace(/\\.js$/i, "");
      const cmd = allCommands.get(cmdName) || uniqueCommands.find(c =>
        c.config.aliases?.some(alias => String(alias).toLowerCase() === cmdName)
      );
      if (!cmd) return reply(`❌ ${fancyFont(`Command '${cmdName}' not found!`)}\\n➤ Try ${prefix}help to see full list`);

      const config = cmd.config;
      const usage = config.usage || config.guide?.replace(/\\{pn\\}/g, `${prefix}${config.name}`) || `${prefix}${config.name}`;
      return reply(
`┏━━━━━━━━━━━━━━━━━━┓
       🧩 𝐂𝐌𝐃 𝐈𝐍𝐅𝐎
┗━━━━━━━━━━━━━━━━━━┛

✦ Name       : ${config.name}
✦ Aliases    : ${config.aliases?.join(", ") || "None"}
✦ Category   : ${fancyFont(config.category || "Others")}
✦ Version    : v${config.version || "1.0"}
✦ Author     : ${config.author || "Unknown"}
✦ Role       : ${config.role || "USER"}
✦ Usage      : ${usage}

━━━━━━━━━━━━━━━━━━
📝 Short Description:
${config.shortDescription || "No description"}

📖 Long Description:
${config.longDescription || "No description"}

━━━━━━━━━━━━━━━━━━
⚙️ Command Details Loaded`
      );
    }

    const visibleCommands = selectedCategory
      ? uniqueCommands.filter(cmd => cleanCategory(cmd.config.category) === selectedCategory)
      : uniqueCommands;
    const firstText = buildPage(visibleCommands, 0, uniqueCommands.length, prefix, selectedCategory || "");
    const sent = await reply(firstText);
    if (sent?.key?.id) {
      helpPages.set(sent.key.id, {
        commands: visibleCommands,
        page: 0,
        total: uniqueCommands.length,
        prefix,
        category: selectedCategory || ""
      });
      while (helpPages.size > 200) helpPages.delete(helpPages.keys().next().value);
    }

    const randomGif = GIF_URLS[Math.floor(Math.random() * GIF_URLS.length)];
    try {
      await sock.sendMessage(
        jid,
        { video: { url: randomGif }, gifPlayback: true, mimetype: "video/mp4" },
        event ? { quoted: event } : {}
      );
    } catch (error) {
      console.error("Help GIF send error:", error);
    }
    return sent;
  },

  onReply: async ({ sock, jid, quotedMessageId, body, reply }) =>
    sendNextPage({ sock, jid, quotedMessageId, reply, body })
};
