// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp command manager adapted from the Messenger cmd workflow.

import fs from "fs-extra";
import os from "os";
import path from "path";
import { randomUUID } from "crypto";
import { execFileSync } from "child_process";
import { downloadMediaMessage } from "@whiskeysockets/baileys";

import { AUTHOR, CONFIG } from "../../config.js";
import {
  loadCommandFile,
  unloadCommandFile,
  loadAllCommandFiles,
  unloadAllCommandFiles,
  getCommands,
  getLoadedCommandFiles
} from "../../core/commandHandler.js";
import { pendingInstalls } from "../../core/commandInstallState.js";

const MAX_CODE_BYTES = 512 * 1024;
const MAX_PENDING_INSTALLS = 30;
const INSTALL_CONFIRMATION_TTL = 5 * 60 * 1000;

function format(text) {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
${text}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

function safeFileName(value) {
  const input = String(value || "").trim();
  const name = path.basename(input);

  if (
    name !== input ||
    !/^[a-zA-Z0-9_-]{1,70}\.js$/i.test(name)
  ) {
    throw new Error("Invalid file name. Use a simple .js file name.");
  }

  return name;
}

function normalizeInstallCode(value) {
  let code = String(value || "").replace(/^\uFEFF/, "").trim();

  // Accept pasted JavaScript with or without Markdown code fences.
  code = code
    .replace(/^\x60{3}(?:javascript|js|mjs|node)?[ \t]*\r?\n/i, "")
    .replace(/\r?\n\x60{3}[ \t]*$/, "")
    .trim();

  return code;
}

function extractInlineInstallCode(body, fileName) {
  const message = String(body || "");
  const filePosition = message.indexOf(fileName);

  if (filePosition === -1) {
    throw new Error("ফাইলের নামের পরে JavaScript code পাওয়া যায়নি।");
  }

  return normalizeInstallCode(
    message.slice(filePosition + fileName.length)
  );
}

function getDocumentMessage(event) {
  let current = event?.message || event;
  for (let i = 0; i < 8; i++) {
    const next = current?.ephemeralMessage?.message ||
      current?.viewOnceMessage?.message ||
      current?.viewOnceMessageV2?.message ||
      current?.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current?.documentMessage || null;
}

function normalizeJid(value = "") {
  return String(value).split(":")[0].trim().toLowerCase();
}

async function validateSyntax(code) {
  if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
    throw new Error("Command file is larger than 512 KB.");
  }

  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "wa-command-check-")
  );
  const tempFile = path.join(tempDir, "check.mjs");

  try {
    await fs.writeFile(tempFile, code, "utf8");
    execFileSync(process.execPath, ["--check", tempFile], {
      stdio: "pipe",
      timeout: 12000
    });
  } catch (error) {
    const detail =
      error.stderr?.toString() ||
      error.stdout?.toString() ||
      error.message;

    throw new Error("JavaScript syntax check failed:\n" + detail);
  } finally {
    await fs.remove(tempDir);
  }
}

async function installCode(fileName, code) {
  const safeName = safeFileName(fileName);
  const fullPath = path.join(CONFIG.COMMAND_DIR, safeName);
  const liveRoot = path.join(CONFIG.SESSION_DIR, "live-commands");
  const activeDir = path.join(liveRoot, "active");
  const activePath = path.join(activeDir, safeName);
  const backupDirectory = path.join(liveRoot, "backups");

  await fs.ensureDir(CONFIG.COMMAND_DIR);
  await fs.ensureDir(activeDir);
  await fs.ensureDir(backupDirectory);
  await validateSyntax(code);

  const existed = await fs.pathExists(fullPath);
  const activeExisted = await fs.pathExists(activePath);
  const stagingPath = path.join(
    CONFIG.COMMAND_DIR,
    `.cmd-stage-${randomUUID()}.mjs`
  );
  const activeStagingPath = path.join(
    activeDir,
    `.cmd-stage-${randomUUID()}.mjs`
  );

  const backupPath = existed
    ? path.join(backupDirectory, `${Date.now()}-${randomUUID()}-${safeName}`)
    : null;
  const activeBackupPath = activeExisted
    ? path.join(backupDirectory, `${Date.now()}-${randomUUID()}-active-${safeName}`)
    : null;

  let targetCommitted = false;
  let activeCommitted = false;

  try {
    await fs.writeFile(stagingPath, code, {
      encoding: "utf8",
      flag: "wx"
    });
    await fs.writeFile(activeStagingPath, code, {
      encoding: "utf8",
      flag: "wx"
    });

    if (existed) await fs.copy(fullPath, backupPath);
    if (activeExisted) await fs.copy(activePath, activeBackupPath);

    await fs.move(stagingPath, fullPath, { overwrite: true });
    targetCommitted = true;

    await fs.move(activeStagingPath, activePath, { overwrite: true });
    activeCommitted = true;

    try {
      await loadCommandFile(safeName);
    } catch (error) {
      throw new Error(`Command load/format validation failed: ${error.message}`);
    }

    return safeName;
  } catch (error) {
    if (targetCommitted) {
      if (existed && backupPath && await fs.pathExists(backupPath)) {
        await fs.copy(backupPath, fullPath, { overwrite: true });
      } else {
        await fs.remove(fullPath);
      }
    }

    if (activeCommitted) {
      if (activeExisted && activeBackupPath && await fs.pathExists(activeBackupPath)) {
        await fs.copy(activeBackupPath, activePath, { overwrite: true });
      } else {
        await fs.remove(activePath);
      }
    }

    if (targetCommitted && existed) {
      try {
        await loadCommandFile(safeName);
      } catch (restoreError) {
        throw new Error(
          `New command failed and previous file was restored, but reload also failed: ${restoreError.message}. Original error: ${error.message}`
        );
      }
    }

    throw error;
  } finally {
    await fs.remove(stagingPath);
    await fs.remove(activeStagingPath);
  }
}
function getUniqueLoadedCommands() {
  return [...new Set(getCommands().values())];
}

