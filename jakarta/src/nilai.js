// Nilai dan komentar pemain. Disimpan sebagai Issue di repositori game ini, jadi tidak butuh server sendiri.
// Pemilik repositori menyembunyikan komentar dari game dengan menutup Issue-nya sebagai "not planned", atau menghapusnya.
const REPO='ahmadarifhh-spec/tictacland', API=`https://api.github.com/repos/${REPO}/issues?state=all&per_page=100&sort=created&direction=desc`, POLA=/^\[Anak Rantau ([1-5])\/5\]\s*(.*)$/;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}, bintang=n=>'★'.repeat(n)+'☆'.repeat(5-n);
// Issue mentah menjadi komentar; yang bukan berasal dari panel ini diabaikan
export function baca(L){ const A=[];for(const i of Array.isArray(L)?L:[]){if(i.pull_request||i.state_reason==='not_planned')continue;const m=POLA.exec(i.title||'');if(!m)continue;const isi=String(i.body||'').split('\n---')[0].trim();A.push({n:+m[1],j:m[2].slice(0,40),t:isi.slice(0,600),o:String(i.user?.login||'pemain'),w:String(i.created_at||'').slice(0,10)})}return A }
export const rata=A=>A.length?A.reduce((a,b)=>a+b.n,0)/A.length:0;
export function alamat(n,j,t,info){ const q=new URLSearchParams({title:`[Anak Rantau ${n}/5] ${j}`,body:`${t}\n\n---\n${info}`});return`https://github.com/${REPO}/issues/new?${q}` }
export function pasangNilai(info){
  const d=document.getElementById('nilai'),bt=d.querySelector('.bt'),teks=d.querySelector('textarea'),krm=d.querySelector('.kirim'),ket=d.querySelector('.ket'),daf=d.querySelector('.daftarN'),rt=d.querySelector('.rata');let n=0,j='Saran',asal=null,muat=0;
  const B=[1,2,3,4,5].map(i=>{const b=el('button','','★');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-label',i+' bintang');b.addEventListener('click',()=>{n=i;seg()});bt.append(b);return b}), J=[...d.querySelectorAll('[data-jenis]')];
  const seg=()=>{B.forEach((b,i)=>{b.classList.toggle('pilihB',i<n);b.setAttribute('aria-checked',String(i+1===n))});J.forEach(b=>{const a=b.dataset.jenis===j;b.classList.toggle('aktif',a);b.setAttribute('aria-pressed',String(a))})};
  J.forEach(b=>b.addEventListener('click',()=>{j=b.dataset.jenis;seg()}));seg();
  const ambil=async()=>{ if(muat)return;muat=1;daf.replaceChildren(el('p','','Memuat komentar…'));rt.textContent='';try{const r=await fetch(API,{headers:{accept:'application/vnd.github+json'}});if(!r.ok)throw Error(r.status);const A=baca(await r.json());daf.replaceChildren();if(!A.length){daf.append(el('p','','Belum ada komentar. Jadilah yang pertama.'));return}rt.textContent=`${rata(A).toFixed(1).replace('.',',')} dari 5 • ${A.length} penilaian`;for(const k of A.slice(0,40)){const c=el('article');c.append(el('b','',bintang(k.n)),el('span','',`${k.o} • ${k.j} • ${k.w}`));if(k.t)c.append(el('p','',k.t));daf.append(c)}}catch{daf.replaceChildren(el('p','','Komentar belum bisa dimuat sekarang. Kamu tetap bisa mengirim penilaian.'))}finally{muat=0} };
  const buka=e=>{asal=e?.currentTarget||null;d.hidden=false;ket.textContent='';ambil();B[0].focus()}, tutup=()=>{d.hidden=true;asal?.focus?.()};
  krm.addEventListener('click',()=>{ if(!n){ket.textContent='Pilih jumlah bintang dulu.';return} const t=teks.value.trim();if(n<4&&t.length<5){ket.textContent='Ceritakan sedikit apa yang kurang, supaya bisa diperbaiki.';return} ket.textContent='Halaman pengiriman dibuka di tab baru. Tekan tombol hijau di sana untuk mengirim.';window.open(alamat(n,j,t,info()),'_blank','noopener') });
  for(const b of document.querySelectorAll('[data-nilai]'))b.addEventListener('click',buka);d.querySelector('.tutup').addEventListener('click',tutup);
  // ketikan di panel tidak boleh menggerakkan tokoh
  for(const k of['keydown','keyup'])d.addEventListener(k,e=>{e.stopPropagation();if(k==='keydown'&&e.key==='Escape')tutup()});
}
