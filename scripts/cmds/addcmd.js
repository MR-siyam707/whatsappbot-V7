// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// Owner-only WhatsApp command installer with reaction-confirmed replacement.

import fs from "fs-extra";
import path from "path";
import { downloadContentFromMessage } from "@whiskeysockets/baileys";
import { AUTHOR, CONFIG, isOwner } from "../../config.js";
import {
  loadCommandFile,
  unloadCommandFile
} from "../../core/commandHandler.js";

const MAX_COMMAND_BYTES = 256 * 1024;
const REPLACEMENT_TTL = 60 * 1000;
const pendingReplacements = new Map();
const socketsWithReactionListener = new WeakSet();

function unwrapMessage(message) {
  let current = message;
  for (let i = 0; i < 8; i++) {
    const next =
      current?.ephemeralMessage?.message ||
      current?.viewOnceMessage?.message ||
      current?.viewOnceMessageV2?.message ||
      current?.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current || {};
}

function findDocument(message) {
  const root = unwrapMessage(message?.message);
  if (root.documentMessage) return root.documentMessage;

  const context =
    root.extendedTextMessage?.contextInfo ||
    root.imageMessage?.contextInfo ||
    root.videoMessage?.contextInfo;

  const quoted = unwrapMessage(context?.quotedMessage);
  return quoted.documentMessage || null;
}

async function downloadDocument(documentMessage) {
  const stream = await downloadContentFromMessage(documentMessage, "document");
  const chunks = [];
  let total = 0;

  for await (const chunk of stream) {
    total += chunk.length;
    if (total > MAX_COMMAND_BYTES) {
      throw new Error("কমান্ড ফাইল 256 KB-এর বেশি হতে পারবে না।");
    }
    chunks.push(chunk);
  }

  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new Error("ফাইলটি খালি অথবা ডাউনলোড করা যায়নি।");
  return buffer;
}

function safeFileName(value) {
  const name = path.basename(String(value || "").trim());
  if (!/^[A-Za-z0-9_-]+\.js$/i.test(name)) {
    throw new Error("শুধু ইংরেজি অক্ষর/সংখ্যার নামসহ .js ফাইল গ্রহণ করা হবে।");
  }
  return name;
}

function removePending(promptId) {
  const pending = pendingReplacements.get(promptId);
  if (!pending) return null;

  clearTimeout(pending.timer);
  pendingReplacements.delete(promptId);
  return pending;
}

async function replaceExistingCommand(pending) {
  const { sock, jid, fileName, destination, buffer } = pending;
  const previousBuffer = await fs.readFile(destination);

  try {
    await unloadCommandFile(fileName);
  } catch (error) {
    if (!String(error.message || error).includes("Command not loaded")) {
      throw error;
    }
  }

  try {
    await fs.writeFile(destination, buffer);
    await loadCommandFile(fileName, { strict: true });

    await sock.sendMessage(jid, {
      text:
        "✅ " + fileName + " সফলভাবে Replace ও Load হয়েছে!\n" +
        "পুরোনো কমান্ডের জায়গায় নতুন কমান্ড চালু হয়েছে।\n" +
        "⚡ Restart প্রয়োজন নেই।"
    });
  } catch (error) {
    await fs.writeFile(destination, previousBuffer);
    try {
      await loadCommandFile(fileName, { strict: true });
    } catch (restoreError) {
      console.error("[ADDCMD] Previous command restore failed:", restoreError);
    }
    throw error;
  }
}

function ensureReactionListener(sock) {
  if (socketsWithReactionListener.has(sock)) return;
  socketsWithReactionListener.add(sock);

  sock.ev.on("messages.reaction", async ({ key, reaction } = {}) => {
    const promptId = key?.id;
    if (!promptId) return;

    const pending = pendingReplacements.get(promptId);
    if (!pending) return;

    const actorKey = reaction?.key || {};
    const actorIds = [
      actorKey.participant,
      actorKey.participantAlt,
      actorKey.remoteJid,
      actorKey.remoteJidAlt
    ].filter(Boolean);

    if (!isOwner(...actorIds)) return;

    const emoji = String(reaction?.text || "");
    if (emoji !== "👍" && emoji !== "❌") return;

    removePending(promptId);

    if (emoji === "❌") {
      await sock.sendMessage(pending.jid, {
        text: "🛑 " + pending.fileName +
          " Replace বাতিল করা হয়েছে। পুরোনো ফাইল অপরিবর্তিত আছে।"
      });
      return;
    }

    try {
      await replaceExistingCommand(pending);
    } catch (error) {
      console.error("[ADDCMD] Replacement failed:", error);
      await sock.sendMessage(pending.jid, {
        text:
          "❌ " + pending.fileName + " Replace করা যায়নি।\n" +
          "কারণ: " + String(error.message || error).slice(0, 500) + "\n" +
          "পুরোনো ফাইল Restore করার চেষ্টা করা হয়েছে।"
      });
    }
  });
}

export default {
  config: {
    name: "addcmd",
    aliases: ["uploadcmd", "installcmd"],
    version: "1.1.0",
    author: AUTHOR,
    role: 0,
    ownerOnly: true,
    shortDescription: "Install or replace a command file from WhatsApp",
    longDescription: "Owner can upload a JavaScript command document and load it immediately without restarting the bot.",
    category: "SYSTEM",
    usage: "{pn} (send/reply to a .js document)"
  },

  onStart: async ({ sock, jid, message, args = [], reply }) => {
    try {
      const documentMessage = findDocument(message);
      if (!documentMessage) {
        return reply(
          "📎 একটি .js কমান্ড ফাইল Document হিসেবে পাঠাও এবং Caption-এ ,addcmd লিখো।\n" +
          "অথবা ফাইল পাঠানোর পর সেটির Reply দিয়ে ,addcmd লিখো।"
        );
      }

      const originalName = args[0] || documentMessage.fileName || "";
      const fileName = safeFileName(originalName);
      const commandDir = path.resolve(CONFIG.COMMAND_DIR);
      const destination = path.resolve(commandDir, fileName);

      if (!destination.startsWith(commandDir + path.sep)) {
        throw new Error("ফাইলের Path অনুমোদিত নয়।");
      }

      const buffer = await downloadDocument(documentMessage);
      await fs.ensureDir(commandDir);

      if (await fs.pathExists(destination)) {
        ensureReactionListener(sock);

        const prompt = await sock.sendMessage(
          jid,
          {
            text:
              "⚠️ " + fileName + " নামে একটি ফাইল আগে থেকেই আছে।\n\n" +
              "পুরোনো ফাইল Replace করতে এই মেসেজে 👍 রিঅ্যাক্ট করো।\n" +
              "বাতিল করতে ❌ রিঅ্যাক্ট করো।\n\n" +
              "শুধু Owner-এর রিঅ্যাকশন গ্রহণ করা হবে। 60 সেকেন্ডের মধ্যে " +
              "রিঅ্যাক্ট না করলে অনুরোধ বাতিল হবে।\n" +
              "পুরোনো ফাইল নিশ্চিতকরণের আগে পরিবর্তন করা হবে না।"
          },
          { quoted: message }
        );

        const promptId = prompt?.key?.id;
        if (!promptId) {
          throw new Error("নিশ্চিতকরণ মেসেজ পাঠানো যায়নি; পুরোনো ফাইল অপরিবর্তিত আছে।");
        }

        const timer = setTimeout(() => {
          pendingReplacements.delete(promptId);
        }, REPLACEMENT_TTL);

        pendingReplacements.set(promptId, {
          sock,
          jid,
          fileName,
          destination,
          buffer,
          timer
        });

        return;
      }

      await fs.writeFile(destination, buffer, { flag: "wx" });

      try {
        await loadCommandFile(fileName, { strict: true });
      } catch (error) {
        await fs.remove(destination);
        throw error;
      }

      return reply(
        "✅ Command সফলভাবে Install ও Load হয়েছে!\n" +
        "📄 File: " + fileName + "\n" +
        "⚡ Restart ছাড়াই এখনই ব্যবহার করতে পারবে।\n" +
        "👑 Author: " + AUTHOR
      );
    } catch (error) {
      console.error("[ADDCMD]", error);
      return reply(
        "❌ Command Install করা যায়নি।\n" +
        "কারণ: " + String(error.message || error).slice(0, 700) + "\n" +
        "পুরোনো কোনো ফাইল পরিবর্তন করা হয়নি।"
      );
    }
  }
};
