// Suara orang. Memakai suara bahasa Indonesia bawaan HP atau laptop; kalau tidak ada, tokoh bergumam dengan nada pria atau wanita.
import * as SU from './suara.js';
import { OP } from './orang.js';
const {max,min,random,hypot,round}=Math,SS=typeof window!=='undefined'&&window.speechSynthesis||null,pk=a=>a[random()*a.length|0];
const WANITA=/\b(Bu|Ibu|Mak|Mamak|Amak|Ebok|Omak|Oma|Nenek|Mbak|Uni|Kak Tiur|Mpok|Neng|Teh|Ratna|Mirna|Lan|Sri|Nita|Penjual gorengan|perempuan|wanita|istri)\b/i, TUA=/\b(Pak|Bu|Ibu|Oma|Nenek|Kakek|Koh|Mang|Mak|Mamak|Amak|Ebok|Omak)\b/;
// kenangan yang terdengar saat pemain bengong; {m} = panggilan untuk Ibu
const KENANGAN={
  biasa:['Kalau capek, duduk dulu, Nak. Dunia tidak lari ke mana-mana.','Dulu kamu takut gelap. {m} nyalakan lampu dapur sampai kamu tidur.','Jangan lupa makan, ya. {m} tahu kamu suka lupa.','{m} masih simpan sepatu kecilmu. Yang merah itu.','Setiap sore {m} masih lihat ke pagar.'],
  sedih:['Menangis saja, Nak. {m} tidak akan bilang siapa-siapa.','Kamu tidak harus kuat setiap hari.','Pulang bukan berarti kalah. Ingat itu.','{m} bangga. Bukan karena kamu berhasil. Karena kamu tetap berjalan.'],
  malam:['Sudah malam. Selimutnya ditarik sampai leher, ya.','{m} belum tidur. {m} sedang mendoakan kamu.','Bulan di sana sama dengan bulan di sini, Nak.'],
  hujan:['Hujan begini kamu dulu lari ke halaman, dan {m} pura-pura marah.','Jangan hujan-hujanan. Nanti siapa yang menjagamu di sana?'] };
