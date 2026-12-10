import { AUTHOR } from "../../config.js";

// This command is intentionally kept as an ES module so the command loader
// can import it without CommonJS errors. The previous endpoint was an
// "undress" image-manipulation service, so that unsafe behavior is disabled.

export default {
  config: {
    name: "re",
    version: "1.0",
    role: 2,
    author: AUTHOR,
    shortDescription: "Image editing command unavailable",
    longDescription: "This command is currently disabled.",
    category: "AI",
    guide: "re"
  },

  onStart: async function ({ reply }) {
    return reply("⚠️ এই image-edit command বর্তমানে নিরাপদ কারণে নিষ্ক্রিয় রাখা হয়েছে।");
  }
};
