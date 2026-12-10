// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp command manager adapted from the Messenger cmd workflow.

import fs from "fs-extra";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";
import { execFileSync } from "child_process";

import { AUTHOR, CONFIG } from "../../config.js";
import {
  loadCommandFile,
  unloadCommandFile,
  unloadAllCommandFiles,
  getCommands,
  getLoadedCommandFiles
} from "../../core/commandHandler.js";
import { pendingInstalls } from "../../core/commandInstallState.js";

const MAX_CODE_BYTES = 512 * 1024;
const MAX_PENDING_INSTALLS = 30;
const INSTALL_CONFIRMATION_TTL = 5 * 60 * 1000;

function safeFileName(value) {
  let input = String(value || "").trim();

  if (!input.endsWith(".js")) input += ".js";

  if (
    path.basename(input) !== input ||
    !/^[a-zA-Z0-9_-]{1,70}\.js$/i.test(input)
  ) {
    throw new Error("Invalid command file name");
  }

  return input;
}

function formatError(error) {
  return `${error?.name || "Error"}: ${error?.message || String(error)}`;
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

async function downloadCode(url) {
  let parsed;

  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Please enter a valid url");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only HTTPS command URLs are accepted.");
  }

  if (
    parsed.hostname === "localhost" ||
    parsed.hostname.endsWith(".local") ||
    parsed.hostname === "127.0.0.1" ||
    parsed.hostname === "::1"
  ) {
    throw new Error("Local/private URLs are not accepted.");
  }

  if (parsed.hostname === "pastebin.com") {
    parsed.pathname = parsed.pathname.replace(
      /^\/(?!raw\/)/,
      "/raw/"
    );
  }

  if (parsed.hostname === "github.com") {
    const match = parsed.pathname.match(
      /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/
    );

    if (match) {
      parsed.hostname = "raw.githubusercontent.com";
      parsed.pathname = `/${match[1]}/${match[2]}/${match[3]}`;
    }
  }

  const response = await fetch(parsed.href, {
    signal: AbortSignal.timeout(20000),
    redirect: "error"
  });

  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status}`);
  }

  const code = await response.text();

  if (!code.trim()) {
    throw new Error("Unable to get command code");
  }

  if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
    throw new Error("Command file is larger than 512 KB.");
  }

  return code;
}

async function installCode(fileName, code) {
  const safeName = safeFileName(fileName);
  const fullPath = path.join(CONFIG.COMMAND_DIR, safeName);

  await fs.ensureDir(CONFIG.COMMAND_DIR);
  await validateSyntax(code);

  const existed = await fs.pathExists(fullPath);
  const stagingPath = path.join(
    CONFIG.COMMAND_DIR,
    `.cmd-stage-${randomUUID()}.mjs`
  );
  const backupDirectory = path.join(
    CONFIG.DATABASE_DIR,
    "file-installer",
    "backups"
  );

  await fs.ensureDir(backupDirectory);

  const backupPath = existed
    ? path.join(
        backupDirectory,
        `${Date.now()}-${randomUUID()}-${safeName}`
      )
    : null;

  try {
    await fs.writeFile(stagingPath, code, {
      encoding: "utf8",
      flag: "wx"
    });

    if (existed) {
      await fs.copy(fullPath, backupPath);
    }

    await fs.move(stagingPath, fullPath, { overwrite: true });

    try {
      await loadCommandFile(safeName);
    } catch (error) {
      if (existed && backupPath && await fs.pathExists(backupPath)) {
        await fs.copy(backupPath, fullPath, { overwrite: true });

        try {
          await loadCommandFile(safeName);
        } catch (restoreError) {
          throw new Error(
            `New command failed and previous file was restored, but reload also failed: ${restoreError.message}. Original error: ${error.message}`
          );
        }
      } else {
        await fs.remove(fullPath);
      }

      throw error;
    }

    return safeName;
  } finally {
    await fs.remove(stagingPath);
  }
}

function getUniqueLoadedCommands() {
  return [...new Set(getCommands().values())];
}

function makeStatusMessage() {
  const files = getLoadedCommandFiles();
  const commands = getUniqueLoadedCommands();
  const lines = [
    "📊 COMMAND MANAGER STATUS",
    `Loaded command files: ${files.length}`,
    `Active commands: ${commands.length}`,
    "Command directory: scripts/cmds/",
    "",
    "📂 LOADED FILES"
  ];

  if (!files.length) {
    lines.push("No command files are currently loaded.");
  } else {
    for (const file of files.slice(0, 50)) {
      lines.push(`✅ ${file.fileName} → ${file.name}`);
    }

    if (files.length > 50) {
      lines.push(`And ${files.length - 50} more file(s).`);
    }
  }

  return lines.join("\n");
}

function getInstallSource(body, args) {
  const first = String(args[1] || "");
  const second = String(args[2] || "");

  if (/^https:\/\//i.test(first)) {
    if (!second) {
      throw new Error("Please enter the file name to save the command (with .js extension)");
    }

    return { fileName: safeFileName(second), url: first };
  }

  if (/^https:\/\//i.test(second) && /\.js$/i.test(first)) {
    return { fileName: safeFileName(first), url: second };
  }

  const last = String(args[args.length - 1] || "");

  if (/\.js$/i.test(last) && args.length > 2) {
    const actionIndex = body.toLowerCase().indexOf("install");
    const fileIndex = body.lastIndexOf(last);

    if (actionIndex < 0 || fileIndex <= actionIndex + 7) {
      throw new Error("Unable to get command code");
    }

    return {
      fileName: safeFileName(last),
      code: body.slice(actionIndex + 7, fileIndex).trim()
    };
  }

  if (/\.js$/i.test(first)) {
    const fileIndex = body.indexOf(first);

    if (fileIndex < 0) {
      throw new Error("Unable to get command code");
    }

    return {
      fileName: safeFileName(first),
      code: body.slice(fileIndex + first.length).trim()
    };
  }

  throw new Error("Please enter the url or code and command file name you want to install");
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
    .map(value => String(value || "").split(":")[0].trim().toLowerCase())
    .filter(Boolean);
  const allowedReactors = [
    pending.ownerJid,
    pending.ownerAltJid
  ]
    .map(value => String(value || "").split(":")[0].trim().toLowerCase())
    .filter(Boolean);

  if (!reactors.some(reactor => allowedReactors.includes(reactor))) {
    return false;
  }

  pendingInstalls.delete(messageId);

  try {
    const fileName = await installCode(pending.fileName, pending.code);

    await sock.sendMessage(pending.jid, {
      text: `Installed command "${path.basename(fileName, ".js")}" successfully, the command file is saved at scripts/cmds/${fileName}`
    });
  } catch (error) {
    await sock.sendMessage(pending.jid, {
      text: `Failed to install command "${pending.fileName}" with error\n${formatError(error)}`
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
      "cmd load <command file name>\n" +
      "cmd loadAll | cmd load-all\n" +
      "cmd unload <command file name>\n" +
      "cmd unloadAll | cmd unload-all\n" +
      "cmd install <url> <command file name>\n" +
      "cmd install <command file name> <code>",
    cooldown: 5
  },

  onStart: async function ({
    args,
    body,
    jid,
    senderJid,
    senderAltJid,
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

      if (action === "load" && args.length === 2) {
        const fileName = safeFileName(args[1]);
        const command = await loadCommandFile(fileName);

        return reply(
          `Loaded command "${command.config.name}" successfully`
        );
      }

      if (
        ["loadall", "load-all"].includes(action) ||
        (action === "load" && args.length > 2)
      ) {
        const selectedFiles = ["loadall", "load-all"].includes(action)
          ? null
          : args.slice(1);
        const success = [];
        const failed = [];

        if (selectedFiles) {
          for (const requested of selectedFiles) {
            try {
              const fileName = safeFileName(requested);
              await loadCommandFile(fileName);
              success.push(fileName);
            } catch (error) {
              failed.push(`❗ ${requested} => ${formatError(error)}`);
            }
          }
        } else {
          await fs.ensureDir(CONFIG.COMMAND_DIR);
          const files = (await fs.readdir(CONFIG.COMMAND_DIR))
            .filter(file => file.endsWith(".js"))
            .filter(file => !file.match(/eg\\.js$/i))
            .filter(file =>
              process.env.NODE_ENV === "development" ||
              !file.match(/dev\\.js$/i)
            )
            .sort();

          for (const file of files) {
            try {
              await loadCommandFile(file);
              success.push(file);
            } catch (error) {
              failed.push(`❗ ${file} => ${formatError(error)}`);
            }
          }
        }

        let message = "";

        if (success.length) {
          message += `Loaded successfully (${success.length}) command`;
        }

        if (failed.length) {
          message += (message ? "\n" : "") +
            `Failed to load (${failed.length}) command\n` +
            failed.join("\n") +
            "\nOpen console to see error details";
        }

        return reply(message || "No command files found.");
      }

      if (action === "unload" && args[1]) {
        const name = await unloadCommandFile(args[1]);

        return reply(`Unloaded command "${name}" successfully`);
      }

      if (["unloadall", "unload-all"].includes(action)) {
        const count = unloadAllCommandFiles({
          preserveNames: ["cmd"]
        });

        return reply(
          `Unloaded all (${count}) commands successfully`
        );
      }

      if (action === "install") {
        const source = getInstallSource(body, args);
        const code = source.url
          ? await downloadCode(source.url)
          : source.code;

        if (!code?.trim()) {
          throw new Error("Unable to get command code");
        }

        await validateSyntax(code);

        const fullPath = path.join(CONFIG.COMMAND_DIR, source.fileName);

        if (await fs.pathExists(fullPath)) {
          const prompt = await reply(
            "The command file already exists, are you sure you want to overwrite the old command file?\nReact to this message to continue"
          );

          const messageId = prompt?.key?.id;

          if (!messageId) {
            return reply("Unable to create install confirmation message");
          }

          if (pendingInstalls.size >= MAX_PENDING_INSTALLS) {
            const oldestId = pendingInstalls.keys().next().value;
            pendingInstalls.delete(oldestId);
          }

          pendingInstalls.set(messageId, {
            fileName: source.fileName,
            code,
            jid,
            ownerJid: senderJid,
            ownerAltJid: senderAltJid,
            expiresAt: Date.now() + INSTALL_CONFIRMATION_TTL
          });

          return;
        }

        const installed = await installCode(source.fileName, code);

        return reply(
          `Installed command "${path.basename(installed, ".js")}" successfully, the command file is saved at scripts/cmds/${installed}`
        );
      }

      return reply(
        "Please enter the url or code and command file name you want to install\n" +
        "Usage:\n" +
        "cmd load <command file name>\n" +
        "cmd loadAll | cmd load-all\n" +
        "cmd unload <command file name>\n" +
        "cmd unloadAll | cmd unload-all\n" +
        "cmd install <url> <command file name>\n" +
        "cmd install <command file name> <code>"
      );
    } catch (error) {
      console.error("CMD MANAGER ERROR:", error);

      const actionName = action === "install" ? "install" : action;
      const fileName = String(args[1] || "command");

      if (actionName === "install") {
        return reply(
          `Failed to install command "${fileName}" with error\n${formatError(error)}`
        );
      }

      if (actionName === "load") {
        return reply(
          `Failed to load command "${fileName}" with error\n${formatError(error)}`
        );
      }

      if (actionName === "unload") {
        return reply(
          `Failed to unload command "${fileName}" with error\n${formatError(error)}`
        );
      }

      return reply(String(error.message || error));
    }
  }
};