function makeStatusMessage() {
  const files = getLoadedCommandFiles();
  const commands = getUniqueLoadedCommands();

  const lines = [
    "» 📊 COMMAND MANAGER STATUS",
    "» Manager version: 1.20",
    `» Loaded command files: ${files.length}`,
    `» Active commands: ${commands.length}`,
    `» Command directory: scripts/cmds/`,
    "",
    "» 📂 LOADED FILES"
  ];

  if (!files.length) {
    lines.push("» কোনো command file load নেই।");
  } else {
    for (const file of files.slice(0, 50)) {
      lines.push(`» ✅ ${file.fileName} → ${file.name}`);
    }

    if (files.length > 50) {
      lines.push(`» আরও ${files.length - 50}টি file আছে।`);
    }
  }

  return format(lines.join("\n"));
}

export async function confirmPendingInstall(
  messageId,
  reactorJid,
  emoji,
  sock
) {
  const pending = pendingInstalls.get(messageId);

  if (!pending || !emoji) return false;

  if (Date.now() > pending.expiresAt) {
    pendingInstalls.delete(messageId);
    return false;
  }

  const reactors = (Array.isArray(reactorJid) ? reactorJid : [reactorJid])
    .map(normalizeJid)
    .filter(Boolean);
  const allowedReactors = [
    normalizeJid(pending.ownerJid),
    normalizeJid(pending.ownerAltJid)
  ].filter(Boolean);

  if (!reactors.some(reactor => allowedReactors.includes(reactor))) {
    return false;
  }

  pendingInstalls.delete(messageId);

  try {
    const fileName = await installCode(
      pending.fileName,
      pending.code
    );

    // Remove the replacement-confirmation prompt after the new command installs.
    try {
      await sock.sendMessage(pending.jid, {
        delete: {
          remoteJid: pending.jid,
          fromMe: true,
          id: messageId
        }
      });
    } catch (deleteError) {
      console.warn("CMD MANAGER: Could not delete confirmation prompt:", deleteError);
    }

    await sock.sendMessage(pending.jid, {
      text: format(`» ✅ ${fileName} সফলভাবে install ও load হয়েছে!\n» ♻️ Restart প্রয়োজন হয়নি।`)
    });
  } catch (error) {
    await sock.sendMessage(pending.jid, {
      text: format(`» ❌ Install failed!\n» ${String(error.message || error).slice(0, 2500)}`)
    });
  }

  return true;
}

