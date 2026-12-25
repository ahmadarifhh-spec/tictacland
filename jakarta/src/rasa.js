// Rasa: kebutuhan tubuh dan perasaan pemain. Semua nilai 0 sampai 100, makin tinggi makin baik.
import * as SU from './suara.js';
const {min,max,random,abs,sin,round,hypot}=Math, jepit=v=>max(0,min(100,v)), pilih=a=>a[random()*a.length|0];
export const KEB=[['kenyang','Perut'],['segar','Tidur'],['bersih','Badan'],['hati','Hati'],['sabar','Sabar'],['teman','Teman'],['mesra','Kasih']];
// nama perasaan, wajah [alis, mulut, mata, pipi], warna
export const EMO={ tenang:['Tenang',[0,.35,1,0],'#8fd0c4'], senang:['Senang',[-.15,1,1,.5],'#ffd257'], kasmaran:['Kasmaran',[-.25,.9,.85,1],'#ff9ab0'], lapar:['Lapar',[.35,-.45,.8,0],'#ffb057'], ngantuk:['Ngantuk',[-.2,-.1,.22,0],'#a9b4e8'], capek:['Capek',[-.4,-.35,.5,.7],'#e8b48a'], sedih:['Sedih',[-.75,-.8,.6,0],'#7fb0e6'], marah:['Marah',[.95,-.6,.8,.8],'#ff6a55'], sepi:['Kesepian',[-.5,-.4,.7,0],'#9aa9c0'], rindu:['Rindu disayang',[-.45,-.2,.75,.3],'#f0a6c0'], risih:['Gerah, lengket',[.4,-.3,.75,.3],'#b9b27a'], takut:['Tegang',[-.8,-.5,1.25,0],'#c9a6ff'] };
export function wajah(e,z=34){ const [,f,w]=EMO[e]||EMO.tenang,[al,mu,ma,pi]=f; const by=al*2.6; return `<svg viewBox="0 0 40 40" width="${z}" height="${z}" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="${w}"/>${pi?`<g fill="#e0503a" opacity="${pi*.35}"><circle cx="9.5" cy="23.5" r="3.6"/><circle cx="30.5" cy="23.5" r="3.6"/></g>`:''}<g fill="#1b2430"><ellipse cx="13.6" cy="18.5" rx="2.2" ry="${2.9*ma}"/><ellipse cx="26.4" cy="18.5" rx="2.2" ry="${2.9*ma}"/></g><g fill="none" stroke="#1b2430" stroke-width="2" stroke-linecap="round"><path d="M9.5 ${12-by*.6}L16.5 ${12+by*.6}M30.5 ${12-by*.6}L23.5 ${12+by*.6}"/><path d="M13.5 ${28-mu*1.6}Q20 ${28+mu*6} 26.5 ${28-mu*1.6}"/></g></svg>` }

