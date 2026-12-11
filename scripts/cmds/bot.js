// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
const API = "https://noobs-api.top/dipto/baby";

const boldMap = {
  A:"𝗔",B:"𝗕",C:"𝗖",D:"𝗗",E:"𝗘",F:"𝗙",G:"𝗚",H:"𝗛",I:"𝗜",J:"𝗝",K:"𝗞",L:"𝗟",M:"𝗠",N:"𝗡",O:"𝗢",P:"𝗣",Q:"𝗤",R:"𝗥",S:"𝗦",T:"𝗧",U:"𝗨",V:"𝗩",W:"𝗪",X:"𝗫",Y:"𝗬",Z:"𝗭",
  a:"𝗮",b:"𝗯",c:"𝗰",d:"𝗱",e:"𝗲",f:"𝗳",g:"𝗴",h:"𝗵",i:"𝗶",j:"𝗷",k:"𝗸",l:"𝗹",m:"𝗺",n:"𝗻",o:"𝗼",p:"𝗽",q:"𝗾",r:"𝗿",s:"𝘀",t:"𝘁",u:"𝘂",v:"𝘃",w:"𝘄",x:"𝘅",y:"𝘆",z:"𝘇",
  0:"𝟬",1:"𝟭",2:"𝟮",3:"𝟯",4:"𝟰",5:"𝟱",6:"𝟲",7:"𝟳",8:"𝟴",9:"𝟵"
};
function toBold(value) { return String(value || "").split("").map(char => boldMap[char] || char).join(""); }

async function askBot(text, senderJid) {
  const question = String(text || "").trim();
  if (!question) return "কিছু লিখে পাঠাও, আমি উত্তর দেওয়ার চেষ্টা করব।";
  const url = API + "?text=" + encodeURIComponent(question) + "&senderID=" + encodeURIComponent(senderJid || "") + "&font=1";
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("API Error: " + response.status);
  const data = await response.json();
  return data?.reply || "দুঃখিত, এখন উত্তর দিতে পারছি না।";
}

const randomReplies = [
  "হ্যাঁ, বলো! কীভাবে সাহায্য করতে পারি? 😊",
  "আমি শুনছি—তোমার কথাটা বলো। 🤖",
  "বট হাজির! কী জানতে চাও?",
  "একটু বিস্তারিত বলো, তাহলে সাহায্য করতে পারব।",
  "জি, বলো! 😊",
  "তোমার প্রশ্নটা লিখে দাও, সাহায্য করার চেষ্টা করছি।"
];

export default {
  config: {
    name: "bot",
    aliases: ["mbot", "milonbot"],
    version: "11.0.0-wa",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: "USER",
    countDown: 0,
    description: "Bangla conversational bot",
    category: "fun",
    guide: "{pn} [text] অথবা মেসেজে bot/বট লিখুন"
  },

  onStart: async ({ args, reply, message, senderJid }) => {
    try {
      if (!args.length) return reply("「 " + (message.pushName || "User") + " 」\nবলুন আমি \"বট\" আপনাকে কিভাবে সাহায্য করতে পারি?\n\nআমার মেসেজে Reply করেও কথা বলতে পারবেন।");
      if (args[0].toLowerCase() === "teach") {
        const teachingText = args.slice(1).join(" ");
        const separator = teachingText.indexOf("-");
        if (separator < 0) return reply("⚠️ Format: bot teach প্রশ্ন - উত্তর");
        const question = teachingText.slice(0, separator).trim();
        const answer = teachingText.slice(separator + 1).trim();
        if (!question || !answer) return reply("⚠️ প্রশ্ন এবং উত্তর দুটোই লিখতে হবে।");
        const url = API + "?teach=" + encodeURIComponent(question) + "&reply=" + encodeURIComponent(answer) + "&senderID=" + encodeURIComponent(senderJid || "");
        const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!response.ok) throw new Error("Teach API Error: " + response.status);
        const data = await response.json();
        return reply("✅ Added: " + (data.message || "শেখানো সম্পন্ন হয়েছে"));
      }
      return reply(toBold(await askBot(args.join(" "), senderJid)));
    } catch (error) {
      console.error("[BOT COMMAND]", error);
      return reply("API Busy! পরে আবার চেষ্টা করো।");
    }
  },

  onReply: async ({ body, senderJid, reply }) => {
    try {
      if (!body?.trim()) return;
      return reply(toBold(await askBot(body, senderJid)));
    } catch (error) {
      console.error("[BOT REPLY]", error);
      return reply("API Busy! একটু পরে আবার চেষ্টা করো।");
    }
  },

  onChat: async ({ body, message, senderJid, reply }) => {
    try {
      if (!body || !message || message.key?.fromMe || body.startsWith(",")) return;
      const trigger = /(^|\s)(bot|বট)(?=$|\s|[!?.,])/i;
      if (!trigger.test(body)) return;
      const question = body.replace(trigger, " ").trim();
      if (!question) {
        const response = randomReplies[Math.floor(Math.random() * randomReplies.length)];
        return reply(toBold("「 " + (message.pushName || "User") + " 」\n\n" + response));
      }
      return reply(toBold(await askBot(question, senderJid)));
    } catch (error) {
      console.error("[BOT AUTO-REPLY]", error);
      return reply("API Busy! একটু পরে আবার চেষ্টা করো।");
    }
  }
};
