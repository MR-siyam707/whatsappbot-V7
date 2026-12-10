import { AUTHOR, normalizeWhatsAppId } from "../../config.js";
import { updateGroup } from "../../database/groups.js";

// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦

const SOURCE_AUTHOR = "亗 SIYAM HASAN";

// Panel message ID -> authorized owner identities and group list.
const pendingPanels = new Map();

function getContextInfo(message) {
	const msg = message?.message || {};

	return (
		msg.extendedTextMessage?.contextInfo ||
		msg.imageMessage?.contextInfo ||
		msg.videoMessage?.contextInfo ||
		msg.documentMessage?.contextInfo ||
		msg.buttonsResponseMessage?.contextInfo ||
		msg.listResponseMessage?.contextInfo ||
		{}
	);
}

function getGroupJid(group, fallback = null) {
	return group?.id || group?.jid || fallback || null;
}

function normalizeIdentity(value) {
	return normalizeWhatsAppId(value) || String(value || "").trim();
}

function getIdentities(...values) {
	return [...new Set(values.flat().filter(Boolean).map(normalizeIdentity))];
}

function hasPanelAccess(panel, ...identities) {
	const allowed = new Set(panel.authorIds || []);
	return getIdentities(identities).some(id => allowed.has(id));
}

function clean(value, max = 100) {
	return String(value || "").replace(/[\r\n]/g, " ").slice(0, max);
}

function getAddTarget(senderJid, senderAltJid) {
	const candidates = [senderAltJid, senderJid].filter(Boolean);
	return candidates.find(id => String(id).endsWith("@s.whatsapp.net")) ||
		candidates.find(id => String(id).includes("@")) ||
		candidates[0] ||
		null;
}

