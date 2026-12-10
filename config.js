// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// ============================================================
// CENTRAL BOT CONFIGURATION
// All bot identity, roles and runtime switches live in this file.
// Keep phone numbers as strings. Use WhatsApp LID values in UID lists.
// ============================================================

import path from "path";
import { fileURLToPath } from "url";

export const AUTHOR = "𝐑𝐉 𝐬𝐢𝐲𝐚𝐦";
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

// ------------------------------------------------------------
// 01. BOT IDENTITY
// ------------------------------------------------------------
export const BOT_SETTINGS = Object.freeze({
  NAME: "RJ-siyam whatsapp-botV5",
  VERSION: "5.0.0",
  PREFIX: ",",

  // Existing bot number moved from the deployment environment.
  PHONE_NUMBER: "01780127593",

  // Pairing / connection
  PAIRING_ENABLED: true,
  PAIRING_CODE_LENGTH: 8,
  SHOW_PAIRING_PHONE: true
});

// ------------------------------------------------------------
// 02. OWNER IDENTITY — FULL PERMISSIONS
// ------------------------------------------------------------
export const OWNER_SETTINGS = Object.freeze({
  NUMBERS: [
    "01789138157"
  ],

  UIDS: [
    // Add Owner WhatsApp LID / UID here.
  ]
});

// ------------------------------------------------------------
// 03. BOSS IDENTITY — FULL PERMISSIONS (same level as Owner)
// ------------------------------------------------------------
export const BOSS_SETTINGS = Object.freeze({
  NUMBERS: [
    // Add Boss phone numbers here.
  ],

  UIDS: [
    // Add Boss WhatsApp LID / UID here.
  ]
});

// ------------------------------------------------------------
// 04. BOT ADMIN — ADMINISTRATIVE PERMISSIONS
// ------------------------------------------------------------
export const ADMIN_SETTINGS = Object.freeze({
  NUMBERS: [
    // Add Admin phone numbers here.
  ],

  UIDS: [
    "15518304043117"
  ]
});

// ------------------------------------------------------------
// 05. GROUP ADMIN — GROUP-LEVEL PERMISSIONS
// ------------------------------------------------------------
export const GROUP_ADMIN_SETTINGS = Object.freeze({
  NUMBERS: [],

  UIDS: [
    "15518304043117"
  ]
});

// ------------------------------------------------------------
// 06. WHITELIST — ALLOWED USERS, NOT AUTOMATIC BOT ADMINS
// ------------------------------------------------------------
export const WHITELIST_SETTINGS = Object.freeze({
  NUMBERS: [],

  UIDS: [
    "15518304043117"
  ],

  // Database whitelist can still be enabled by its existing command.
  DATABASE_ENABLED: true
});

// ------------------------------------------------------------
// 07. CHAT / COMMAND ACCESS SWITCHES
// ------------------------------------------------------------
export const ACCESS_SETTINGS = Object.freeze({
  ALL_GROUPS: true,
  INBOX: true,

  // ON  = only Bot Admins / Owner / Boss can run commands,
  //       with prefix and without prefix.
  // OFF = regular users and admins can run both command styles,
  //       subject to each command's own role requirement.
  NO_PREFIX_MODE: false,

  MESSAGE_MODE: "all"
});

// ------------------------------------------------------------
// 08. PREFIX & COMMAND BEHAVIOUR
// ------------------------------------------------------------
export const COMMAND_SETTINGS = Object.freeze({
  PREFIX: BOT_SETTINGS.PREFIX,
  AUTHOR_CHECK: false,
  DEFAULT_ROLE: 0,
  EXTENSION: ".js"
});

// ------------------------------------------------------------
// 09. SYSTEM / DATABASE PATHS
// ------------------------------------------------------------
export const SYSTEM_SETTINGS = Object.freeze({
  SESSION_DIR: path.join(ROOT_DIR, "session"),
  COMMAND_DIR: path.join(ROOT_DIR, "scripts", "cmds"),
  EVENT_DIR: path.join(ROOT_DIR, "scripts", "events"),
  DATABASE_DIR: path.join(ROOT_DIR, "database"),

  RECONNECT_DELAY: 5000,
  MAX_RECONNECT_DELAY: 60000,
  LOG_LEVEL: "info"
});

