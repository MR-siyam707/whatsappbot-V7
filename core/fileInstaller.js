// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// Secure WhatsApp file installer with staged validation and reaction confirmation.

import fs from "fs-extra";
import path from "path";
import { randomUUID } from "crypto";
import { execFile } from "child_process";
import { promisify } from "util";
import { pathToFileURL } from "url";
import { downloadMediaMessage } from "@whiskeysockets/baileys";

import {
  AUTHOR,
  CONFIG,
  isBotAdmin,
  normalizeWhatsAppId
} from "../config.js";
import { loadCommandFile } from "./commandHandler.js";
import { loadEvents, attachEvents, getEvents } from "./eventHandler.js";
import { createLogger } from "../system/logger.js";

const logger = createLogger();
const execFileAsync = promisify(execFile);
const pendingReplacements = new Map();

const MAX_FILE_BYTES = 512 * 1024;
const CONFIRMATION_TTL = 5 * 60 * 1000;
const MAX_PENDING_REPLACEMENTS = 30;
const VALID_FILE_NAME = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}\.js$/;

function unwrapContent(message) {
  let current = message?.message || message;

  for (let i = 0; i < 8; i++) {
    const next =
      current?.ephemeralMessage?.message ||
      current?.viewOnceMessage?.message ||
      current?.viewOnceMessageV2?.message ||
      current?.documentWithCaptionMessage?.message;

    if (!next) break;
    current = next;
  }

  return current;
}

function getDocument(message) {
  const content = unwrapContent(message);
  return content?.documentMessage || null;
}

function normalizeTarget(value) {
  const folder = String(value || "cmd").toLowerCase();

  if (["cmd", "cmds", "command", "commands"].includes(folder)) {
    return { type: "command", directory: CONFIG.COMMAND_DIR };
  }

  if (["event", "events"].includes(folder)) {
    return { type: "event", directory: CONFIG.EVENT_DIR };
  }

  throw new Error("Folder must be 'cmd' or 'event'.");
}

function validateFileName(value) {
  const name = path.basename(String(value || "").trim());

  if (
    name !== String(value || "").trim() ||
    !VALID_FILE_NAME.test(name) ||
    name.includes("..") ||
    name.startsWith(".")
  ) {
    throw new Error("Invalid filename. Use a simple .js filename without folders.");
  }

  return name;
}

function getTargetPath(directory, fileName) {
  const root = path.resolve(directory);
  const target = path.resolve(root, fileName);

  if (path.dirname(target) !== root) {
    throw new Error("The target path is outside the permitted folder.");
  }

  return target;
}

function getSenderIdentity(message) {
  const isGroup = String(message?.key?.remoteJid || "").endsWith("@g.us");
  const sender = isGroup
    ? (message.key?.participant || message.participant || "")
    : (message.key?.remoteJidAlt || message.key?.remoteJid || "");

  return normalizeWhatsAppId(sender);
}

function formatError(error) {
  const message = String(error?.stderr || error?.message || error || "Unknown error");
  const lines = String(error?.stack || message).split("\n").slice(0, 12);
  return lines.join("\n").slice(0, 3500);
}

async function validateModule(tempPath, type) {
  try {
    await execFileAsync(process.execPath, ["--check", tempPath], {
      timeout: 12000,
      maxBuffer: 1024 * 1024
    });
  } catch (error) {
    throw new Error(
      "JavaScript syntax check failed:\n" +
      String(error.stderr || error.stdout || error.message).trim()
    );
  }

  let imported;

  try {
    imported = await import(
      `${pathToFileURL(tempPath).href}?fileinstall_check=${randomUUID()}`
    );
  } catch (error) {
    throw new Error("Module import failed:\n" + formatError(error));
  }

  const feature = imported?.default;

  if (!feature?.config || typeof feature.onStart !== "function") {
    throw new Error(
      type === "command"
        ? "Invalid command module: default export, config and onStart() are required."
        : "Invalid event module: default export, config and onStart() are required."
    );
  }

  if (feature.config.author !== AUTHOR) {
    throw new Error(`Author mismatch. config.author must be "${AUTHOR}".`);
  }

  if (type === "command" && !String(feature.config.name || "").trim()) {
    throw new Error("Command config.name is required.");
  }

  if (type === "event" && !feature.config.event) {
    throw new Error("Event config.event is required.");
  }

  return feature;
}