const BATIN={
 lapar:['Perutku bunyi terus.','Bau sate dari mana, ya. Tega sekali.','Dari tadi belum makan yang benar.','Kalau Ibu tahu aku telat makan, pasti diomeli.'],
 ngantuk:['Mata berat sekali.','Kasur di kos manggil-manggil.','Lima menit saja, merem sebentar.','Aku sudah tidak kuat melek.'],
 capek:['Napasku habis.','Istirahat dulu. Pelan-pelan.','Kaki rasanya mau copot.'],
 sedih:['Kenapa hari ini berat sekali.','Semua orang kelihatan punya tujuan. Aku?','Aku kangen rumah.','Tidak apa-apa. Pelan-pelan saja.','Kota sebesar ini, kok rasanya kosong.'],
 marah:['Sabar. Sabar. Tarik napas.','Jakarta memang menguji orang.','Kalau ada yang nyenggol lagi, awas saja.','Panas, macet, berisik. Cukup!'],
 sepi:['Kapan terakhir kali aku ngobrol lama dengan orang?','Sepuluh juta orang, dan aku sendirian.','Ingin ada yang tanya, sudah makan belum.'],
 rindu:['Enak kali ya, kalau ada yang menunggu di rumah.','Lagu ini mengingatkanku pada seseorang.','Tangan ini sudah lama tidak digenggam.'],
 risih:['Badanku lengket semua. Harus mandi.','Aduh, bau matahari.'],
 takut:['Jangan lari ke jalan buntu.','Jantungku mau copot.','Tenang. Belok, lalu sembunyi.'],
 senang:['Hari ini enak juga.','Ternyata Jakarta bisa seindah ini.','Kalau begini terus, aku betah.','Aku mau ingat hari ini.'],
 kasmaran:['Kenapa aku senyum-senyum sendiri.','Baru ketemu, sudah kangen.','Dia lagi apa, ya.'],
 pagi:['Pagi, Jakarta. Mari kita coba lagi.','Udara pagi begini, sebentar lagi juga hilang.','Bau nasi uduk. Pagi yang benar.'],
 senja:['Lihat langitnya. Sayang kalau cuma dilewati.','Senja di sini selalu buru-buru.','Cahaya begini, semua orang jadi kelihatan cantik.'],
 malam:['Lampu-lampu ini tidak pernah tidur.','Malam begini kota rasanya milikku.','Pulang, atau jalan sebentar lagi?'],
 hujan:['Hujan. Wangi tanahnya mirip kampung.','Basah, ya sudahlah.','Dulu aku suka hujan-hujanan.'],
 macet:['Tidak gerak sama sekali.','Umurku habis di lampu merah.'] };

