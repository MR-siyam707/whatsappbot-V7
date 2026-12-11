// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
import fs from "fs-extra";
import path from "path";
import os from "os";
import { execFileSync } from "child_process";
import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { AUTHOR, CONFIG } from "../../config.js";
import { getLoadedCommandFiles, loadCommandFile } from "../../core/commandHandler.js";

const ROOT = path.join(CONFIG.SESSION_DIR, "live-commands");
const PENDING = path.join(ROOT, "pending");
const ACTIVE = path.join(ROOT, "active");
const LIMIT = 30;
const MAX = 512 * 1024;

function safeName(value) {
  const input = String(value || "").trim();
  const name = path.basename(input);
  if (name !== input || !/^[a-z0-9_-]{1,64}\.js$/i.test(name)) throw new Error("শুধু সাধারণ .js ফাইলের নাম গ্রহণ করা হবে।");
  return name;
}
async function dirs() {
  await Promise.all([fs.ensureDir(PENDING), fs.ensureDir(ACTIVE), fs.ensureDir(CONFIG.COMMAND_DIR)]);
}
function unwrap(content) {
  let current = content;
  for (let i = 0; i < 8 && current; i++) {
    const next = (current.ephemeralMessage && current.ephemeralMessage.message) ||
      (current.viewOnceMessage && current.viewOnceMessage.message) ||
      (current.viewOnceMessageV2 && current.viewOnceMessageV2.message) ||
      (current.documentWithCaptionMessage && current.documentWithCaptionMessage.message);
    if (!next) break;
    current = next;
  }
  return current;
}
async function upload(message, fallback) {
  const content = unwrap((message && message.message) || {});
  const doc = content && content.documentMessage;
  if (!doc) return null;
  const name = safeName(fallback || doc.fileName || "");
  const buffer = await downloadMediaMessage(message, "buffer", {});
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAX) throw new Error("ফাইল খালি অথবা 512 KB-এর বেশি।");
  return { name, code: buffer.toString("utf8").replace(/^\uFEFF/, "") };
}
async function check(name, code) {
  if (!code || !code.trim() || Buffer.byteLength(code, "utf8") > MAX) throw new Error("ফাইল খালি অথবা 512 KB-এর বেশি।");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wa-livecmd-"));
  const file = path.join(dir, name);
  try {
    await fs.writeFile(file, code, "utf8");
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe", timeout: 12000 });
    if (!/export\s+default/.test(code) || !/config\s*:/.test(code) || !/onStart\s*:/.test(code) || !code.includes(AUTHOR)) {
      throw new Error("WhatsApp format / config.author / onStart validation failed.");
    }
  } catch (error) {
    throw new Error("Check failed: " + ((error.stderr && error.stderr.toString()) || (error.stdout && error.stdout.toString()) || error.message));
  } finally { await fs.remove(dir); }
}
async function stage(name, code) {
  await dirs();
  const file = safeName(name);
  await check(file, code);
  await fs.writeFile(path.join(PENDING, file), code, "utf8");
  return file;
}
async function add(name) {
  await dirs();
  const file = safeName(name);
  const pending = path.join(PENDING, file);
  const active = path.join(ACTIVE, file);
  const target = path.join(CONFIG.COMMAND_DIR, file);
  if (!(await fs.pathExists(pending))) throw new Error(file + " Pending তালিকায় নেই।");
  if (await fs.pathExists(active) || await fs.pathExists(target)) throw new Error(file + " নামে ফাইল আগে থেকেই আছে; পুরোনো command overwrite হবে না।");
  const code = await fs.readFile(pending, "utf8");
  await check(file, code);
  await fs.writeFile(active, code, { flag: "wx" });
  try {
    await fs.writeFile(target, code, { flag: "wx" });
    await loadCommandFile(file);
    await fs.remove(pending);
    return file;
  } catch (error) {
    await fs.remove(active);
    await fs.remove(target);
    throw error;
  }
}
function paginate(items, page) {
  const total = Math.max(1, Math.ceil(items.length / LIMIT));
  const current = Math.min(Math.max(0, page), total - 1);
  return { current, total, lines: items.slice(current * LIMIT, (current + 1) * LIMIT).map((v, i) => (current * LIMIT + i + 1) + ". " + v) };
}
export default {
  config: { name: "livecmd", aliases: ["lcmd"], version: "1.0", author: AUTHOR, role: 2, description: "Persistent live command manager", category: "admin", guide: "livecmd stage | check file.js | add file.js | bulkadd a.js b.js | pending | list [page]", cooldown: 3 },
  onStart: async function (ctx) {
    const args = ctx.args || [];
    const action = String(args[0] || "help").toLowerCase();
    try {
      await dirs();
      if (action === "help" || action === "menu") return ctx.reply("LIVE COMMAND MANAGER\n,livecmd stage (JS file attach)\n,livecmd check file.js\n,livecmd add file.js\n,livecmd bulkadd a.js b.js\n,livecmd pending\n,livecmd list [page]\nপ্রতি পৃষ্ঠায় ৩০টি Active command।");
      if (action === "stage" || action === "upload") {
        const up = await upload(ctx.message, args[1]);
        let name, code;
        if (up) { name = up.name; code = up.code; }
        else {
          const body = String(ctx.body || "");
          if (!args[1]) throw new Error("JS ফাইল attach করো অথবা filename দাও।");
          name = safeName(args[1]);
          const pos = body.indexOf(args[1]);
          code = pos >= 0 ? body.slice(pos + args[1].length).trim() : "";
          code = code.replace(/^\x60{3}(?:js|javascript)?\s*/i, "").replace(/\s*\x60{3}$/, "").trim();
        }
        const saved = await stage(name, code);
        return ctx.reply("✅ " + saved + " Pending-এ রাখা হয়েছে।\nপরের ধাপ: ,livecmd check " + saved);
      }
      if (action === "check" || action === "test") {
        const name = safeName(args[1]);
        await check(name, await fs.readFile(path.join(PENDING, name), "utf8"));
        return ctx.reply("✅ CHECK PASSED\n" + name + "\n,livecmd add " + name);
      }
      if (action === "add") return ctx.reply("✅ " + await add(args[1]) + " যোগ ও Hot Reload হয়েছে। Restart প্রয়োজন হয়নি।");
      if (action === "bulkadd") {
        const names = Array.from(new Set(args.slice(1).map(safeName))).slice(0, 30);
        if (!names.length) throw new Error("Pending filename দাও।");
        for (const name of names) await check(name, await fs.readFile(path.join(PENDING, name), "utf8"));
        const ok = [], bad = [];
        for (const name of names) { try { ok.push(await add(name)); } catch (e) { bad.push(name + ": " + e.message); } }
        return ctx.reply("BULK ADD\nAdded: " + ok.length + "\n" + ok.join("\n") + (bad.length ? "\nFailed:\n" + bad.join("\n") : ""));
      }
      if (action === "pending") {
        const files = (await fs.readdir(PENDING)).filter(x => x.endsWith(".js")).sort();
        const p = paginate(files, Number(args[1] || 0));
        return ctx.reply("PENDING FILES (" + files.length + ")\n" + (p.lines.join("\n") || "কোনো Pending ফাইল নেই।") + "\nPage " + (p.current + 1) + "/" + p.total);
      }
      if (action === "list") {
        const files = getLoadedCommandFiles().map(x => x.fileName + " → " + x.name).sort();
        const p = paginate(files, Number(args[1] || 0));
        return ctx.reply("ACTIVE COMMANDS (" + files.length + ")\n" + (p.lines.join("\n") || "কোনো command load নেই।") + "\nPage " + (p.current + 1) + "/" + p.total + "\nNext: ,livecmd list " + (p.current + 1));
      }
      throw new Error("ব্যবহার: stage / check / add / bulkadd / pending / list");
    } catch (error) { return ctx.reply("❌ LIVE CMD ERROR\n" + String(error.message || error).slice(0, 2000)); }
  }
};
