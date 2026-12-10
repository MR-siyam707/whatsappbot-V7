// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import { CONFIG, isOwner } from "../config.js";
import { isAccessAllowed } from "./accessControl.js";
import { handleCommand } from "./commandHandler.js";
import { createLogger } from "../system/logger.js";
import { confirmPendingInstall } from "../scripts/cmds/cmd.js";

const logger = createLogger();

function unwrapMessage(message) {
  let current = message;

  for (let i = 0; i < 8; i++) {
    if (!current) break;

    const next =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.viewOnceMessageV2Extension?.message ||
      current.documentWithCaptionMessage?.message;

    if (!next) break;

    current = next;
  }

  return current;
}

function getMessageText(message) {
  const content = unwrapMessage(message?.message);

  if (!content) return "";

  return String(
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    content.buttonsResponseMessage?.selectedButtonId ||
    content.listResponseMessage?.singleSelectReply?.selectedRowId ||
    content.templateButtonReplyMessage?.selectedId ||
    content.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson ||
    ""
  ).trim();
}

function getContextInfo(message) {
  const content = unwrapMessage(message?.message);

  if (!content) return null;

  const messageTypes = [
    "extendedTextMessage",
    "imageMessage",
    "videoMessage",
    "documentMessage",
    "audioMessage",
    "stickerMessage",
    "buttonsResponseMessage",
    "listResponseMessage",
    "templateButtonReplyMessage"
  ];

  for (const type of messageTypes) {
    const info = content[type]?.contextInfo;

    if (info) return info;
  }

  return null;
}

function getQuotedMessageId(message) {
  return getContextInfo(message)?.stanzaId || null;
}

function getSender(message, isGroup) {
  if (isGroup) {
    return (
      message.key?.participant ||
      message.participant ||
      ""
    );
  }

  return (
    message.key?.remoteJidAlt ||
    message.key?.remoteJid ||
    ""
  );
}

export function handleMessages(sock) {
  if (!sock?.ev) {
    throw new Error("Invalid WhatsApp socket passed to handleMessages()");
  }

  // Baileys emits reactions separately from messages.upsert.
  sock.ev.on("messages.reaction", async updates => {
    for (const update of updates || []) {
      try {
        const reactionKey = update.reaction?.key || {};
        const reactorJid = [
          reactionKey.participant,
          reactionKey.participantAlt,
          reactionKey.remoteJidAlt,
          reactionKey.remoteJid
        ].filter(Boolean);

        if (!(await isAccessAllowed(...reactorJid))) continue;

        await confirmPendingInstall(
          update.key?.id,
          reactorJid,
          update.reaction?.text,
          sock
        );
      } catch (error) {
        logger.error("Command/file installer reaction handler error", error);
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify" && type !== "append") return;

    for (const message of messages || []) {
      try {
        if (!message?.message || !message.key) continue;

        const incomingContent = unwrapMessage(message.message);
        if (incomingContent?.reactionMessage) continue;

        const jid = message.key.remoteJid;

        if (!jid || jid === "status@broadcast") continue;

        const isGroup = jid.endsWith("@g.us");

        // In whitelist mode, reject unauthorized messages before trackers,
        // lifecycle hooks, command parsing, or reply handlers can run.
        const earlySenderJid = getSender(message, isGroup);
        const earlySenderAltJid = isGroup
          ? (message.key.participantAlt || message.participantAlt || "")
          : (message.key.remoteJid || "");
        if (!message.key.fromMe && !(await isAccessAllowed(earlySenderJid, earlySenderAltJid))) {
          continue;
        }

        // Track recent group messages for the owner cleanup commands.
        // Both notify (members) and append (bot's own messages) are captured.
        if (isGroup && message.key.id) {
          const bodyForTracker = getMessageText(message);
          const isCleanupCommand = /^(?:[,!.]?)(?:sall|sball)(?:\\s|$)/i.test(bodyForTracker);
          if (!isCleanupCommand) {
            const tracker = globalThis.sallTracker instanceof Map
              ? globalThis.sallTracker
              : (globalThis.sallTracker = new Map());

            const groupMessages = tracker.get(jid) || [];
            if (!groupMessages.some(item => item.message_id === message.key.id)) {
              groupMessages.push({
                message_id: message.key.id,
                key: {
                  remoteJid: message.key.remoteJid,
                  fromMe: Boolean(message.key.fromMe),
                  id: message.key.id,
                  ...(message.key.participant ? { participant: message.key.participant } : {}),
                  ...(message.key.participantAlt ? { participantAlt: message.key.participantAlt } : {})
                },
                fromMe: Boolean(message.key.fromMe)
              });
            }

            if (groupMessages.length > 250) {
              groupMessages.splice(0, groupMessages.length - 250);
            }
            tracker.set(jid, groupMessages);
          }
        }

        const rawSenderJid = getSender(message, isGroup);

        const senderAltJid = isGroup
          ? (
              message.key.participantAlt ||
              message.participantAlt ||
              ""
            )
          : (
              message.key.remoteJid ||
              ""
            );

        const mainOwner = isOwner(
          rawSenderJid,
          senderAltJid
        );

        // Bot নিজের পাঠানো মেসেজ পুনরায় কমান্ড হিসেবে চালাবে না।
        if (message.key.fromMe) continue;

        if (!rawSenderJid) continue;

        const senderJid = mainOwner
          ? (
              isOwner(senderAltJid)
                ? senderAltJid
                : rawSenderJid
            )
          : rawSenderJid;

        const senderUid = rawSenderJid;

        // Keep names learned from incoming WhatsApp messages so commands
        // can show a participant's push name instead of their numeric ID.
        const contactName = String(message.pushName || "").trim();
        if (contactName) {
          const contactCache = globalThis.whatsappContactNames instanceof Map
            ? globalThis.whatsappContactNames
            : (globalThis.whatsappContactNames = new Map());

          for (const contactId of [rawSenderJid, senderAltJid, senderJid]) {
            if (contactId) {
              const normalizedId = String(contactId)
                .trim()
                .toLowerCase()
                .replace(/:[0-9]+(?=@)/, "");
              contactCache.set(normalizedId, contactName);
            }
          }

          while (contactCache.size > 2000) {
            contactCache.delete(contactCache.keys().next().value);
          }
        }

        if (isGroup && !CONFIG.ALLOW_GROUP && !mainOwner) {
          continue;
        }

        if (!isGroup && !CONFIG.ALLOW_INBOX && !mainOwner) {
          continue;
        }

        const contextInfo = getContextInfo(message);

        const context = {
          sock,
          message,
          body: getMessageText(message),
          jid,
          senderJid,
          senderUid,
          senderAltJid,
          isGroup,
          isOwner: mainOwner,
          pushName: message.pushName || "User",
          quotedMessageId: getQuotedMessageId(message),
          quotedSenderJid: contextInfo?.participant || contextInfo?.remoteJid || "",
          quotedMessage: contextInfo?.quotedMessage || null,
          mentionedJid: contextInfo?.mentionedJid || [],

          reply: async text => {
            return sock.sendMessage(
              jid,
              {
                text: String(text ?? "")
              },
              {
                quoted: message
              }
            );
          }
        };

        await handleCommand(context);
      } catch (error) {
        logger.error("Message handler error", error);
      }
    }
  });
}

export default handleMessages;