export const DATABASE_SETTINGS = Object.freeze({
  DIRECTORY: SYSTEM_SETTINGS.DATABASE_DIR,
  USERS_FILE: path.join(SYSTEM_SETTINGS.DATABASE_DIR, "users.json"),
  GROUPS_FILE: path.join(SYSTEM_SETTINGS.DATABASE_DIR, "groups.json"),
  WHITELIST_FILE: path.join(SYSTEM_SETTINGS.DATABASE_DIR, "whitelist.json")
});

// ------------------------------------------------------------
// 10. NORMALIZATION — PHONE NUMBER / JID / LID
// ------------------------------------------------------------
export function normalizeNumber(value = "") {
  let number = String(value ?? "")
    .trim()
    .split("@")[0]
    .split(":")[0]
    .replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = "88" + number;
  }

  return number;
}

export function normalizeWhatsAppId(id = "") {
  const value = String(id ?? "").trim().toLowerCase();

  if (!value) return "";

  // WhatsApp Linked ID must remain a LID; never convert it to a phone JID.
  if (value.includes("@lid")) {
    return value.split(":")[0];
  }

  if (value.includes("@s.whatsapp.net")) {
    const number = normalizeNumber(value);
    return number ? number + "@s.whatsapp.net" : "";
  }

  if (value.includes("@")) {
    return value.split(":")[0];
  }

  const digits = value.replace(/\D/g, "");
  if (!digits) return "";

  // Bangladesh phone numbers are represented as phone JIDs.
  if (digits.startsWith("0") || digits.startsWith("88")) {
    return normalizeNumber(digits) + "@s.whatsapp.net";
  }

  // Other numeric identifiers are treated as WhatsApp LIDs.
  return digits + "@lid";
}

const normalizeList = list => [
  ...new Set((list || []).map(normalizeWhatsAppId).filter(Boolean))
];

const OWNER_IDS = normalizeList([
  ...OWNER_SETTINGS.NUMBERS,
  ...OWNER_SETTINGS.UIDS
]);

const BOSS_IDS = normalizeList([
  ...BOSS_SETTINGS.NUMBERS,
  ...BOSS_SETTINGS.UIDS
]);

const ADMIN_IDS = normalizeList([
  ...ADMIN_SETTINGS.NUMBERS,
  ...ADMIN_SETTINGS.UIDS
]);

const GROUP_ADMINS = normalizeList([
  ...GROUP_ADMIN_SETTINGS.NUMBERS,
  ...GROUP_ADMIN_SETTINGS.UIDS
]);

const WHITELIST = normalizeList([
  ...WHITELIST_SETTINGS.NUMBERS,
  ...WHITELIST_SETTINGS.UIDS
]);

const BOT_NUMBER = normalizeNumber(BOT_SETTINGS.PHONE_NUMBER);

if (!/^8801[3-9]\d{8}$/.test(BOT_NUMBER)) {
  throw new Error(
    "BOT_SETTINGS.PHONE_NUMBER is invalid. Use a Bangladesh number such as 8801XXXXXXXXX."
  );
}

const OWNER_NUMBER = OWNER_SETTINGS.NUMBERS[0]
  ? normalizeNumber(OWNER_SETTINGS.NUMBERS[0])
  : "";

const OWNER_ID = OWNER_IDS[0] || "";

const BOT_ADMINS = normalizeList([
  ...OWNER_IDS,
  ...BOSS_IDS,
  ...ADMIN_IDS
]);

export function isOwner(...ids) {
  const candidates = normalizeList(ids.flat());
  return candidates.some(id =>
    OWNER_IDS.includes(id) || BOSS_IDS.includes(id)
  );
}

export function getConfiguredRole(...ids) {
  const candidates = normalizeList(ids.flat());

  if (candidates.some(id => OWNER_IDS.includes(id) || BOSS_IDS.includes(id))) {
    return 2;
  }

  if (BOT_ADMINS.some(id => candidates.includes(id))) {
    return 2;
  }

  if (GROUP_ADMINS.some(id => candidates.includes(id))) {
    return 1;
  }

  return 0;
}

export function isBotAdmin(...ids) {
  return getConfiguredRole(...ids) >= 2;
}

export function isWhitelisted(...ids) {
  const candidates = normalizeList(ids.flat());
  return WHITELIST.some(id => candidates.includes(id));
}

