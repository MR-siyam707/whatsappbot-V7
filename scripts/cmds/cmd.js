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
  let code = String(value || "").replace(/^\\uFEFF/, "").trim();

  // Accept pasted JavaScript with or without Markdown code fences.
  code = code
    .replace(/^\`\`\`(?:javascript|js|mjs|node)?[ \\t]*\\r?\\n/i, "")
    .replace(/\\r?\\n\`\`\`[ \\t]*$/, "")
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

async function downloadCode(url) {
  let parsed;

  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only HTTPS command URLs are accepted.");
  }

  const trustedHosts = new Set([
    "raw.githubusercontent.com",
    "github.com",
    "pastebin.com"
  ]);

  if (!trustedHosts.has(parsed.hostname.toLowerCase())) {
    throw new Error(
      "Trusted raw GitHub URL দিন (raw.githubusercontent.com) অথবা সরাসরি JavaScript code দিন।"
    );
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

  const code = normalizeInstallCode(await response.text());

  if (!code.trim()) {
    throw new Error("Downloaded command code is empty.");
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
      "cmd install HTTPS_URL filename.js\n" +
      "cmd install filename.js CODE",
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
        if (!args[1]) {
          return reply(format("» ⚠️ URL অথবা ফাইলের নাম দিন।"));
        }

        let fileName;
        let code;

        if (/^https:\/\//i.test(args[1])) {
          if (!args[2]) {
            return reply(format("» ⚠️ ফাইলের নাম দিন।"));
          }

          fileName = safeFileName(args[2]);
          code = await downloadCode(args[1]);
        } else {
          fileName = safeFileName(args[1]);
          code = extractInlineInstallCode(body, args[1]);

          if (!code) {
            return reply(format(
              "» ⚠️ Code দিন।\n" +
              "» উদাহরণ: ,cmd install ill.js তারপর পরের লাইনে JavaScript code paste করুন।"
            ));
          }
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

          if (!messageId) {
            return reply(
              format("» ❌ Confirmation message ID পাওয়া যায়নি।")
            );
          }

          if (pendingInstalls.size >= MAX_PENDING_INSTALLS) {
            const oldestId = pendingInstalls.keys().next().value;
            pendingInstalls.delete(oldestId);
          }

          pendingInstalls.set(messageId, {
            fileName,
            code,
            jid,
            ownerJid: senderJid,
            ownerAltJid: senderAltJid,
            expiresAt: Date.now() + INSTALL_CONFIRMATION_TTL
          });

          return;
        }

        const installed = await installCode(fileName, code);

        return reply(
          format(`» ✅ ${installed} install ও load হয়েছে!\n» ♻️ Bot restart প্রয়োজন হয়নি।`)
        );
      }

      return reply(format(
        "» ⚠️ সঠিক ব্যবহার:\n" +
        "» cmd load filename.js\n" +
        "» cmd loadall\n" +
        "» cmd unload filename.js\n" +
        "» cmd unloadall\n" +
        "» cmd list / status\n" +
        "» cmd install HTTPS_URL filename.js\n" +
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
