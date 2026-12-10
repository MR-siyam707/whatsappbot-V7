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
  system: "⚙️",
  economy: "💰",
  moderation: "🛡️",
  fun: "🎮",
  others: "📁"
};

const fancyFont = (str = "") => {
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",
    I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",
    Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",
    Y:"𝐘",Z:"𝐙",
    a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",h:"𝐡",
    i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",o:"𝐨",p:"𝐩",
    q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",v:"𝐯",w:"𝐰",x:"𝐱",
    y:"𝐲",z:"𝐳"
  };
  return String(str).replace(/[A-Za-z]/g, c => map[c] || c);
};

const cleanCategory = value => String(value || "others").toLowerCase();
const HELP_PAGES = new Map();

export default {
  config: {
    name: "help",
    aliases: ["commands", "menu"],
    version: "6.4",
    author: AUTHOR,
    role: "USER",
    shortDescription: "Show all commands with interactive buttons",
    longDescription:
      "সব Command, Category, Alias, Version, Author, Usage এবং Interactive Menu দেখায়।",
    category: "SYSTEM",
    usage: ".help [command name]"
  },

  onStart: async ({ sock, jid, senderJid, event, reply, args = [], prefix = CONFIG.PREFIX || "," }) => {
    const allCommands = getCommands();

    if (!allCommands || allCommands.size === 0) {
      return reply("❌ কোনো Command পাওয়া যায়নি!");
    }

    const uniqueCommands = [
      ...new Map(
        [...allCommands.values()].map(cmd => [cmd.config.name, cmd])
      ).values()
    ];

    const categories = {};
    for (const cmd of uniqueCommands) {
      const category = cleanCategory(cmd.config.category);
      if (!categories[category]) categories[category] = [];
      categories[category].push(cmd.config.name);
    }

    const requested = String(args[0] || "").toLowerCase();

    if (requested === "about") {
      return reply(
        "🤖 RJ-SIYAM WHATSAPP BOT\n\n" +
        "📦 Version: 5.0.0\n" +
        "✍️ Author: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦\n" +
        "⚙️ Command system: Active\n\n" +
        "📚 সব কমান্ড দেখতে " + prefix + "help লিখো।"
      );
    }

    if (requested === "categories") {
      const categoryText = Object.keys(categories).sort().map(category =>
        `${CATEGORY_EMOJIS[category] || "📁"} ${category} — ${categories[category].length} commands\n   ${prefix}help ${category}`
      ).join("\n\n");

      return reply(
        "📂 COMMAND CATEGORIES\n\n" +
        categoryText +
        "\n\nযে Category দেখতে চাও, উপরের কমান্ডটি পাঠাও।"
      );
    }

    // A category name displays only commands from that category.
    const selectedCategory = categories[requested] ? requested : null;

    // Single command details (category shortcuts are handled above).
    if (args[0] && !["all", "next", "back"].includes(requested) && !/^\\d+$/.test(requested) && !selectedCategory) {
      const cmdName = requested.replace(/\.js$/i, "");
      const cmd =
        allCommands.get(cmdName) ||
        uniqueCommands.find(c =>
          c.config.aliases?.some(alias => String(alias).toLowerCase() === cmdName)
        );

      if (!cmd) {
        return reply(
          `❌ ${fancyFont(`Command '${cmdName}' not found!`)}\n` +
          `➤ Try ${prefix}help to see full list`
        );
      }

      const config = cmd.config;
      const usage = config.usage ||
        config.guide?.replace(/\{pn\}/g, `${prefix}${config.name}`) ||
        `${prefix}${config.name}`;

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

    const visibleCommands = (
      selectedCategory
        ? uniqueCommands.filter(cmd => cleanCategory(cmd.config.category) === selectedCategory)
        : uniqueCommands
    ).sort((a, b) =>
      String(a.config.name).localeCompare(String(b.config.name))
    );

    const pageSize = 20;
    const totalPages = Math.max(1, Math.ceil(visibleCommands.length / pageSize));
    let page = 1;

    const pageKey = `${jid || "chat"}:${senderJid || "user"}`;
    const currentPage = HELP_PAGES.get(pageKey) || 1;

    if (requested === "next") page = currentPage + 1;
    else if (requested === "back") page = currentPage - 1;
    else if (/^\\d+$/.test(requested)) page = Number(requested);

    page = Math.min(Math.max(page, 1), totalPages);
    HELP_PAGES.set(pageKey, page);
    if (HELP_PAGES.size > 1000) {
      HELP_PAGES.delete(HELP_PAGES.keys().next().value);
    }

    const pageCommands = visibleCommands.slice(
      (page - 1) * pageSize,
      page * pageSize
    );

    let msg =
`┏━━━━━━━━━━━━━━━━━━┓
       📜 𝐂𝐌𝐃 𝐇𝐔𝐁
┗━━━━━━━━━━━━━━━━━━┛

🔧 Prefix : ${prefix}
📊 Total Commands : ${visibleCommands.length}
📄 Page : ${page}/${totalPages}
${selectedCategory ? "📂 Category : " + selectedCategory.toUpperCase() + "\\n" : ""}
━━━━━━━━━━━━━━━━━━

`;

    pageCommands.forEach((cmd, index) => {
      const number = (page - 1) * pageSize + index + 1;
      msg += `${String(number).padStart(2, "0")}. ➥ ${fancyFont(cmd.config.name)}\\n`;
    });

    msg +=
` 
━━━━━━━━━━━━━━━━━━
⬅️ BACK: ${prefix}help back
➡️ NEXT: ${prefix}help next
📌 Page সরাসরি দেখতে: ${prefix}help <1-${totalPages}>
✨ Details: ${prefix}help <command>
✍️ Author : 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

👑 OWNER INBOX:
https://wa.me/8801789138157

➕ ADD BOT:
গ্রুপে বট যুক্ত করতে গ্রুপের অ্যাডমিনকে বটের নম্বর দিয়ে Add করতে হবে।
`;

    const randomGif = GIF_URLS[Math.floor(Math.random() * GIF_URLS.length)];
    msg += `\\n🎞️ Menu GIF: ${randomGif}`;

    return reply(msg);
  }
};
