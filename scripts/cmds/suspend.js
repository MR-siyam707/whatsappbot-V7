// AUTHOR: 𝐑𝐉 𝐬𝐢𝐲𝐚𝐦
// WhatsApp adaptation of the supplied suspend profile mockup.
import axios from "axios";
import crypto from "crypto";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { AUTHOR } from "../../config.js";

const CREDIT = "乛 M𝆠፝֟R ཐི༏ཋྀ JU𝆠፝֟W𝆠፝֟ELꜛཐི༏ཋྀ࿐";
const CREDIT_HASH = "8f74924e81a157abaf089d90717e48a4949617a7379d20a2df567cb0ab0dad81";
const sha = value => crypto.createHash("sha256").update(String(value), "utf8").digest("hex");
const creditOk = () => sha(CREDIT) === CREDIT_HASH;
const CREDIT_WARNING = "⛔ নোটিশ: এই কোডের ক্রেডিট পরিবর্তন করা হয়েছে!\nক্রেডিট বদলানোর কারণে কমান্ডটি বন্ধ করে দেওয়া হয়েছে।\nআবার চালু করতে আসল ক্রেডিট ফিরিয়ে দিন।";

async function downloadImage(url) {
  try {
    const response = await axios.get(url, { responseType: "arraybuffer", timeout: 20000, headers: { "User-Agent": "Mozilla/5.0" } });
    return await loadImage(Buffer.from(response.data));
  } catch { return null; }
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function drawCover(ctx, img, x, y, w, h) {
  const scale=Math.max(w/img.width,h/img.height), dw=img.width*scale, dh=img.height*scale;
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh); ctx.restore();
}
function fitText(ctx, text, maxW, size, weight="bold") {
  let s=size; ctx.font=`${weight} ${s}px sans-serif`;
  while(ctx.measureText(text).width>maxW && s>16){s-=2;ctx.font=`${weight} ${s}px sans-serif`;}
  let result=text;
  if(ctx.measureText(result).width>maxW){while(result.length>1&&ctx.measureText(result+"…").width>maxW)result=result.slice(0,-1);result+="…";}
  return result;
}
function makeImage({name,avatar}) {
  const W=737,H=1690,canvas=createCanvas(W,H),ctx=canvas.getContext("2d");
  ctx.textBaseline="alphabetic";ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);
  const time=new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Dhaka"});
  ctx.fillStyle="#222";ctx.font="26px sans-serif";ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText(time,34,26);
  ctx.strokeStyle="#222";ctx.lineWidth=3;rr(ctx,640,14,44,22,5);ctx.stroke();ctx.fillStyle="#222";ctx.fillRect(648,19,14,12);
  ctx.strokeStyle="#111";ctx.lineWidth=6;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(56,80);ctx.lineTo(38,98);ctx.lineTo(56,116);ctx.stroke();
  ctx.fillStyle="#111";ctx.textAlign="center";ctx.fillText(fitText(ctx,name,400,36),W/2,98);
  ctx.lineWidth=5;ctx.beginPath();ctx.arc(680,94,18,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(693,108);ctx.lineTo(706,121);ctx.stroke();
  const cy=148,ch=267;
  if(avatar){ctx.globalAlpha=0.35;drawCover(ctx,avatar,0,cy,W,ch);ctx.globalAlpha=1;}
  else {const g=ctx.createLinearGradient(0,cy,W,cy+ch);g.addColorStop(0,"#1b3a6b");g.addColorStop(1,"#4a90d9");ctx.fillStyle=g;ctx.fillRect(0,cy,W,ch);}
  const px=152,py=372,pr=124;ctx.beginPath();ctx.arc(px,py,pr+6,0,Math.PI*2);ctx.fillStyle="#e4e6eb";ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(px,py,pr,0,Math.PI*2);ctx.clip();
  if(avatar)drawCover(ctx,avatar,px-pr,py-pr,pr*2,pr*2);else{ctx.fillStyle="#bbb";ctx.fillRect(px-pr,py-pr,pr*2,pr*2);}ctx.restore();
  ctx.fillStyle="#111";ctx.textAlign="left";ctx.textBaseline="alphabetic";ctx.fillText(fitText(ctx,name,680,42),24,548);
  ctx.fillStyle="#0a5fd8";rr(ctx,23,611,302,67,14);ctx.fill();ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 34px sans-serif";ctx.fillText("Add friend",185,656);
  ctx.fillStyle="#e4e6eb";rr(ctx,342,611,274,67,14);ctx.fill();ctx.fillStyle="#111";ctx.fillText("Message",490,656);
  ctx.fillStyle="#e4e6eb";rr(ctx,633,611,83,67,14);ctx.fill();ctx.fillStyle="#111";ctx.font="bold 40px sans-serif";ctx.fillText("···",674,652);
  ctx.fillStyle="#cfd2d6";ctx.fillRect(0,703,W,6);ctx.fillStyle="#0a5fd8";ctx.fillRect(0,792,90,4);ctx.font="bold 32px sans-serif";ctx.textAlign="left";ctx.fillText("Posts",78,760);
  ctx.fillStyle="#e4e6eb";ctx.beginPath();ctx.arc(42,837,17,0,Math.PI*2);ctx.fill();ctx.fillStyle="#111";ctx.font="bold 34px sans-serif";ctx.fillText("Posts",24,932);
  ctx.fillStyle="#3b78c4";rr(ctx,292,1043,140,105,10);ctx.fill();ctx.fillStyle="#2f66ab";rr(ctx,292,1043,62,22,8);ctx.fill();
  ctx.strokeStyle="#111";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(335,1030);ctx.lineTo(335,998);ctx.lineTo(400,998);ctx.lineTo(444,1040);ctx.lineTo(444,1118);ctx.stroke();
  ctx.fillStyle="#111";ctx.textAlign="center";ctx.font="bold 46px sans-serif";ctx.fillText("No Posts or Tags",W/2,1213);ctx.fillStyle="#65676b";ctx.font="32px sans-serif";ctx.fillText("Be the first to write or share something.",W/2,1277);
  ctx.fillStyle="#d9dbde";ctx.fillRect(0,1330,W,H-1330);ctx.fillStyle="rgba(0,0,0,0.5)";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="#fff";rr(ctx,91,733,555,243,26);ctx.fill();ctx.fillStyle="#111";ctx.font="bold 33px sans-serif";ctx.fillText("This content isn't available right",W/2,793);ctx.fillText("now",W/2,840);
  ctx.fillStyle="#0866ff";rr(ctx,119,880,497,66,14);ctx.fill();ctx.fillStyle="#fff";ctx.font="bold 34px sans-serif";ctx.fillText("OK",W/2,924);
  return canvas.toBuffer("image/jpeg",0.92);
}
function normalizeJid(v){return String(v||"").trim().replace(/:\\d+(?=@)/,"");}
async function getName(sock, groupJid, targetJid, fallback) {
  const cache=globalThis.whatsappContactNames, key=normalizeJid(targetJid).toLowerCase();
  if(cache instanceof Map&&cache.get(key))return cache.get(key);
  if(groupJid?.endsWith("@g.us")){
    try{const md=await sock.groupMetadata(groupJid);const p=md.participants?.find(x=>[x.id,x.lid,x.phoneNumber].filter(Boolean).some(v=>normalizeJid(v)===key));if(p?.name||p?.notify)return p.name||p.notify;}catch{}
  }
  return fallback||targetJid.split("@")[0]||"WhatsApp User";
}
export default {
  config:{
    name:"suspend",aliases:["sus"],version:"1.1.0",author:AUTHOR,
    role:"USER",shortDescription:"রিপ্লাই করা WhatsApp ব্যবহারকারীর নামে সাসপেন্ড ছবি বানায়",
    longDescription:"Reply বা mention করা সদস্যের WhatsApp profile picture দিয়ে supplied suspend-style mockup তৈরি করে।",
    category:"FUN",usage:",suspend (কারো মেসেজে reply করে)",cooldown:5
  },
  onStart:async({sock,jid,senderJid,senderAltJid,pushName,mentionedJid=[],quotedSenderJid,isGroup,reply})=>{
    if(!creditOk())return reply(CREDIT_WARNING);
    const target=normalizeJid(quotedSenderJid||mentionedJid[0]||"");
    if(!target)return reply("⚠️ যাকে সাসপেন্ড করবেন তার মেসেজে Reply করে লিখুন: ,suspend");
    try{
      const name=await getName(sock,isGroup?jid:"",target,target===senderJid?pushName:"");
      let avatar=null;
      try{
        let profileJid=target;
        if(target.endsWith("@lid"))profileJid=await sock.signalRepository?.lidMapping?.getPNForLID?.(target)||target;
        const url=await sock.profilePictureUrl(profileJid,"image");
        if(url)avatar=await downloadImage(url);
      }catch{}
      const buffer=makeImage({name,avatar});
      return await sock.sendMessage(jid,{image:buffer});
    }catch(error){
      console.error("[SUSPEND]",error);
      return reply(`❌ ছবি বানানো যায়নি\n${String(error.message||error).slice(0,200)}`);
    }
  }
};
