// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// ============================================================
// central whatsapp bot configuration
// all identity, permissions and runtime settings are managed here.
// ============================================================

import path from "path";
import { fileURLToPath } from "url";

export const AUTHOR = "𝐑𝐉 𝐬𝐢𝐲𝐚𝐦";
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

// ------------------------------------------------------------
// 01. bot identity
// ------------------------------------------------------------
export const BOT_SETTINGS = Object.freeze({
  NAME: "RJ-siyam whatsapp-botV5",
  VERSION: "5.0.0",
  LANGUAGE: "en",
  PREFIX: ",",
  PHONE_NUMBER: "01780127593",

  // whatsapp connection / pairing
  PAIRING_ENABLED: true,
  PAIRING_CODE_LENGTH: 8,
  SHOW_PAIRING_PHONE: true
});

// ------------------------------------------------------------
// 02. owner — full permissions
// ------------------------------------------------------------
export const OWNER_SETTINGS = Object.freeze({
  NAME: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  NUMBERS: [
    "01789138157"
  ],
  UIDS: []
});

// ------------------------------------------------------------
// 03. boss — full permissions (same level as owner)
// ------------------------------------------------------------
export const BOSS_SETTINGS = Object.freeze({
  NUMBERS: [],
  UIDS: []
});

// ------------------------------------------------------------
// 04. bot admin / developer / moderator
// ------------------------------------------------------------
export const ADMIN_SETTINGS = Object.freeze({
  NUMBERS: [
    "01789138157"
  ],
  UIDS: [
    "15518304043117"
  ],
  DEVELOPER_NUMBERS: ["demo-number"],
  DEVELOPER_UIDS: ["demo-uid"],
  MOD_NUMBERS: ["demo-number"],
  MOD_UIDS: ["demo-uid"]
});

// ------------------------------------------------------------
// 05. group admin — group-level permissions
// ------------------------------------------------------------
export const GROUP_ADMIN_SETTINGS = Object.freeze({
  NUMBERS: ["demo-number"],
  UIDS: [
    "15518304043117"
  ]
});

// ------------------------------------------------------------
// 06. whitelist — allowed users
// ------------------------------------------------------------
export const WHITELIST_SETTINGS = Object.freeze({
  NUMBERS: [
    "01789138157"
  ],
  UIDS: [
    "15518304043117"
  ],
  DATABASE_ENABLED: true
});

// ------------------------------------------------------------
// 07. access control
// ------------------------------------------------------------
export const ACCESS_SETTINGS = Object.freeze({
  ALL_GROUPS: true,
  INBOX: true,

  // on  = only configured bot admins / owner / boss can use commands,
  //       both with prefix and without prefix.
  // off = everyone may use both command styles, subject to command roles.
  NO_PREFIX_MODE: false,

  MESSAGE_MODE: "all",

  CHAT_ACCESS: Object.freeze({
    ALLOW_PRIVATE: true,
    ALLOW_GROUPS: true
  }),

  ADMIN_ONLY: Object.freeze({
    ENABLED: false,
    NOTIFY: true
  }),

  WHITELIST_MODE: Object.freeze({
    ENABLE: false
  })
});

// ------------------------------------------------------------
// 08. prefix / command settings
// ------------------------------------------------------------
export const COMMAND_SETTINGS = Object.freeze({
  PREFIX: BOT_SETTINGS.PREFIX,
  USE_PREFIX: true,
  NO_PREFIX: ACCESS_SETTINGS.NO_PREFIX_MODE,
  AUTHOR_CHECK: false,
  DEFAULT_ROLE: 0,
  EXTENSION: ".js"
});

// ------------------------------------------------------------
// 09. limits / safety
// ------------------------------------------------------------
export const LIMIT_SETTINGS = Object.freeze({
  PRIVATE_COMMAND_LIMIT: 10,
  MAX_RECONNECT_DELAY: 60000,
  RECONNECT_DELAY: 5000
});

// ------------------------------------------------------------
// 10. system / database paths
// ------------------------------------------------------------
export const SYSTEM_SETTINGS = Object.freeze({
  SESSION_DIR: path.join(ROOT_DIR, "session"),
  COMMAND_DIR: path.join(ROOT_DIR, "scripts", "cmds"),
  EVENT_DIR: path.join(ROOT_DIR, "scripts", "events"),
  DATABASE_DIR: path.join(ROOT_DIR, "database"),
  LOG_LEVEL: "info"
});