export class Ucap{
  constructor(c,DR){ this.c=c;this.DR=DR;this.v=[];this.Q=[];this.kini=null;this.sm=0;this.sd=0;this.di=0;this.mimpi=0; if(SS){const f=()=>{this.v=SS.getVoices().filter(v=>/^(id|in)([-_]|$)/i.test(v.lang))};f();SS.addEventListener?.('voiceschanged',f)} document.addEventListener('visibilitychange',()=>{if(document.hidden)this.diam()}) }
  get nyala(){ return this.c.DT.ucap!==0&&SU.nyala&&!(this.c.G.uji&&!this.c.G.ujiSuara) }
  get asli(){ return this.v.length>0 }
  get bicara(){ return !!this.kini||this.Q.length>0 }
  // iPhone hanya mengizinkan suara setelah satu sentuhan
  mulai(){ if(!SS)return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;SS.speak(u);if(!this.v.length)this.v=SS.getVoices().filter(v=>/^(id|in)([-_]|$)/i.test(v.lang))}catch{} }
  // watak suara dari penampilan tokoh; nilainya tetap untuk orang yang sama
  watak(h){ const {c,DR}=this,S=DR.S; if(h===c.P){const w=S.sapa==='Mbak'||S.sapa!=='Bang'&&['cewek','hijab','ibu'].includes(S.g.t),u=DR.NS?.umur||24;return{w,n:.5,tua:u>=50}} if(h.wt)return h.wt; const g=h.g||{},o=g.o||0,w=['cewek','hijab','ibu'].includes(g.t);return h.wt={w,ibu:!!h.ibu,anak:!!(o&OP.anak)||g.sk===0,tua:!!(o&OP.uban)||g.t==='kakek'||!!h.ibu,n:((g.w?.[1]||7)*31+(g.w?.[0]||3)*17+round((g.s||1)*1000))%97/97} }
  dariNama(k){ const ibu=k===this.DR.PG_.mak;return{w:ibu||WANITA.test(k),ibu,tua:TUA.test(k)||ibu,n:[...String(k)].reduce((a,q)=>a+q.charCodeAt(0),0)%97/97} }
  suara(k){ const L=this.v,nm=v=>v.name.toLowerCase(),wan=v=>/female|damayanti|gadis|wanita|perempuan/.test(nm(v)),pri=v=>!wan(v)&&/\bmale\b|ardi|andika|pria|laki/.test(nm(v));const bagus=A=>A.find(v=>/enhanced|premium|natural|neural|siri/i.test(v.name+v.voiceURI))||A[0];const P=L.filter(pri),W=L.filter(v=>!pri(v));return k.w||k.anak||!P.length?{v:bagus(W.length?W:L),pri:0}:{v:bagus(P),pri:1} }
  nada(k,emo){ const d=(k.n-.5),s=this.suara(k);let p,r=1.02+d*.16; if(k.ibu){p=.9;r=.86}else if(k.anak){p=1.55+d*.2;r=1.08}else if(k.w)p=(k.tua?.88:1.1)+d*.22;else p=s.pri?(k.tua?.82:.98)+d*.2:(k.tua?.42:.58)+d*.16; if(k.tua&&!k.ibu)r-=.12; if(emo==='marah'){r+=.13;p+=.06}else if(emo==='sedih'||emo==='capek'){r-=.15;p-=.06}else if(emo==='senang'){r+=.05;p+=.07} return{p:max(.1,min(2,p)),r:max(.6,min(1.4,r)),v:s.v} }
  bersih(t){ return String(t).replace(/["“”]/g,'').replace(/Rp\s?(\d{1,3}(?:\.\d{3})+|\d+)/g,(_,n)=>{const x=+n.replace(/\./g,'');return x>=1e6&&x%1e5===0?String(x/1e6).replace('.',' koma ')+' juta rupiah':x>=1000&&x%1000===0?x/1000+' ribu rupiah':x+' rupiah'}).replace(/\bJl\./g,'Jalan').replace(/\bRT\b/g,'er te').replace(/\p{Extended_Pictographic}/gu,'').replace(/^\W*\.\.\./,'').replace(/\s+/g,' ').trim() }
  // pr: 2 percakapan utama, 1 adegan, 0 celetukan sekitar
  ucap(t,k,{pr=1,vol=1,emo,ganti}={}){ if(!this.nyala)return;t=this.bersih(t);if(t.length<2)return; if(pr===0&&(this.bicara||this.sm>0))return; if(ganti||this.kini&&this.kini.pr<pr)this.diam();this.Q=this.Q.filter(q=>q.pr>=pr);if(this.Q.length>2)this.Q.shift();this.Q.push({t:t.slice(0,260),k,pr,vol,emo});if(pr===0)this.sm=5+random()*4;this.lanjut() }
  lanjut(){ if(this.kini||!this.Q.length)return;const q=this.kini=this.Q.shift(),n=this.nada(q.k,q.emo),lama=q.t.length*78/n.r+500;let usai=0;const beres=()=>{if(usai)return;usai=1;clearTimeout(q.tm);if(this.kini===q)this.kini=null;if(!this.Q.length)SU.redam(0);this.lanjut()};q.beres=beres;SU.redam(q.pr?1:.35);
    if(SS&&n.v){const u=q.u=new SpeechSynthesisUtterance(q.t);u.voice=n.v;u.lang=n.v.lang;u.pitch=n.p;u.rate=n.r;u.volume=max(.05,min(1,q.vol));u.onend=beres;u.onerror=beres;q.tm=setTimeout(()=>{try{if(this.kini===q)SS.cancel()}catch{}beres()},lama*2+2500);setTimeout(()=>{if(usai||this.kini!==q)return;try{SS.resume?.();SS.speak(u)}catch{beres()}},this.baru?90:0);this.baru=0}
    else q.tm=setTimeout(beres,SU.gumam(q.t,{f:q.k.anak?330:q.k.w?(q.k.tua?185:215)+q.k.n*30:(q.k.tua?98:112)+q.k.n*28,w:q.k.w||q.k.anak,r:n.r,g:q.vol*(q.pr?.5:.3)})*1000+250) }
  diam(){ const q=this.kini;this.Q=[];this.kini=null;if(q){clearTimeout(q.tm);q.beres?.()}if(SS&&q?.u)try{SS.cancel();this.baru=1}catch{} SU.redam(0) }
  // menunggu sampai kalimat selesai, paling lama batas
  async selesai(batas=9000){ const t0=performance.now();while(this.bicara&&performance.now()-t0<batas)await this.DR.tunggu(90) }
  // balon kata di dunia
  dunia(h,t){ const {c,DR}=this,{P}=c;if(h.x===undefined||!h.g&&h!==P)return;const d=h===P?0:hypot(h.x-P.x,h.z-P.z);if(d>13)return;const utama=h===P||h.ibu||h.utama||h.staf||h.tet||h.diajak>0||DR.sibuk||DR.KG.aktif||!!h.musuh;this.ucap(t,this.watak(h),{pr:utama?1:0,vol:max(.25,1-d/15),emo:h.musuh||h.lg?'marah':h.emo}) }
  // lembar cerita: hanya kalimat dalam tanda kutip yang diucapkan
  lembar(k,j,t){ const A=[];for(const s of[j,...[].concat(t||[])])for(const m of String(s||'').matchAll(/"([^"]{2,240})"/g))A.push(m[1]);if(!A.length)return;const w=this.dariNama(String(k||''));this.diam();for(const s of A.slice(0,3))this.ucap(s,w,{pr:2}) }
  pilih(s){ const m=/^"([^"]{2,160})"/.exec(String(s||''));this.diam();if(m)this.ucap(m[1],this.watak(this.c.P),{pr:2}) }
  // suara hati: kalimat Ibu diucapkan Ibu, sisanya suara pemain yang pelan
  hati(t){ const {DR}=this,i=t.indexOf(': "'),nm=i>0?t.slice(0,i):'';if(nm&&(nm===DR.PG_.mak||nm==='Ibu')){this.ucap(t.slice(i+2),{w:1,ibu:1,tua:1,n:.5},{pr:2,emo:DR.R.r.hati<32?'sedih':null});return} if(this.sm>0)return;this.ucap(t,this.watak(this.c.P),{pr:0,vol:.5,emo:'capek'});this.sm=16 }
  // bengong: tidak bergerak, tidak bicara. Yang datang adalah suara Ibu.
  tick(dt){ this.sm=max(0,this.sm-dt);const {c,DR}=this,{P,D}=c,[ix,iy]=c.masukan(),sibuk=ix||iy||c.jeda()||P.kend||P.cari>0||DR.CK.h||DR.LK.buka||DR.LG.tempur||DR.KG.aktif||DR.sibuk&&!DR.K.aktif||DR.KS.a||DR.TG.a||DR.film; if(sibuk){this.di=0;if(this.mimpi>0)this.mimpi=min(this.mimpi,.6)}else this.di+=dt; if(this.mimpi>0)this.mimpi-=dt; this.sd-=dt;if(this.di>20&&this.sd<0&&this.nyalaCerita){this.kenang()} }
  get nyalaCerita(){ return !!this.DR.S.nasib&&!(this.c.G.uji&&!this.c.G.ujiSuara) }
  async kenang(){ const {c,DR}=this,{D}=c,R=DR.R.r,A=R.hati<38?KENANGAN.sedih:(D.hujan||0)>.3?KENANGAN.hujan:D.jam>=20||D.jam<4.5?KENANGAN.malam:KENANGAN.biasa;this.sd=75+random()*60;this.di=0;this.mimpi=11;let t=pk(A);if(t===this.kl)t=pk(A);this.kl=t;t=t.replace(/\{m\}/g,DR.PG_.mak);if(this.nyala)SU.senandungIbu();await DR.tunggu(this.nyala?3600:300);if(this.mimpi<=0)return;DR.batin(`${DR.PG_.mak}: "${t}"`);DR.R.beri({hati:3,sabar:2}) }
}