export class Rasa{ constructor(c){ this.c=c; const d=c.DT.diri||(c.DT.diri={}); this.S=d; d.r=Object.assign({segar:78,bersih:72,hati:62,sabar:72,teman:46,mesra:40},d.r); d.hari??=1; d.catat??={}; d.total??={}; this.napas=100;this.j0=null;this.emosi='tenang';this.tb=14;this.ts=3;this.tg=0;this.cepat=1;this.kelopak=0;this.kasmaran=0;this.v={m:0,s:0,k:0,l:0} }
  get r(){ return this.S.r }
  isi(k,n){ const {P}=this.c; if(k==='kenyang')P.energi=jepit(P.energi+n);else this.r[k]=jepit(this.r[k]+n) }
  nilai(k){ return k==='kenyang'?this.c.P.energi:this.r[k] }
  beri(o){ for(const k in o)this.isi(k,o[k]) }
  hitung(k,n=1){ const a=this.S.catat,b=this.S.total;a[k]=(a[k]||0)+n;b[k]=(b[k]||0)+n }
  ingat(t){ const a=this.S.catat.ingat||(this.S.catat.ingat=[]);if(!a.includes(t)&&a.length<7)a.push(t) }
  // kejadian di dunia -> perasaan
  peristiwa(n,x){ const E={ makan:[{hati:4,sabar:3}],misi:[{hati:9,sabar:4,segar:-3}],tangkap:[{hati:-14,sabar:-12}],serempet:[{hati:-6,sabar:-15}],tabrak:[{sabar:-6,hati:-2}],pukul:[{sabar:9,hati:-9}],tabrakorang:[{hati:-15,sabar:-4}],obrol:[{teman:8,hati:2}],gabung:[{teman:20,hati:8,sabar:9}],kucing:[{hati:7,sabar:6}],foto:[{hati:5}],klakson:[{sabar:-3}],kereta:[{hati:-5,sabar:-8}] }[n]; if(E)this.beri(E[0]); this.hitung(n);
    const B={pukul:['Kenapa aku begini. Itu bukan aku.','Tanganku gemetar. Aku menyesal.'],tabrakorang:['Ya Tuhan. Semoga dia tidak apa-apa.'],serempet:['Sakit. Tidak ada yang berhenti menolong.'],tangkap:['Malu sekali. Semoga Ibu tidak dengar.'],kucing:['Makhluk kecil ini tidak menuntut apa-apa.'],misi:['Capek, tapi ada hasilnya.','Satu lagi beres. Aku bisa.']}[n]; if(B)setTimeout(()=>this.batin(pilih(B)),n==='tangkap'?5600:1800);
    if(x)this.ingat(x) }
  batin(t){ if(!t||this.c.sibuk?.())return; this.c.batin(t);this.tb=26+random()*24 }
  // waktu berlalu: h jam permainan
  lewat(h,tidur){ if(!(h>0))return; const r=this.r,{P,D}=this.c; if(tidur){ const pb=this.S.perabot||{};r.segar=jepit(r.segar+h*(pb.kasur?15.5:12.5));if(pb.lampu)r.hati=jepit(r.hati+h*1.1);P.energi=jepit(P.energi-h*2.6);r.bersih=jepit(r.bersih-h*(pb.kipas?.2:1));r.sabar=jepit(r.sabar+h*6);r.hati=jepit(r.hati+(52-r.hati)*min(1,h*.05));r.teman=jepit(r.teman-h*.7);r.mesra=jepit(r.mesra-h*.5);this.napas=100;return }
    P.energi=jepit(P.energi-h*3);r.segar=jepit(r.segar-h*(r.segar<22?2.2:3.5));r.bersih=jepit(r.bersih-h*(3+(D.hujan>.3&&!this.c.teduh?.()?9:0)));r.teman=jepit(r.teman-h*2.3);r.mesra=jepit(r.mesra-h*1.3);
    const buruk=['kenyang','segar','bersih','teman','mesra'].reduce((a,k)=>a+max(0,24-this.nilai(k))/24,0); r.sabar=jepit(r.sabar+h*(r.sabar<70?5:-1)-buruk*h*3.2); r.hati=jepit(r.hati+h*((58-r.hati)*.045)-buruk*h*2.6) }
  pilihEmosi(){ const {P}=this.c,r=this.r,A=[['tenang',.16]]; const k=(n,v,b)=>{if(v<b)A.push([n,.2+(b-v)/b])}; k('marah',r.sabar,30);k('sedih',r.hati,32);k('lapar',P.energi,28);k('ngantuk',r.segar,20);k('sepi',r.teman,17);k('rindu',r.mesra,13);k('risih',r.bersih,20); if(this.napas<24)A.push(['capek',1.15]); if(P.cari>0)A.push(['takut',1.1]); if(r.hati>74&&r.sabar>45)A.push(['senang',.3+(r.hati-74)/60]); if(this.kasmaran>0)A.push(['kasmaran',.75]); A.sort((a,b)=>b[1]-a[1]);return A[0] }
  perbarui(dt){ const c=this.c,{P,D,G,L}=c,r=this.r,g=c.grade; if(this.j0===null)this.j0=D.jam; let h=D.jam-this.j0;if(h<-12){h+=24;this.S.hari++;this.S.baru=1;c.hariBaru?.()} this.j0=D.jam; if(h>0&&h<9)this.lewat(h); this.kasmaran=max(0,this.kasmaran-dt);
    // napas saat berlari
    const lari=P.kaki&&P.laju>4; this.napas=jepit(this.napas+dt*(lari?-(6.5+(r.segar<30?4:0)+(P.energi<25?3:0))*(1-(this.S.fit||0)*.006):P.laju>.5?6:12)); if(this.napas<6)this.engap=1;if(this.napas>38)this.engap=0; this.bisaLari=!this.engap;
    // macet dan klakson menggerus sabar
    if(P.kend&&abs(P.kend.v)<1.4&&!P.kunci){ let ada=0;for(const m of L.mob){const dx=m.x-P.x,dz=m.z-P.z,d=hypot(dx,dz);if(d<13&&(dx*sin(P.r)+dz*Math.cos(P.r))>d*.6){ada=1;break}} this.macet=ada?(this.macet||0)+dt:0; if(this.macet>6){r.sabar=jepit(r.sabar-dt*.9);if(this.macet>9&&!this.mc){this.mc=1;this.batin(pilih(BATIN.macet));this.hitung('macet');this.ingat('terjebak macet')}} }else{this.macet=0;this.mc=0}
    if((this.tg-=dt)<0){ this.tg=.5;const [e,k]=this.pilihEmosi();if(e!==this.emosi){this.emosi=e;this.tb=min(this.tb,2.5+random()*3)}this.kuat=min(1,k) }
    const e=this.emosi; P.emo=e==='sepi'||e==='rindu'?'sedih':e==='risih'||e==='takut'||e==='tenang'?null:e==='kasmaran'?'senang':e;
    const lem=max(0,(22-P.energi)/22,(20-r.segar)/20,(18-r.hati)/26); this.cepat=(1-.3*lem)*(e==='marah'?1.06:1)*(this.engap?.82:1);
    // suara tubuh
    if((this.ts-=dt)<0&&!c.sibuk?.()){ this.ts=9+random()*9; if(this.engap||this.napas<30){SU.ngos();this.ts=1.25} else if(e==='takut'||e==='marah'&&r.sabar<18){SU.jantung(.22);this.ts=e==='takut'?.72:.95} else if(e==='lapar')SU.perut(); else if(e==='ngantuk'){SU.nguap();this.ts=14+random()*8} else if(e==='sedih'&&r.hati<16)SU.isak(); else if(e==='senang'||e==='kasmaran'){if(random()<.5)SU.senandung();this.ts=26+random()*20} }
    // suara hati
    if((this.tb-=dt)<0){ const j=D.jam,A=e!=='tenang'?BATIN[e]:D.hujan>.4?BATIN.hujan:j>=5&&j<8?BATIN.pagi:j>=16.4&&j<18.4?BATIN.senja:j>=19.5||j<3?BATIN.malam:null; if(A&&random()<.85)this.batin(pilih(A)); this.tb=(e==='tenang'?48:30)+random()*28 }
    // mata: marah memerah, sedih memudar, kantuk menutup
    const v=this.v,m=min(1,dt*1.6),den=e==='marah'||e==='takut'?.75+.25*sin(performance.now()/(e==='takut'?115:190)):1; v.m+=((e==='marah'?min(1,(30-r.sabar)/22+.25):0)*den-v.m)*m;v.s+=(max(0,min(1,(34-r.hati)/30))-v.s)*m;v.l+=(max(0,min(1,(20-P.energi)/20))*.7+(e==='takut'?.45*den:0)-v.l)*m;
    const kn=max(0,(13-r.segar)/13)*.75; this.tk=(this.tk||0)-dt; if(kn>.05&&this.tk<0){this.tk=2.2+random()*6*(1.2-kn);this.kd=.35+kn*1.1;this.k0=this.kd} let kel=kn*.16; if(this.kd>0){this.kd-=dt;kel=max(kel,sin(max(0,this.kd/this.k0)*Math.PI)*(.35+kn*.6))} this.kelopak+=(kel-this.kelopak)*min(1,dt*14);
    if(g){ g.rasa.value.set(v.m,v.s,kn*.8+(this.engap?.25:0),v.l);if(!c.sibuk?.())g.tepi.value=this.kelopak;g.larut.value=min(1,kn*.55+(this.kd>0?kn*.5:0)+(P.energi<8?.3:0)) }
    // batas tubuh
    if(!P.kunci&&P.kaki&&!P.kend&&!(P.cari>0)&&!c.sibuk?.()){ if(r.segar<=.5)c.tumbang('tidur');else if(P.energi<=.2&&(this.lp=(this.lp||0)+dt)>40){this.lp=0;c.tumbang('lapar')} }
  } }
