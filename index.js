// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import fs from "fs-extra";

import { CONFIG } from "./config.js";

import { createLogger } from "./system/logger.js";
import { validateAuthor } from "./scripts/authorGuard.js";
import { printWatchdog } from "./system/watchdog.js";

import { connectToWhatsApp } from "./core/connection.js";
import { loadCommands } from "./core/commandHandler.js";
import { handleMessages } from "./core/messageHandler.js";
import { loadEvents, attachEvents } from "./core/eventHandler.js";
import { installErrorHandlers } from "./core/errorHandler.js";

import { DisconnectReason } from "@whiskeysockets/baileys";

const logger = createLogger();

let currentSocket = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
let authResetCount = 0;
let isStopping = false;
let isStarting = false;

async function prepareDirectories() {
  const dirs = [
    CONFIG.SESSION_DIR,
    CONFIG.COMMAND_DIR,
    CONFIG.EVENT_DIR,
    CONFIG.DATABASE_DIR
  ].filter(Boolean);

  await Promise.all(dirs.map(dir => fs.ensureDir(dir)));
}

async function startBot() {
  if (isStopping || isStarting) return;

  isStarting = true;

  try {
    await prepareDirectories();

    logger.info("Starting " + CONFIG.BOT_NAME);

    if (CONFIG.AUTHOR_CHECK) {
      await validateAuthor();
    }

    const commands = await loadCommands();
    const events = await loadEvents();

    logger.success(`Loaded ${commands.success.length} commands`);
    logger.success(`Loaded ${events.size} events`);

    const sock = await connectToWhatsApp();

    currentSocket = sock;

    handleMessages(sock);

    attachEvents(sock);

    sock.ev.on("connection.update", async update => {
      const { connection, lastDisconnect } = update;

      if (connection === "open") {
        reconnectAttempts = 0;
        authResetCount = 0;

        logger.success("WhatsApp connected successfully");
        logger.success(CONFIG.BOT_NAME);

        printWatchdog();
      }

      if (connection === "close") {
        currentSocket = null;

        const statusCode =
          lastDisconnect?.error?.output?.statusCode;

        logger.warn(
          `Connection closed. Status: ${statusCode ?? "unknown"}`
        );

        if (statusCode === DisconnectReason.loggedOut) {
          logger.error(
            "WhatsApp rejected the saved session. Preparing a clean relink."
          );

          authResetCount++;

          try {
            // Keep rejected auth files inside the mounted session volume.
            // WhatsApp may revoke a session, but the bot must never erase its
            // only local copy or place the backup on ephemeral container storage.
            const backupDir = `${CONFIG.SESSION_DIR}/.rejected-${Date.now()}`;

            if (await fs.pathExists(CONFIG.SESSION_DIR)) {
              await fs.ensureDir(backupDir);

              const entries = await fs.readdir(CONFIG.SESSION_DIR);

              for (const entry of entries) {
                if (entry.startsWith(".rejected-")) continue;

                const source = `${CONFIG.SESSION_DIR}/${entry}`;
                const destination = `${backupDir}/${entry}`;

                await fs.copy(source, destination, {
                  overwrite: true,
                  errorOnExist: false
                });
                await fs.remove(source);
              }

              logger.warn(
                `Rejected session safely preserved inside persistent volume: ${backupDir}`
              );
            } else {
              await fs.ensureDir(CONFIG.SESSION_DIR);
            }

            logger.warn(
              `Rejected WhatsApp session reset (consecutive authentication failures: ${authResetCount}). A new pairing attempt will be made after reconnect.`
            );
            scheduleReconnect();
          } catch (error) {
            logger.error(
              "Could not safely reset the rejected WhatsApp session.",
              error
            );
            scheduleReconnect();
          }

          return;
        }

        scheduleReconnect();
      }
    });

  } catch (error) {
    logger.error("Bot startup failed", error);
    scheduleReconnect();
  } finally {
    isStarting = false;
  }
}

function scheduleReconnect() {
  if (isStopping || reconnectTimer) return;

  reconnectAttempts++;

  const delay = Math.min(
    CONFIG.RECONNECT_DELAY * Math.pow(2, reconnectAttempts - 1),
    CONFIG.MAX_RECONNECT_DELAY
  );

  logger.warn(`Reconnecting in ${Math.round(delay / 1000)} seconds`);

  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    await startBot();
  }, delay);
}

installErrorHandlers(logger);

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

async function shutdown() {
  if (isStopping) return;

  isStopping = true;

  logger.warn("Stopping bot...");

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  try {
    currentSocket?.end?.(new Error("Bot shutdown"));
  } catch (error) {
    logger.error("Shutdown error", error);
  }

  logger.success("Bot stopped");
  process.exit(0);
}

startBot();