async function reloadInstalledFile(type, fileName, sock) {
  if (type === "command") {
    await loadCommandFile(fileName);
    return;
  }

  await loadEvents();

  const loaded = [...getEvents().values()].flat()
    .some(event => event.__file === fileName);

  if (!loaded) {
    throw new Error(
      `Event reload did not register "${fileName}". Check its config.event and onStart().`
    );
  }

  attachEvents(sock);
}

async function rollbackFile({ targetPath, backupPath, existed, type, fileName, sock }) {
  if (existed && backupPath && await fs.pathExists(backupPath)) {
    await fs.copy(backupPath, targetPath, { overwrite: true });
  } else {
    await fs.remove(targetPath);
  }

  try {
    if (existed) {
      await reloadInstalledFile(type, fileName, sock);
    } else if (type === "event") {
      await loadEvents();
      attachEvents(sock);
    }
  } catch (rollbackError) {
    logger.error("File installer rollback reload failed", rollbackError);
  }
}

async function commitStagedFile(operation, sock) {
  const {
    tempPath,
    targetPath,
    fileName,
    type,
    existed,
    jid
  } = operation;

  const backupDirectory = path.join(CONFIG.DATABASE_DIR, "file-installer", "backups");
  await fs.ensureDir(backupDirectory);

  const backupPath = existed
    ? path.join(
        backupDirectory,
        `${Date.now()}-${randomUUID()}-${fileName}`
      )
    : null;

  if (existed) {
    await fs.copy(targetPath, backupPath);
  }

  try {
    await fs.move(tempPath, targetPath, { overwrite: true });
    await reloadInstalledFile(type, fileName, sock);

    return {
      success: true,
      backupPath,
      targetPath,
      jid
    };
  } catch (error) {
    await rollbackFile({
      targetPath,
      backupPath,
      existed,
      type,
      fileName,
      sock
    });

    throw new Error(
      `Install/reload failed. ${existed ? "The previous file was restored." : "The new file was removed."}\n${formatError(error)}`
    );
  }
}

