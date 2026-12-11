
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";

export const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));



export const MAIN_SETTINGS = Object.freeze({

"⚝─⭒ 𝚋𝚘𝚝 𝚗𝚊𝚖𝚎 ⭒─⚝": "",
bot_name: "RJ-siyam whatsapp-botV5",

"⚝─⭒ 𝚋𝚘𝚝 𝚗𝚞𝚖𝚋𝚎𝚛 ⭒─⚝": "",
bot_number: process.env.BOT_PHONE_NUMBER || "01780127593",

"⚝─⭒ 𝚙𝚛𝚎𝚏𝚒𝚡 ⭒─⚝": "",
prefix: ",",

"⚝─⭒ 𝚘𝚠𝚗𝚎𝚛 𝚗𝚊𝚖𝚎 ⭒─⚝": "",
owner_name: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",

"⚝─⭒ 𝚘𝚠𝚗𝚎𝚛 𝚞𝚒𝚍 ⭒─⚝": "",
owner_uids: ["2646546435"],

"⚝─⭒ 𝚘𝚠𝚗𝚎𝚛 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
owner_numbers: ["01789138157"],

"⚝─⭒ 𝚋𝚘𝚜𝚜 𝚞𝚒𝚍 ⭒─⚝": "",
boss_uids: ["demo-uid"],

"⚝─⭒ 𝚋𝚘𝚜𝚜 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
boss_numbers: ["01789138157"],

"⚝─⭒ 𝚊𝚍𝚖𝚒𝚗 𝚞𝚒𝚍 ⭒─⚝": "",
admin_uids: ["15518304043117"],

"⚝─⭒ 𝚊𝚍𝚖𝚒𝚗 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
admin_numbers: ["01789138157"],

"⚝─⭒ 𝚍𝚎𝚟𝚎𝚕𝚘𝚙𝚎𝚛 𝚞𝚒𝚍 ⭒─⚝": "",
developer_uids: ["demo-uid"],

"⚝─⭒ 𝚍𝚎𝚟𝚎𝚕𝚘𝚙𝚎𝚛 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
developer_numbers: ["demo-number"],

"⚝─⭒ 𝚖𝚘𝚍 𝚞𝚒𝚍 ⭒─⚝": "",
mod_uids: ["demo-uid"],

"⚝─⭒ 𝚖𝚘𝚍 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
mod_numbers: ["01789138157"],

"⚝─⭒ 𝚐𝚛𝚘𝚞𝚙 𝚊𝚍𝚖𝚒𝚗 𝚞𝚒𝚍 ⭒─⚝": "",
group_admin_uids: ["15518304043117"],

"⚝─⭒ 𝚐𝚛𝚘𝚞𝚙 𝚊𝚍𝚖𝚒𝚗 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
group_admin_numbers: ["01789138157"],

"⚝─⭒ 𝚠𝚑𝚒𝚝𝚎𝚕𝚒𝚜𝚝 𝚞𝚒𝚍 ⭒─⚝": "",
whitelist_uids: ["15518304043117"],

"⚝─⭒ 𝚠𝚑𝚒𝚝𝚎𝚕𝚒𝚜𝚝 𝚗𝚞𝚖𝚋𝚎𝚛𝚜 ⭒─⚝": "",
whitelist_numbers: ["01789138157"],


// ⚝─⭒ 𝚘𝚝𝚑𝚎𝚛 𝚋𝚘𝚝 𝚘𝚙𝚝𝚒𝚘𝚗𝚜 ⭒─⚝

pairing_enabled: true,
pairing_code_length: 8,
show_pairing_phone: true,
language: "en",
version: "5.0.0",


// ⚝─⭒ 𝚊𝚌𝚌𝚎𝚜𝚜 𝚌𝚘𝚗𝚝𝚛𝚘𝚕 ⭒─⚝

all_groups: true,
inbox: true,
no_prefix_mode: false,
message_mode: "all",
allow_private: true,
allow_groups: true,
admin_only_enabled: false,
admin_only_notify: true,
whitelist_mode_enabled: false,
whitelist_database_enabled: true,


// ⚝─⭒ 𝚌𝚘𝚖𝚖𝚊𝚗𝚍 𝚜𝚎𝚝𝚝𝚒𝚗𝚐𝚜 ⭒─⚝

use_prefix: true,
author_check: false,
default_role: 0,
command_extension: ".js",


// ⚝─⭒ 𝚕𝚒𝚖𝚒𝚝𝚜 / 𝚜𝚊𝚏𝚎𝚝𝚢 ⭒─⚝

private_command_limit: 10,
max_reconnect_delay: 60000,
reconnect_delay: 5000,


// ⚝─⭒ 𝚜𝚢𝚜𝚝𝚎𝚖 / 𝚙𝚊𝚝𝚑𝚜 ⭒─⚝

session_dir: path.join(ROOT_DIR, "session"),
command_dir: path.join(ROOT_DIR, "scripts", "cmds"),
event_dir: path.join(ROOT_DIR, "scripts", "events"),
database_dir: path.join(ROOT_DIR, "database"),
log_level: "info",


// ⚝─⭒ 𝚍𝚊𝚝𝚊𝚋𝚊𝚜𝚎 ⭒─⚝

users_file: path.join(ROOT_DIR, "database", "users.json"),
groups_file: path.join(ROOT_DIR, "database", "groups.json"),
whitelist_file: path.join(ROOT_DIR, "database", "whitelist.json"),


// ⚝─⭒ 𝚕𝚘𝚐𝚐𝚒𝚗𝚐 ⭒─⚝

show_pairing_code: true,
show_connection_status: true

});