export default {
  config: {
    name: "cmd",
    aliases: ["command"],
    version: "1.20",
    author: AUTHOR,
    role: 2,
    description: "Manage command files",
    category: "admin",
    guide:
      "cmd load filename.js\n" +
      "cmd loadall\n" +
      "cmd unload filename.js\n" +
      "cmd unloadall\n" +
      "cmd list / status\n" +
      "cmd install filename.js (attach .js Document)\n" +
      "cmd install filename.js CODE",
    cooldown: 5
  },

  onStart: async function ({
    args,
    body,
    jid,
    senderJid,
    senderAltJid,
    event,
    sock,
    reply
  }) {
    const action = String(args[0] || "").toLowerCase();

    try {
      for (const [id, pending] of pendingInstalls.entries()) {
        if (!pending || Date.now() > pending.expiresAt) {
          pendingInstalls.delete(id);
        }
      }

      if (["list", "status", "info"].includes(action)) {
        return reply(makeStatusMessage());
      }

      if (action === "load") {
        if (!args[1]) {
          return reply(format("» ⚠️ ফাইলের নাম দিন।"));
        }

        const command = await loadCommandFile(args[1]);

        return reply(
          format(`» ✅ ${command.config.name} load হয়েছে।`)
        );
      }

      if (["loadall", "load-all"].includes(action)) {
        const result = await loadAllCommandFiles();

        return reply(format(
          `» ✅ Loaded: ${result.success.length}\n` +
          `» ❌ Failed: ${result.failed.length}\n` +
          (result.failed.length
            ? result.failed.slice(0, 25).join("\n")
            : "» সব command load হয়েছে।")
        ));
      }

      if (action === "unload") {
        if (!args[1]) {
          return reply(format("» ⚠️ ফাইলের নাম বা command name দিন।"));
        }

        const name = await unloadCommandFile(args[1]);

        return reply(format(`» ✅ ${name} unload হয়েছে।`));
      }

      if (["unloadall", "unload-all"].includes(action)) {
        const count = unloadAllCommandFiles({
          preserveNames: ["cmd"]
        });

        return reply(
          format(`» ✅ ${count}টি command unload হয়েছে।\n» cmd manager চালু রাখা হয়েছে।`)
        );
      }

      if (action === "install") {
        let fileName = args[1];
        let code = "";

        const document = getDocumentMessage(event);
        if (document) {
          fileName = fileName || document.fileName;
          fileName = safeFileName(fileName);
          const mime = String(document.mimetype || "").toLowerCase();
          if (mime && !["application/javascript", "text/javascript", "application/x-javascript", "text/plain", "application/octet-stream"].includes(mime)) {
            throw new Error("শুধু JavaScript .js Document পাঠাও।");
          }
          const buffer = await downloadMediaMessage(event, "buffer", {}, {
            reuploadRequest: sock?.updateMediaMessage
          });
          if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Document download করা যায়নি অথবা ফাইল খালি।");
          if (buffer.length > MAX_CODE_BYTES) throw new Error("Command file 512 KB-এর বেশি।");
          code = buffer.toString("utf8").replace(/^\uFEFF/, "");
        } else {
          if (!fileName) return reply(format("» ⚠️ .js ফাইলের নাম দিন।"));
          fileName = safeFileName(fileName);
          code = extractInlineInstallCode(body, args[1]);
        }

        if (!code.trim()) {
          return reply(format(
            "» ⚠️ JavaScript code পাওয়া যায়নি।\n" +
            "» .js ফাইল Document হিসেবে পাঠিয়ে Caption দাও: ,cmd install filename.js\n" +
            "» অথবা ,cmd install filename.js এর পরে code paste করো।"
          ));
        }

        await validateSyntax(code);
        const fullPath = path.join(CONFIG.COMMAND_DIR, fileName);

        if (await fs.pathExists(fullPath)) {
          const prompt = await reply(format(
            `» ⚠️ ${fileName} আগে থেকেই আছে!\n` +
            "» নতুন code-এর syntax check সফল হয়েছে।\n" +
            "» পুরোনো ফাইল backup রেখে replace করতে যেকোনো reaction দিন।\n" +
            "» শুধু install request পাঠানো admin-এর reaction গ্রহণ হবে।\n" +
            "» ⏳ ৫ মিনিটের মধ্যে reaction দিন।"
          ));

          const messageId = prompt?.key?.id;
          if (!messageId) return reply(format("» ❌ Confirmation message ID পাওয়া যায়নি।"));

          if (pendingInstalls.size >= MAX_PENDING_INSTALLS) {
            const oldestId = pendingInstalls.keys().next().value;
            pendingInstalls.delete(oldestId);
          }

          pendingInstalls.set(messageId, {
            fileName, code, jid,
            ownerJid: senderJid,
            ownerAltJid: senderAltJid,
            expiresAt: Date.now() + INSTALL_CONFIRMATION_TTL
          });
          return;
        }

        const installed = await installCode(fileName, code);
        return reply(format(`» ✅ ${installed} install ও load হয়েছে!\n» ♻️ Bot restart প্রয়োজন হয়নি।`));
      }

      return reply(format(
        "» ⚠️ সঠিক ব্যবহার:\n" +
        "» cmd load filename.js\n" +
        "» cmd loadall\n" +
        "» cmd unload filename.js\n" +
        "» cmd unloadall\n" +
        "» cmd list / status\n" +
        "» cmd install filename.js (JavaScript Document attach)\n" +
        "» cmd install filename.js CODE"
      ));
    } catch (error) {
      console.error("CMD MANAGER ERROR:", error);

      return reply(format(
        `» ❌ সমস্যা হয়েছে!\n» ${String(error.message || error).slice(0, 3000)}`
      ));
    }
  }
};