export async function installFileFromWhatsApp(context) {
  const { sock, event, args = [], reply } = context;

  // Expire abandoned confirmations and keep the pending queue bounded.
  for (const [id, pending] of pendingReplacements.entries()) {
    if (Date.now() - pending.createdAt > CONFIRMATION_TTL) {
      pendingReplacements.delete(id);
      await fs.remove(pending.tempPath).catch(() => {});
    }
  }
  const document = getDocument(event);

  if (!document) {
    return reply(
      "📎 একটি .js ফাইল Document হিসেবে পাঠাও এবং Caption দাও:\n" +
      "`,fileinstall filename.js cmd`\n\n" +
      "Event-এর জন্য শেষের অংশে `event` লিখবে।"
    );
  }

  const fileName = validateFileName(args[0] || document.fileName || "");
  const target = normalizeTarget(args[1] || "cmd");
  const targetPath = getTargetPath(target.directory, fileName);

  const mime = String(document.mimetype || "").toLowerCase();
  if (
    mime &&
    ![
      "application/javascript",
      "text/javascript",
      "application/x-javascript",
      "text/plain",
      "application/octet-stream"
    ].includes(mime)
  ) {
    throw new Error(`Unsupported document type: ${mime}. Send a JavaScript .js file.`);
  }

  let buffer;

  try {
    buffer = await downloadMediaMessage(
      event,
      "buffer",
      {},
      { reuploadRequest: sock.updateMediaMessage }
    );
  } catch (error) {
    throw new Error("WhatsApp document download failed: " + formatError(error));
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error("Downloaded file is empty or unavailable.");
  }

  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error(`File is too large. Maximum allowed size is ${MAX_FILE_BYTES} bytes.`);
  }

  await fs.ensureDir(target.directory);

  const stagingDirectory = path.join(
    CONFIG.DATABASE_DIR,
    "file-installer",
    "staging"
  );
  await fs.ensureDir(stagingDirectory);

  const tempPath = path.join(
    stagingDirectory,
    `${randomUUID()}-${fileName}`
  );
  const validationPath = path.join(
    target.directory,
    `.fileinstall-check-${randomUUID()}.mjs`
  );

  try {
    await fs.writeFile(validationPath, buffer, { flag: "wx" });
    await validateModule(validationPath, target.type);
    await fs.move(validationPath, tempPath);
  } catch (error) {
    await fs.remove(validationPath);
    await fs.remove(tempPath);
    throw error;
  }

  const existed = await fs.pathExists(targetPath);

  const operation = {
    tempPath,
    targetPath,
    fileName,
    type: target.type,
    existed,
    jid: context.jid,
    sender: normalizeWhatsAppId(context.senderAltJid || context.senderJid || context.senderUid),
    createdAt: Date.now()
  };

  if (existed) {
    const prompt = await reply(
      `⚠️ পুরোনো ফাইল পাওয়া গেছে: ${target.type}/${fileName}\n\n` +
      "নতুন ফাইলটি Syntax ও Module Check পাস করেছে।\n" +
      "পুরোনো ফাইলটি Backup রেখে Replace করতে এই মেসেজে যেকোনো একটি Reaction দাও।\n" +
      "⏳ নিশ্চিতকরণের সময় ৫ মিনিট।"
    );

    const promptId = prompt?.key?.id;

    if (!promptId) {
      await fs.remove(tempPath);
      throw new Error("Could not create a reaction confirmation message.");
    }

    if (pendingReplacements.size >= MAX_PENDING_REPLACEMENTS) {
      pendingReplacements.delete(pendingReplacements.keys().next().value);
    }

    pendingReplacements.set(promptId, operation);

    return;
  }

  try {
    const result = await commitStagedFile(operation, sock);
    return reply(
      `✅ ${target.type} ফাইল ইনস্টল হয়েছে: ${fileName}\n` +
      "♻️ Bot restart ছাড়াই module reload হয়েছে।"
    );
  } catch (error) {
    await fs.remove(tempPath);
    throw error;
  }
}

export async function handleFileInstallReaction({ sock, key, reaction }) {
  // Baileys messages.reaction payload:
  // key = the message that received the reaction,
  // reaction.key = the sender's reaction-message key.
  const promptId = key?.id;
  const emoji = String(reaction?.text || "").trim();

  if (!promptId || !emoji) return false;

  const operation = pendingReplacements.get(promptId);
  if (!operation) return false;

  const chat = key?.remoteJid || "";
  const reactionSenderKey = reaction?.key || {};
  const sender = normalizeWhatsAppId(
    reactionSenderKey.participant ||
    reactionSenderKey.remoteJidAlt ||
    reactionSenderKey.remoteJid ||
    ""
  );

  if (chat !== operation.jid || sender !== operation.sender) {
    return false;
  }

  if (!isBotAdmin(sender)) {
    return false;
  }

  pendingReplacements.delete(promptId);

  if (Date.now() - operation.createdAt > CONFIRMATION_TTL) {
    await fs.remove(operation.tempPath);
    await sock.sendMessage(chat, {
      text: "⌛ Replace confirmation expired. File was not changed."
    });
    return true;
  }

  try {
    await sock.sendMessage(chat, {
      text: "🔄 Reaction confirmed. Validating and replacing the file..."
    });

    const result = await commitStagedFile(operation, sock);

    await sock.sendMessage(chat, {
      text:
        `✅ File replaced successfully: ${operation.fileName}\n` +
        "♻️ Module reloaded without restarting WhatsApp bot.\n" +
        (result.backupPath ? "🗂️ Previous version saved in database/file-installer/backups." : "")
    });
  } catch (error) {
    await fs.remove(operation.tempPath);
    await sock.sendMessage(chat, {
      text: "❌ File replacement failed.\n" + formatError(error)
    });
  }

  return true;
}

export default {
  installFileFromWhatsApp,
  handleFileInstallReaction
};
