// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp-compatible adaptation of the supplied up2 command.
import os from "os";
import axios from "axios";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

const fmtUptime = sec => {
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600);
  const m = Math.floor(sec % 3600 / 60), s = Math.floor(sec % 60);
  return `${d ? d + "d " : ""}${h}h ${m}m ${s}s`;
};
const fmtBytes = bytes => (bytes / 1048576).toFixed(0) + " MB";
function detectHost() {
  const e = process.env;
  if (e.RENDER || e.RENDER_SERVICE_ID) return "Render";
  if (e.RAILWAY_ENVIRONMENT || e.RAILWAY_PROJECT_ID) return "Railway";
  if (e.REPL_ID || e.REPL_SLUG) return "Replit";
  if (e.DYNO) return "Heroku";
  if (e.KOYEB_APP_NAME) return "Koyeb";
  if (e.FLY_APP_NAME) return "Fly.io";
  if (e.PROJECT_DOMAIN) return "Glitch";
  if (e.VERCEL) return "Vercel";
  if (e.CODESPACES) return "GitHub Codespaces";
  if (e.PTERODACTYL_SERVER_UUID || e.P_SERVER_UUID) return "Pterodactyl Panel";
  return `${os.type()} (${os.platform()})`;
}
async function getPing() {
  const start = Date.now();
  try {
    await axios.get("https://www.google.com/generate_204", { timeout: 8000, validateStatus: () => true });
    return Date.now() - start;
  } catch { return -1; }
}
export default {
  config: {
    name: "up2", aliases: ["status2"], version: "1.1.0", author: AUTHOR,
    role: "USER", shortDescription: "Hacker-style bot status card",
    longDescription: "Uptime, host, RAM এবং ping-সহ status card দেখায়।",
    category: "SYSTEM", usage: ",up2", cooldown: 10
  },
  onStart: async ({ sock, jid, senderJid, senderAltJid, pushName, reply }) => {
    try {
      const uptime = process.uptime(), host = detectHost(), ping = await getPing();
      const started = new Date(Date.now() - uptime * 1000).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", hour12: true });
      const total = os.totalmem(), free = os.freemem();
      const used = Math.round((total - free) / total * 100), botRam = process.memoryUsage().rss;
      const W = 1000, H = 680, green = "#00ff66";
      const canvas = createCanvas(W, H), ctx = canvas.getContext("2d");
      ctx.fillStyle = "#010a04"; ctx.fillRect(0, 0, W, H);
      const chars = "01アイウエオカキクケコサシスセソ$#<>/{}";
      ctx.font = "16px monospace";
      for (let x = 0; x < W; x += 18) {
        const len = 6 + Math.floor(Math.random() * 22), y0 = Math.floor(Math.random() * (H / 18)) * 18;
        for (let i = 0; i < len; i++) {
          const y = y0 + i * 18; if (y > H) break;
          ctx.fillStyle = `rgba(0,255,102,${(0.05 + i / len * 0.35).toFixed(2)})`;
          ctx.fillText(chars[Math.floor(Math.random() * chars.length)], x, y);
        }
      }
      ctx.strokeStyle = "rgba(0,255,102,0.06)";
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
      const px=50, py=40, pw=900, ph=600;
      ctx.fillStyle="rgba(0,12,5,0.85)"; ctx.fillRect(px,py,pw,ph);
      ctx.shadowColor=green; ctx.shadowBlur=18; ctx.strokeStyle=green; ctx.lineWidth=2; ctx.strokeRect(px,py,pw,ph); ctx.shadowBlur=0;
      ctx.fillStyle="rgba(0,255,102,0.12)"; ctx.fillRect(px,py,pw,54);
      ctx.fillStyle=green; ctx.font="bold 30px monospace"; ctx.fillText(">_ BOT SYSTEM STATUS",px+20,py+37);
      ["#ff4d4d","#ffd24d",green].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(px+pw-70+i*24,py+27,8,0,Math.PI*2);ctx.fill();});
      const rows=[
        ["HOST",host,"#00e5ff"],["UPTIME",fmtUptime(uptime),"#ffd24d"],["STARTED",started,"#ff5ce1"],
        ["RAM FREE",`${fmtBytes(free)} / ${fmtBytes(total)} (${used}% used)`,green],
        ["BOT RAM",fmtBytes(botRam),"#ff9f43"],["PING",ping>=0?`${ping} ms`:"N/A","#ff5c7a"]
      ];
      let y=py+110;
      for(const [k,v,c] of rows){ctx.fillStyle=c;ctx.font="bold 28px monospace";ctx.fillText(`[ ${k} ]`,px+30,y);ctx.fillText(`: ${v}`,px+270,y);y+=62;}
      const bx=px+270,by=y-30,bw=460,bh=16;
      ctx.strokeStyle=green;ctx.lineWidth=1.5;ctx.strokeRect(bx,by,bw,bh);
      ctx.fillStyle=used>85?"#ff4d4d":green;ctx.fillRect(bx+2,by+2,(bw-4)*used/100,bh-4);
      const fy=py+ph-85;ctx.strokeStyle="rgba(0,255,102,0.35)";ctx.beginPath();ctx.moveTo(px+20,fy);ctx.lineTo(px+pw-20,fy);ctx.stroke();
      let avatar=null;
      try {
        const profileUrl=await sock.profilePictureUrl(senderAltJid||senderJid,"image");
        const response=await axios.get(profileUrl,{responseType:"arraybuffer",timeout:10000});
        avatar=await loadImage(Buffer.from(response.data));
      } catch {}
      if(avatar){const ax=px+30,ay=fy+14,size=54;ctx.save();ctx.beginPath();ctx.arc(ax+size/2,ay+size/2,size/2,0,Math.PI*2);ctx.clip();ctx.drawImage(avatar,ax,ay,size,size);ctx.restore();ctx.strokeStyle=green;ctx.lineWidth=2;ctx.beginPath();ctx.arc(ax+size/2,ay+size/2,size/2,0,Math.PI*2);ctx.stroke();}
      ctx.fillStyle="#00e5ff";ctx.font="14px sans-serif";ctx.fillText("REQUESTED BY",px+100,fy+38);
      ctx.fillStyle="#fff";ctx.font="20px sans-serif";const name=String(pushName||"User");ctx.fillText(name.length>26?name.slice(0,25)+"…":name,px+100,fy+62);
      ctx.textAlign="right";ctx.fillStyle="#ff9f43";ctx.font="14px sans-serif";ctx.fillText("CREDIT",px+pw-30,fy+38);
      ctx.fillStyle="#ffd24d";ctx.font="22px sans-serif";ctx.fillText("সিয়াম হাসান",px+pw-30,fy+62);ctx.textAlign="left";
      ctx.fillStyle="rgba(0,0,0,0.15)";for(let sy=0;sy<H;sy+=4)ctx.fillRect(0,sy,W,1);
      const caption=`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🖥️ 𝐇𝐎𝐒𝐓: ${host}
» ⏱️ 𝐔𝐏𝐓𝐈𝐌𝐄: ${fmtUptime(uptime)}
» 📶 𝐏𝐈𝐍𝐆: ${ping>=0?`${ping} ms`:"N/A"}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return await sock.sendMessage(jid,{image:canvas.toBuffer("image/png"),caption});
    } catch(error) {
      console.error("[UP2]",error);
      return reply("» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ Status card তৈরি করতে সমস্যা হয়েছে\n» 🔄 আবার চেষ্টা করুন\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");
    }
  }
};