export default {
	config: {
		name: "allgroup",
		aliases: ["allgc"],
		version: "2.1-wa",
		role: 2,
		author: AUTHOR,
		sourceAuthor: SOURCE_AUTHOR,
		description: "Premium All Group Panel",
		category: "admin",
		countDown: 5,
		guide: "allgroup — then reply: out 1 | add 1 | ban 1"
	},

	onStart: async function ({
		sock,
		message,
		jid,
		senderJid,
		senderUid,
		senderAltJid,
		permission,
		reply
	}) {
		try {
			if (this.config?.author !== AUTHOR) {
				return reply("⛔ This file is locked!\nAuthor change detected.");
			}

			if (!permission?.owner && (permission?.roleLevel ?? 0) < 2) {
				return reply("⛔ এই প্যানেলটি শুধু বট Owner/Admin ব্যবহার করতে পারবেন!");
			}

			const result = await sock.groupFetchAllParticipating();
			const groups = Object.entries(result || {})
				.map(([key, group]) => ({
					...group,
					id: getGroupJid(group, key)
				}))
				.filter(group => group.id && group.id !== jid);

			if (!groups.length) {
				return reply("❌ বট বর্তমানে অন্য কোনো WhatsApp গ্রুপে যুক্ত নেই।");
			}

			const lines = [];
			const groupData = [];

			for (const group of groups) {
				const groupJid = group.id;
				const name = clean(group.subject || "Unnamed Group", 120);
				const members = Array.isArray(group.participants)
					? group.participants.length
					: 0;

				groupData.push(groupJid);
				lines.push(
					"┃ 💎 " + groupData.length + " ➤ " + name +
					"\n┃ 🆔 𝐆𝐂 𝐈𝐃 ➤ " + groupJid +
					"\n┃ 👥 𝐌𝐄𝐌𝐁𝐄𝐑 ➤ " + members +
					"\n┃"
				);
			}

			const text =
				"╔𝐑𝐎𝐘𝐀𝐋 𝐆𝐑𝐎𝐔𝐏 𝐏𝐀𝐍𝐄𝐋╗\n" +
				"┃\n" +
				"┃ 🌟 𝐀𝐋𝐋 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓 🌟\n" +
				"┃         👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 👑\n" +
				"┃\n" +
				"┃       👑 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" +
				"┃\n" +
				"╠═══════════════╣\n" +
				lines.join("\n") +
				"\n╠══════════════╣\n" +
				"┃  𝐑𝐄𝐏𝐋𝐘 𝐂𝐎𝐍𝐓𝐑𝐎𝐋 𝐏𝐀𝐍𝐄𝐋\n" +
				"┃\n" +
				"┃ 🚪 out 1  — নির্বাচিত গ্রুপ থেকে বট বের হবে\n" +
				"┃ ➕ add 2  — নিজেকে গ্রুপে যুক্ত করার চেষ্টা / Invite Link\n" +
				"┃ 🚫 ban 3  — গ্রুপ Ban করে বট বের হবে\n" +
				"┃\n" +
				"┃ ⚠️ শুধু Owner/Admin এই তালিকা নিয়ন্ত্রণ করতে পারবেন\n" +
				"╚══════════════════════╝";

			const sent = await sock.sendMessage(
				jid,
				{ text },
				{ quoted: message }
			);

			if (sent?.key?.id) {
				pendingPanels.set(sent.key.id, {
					authorIds: getIdentities(
						senderJid,
						senderUid,
						senderAltJid,
						message?.key?.participant,
						message?.key?.remoteJid
					),
					groupData
				});
			}

			return sent;
		} catch (error) {
			console.error("[ALLGROUP ERROR]", error);
			return reply("❌ System Error:\n" + clean(error.message, 250));
		}
	},

	onChat: async function ({
		sock,
		message,
		jid,
		body,
		senderJid,
		senderUid,
		senderAltJid,
		quotedMessageId,
		reply
	}) {
		try {
			if (!quotedMessageId || !body?.trim()) return;

			const panel = pendingPanels.get(quotedMessageId);
			if (!panel) return;

			if (!hasPanelAccess(panel, senderJid, senderUid, senderAltJid)) {
				return;
			}

			const args = body.trim().split(/\s+/);
			const action = args[0]?.toLowerCase();
			const number = Number(args[1]);

			if (
				!["out", "add", "ban"].includes(action) ||
				!Number.isInteger(number) ||
				number < 1 ||
				number > panel.groupData.length
			) {
				return reply("❌ সঠিকভাবে Reply করুন: out 1 / add 2 / ban 3");
			}

			const groupJid = panel.groupData[number - 1];

			if (action === "out") {
				await sock.groupLeave(groupJid);
				pendingPanels.delete(quotedMessageId);
				return reply(
					"╔══════════════╗\n" +
					"┃ ✅ LEFT SUCCESS\n" +
					"┃ 🆔 " + groupJid + "\n" +
					"╚══════════════╝"
				);
			}

			if (action === "add") {
				const targetJid = getAddTarget(senderJid, senderAltJid);

				if (!targetJid) {
					return reply("❌ তোমার WhatsApp ID পাওয়া যায়নি।");
				}

				try {
					const result = await sock.groupParticipantsUpdate(
						groupJid,
						[targetJid],
						"add"
					);

					const failed = Array.isArray(result) &&
						result.some(item => {
							const status = Number(item?.status);
							return Number.isFinite(status) && status >= 400;
						});

					if (!failed) {
						return reply(
							"╔══════════════╗\n" +
							"┃ ✅ ADD REQUEST SENT\n" +
							"┃ 🆔 " + groupJid + "\n" +
							"╚══════════════╝"
						);
					}
				} catch (error) {
					console.error("[ALLGROUP ADD ERROR]", error);
				}

				try {
					const inviteCode = await sock.groupInviteCode(groupJid);
					return reply(
						"⚠️ সরাসরি Add করা যায়নি। এই Invite Link দিয়ে Join করো:\n\n" +
						"https://chat.whatsapp.com/" + inviteCode
					);
				} catch (error) {
					console.error("[ALLGROUP INVITE ERROR]", error);
					return reply(
						"❌ Add বা Invite Link তৈরি করা যায়নি। বটের ওই গ্রুপে Admin permission আছে কি না দেখো।"
					);
				}
			}

			if (action === "ban") {
				await updateGroup(groupJid, { banned: true });

				try {
					await sock.sendMessage(groupJid, {
						text: "🚫 This group has been banned."
					});
				} catch (error) {
					console.error("[ALLGROUP BAN NOTICE ERROR]", error);
				}

				await sock.groupLeave(groupJid);
				pendingPanels.delete(quotedMessageId);

				return reply(
					"╔══════════════╗\n" +
					"┃ 🚫 BAN SUCCESS\n" +
					"┃ 🆔 " + groupJid + "\n" +
					"╚══════════════╝"
				);
			}
		} catch (error) {
			console.error("[ALLGROUP REPLY ERROR]", error);
			return reply("❌ Reply Error:\n" + clean(error.message, 250));
		}
	}
};
