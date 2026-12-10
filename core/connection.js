// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";
import pino from "pino";

import * as baileys from "@whiskeysockets/baileys";

import { CONFIG } from "../config.js";
import { requestPairing } from "./pairing.js";
import { createLogger } from "../system/logger.js";
import {
  getCachedGroupMetadata,
  setCachedGroupMetadata,
  invalidateGroupMetadata
} from "./groupMetadataCache.js";

const logger = createLogger();

const makeWASocket =
  baileys.makeWASocket || baileys.default;

const {
  useMultiFileAuthState,
  fetchLatestWaWebVersion,
  fetchLatestBaileysVersion,
  Browsers
} = baileys;

if (typeof makeWASocket !== "function") {
  throw new Error("Baileys makeWASocket export unavailable");
}

export async function connectToWhatsApp() {
  await fs.ensureDir(CONFIG.SESSION_DIR);

  const { state, saveCreds } =
    await useMultiFileAuthState(CONFIG.SESSION_DIR);

  let version;

  // Prefer the latest WhatsApp Web version.
  try {
    const result = await fetchLatestWaWebVersion();

    if (
      result?.isLatest === true &&
      Array.isArray(result.version) &&
      result.version.length === 3
    ) {
      version = result.version;

      logger.success(
        `Using latest WhatsApp Web version: ${version.join(".")}`
      );
    } else {
      logger.warn(
        "Latest WhatsApp Web version unavailable. Trying Baileys fallback version."
      );
    }
  } catch (error) {
    logger.warn(
      `WhatsApp Web version check failed: ${error.message}`
    );
  }

  // Fallback if the WhatsApp Web version could not be fetched.
  if (!version) {
    try {
      const result = await fetchLatestBaileysVersion();

      if (
        Array.isArray(result?.version) &&
        result.version.length === 3
      ) {
        version = result.version;

        logger.warn(
          `Using Baileys fallback version: ${version.join(".")}`
        );
      }
    } catch (error) {
      logger.warn(
        `Baileys fallback version check failed: ${error.message}`
      );
    }
  }

  const socketOptions = {
    auth: state,

    logger: pino({
      level: "silent"
    }),

    printQRInTerminal: false,

    browser: Browsers
      ? Browsers.ubuntu("Chrome")
      : ["Ubuntu", "Chrome", "20.0.0"],

    markOnlineOnConnect: false,
    syncFullHistory: false,

    connectTimeoutMs: 60000,
    defaultQueryTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,

    // Reuse group metadata for permission checks and outgoing group messages.
    cachedGroupMetadata: async jid => getCachedGroupMetadata(jid)
  };

  if (version) {
    socketOptions.version = version;
  }

  const sock = makeWASocket(socketOptions);

  // Save authentication updates.
  sock.ev.on("creds.update", saveCreds);

  // Keep Baileys group metadata fresh without repeatedly querying WhatsApp.
  sock.ev.on("groups.upsert", groups => {
    for (const metadata of groups || []) {
      if (metadata?.id && Array.isArray(metadata.participants)) {
        setCachedGroupMetadata(metadata.id, metadata);
      }
    }
  });

  sock.ev.on("groups.update", updates => {
    for (const update of updates || []) {
      if (update?.id) invalidateGroupMetadata(update.id);
    }
  });

  // Existing registered session: do not request another pairing code.
  if (state.creds.registered) {
    logger.warn(
      "Existing registered session found. Checking WhatsApp authentication."
    );
  }

  let connectionClosed = false;
  let pairingStarted = false;

  sock.ev.on("connection.update", update => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      logger.success("WhatsApp connected successfully.");
    }

    if (connection === "close") {
      connectionClosed = true;

      const statusCode =
        lastDisconnect?.error?.output?.statusCode;

      logger.warn(
        `WhatsApp connection closed. Status: ${
          statusCode ?? "unknown"
        }`
      );

      if (statusCode === 401) {
        logger.error(
          "WhatsApp rejected the saved session. A fresh login is required."
        );
      }

      if (statusCode === 408) {
        logger.warn(
          "WhatsApp connection timed out. Check outbound network stability and retry with a fresh pairing code."
        );
      }
    }
  });

  // Pairing-code requests are scheduled after socket initialization.
  // Do not depend on the QR event: it can be delayed or absent on some
  // WhatsApp Web/Baileys handshakes.
  if (!state.creds.registered) {
    logger.info(
      `Waiting briefly before requesting a pairing code for ${CONFIG.BOT_PHONE_NUMBER}...`
    );

    setTimeout(async () => {
      if (
        connectionClosed ||
        pairingStarted ||
        state.creds.registered
      ) {
        return;
      }

      pairingStarted = true;

      try {
        const code = await requestPairing(sock);

        // A code returned after the socket has closed is already unusable.
        if (connectionClosed) {
          logger.warn("Pairing request completed after disconnect; discarding that code.");
          return;
        }

        if (!code) {
          logger.error(
            "Pairing code was not returned. Check the configured phone number and WhatsApp connection, then restart to request a new code."
          );
          return;
        }

        logger.success("PAIRING CODE GENERATED");
        logger.info(`CODE: ${code}`);
        logger.warn(
          "Enter this current code promptly in WhatsApp > Linked devices > Link a device > Link with phone number instead, on the exact phone number configured above."
        );
      } catch (error) {
        pairingStarted = false;
        logger.error("Pairing code request failed:", error);
      }
    }, 5000);
  }

  return sock;
}
