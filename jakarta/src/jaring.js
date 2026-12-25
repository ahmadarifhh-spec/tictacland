// Penilaian pemain di jaringan publik Nostr: tanpa akun, tanpa server sendiri.
// Tiap peramban punya kunci acak sendiri, dan satu kunci hanya punya satu penilaian (kiriman baru menggantikan yang lama; jenis 30078, NIP-78).
export const SERVER=['wss://relay.damus.io','wss://nos.lol','wss://relay.primal.net','wss://nostr.mom'], KUNCI='anak-rantau:nilai:v2';
const hex=b=>[...b].map(v=>v.toString(16).padStart(2,'0')).join(''), bin=h=>Uint8Array.from(h.match(/../g),v=>parseInt(v,16)), SIMPAN='anakrantau-kunci';
const lib=()=>import('../vendor/noble/secp256k1.js');
export async function kunci(){ const S=await lib();let k=null;try{k=localStorage.getItem(SIMPAN)}catch{} if(!/^[0-9a-f]{64}$/.test(k||'')){k=hex(S.utils.randomSecretKey());try{localStorage.setItem(SIMPAN,k)}catch{}}return k }
export async function tanda(k,jenis,tags,isi,w=Math.floor(Date.now()/1000)){ const S=await lib(),sk=bin(k),pubkey=hex(S.schnorr.getPublicKey(sk)),e={pubkey,created_at:w,kind:jenis,tags,content:isi},id=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([0,pubkey,w,jenis,tags,isi]))));e.id=hex(id);e.sig=hex(await S.schnorr.signAsync(id,sk));return e }
// satu sambungan singkat; f(pesan, selesai) memutuskan kapan cukup
const sambung=(u,kirim,f,ms)=>new Promise(ok=>{ let w,beres=0;const t=setTimeout(()=>selesai(null),ms),selesai=v=>{if(beres)return;beres=1;clearTimeout(t);try{w?.close()}catch{}ok(v)};try{w=new WebSocket(u)}catch{selesai(null);return} w.onopen=()=>w.send(JSON.stringify(kirim));w.onerror=()=>selesai(null);w.onclose=()=>selesai(null);w.onmessage=m=>{let d;try{d=JSON.parse(m.data)}catch{return}f(d,selesai)} });
// jumlah server yang menerima
export async function siar(e,ms=9000){ const R=await Promise.all(SERVER.map(u=>sambung(u,['EVENT',e],(d,s)=>{if(d[0]==='OK'&&d[1]===e.id)s(d[2]===true)},ms)));return R.filter(v=>v===true).length }
export const kirimNilai=async(isi,d=KUNCI)=>siar(await tanda(await kunci(),30078,[['d',d],['t','anak-rantau']],JSON.stringify(isi)));
// penilaian terbaru dari tiap pemain; tersambung=0 berarti tidak ada server yang menjawab
export async function ambilNilai(d=KUNCI,ms=7000){ const M=new Map,R=await Promise.all(SERVER.map((u,i)=>{const id='ar'+i;return sambung(u,['REQ',id,{kinds:[30078],'#d':[d],limit:500}],(p,s)=>{if(p[0]==='EVENT'&&p[1]===id){const e=p[2];if(e?.kind===30078&&typeof e.pubkey==='string'&&(e.tags||[]).some(t=>t[0]==='d'&&t[1]===d)){const a=M.get(e.pubkey);if(!a||a.created_at<e.created_at)M.set(e.pubkey,e)}}else if(p[0]==='EOSE')s(true)},ms)}));
  const L=[];for(const e of M.values()){let q;try{q=JSON.parse(e.content)}catch{continue}const n=Math.round(+q?.n);if(!(n>=1&&n<=5))continue;L.push({n,j:String(q.j||'').slice(0,20),t:String(q.t||'').slice(0,600),l:String(q.l||'').slice(0,140),w:+e.created_at||0,id:e.id})}
  return{L:L.sort((a,b)=>b.w-a.w),tersambung:R.filter(Boolean).length} }
export const rata=A=>A.length?A.reduce((a,b)=>a+b.n,0)/A.length:0;