// ⚝─⭒ 𝚕𝚎𝚐𝚊𝚌𝚢 𝚌𝚘𝚗𝚏𝚒𝚐 𝚌𝚘𝚖𝚙𝚊𝚝𝚒𝚋𝚒𝚕𝚒𝚝𝚢 ⭒─⚝
// পুরোনো ফাইলগুলোর import/export compatibility বজায় রাখার জন্য।

export const BOT_SETTINGS = Object.freeze({
NAME: MAIN_SETTINGS.bot_name,
VERSION: MAIN_SETTINGS.version,
LANGUAGE: MAIN_SETTINGS.language,
PREFIX: MAIN_SETTINGS.prefix,
PHONE_NUMBER: MAIN_SETTINGS.bot_number,
PAIRING_ENABLED: MAIN_SETTINGS.pairing_enabled,
PAIRING_CODE_LENGTH: MAIN_SETTINGS.pairing_code_length,
SHOW_PAIRING_PHONE: MAIN_SETTINGS.show_pairing_phone
});

export const OWNER_SETTINGS = Object.freeze({
NAME: MAIN_SETTINGS.owner_name,
NUMBERS: MAIN_SETTINGS.owner_numbers,
UIDS: MAIN_SETTINGS.owner_uids
});

export const BOSS_SETTINGS = Object.freeze({
NUMBERS: MAIN_SETTINGS.boss_numbers,
UIDS: MAIN_SETTINGS.boss_uids
});

export const ADMIN_SETTINGS = Object.freeze({
NUMBERS: MAIN_SETTINGS.admin_numbers,
UIDS: MAIN_SETTINGS.admin_uids,
DEVELOPER_NUMBERS: MAIN_SETTINGS.developer_numbers,
DEVELOPER_UIDS: MAIN_SETTINGS.developer_uids,
MOD_NUMBERS: MAIN_SETTINGS.mod_numbers,
MOD_UIDS: MAIN_SETTINGS.mod_uids
});

export const GROUP_ADMIN_SETTINGS = Object.freeze({
NUMBERS: MAIN_SETTINGS.group_admin_numbers,
UIDS: MAIN_SETTINGS.group_admin_uids
});

export const WHITELIST_SETTINGS = Object.freeze({
NUMBERS: MAIN_SETTINGS.whitelist_numbers,
UIDS: MAIN_SETTINGS.whitelist_uids,
DATABASE_ENABLED: MAIN_SETTINGS.whitelist_database_enabled
});

