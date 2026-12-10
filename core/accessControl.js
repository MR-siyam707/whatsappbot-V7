// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";
import path from "path";
import { CONFIG, isOwner, isBotAdmin, normalizeWhatsAppId } from "../config.js";

const PERSISTENT_DATA_DIR = path.join(CONFIG.SESSION_DIR, "bot-data");
const WHITELIST_FILE = path.join(PERSISTENT_DATA_DIR, "whitelist.json");
const LEGACY_WHITELIST_FILE = CONFIG.DATABASE.WHITELIST_FILE;
const OPERATORS_FILE = path.join(PERSISTENT_DATA_DIR, "operators.json");

function normalizeIds(values = []) {
  return [...new Set((Array.isArray(values) ? values : [])
    .map(value => normalizeWhatsAppId(value))
    .filter(Boolean))];
}

function sameIdentity(first, second) {
  const a = normalizeWhatsAppId(first);
  const b = normalizeWhatsAppId(second);
  return Boolean(a && b && a === b);
}

function matches(list, identities) {
  return list.some(id => identities.some(identity => sameIdentity(id, identity)));
}

export async function readWhitelist() {
  try {
    let sourceFile = WHITELIST_FILE;

    if (!(await fs.pathExists(sourceFile))) {
      if (await fs.pathExists(LEGACY_WHITELIST_FILE)) {
        sourceFile = LEGACY_WHITELIST_FILE;
      } else {
        return {
          enabled: false,
          ids: normalizeIds(CONFIG.WHITELIST_IDS)
        };
      }
    }

    const data = await fs.readJson(sourceFile);
    const result = {
      enabled: Boolean(data?.enabled),
      ids: normalizeIds(Array.isArray(data?.ids) ? data.ids : CONFIG.WHITELIST_IDS)
    };

    // Move any existing database whitelist into the mounted session volume.
    if (sourceFile === LEGACY_WHITELIST_FILE) {
      await writeWhitelist(result);
    }

    return result;
  } catch {
    // Fail closed if a saved whitelist file exists but cannot be read.
    return {
      enabled: true,
      ids: []
    };
  }
}

export async function writeWhitelist(data) {
  await fs.ensureDir(path.dirname(WHITELIST_FILE));
  const temp = WHITELIST_FILE + ".tmp";
  await fs.writeJson(temp, {
    enabled: Boolean(data.enabled),
    ids: normalizeIds(data.ids)
  }, { spaces: 2 });
  await fs.move(temp, WHITELIST_FILE, { overwrite: true });
}

export async function readOperatorEntries() {
  try {
    const data = await fs.readJson(OPERATORS_FILE);
    const source = Array.isArray(data)
      ? data.map(id => ({ id, aliases: [id] }))
      : Array.isArray(data?.entries)
        ? data.entries
        : [];

    return source.map(entry => {
      const aliases = normalizeIds([
        entry?.id,
        ...(Array.isArray(entry?.aliases) ? entry.aliases : [])
      ]);
      return {
        id: normalizeWhatsAppId(entry?.id) || aliases[0] || "",
        aliases,
        name: String(entry?.name || "").trim()
      };
    }).filter(entry => entry.id && entry.aliases.length);
  } catch {
    return [];
  }
}

export async function readOperators() {
  const entries = await readOperatorEntries();
  return normalizeIds(entries.flatMap(entry => entry.aliases));
}

export async function writeOperatorEntries(entries) {
  await fs.ensureDir(path.dirname(OPERATORS_FILE));
  const normalized = (Array.isArray(entries) ? entries : [])
    .map(entry => {
      const aliases = normalizeIds([
        entry?.id,
        ...(Array.isArray(entry?.aliases) ? entry.aliases : [])
      ]);
      return {
        id: normalizeWhatsAppId(entry?.id) || aliases[0] || "",
        aliases,
        name: String(entry?.name || "").trim()
      };
    })
    .filter(entry => entry.id && entry.aliases.length);

  const temp = OPERATORS_FILE + ".tmp";
  await fs.writeJson(temp, { entries: normalized }, { spaces: 2 });
  await fs.move(temp, OPERATORS_FILE, { overwrite: true });
}

export async function writeOperators(ids) {
  const normalized = normalizeIds(ids);
  await writeOperatorEntries(normalized.map(id => ({ id, aliases: [id] })));
}

export async function resolveWhatsAppIdentities(sock, jid, isGroup, target) {
  const identities = normalizeIds([target]);
  const normalizedTarget = normalizeWhatsAppId(target);

  if (!normalizedTarget) return [];

  // Resolve WhatsApp LID to its phone JID when Baileys has the mapping.
  try {
    const lid = normalizedTarget.includes("@lid") ? normalizedTarget : null;
    if (lid && typeof sock?.signalRepository?.lidMapping?.getPNForLID === "function") {
      const phoneJid = await sock.signalRepository.lidMapping.getPNForLID(lid);
      identities.push(...normalizeIds([phoneJid]));
    }
  } catch {}

  // In groups, metadata may expose the phone JID and LID together.
  if (isGroup && sock && jid) {
    try {
      const metadata = await sock.groupMetadata(jid);
      const participant = (metadata?.participants || []).find(item => {
        const participantIds = normalizeIds([
          item.id,
          item.lid,
          item.phoneNumber
        ]);
        return participantIds.includes(normalizedTarget) ||
          participantIds.some(id => identities.includes(id));
      });

      if (participant) {
        identities.push(...normalizeIds([
          participant.id,
          participant.lid,
          participant.phoneNumber
        ]));
      }
    } catch {}
  }

  return normalizeIds(identities);
}

export async function isOperator(...identities) {
  const candidates = identities.flat().filter(Boolean);
  if (!candidates.length) return false;
  const operators = await readOperators();
  return matches(operators, candidates);
}

export async function isAccessAllowed(...identities) {
  const candidates = identities.flat().filter(Boolean);
  if (!candidates.length) return false;

  const whitelist = await readWhitelist();
  if (!whitelist.enabled) return true;

  if (isOwner(...candidates) || isBotAdmin(...candidates)) return true;
  if (await isOperator(...candidates)) return true;

  return matches(whitelist.ids, candidates);
}

export function getEventActor(data) {
  if (!data || typeof data !== "object") return [];

  const key = data.key || data.reaction?.key || {};
  return [
    data.author,
    data.participant,
    data.sender,
    data.senderJid,
    data.senderUid,
    data.userJid,
    data.actor,
    key.participant,
    key.participantAlt,
    key.remoteJidAlt
  ].filter(value => typeof value === "string" && value);
}

export default {
  readWhitelist,
  writeWhitelist,
  readOperators,
  writeOperators,
  isOperator,
  isAccessAllowed,
  getEventActor
};