// ------------------------------------------------------------
// 11. LEGACY + CENTRAL CONFIG EXPORTS
// Existing imports throughout the project remain compatible.
// ------------------------------------------------------------
export const CONFIG = Object.freeze({
  BOT_NAME: BOT_SETTINGS.NAME,
  AUTHOR,
  VERSION: BOT_SETTINGS.VERSION,
  ROOT_DIR,

  PREFIX: COMMAND_SETTINGS.PREFIX,
  BOT_PHONE_NUMBER: BOT_NUMBER,

  OWNER_NUMBER,
  OWNER_NUMBERS: normalizeList(OWNER_SETTINGS.NUMBERS),
  OWNER_UIDS: normalizeList(OWNER_SETTINGS.UIDS),
  OWNER: OWNER_NUMBER || OWNER_ID,
  OWNER_ID,
  OWNER_IDS,
  BOSS_IDS,
  BOSS_NUMBERS: normalizeList(BOSS_SETTINGS.NUMBERS),
  BOSS_UIDS: normalizeList(BOSS_SETTINGS.UIDS),

  BOT_ADMINS,
  BOT_ADMIN_IDS: BOT_ADMINS,
  ADMIN_NUMBERS: normalizeList(ADMIN_SETTINGS.NUMBERS),
  ADMIN_UIDS: normalizeList(ADMIN_SETTINGS.UIDS),

  GROUP_ADMINS,
  GROUP_ADMIN_IDS: GROUP_ADMINS,

  WHITELIST,
  WHITELIST_IDS: WHITELIST,
  WHITELIST_NUMBERS: normalizeList(WHITELIST_SETTINGS.NUMBERS),
  WHITELIST_UIDS: normalizeList(WHITELIST_SETTINGS.UIDS),

  ROLE_UIDS: Object.freeze({
    OWNER: OWNER_IDS,
    BOSS: BOSS_IDS,
    GROUP_ADMIN: GROUP_ADMINS,
    BOT_ADMIN: BOT_ADMINS,
    WHITELIST
  }),

  SESSION_DIR: SYSTEM_SETTINGS.SESSION_DIR,
  COMMAND_DIR: SYSTEM_SETTINGS.COMMAND_DIR,
  EVENT_DIR: SYSTEM_SETTINGS.EVENT_DIR,
  DATABASE_DIR: SYSTEM_SETTINGS.DATABASE_DIR,
  DATABASE: DATABASE_SETTINGS,

  ALLOW_GROUP: ACCESS_SETTINGS.ALL_GROUPS,
  ALLOW_INBOX: ACCESS_SETTINGS.INBOX,
  ALL_GROUPS: ACCESS_SETTINGS.ALL_GROUPS,
  INBOX: ACCESS_SETTINGS.INBOX,
  NO_PREFIX_MODE: ACCESS_SETTINGS.NO_PREFIX_MODE,

  MESSAGE_MODE: ACCESS_SETTINGS.MESSAGE_MODE,
  DEFAULT_MODE: "all",
  MODES: Object.freeze(["all", "adminOnly", "whiteListMode", "ownerOnly"]),

  PAIRING: Object.freeze({
    ENABLED: BOT_SETTINGS.PAIRING_ENABLED,
    PHONE_NUMBER: BOT_NUMBER,
    CODE_LENGTH: BOT_SETTINGS.PAIRING_CODE_LENGTH,
    SHOW_PHONE_NUMBER: BOT_SETTINGS.SHOW_PAIRING_PHONE
  }),

  RECONNECT_DELAY: SYSTEM_SETTINGS.RECONNECT_DELAY,
  MAX_RECONNECT_DELAY: SYSTEM_SETTINGS.MAX_RECONNECT_DELAY,

  AUTHOR_CHECK: COMMAND_SETTINGS.AUTHOR_CHECK,
  LOG_LEVEL: SYSTEM_SETTINGS.LOG_LEVEL,

  LOGGING: Object.freeze({
    SHOW_PAIRING_CODE: true,
    SHOW_CONNECTION_STATUS: true,
    SHOW_PHONE_NUMBER: BOT_SETTINGS.SHOW_PAIRING_PHONE
  })
});

export const getPhoneNumber = () => BOT_NUMBER;