export const ACCESS_SETTINGS = Object.freeze({
ALL_GROUPS: MAIN_SETTINGS.all_groups,
INBOX: MAIN_SETTINGS.inbox,
NO_PREFIX_MODE: MAIN_SETTINGS.no_prefix_mode,
MESSAGE_MODE: MAIN_SETTINGS.message_mode,

CHAT_ACCESS: Object.freeze({
ALLOW_PRIVATE: MAIN_SETTINGS.allow_private,
ALLOW_GROUPS: MAIN_SETTINGS.allow_groups
}),

ADMIN_ONLY: Object.freeze({
ENABLED: MAIN_SETTINGS.admin_only_enabled,
NOTIFY: MAIN_SETTINGS.admin_only_notify
}),

WHITELIST_MODE: Object.freeze({
ENABLE: MAIN_SETTINGS.whitelist_mode_enabled
})
});

export const COMMAND_SETTINGS = Object.freeze({
PREFIX: BOT_SETTINGS.PREFIX,
USE_PREFIX: MAIN_SETTINGS.use_prefix,
NO_PREFIX: ACCESS_SETTINGS.NO_PREFIX_MODE,
AUTHOR_CHECK: MAIN_SETTINGS.author_check,
DEFAULT_ROLE: MAIN_SETTINGS.default_role,
EXTENSION: MAIN_SETTINGS.command_extension
});

export const LIMIT_SETTINGS = Object.freeze({
PRIVATE_COMMAND_LIMIT: MAIN_SETTINGS.private_command_limit,
MAX_RECONNECT_DELAY: MAIN_SETTINGS.max_reconnect_delay,
RECONNECT_DELAY: MAIN_SETTINGS.reconnect_delay
});

export const SYSTEM_SETTINGS = Object.freeze({
SESSION_DIR: MAIN_SETTINGS.session_dir,
COMMAND_DIR: MAIN_SETTINGS.command_dir,
EVENT_DIR: MAIN_SETTINGS.event_dir,
DATABASE_DIR: MAIN_SETTINGS.database_dir,
LOG_LEVEL: MAIN_SETTINGS.log_level
});

export const DATABASE_SETTINGS = Object.freeze({
DIRECTORY: SYSTEM_SETTINGS.DATABASE_DIR,
USERS_FILE: MAIN_SETTINGS.users_file,
GROUPS_FILE: MAIN_SETTINGS.groups_file,
WHITELIST_FILE: MAIN_SETTINGS.whitelist_file
});


// ⚝─⭒ 𝚗𝚞𝚖𝚋𝚎𝚛 / 𝚞𝚒𝚍 𝚗𝚘𝚛𝚖𝚊𝚕𝚒𝚣𝚊𝚝𝚒𝚘𝚗 ⭒─⚝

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

if (!BOT_SETTINGS.PHONE_NUMBER) {
throw new Error(
"BOT_PHONE_NUMBER is missing. Set it in Railway Variables."
);
}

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

// Legacy named exports required by existing command modules.
export const MAIN_OWNER = OWNER_NUMBER;
export const BOT_ADMIN_IDS = BOT_ADMINS;



// ⚝─⭒ 𝚊𝚌𝚌𝚎𝚜𝚜 𝚏𝚞𝚗𝚌𝚝𝚒𝚘𝚗𝚜 ⭒─⚝

export function isOwner(...ids) {
const candidates = normalizeList(ids.flat());

return candidates.some(id =>
OWNER_IDS.includes(id) || BOSS_IDS.includes(id)
);
}

export function getConfiguredRole(...ids) {
const candidates = normalizeList(ids.flat());

if (candidates.some(id =>
OWNER_IDS.includes(id) || BOSS_IDS.includes(id)
)) {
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


// ⚝─⭒ 𝚏𝚒𝚗𝚊𝚕 𝚌𝚘𝚗𝚏𝚒𝚐 ⭒─⚝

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
SHOW_PAIRING_CODE: MAIN_SETTINGS.show_pairing_code,
SHOW_CONNECTION_STATUS: MAIN_SETTINGS.show_connection_status,
SHOW_PHONE_NUMBER: BOT_SETTINGS.SHOW_PAIRING_PHONE
})
});

export const getPhoneNumber = () => BOT_NUMBER;