export const DATABASE_SETTINGS = Object.freeze({
  DIRECTORY: SYSTEM_SETTINGS.DATABASE_DIR,
  USERS_FILE: path.join(SYSTEM_SETTINGS.DATABASE_DIR, "users.json"),
  GROUPS_FILE: path.join(SYSTEM_SETTINGS.DATABASE_DIR, "groups.json"),
  WHITELIST_FILE: path.join(SYSTEM_SETTINGS.DATABASE_DIR, "whitelist.json")
});

// ------------------------------------------------------------
// 11. id normalization — phone number / jid / lid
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

  if (digits.startsWith("0") || digits.startsWith("88")) {
    return normalizeNumber(digits) + "@s.whatsapp.net";
  }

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
  ...ADMIN_SETTINGS.UIDS,
  ...ADMIN_SETTINGS.DEVELOPER_NUMBERS,
  ...ADMIN_SETTINGS.DEVELOPER_UIDS,
  ...ADMIN_SETTINGS.MOD_NUMBERS,
  ...ADMIN_SETTINGS.MOD_UIDS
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

// ------------------------------------------------------------
// 12. role / permission helpers
// ------------------------------------------------------------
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
// 13. legacy + central config exports
// keep existing project imports compatible.
// ------------------------------------------------------------
export const CONFIG = Object.freeze({
  BOT_NAME: BOT_SETTINGS.NAME,
  AUTHOR,
  VERSION: BOT_SETTINGS.VERSION,
  LANGUAGE: BOT_SETTINGS.LANGUAGE,
  ROOT_DIR,

  PREFIX: COMMAND_SETTINGS.PREFIX,
  USE_PREFIX: COMMAND_SETTINGS.USE_PREFIX,
  NO_PREFIX: COMMAND_SETTINGS.NO_PREFIX,
  BOT_PHONE_NUMBER: BOT_NUMBER,

  OWNER_NAME: OWNER_SETTINGS.NAME,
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
  DEVELOPER_NUMBERS: normalizeList(ADMIN_SETTINGS.DEVELOPER_NUMBERS),
  DEVELOPER_UIDS: normalizeList(ADMIN_SETTINGS.DEVELOPER_UIDS),
  MOD_NUMBERS: normalizeList(ADMIN_SETTINGS.MOD_NUMBERS),
  MOD_UIDS: normalizeList(ADMIN_SETTINGS.MOD_UIDS),

  GROUP_ADMINS,
  GROUP_ADMIN_IDS: GROUP_ADMINS,
  GROUP_ADMIN_NUMBERS: normalizeList(GROUP_ADMIN_SETTINGS.NUMBERS),
  GROUP_ADMIN_UIDS: normalizeList(GROUP_ADMIN_SETTINGS.UIDS),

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

  CHAT_ACCESS: ACCESS_SETTINGS.CHAT_ACCESS,
  ADMIN_ONLY: ACCESS_SETTINGS.ADMIN_ONLY,
  WHITELIST_MODE: ACCESS_SETTINGS.WHITELIST_MODE,
  LIMITS: LIMIT_SETTINGS,

  PAIRING: Object.freeze({
    ENABLED: BOT_SETTINGS.PAIRING_ENABLED,
    PHONE_NUMBER: BOT_NUMBER,
    CODE_LENGTH: BOT_SETTINGS.PAIRING_CODE_LENGTH,
    SHOW_PHONE_NUMBER: BOT_SETTINGS.SHOW_PAIRING_PHONE
  }),

  RECONNECT_DELAY: LIMIT_SETTINGS.RECONNECT_DELAY,
  MAX_RECONNECT_DELAY: LIMIT_SETTINGS.MAX_RECONNECT_DELAY,

  AUTHOR_CHECK: COMMAND_SETTINGS.AUTHOR_CHECK,
  LOG_LEVEL: SYSTEM_SETTINGS.LOG_LEVEL,

  LOGGING: Object.freeze({
    SHOW_PAIRING_CODE: true,
    SHOW_CONNECTION_STATUS: true,
    SHOW_PHONE_NUMBER: BOT_SETTINGS.SHOW_PAIRING_PHONE
  })
});

export const getPhoneNumber = () => BOT_NUMBER;
