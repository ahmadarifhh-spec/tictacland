// Panel nilai dan komentar. Pengiriman sekali tekan lewat jaring.js; GitHub hanya cadangan kalau semua server menolak.
import { ambilNilai, kirimNilai, rata } from './jaring.js';
const REPO='ahmadarifhh-spec/tictacland', el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
export function alamat(n,j,t,info){ const q=new URLSearchParams({title:`[Anak Rantau ${n}/5] ${j}`,body:`${t}\n\n---\n${info}`});return`https://github.com/${REPO}/issues/new?${q}` }
export const pribadi=t=>/(?:\d[\s.-]?){9,}|[\w.+-]+@[\w-]+\.\w/.test(t);
export function pasangNilai(info){
  const d=document.getElementById('nilai'),bt=d.querySelector('.bt'),teks=d.querySelector('textarea'),krm=d.querySelector('.kirim'),ket=d.querySelector('.ket'),rt=d.querySelector('.rata');let n=0,j='Saran',asal=null,muat=0,sibuk=0;
  const B=[1,2,3,4,5].map(i=>{const b=el('button','','★');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-label',i+' bintang');b.addEventListener('click',()=>{n=i;seg()});bt.append(b);return b}), J=[...d.querySelectorAll('[data-jenis]')];
  const seg=()=>{B.forEach((b,i)=>{b.classList.toggle('pilihB',i<n);b.setAttribute('aria-checked',String(i+1===n))});J.forEach(b=>{const a=b.dataset.jenis===j;b.classList.toggle('aktif',a);b.setAttribute('aria-pressed',String(a))})};
  J.forEach(b=>b.addEventListener('click',()=>{j=b.dataset.jenis;seg()}));seg();
  const ambil=async()=>{ if(muat)return;muat=1;try{const{L,tersambung}=await ambilNilai();rt.textContent=L.length?`Nilai pemain: ${rata(L).toFixed(1).replace('.',',')} dari 5 (${L.length} penilaian)`:tersambung?'Belum ada penilaian. Jadilah yang pertama.':''}catch{rt.textContent=''}finally{muat=0} };
  const buka=e=>{asal=e?.currentTarget||null;d.hidden=false;ket.textContent='';ambil();B[0].focus()}, tutup=()=>{d.hidden=true;asal?.focus?.()};
  krm.addEventListener('click',async()=>{ if(sibuk)return;if(!n){ket.textContent='Pilih jumlah bintang dulu.';return} const t=teks.value.trim();if(n<4&&t.length<5){ket.textContent='Ceritakan sedikit apa yang kurang, supaya bisa diperbaiki.';return} if(pribadi(t)){ket.textContent='Hapus dulu nomor HP atau email dari komentarmu, demi keamananmu.';return}
    sibuk=1;krm.disabled=true;ket.textContent='Mengirim…';let ok=0;try{ok=await kirimNilai({n,j,t,l:info()})}catch{} sibuk=0;krm.disabled=false; if(ok){ket.textContent='Terkirim. Terima kasih sudah membantu game ini jadi lebih baik!';teks.value='';setTimeout(ambil,900)}else{ket.replaceChildren('Pengiriman gagal. Periksa internetmu lalu coba lagi, atau ');const a=el('a','','kirim lewat GitHub');a.href=alamat(n,j,t,info());a.target='_blank';a.rel='noopener';ket.append(a,'.')} });
  for(const b of document.querySelectorAll('[data-nilai]'))b.addEventListener('click',buka);d.querySelector('.tutup').addEventListener('click',tutup);
  // ketikan di panel tidak boleh menggerakkan tokoh
  for(const k of['keydown','keyup'])d.addEventListener(k,e=>{e.stopPropagation();if(k==='keydown'&&e.key==='Escape')tutup()});
}
