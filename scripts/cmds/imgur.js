// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

import axios from "axios";
import FormData from "form-data";
import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { AUTHOR, CONFIG } from "../../config.js";

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const API_CONFIG_URL = "https://raw.githubusercontent.com/shaonproject/Shaon/main/api.json";
const CATBOX_UPLOAD_URL = "https://catbox.moe/user/api.php";

function unwrapMessage(message) {
  let current = message?.message || message;
  for (let i = 0; i < 8 && current; i++) {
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

function getContextInfo(message) {
  const content = unwrapMessage(message);
  for (const type of [
    "extendedTextMessage", "imageMessage", "videoMessage",
    "documentMessage", "audioMessage", "stickerMessage"
  ]) {
    if (content?.[type]?.contextInfo) return content[type].contextInfo;
  }
  return null;
}

function getMediaInfo(message) {
  const content = unwrapMessage(message);
  if (content?.imageMessage) {
    return { type: "imageMessage", media: content.imageMessage, extension: "jpg" };
  }
  if (content?.videoMessage) {
    return { type: "videoMessage", media: content.videoMessage, extension: "mp4" };
  }
  if (content?.documentMessage) {
    const media = content.documentMessage;
    const mime = String(media.mimetype || "").toLowerCase();
    if (mime.startsWith("image/")) {
      return { type: "documentMessage", media, extension: "jpg" };
    }
    if (mime.startsWith("video/")) {
      return { type: "documentMessage", media, extension: "mp4" };
    }
  }
  return null;
}

function getQuotedMedia(message, jid) {
  const context = getContextInfo(message);
  if (!context?.quotedMessage || !context?.stanzaId) return null;

  const quoted = {
    key: {
      remoteJid: jid,
      id: context.stanzaId,
      fromMe: false,
      ...(context.participant ? { participant: context.participant } : {})
    },
    message: context.quotedMessage
  };

  const info = getMediaInfo(quoted);
  return info ? { source: quoted, info } : null;
}

async function uploadToCatbox(buffer, filename, mimetype) {
  const form = new FormData();
  form.append("reqtype", "fileupload");
  form.append("fileToUpload", buffer, {
    filename,
    contentType: mimetype || "application/octet-stream"
  });

  const response = await axios.post(CATBOX_UPLOAD_URL, form, {
    headers: form.getHeaders(),
    timeout: 90000,
    maxBodyLength: MAX_UPLOAD_BYTES + 1024 * 1024,
    maxContentLength: 4096,
    responseType: "text"
  });

  const url = String(response.data || "").trim();
  if (!/^https:\/\/files\.catbox\.moe\/[A-Za-z0-9._-]+$/i.test(url)) {
    throw new Error("মিডিয়া অস্থায়ীভাবে আপলোড করা যায়নি।");
  }
  return url;
}

export default {
  config: {
    name: "imgur",
    aliases: ["uploadimgur"],
    version: "1.0.4-wa",
    author: AUTHOR,
    role: "USER",
    countDown: 10,
    shortDescription: "Upload replied image or video to Imgur",
    longDescription: "ছবি বা ভিডিওতে Reply দিয়ে Imgur-এ আপলোড করে লিংক দেয়।",
    category: "MEDIA",
    guide: `${CONFIG.PREFIX || ","}imgur — ছবি/ভিডিওতে Reply দিয়ে ব্যবহার করুন।`
  },

  onStart: async ({ sock, message, jid, reply }) => {
    const selected = getMediaInfo(message)
      ? { source: message, info: getMediaInfo(message) }
      : getQuotedMedia(message, jid);

    if (!selected) {
      return reply(
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ কোনো ছবি বা ভিডিওতে Reply দিয়ে ,imgur লিখুন।\n───────────────"
      );
    }

    try {
      const apiResponse = await axios.get(API_CONFIG_URL, {
        timeout: 20000,
        maxContentLength: 1024 * 1024
      });
      const apiBase = String(apiResponse.data?.imgur || "").trim().replace(/\/+$/, "");
      if (!/^https?:\/\//i.test(apiBase)) {
        throw new Error("Imgur API endpoint পাওয়া যায়নি।");
      }

      const buffer = await downloadMediaMessage(
        selected.source,
        "buffer",
        {},
        {
          logger: sock.logger,
          reuploadRequest: sock.updateMediaMessage
        }
      );

      if (!Buffer.isBuffer(buffer) || !buffer.length) {
        throw new Error("Reply করা মিডিয়া ডাউনলোড করা যায়নি।");
      }
      if (buffer.length > MAX_UPLOAD_BYTES) {
        throw new Error("২০ MB-এর বেশি মিডিয়া আপলোড করা যাবে না।");
      }

      const mimetype = selected.info.media?.mimetype ||
        (selected.info.extension === "mp4" ? "video/mp4" : "image/jpeg");
      const hostedUrl = await uploadToCatbox(
        buffer,
        `whatsapp-upload.${selected.info.extension}`,
        mimetype
      );

      const uploadResponse = await axios.get(
        `${apiBase}/imgur?link=${encodeURIComponent(hostedUrl)}`,
        {
          timeout: 90000,
          maxContentLength: 1024 * 1024
        }
      );

      const link = uploadResponse.data?.uploaded?.image;
      if (typeof link !== "string" || !/^https?:\/\//i.test(link)) {
        throw new Error("Imgur থেকে কোনো বৈধ লিংক পাওয়া যায়নি।");
      }

      return sock.sendMessage(
        jid,
        {
          text:
            `» 👑 ${AUTHOR} 👑\n───────────────\n» ✅ Upload successful!\n» 🔗 Imgur Link:\n${link}\n───────────────\n» 📋 লিংকটি কপি করে ব্যবহার করুন।`
        },
        { quoted: message }
      );
    } catch (error) {
      console.error("[IMGUR COMMAND ERROR]", error?.response?.data || error);
      return reply(
        "❌ আপলোড করা যায়নি।\nকারণ: " +
        String(error?.message || "Unknown error").slice(0, 180)
      );
    }
  }
};
