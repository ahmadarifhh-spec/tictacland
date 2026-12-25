// Irama Jakarta: hari dalam sepekan, enam babak dalam sehari, kepadatan jalan, siapa yang keluar rumah, dan apa yang mereka obrolkan.
import { dalamJam } from './jam.js';
const {random,min,max}=Math,pk=a=>a[random()*a.length|0];
export const NAMAHARI=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
export const hariKe=n=>((n|0)+3)%7; // hari pertama permainan jatuh pada Jumat
export const namaHari=n=>NAMAHARI[hariKe(n)];
export const akhirPekan=n=>hariKe(n)>4;
export const malamMinggu=(n,j)=>hariKe(n)===5&&j>=17||hariKe(n)===6&&j<3;
export const cfd=(n,j)=>hariKe(n)===6&&j>=5.5&&j<10; // hari bebas kendaraan Sudirman-Thamrin
export const ruasCFD=/Thamrin|Jend(eral|\.)? Sudirman|^Jalan Sudirman/i;
export const FASE=[
 {k:'dini',n:'Tengah malam',a:23.5,b:27.5,rm:.24,ro:.16}, {k:'subuh',n:'Subuh',a:3.5,b:5.5,rm:.42,ro:.45}, {k:'pagi',n:'Pagi',a:5.5,b:9.5,rm:1.35,ro:1.25},
 {k:'siang',n:'Siang',a:9.5,b:15.5,rm:.95,ro:.9}, {k:'sore',n:'Sore',a:15.5,b:18.3,rm:1.35,ro:1.25}, {k:'malam',n:'Malam',a:18.3,b:23.5,rm:.95,ro:1} ];
export const fase=j=>FASE.find(f=>dalamJam(j,f.a,f.b))||FASE[3];
export const LONCAT=[['Subuh',4.2],['Pagi',6.6],['Siang',12],['Sore',16.8],['Malam',19.5],['Tengah malam',0.5]];
// kepadatan: dua puncak pada hari kerja, akhir pekan ramai siang sampai malam
export function padat(n,j){ const w=akhirPekan(n),f=fase(j); let rm=f.rm,ro=f.ro; if(!w){ if(j>=6.2&&j<9)rm=1.5;else if(j>=17&&j<19.6)rm=1.55;else if(j>=19.6&&j<21)rm=1.15; if(j>=11.6&&j<13.4)ro=1.25;if(j>=17&&j<20)ro=1.35;if(j>=21.5&&j<23.5){rm=.65;ro=.55} } else { if(j<9.5&&j>=5.5){rm=.55;ro=cfd(n,j)?1.6:.9} if(j>=10&&j<22)ro=1.2;if(j>=16&&j<22)rm=1.25;if(malamMinggu(n,j)){ro=j>2&&j<17?ro:1.45;if(j>=22||j<1){rm=.8;ro=1}} } if(j>=1&&j<3.5){rm=.16;ro=.1} return{rm,ro} }
const DASAR={matic:40,ojol:22,bebek:7,mpv:15,hatch:7,sedan:3,suv:7,taksi:4,bajaj:4,angkot:4,bus:2,truk:2};
const UBAH={dini:{matic:26,ojol:20,mpv:9,taksi:11,bajaj:1,angkot:0,bus:0,truk:17,bebek:4}, subuh:{matic:34,ojol:14,bebek:16,truk:11,angkot:8,mpv:7,taksi:5,bus:3,suv:3}, pagi:{matic:50,ojol:26,angkot:5,bus:4,truk:0}, siang:{truk:4,bajaj:7,ojol:26,matic:34}, sore:{matic:50,ojol:27,bus:4,truk:0}, malam:{matic:40,ojol:26,taksi:6,truk:1}};
const CM={}; export function campuran(j){ const k=fase(j).k; return CM[k]||(CM[k]=Object.entries({...DASAR,...UBAH[k]}).filter(e=>e[1]>0)) }
// siapa yang berjalan kaki pada jam ini (kunci untuk gaya())
export function siapa(n,j,k){ const w=akhirPekan(n),r=random(); if(cfd(n,j)&&r<.62)return'lari'; if(!w&&(j>=6&&j<9||j>=11.7&&j<13.3||j>=16.6&&j<20)&&k<=4&&r<.6)return'kantor'; if(hariKe(n)===4&&j>=11.2&&j<13.2&&r<.4)return'jumat'; if((j>=5&&j<7.2||j>=16.5&&j<18.4)&&r<.12)return'lari'; if(j>=3.5&&j<5.8)return r<.5?'pasar':undefined; if(j>=22.5||j<3.5)return r<.7?'malam':'l'; if(malamMinggu(n,j)&&r<.55)return'muda'; return undefined }
export const jamSekolah=(n,j)=>!akhirPekan(n)&&(j>=6&&j<7.4||j>=12.2&&j<16);
const KATA={
 dini:['Masih ada nasi goreng nggak ya jam segini?','Shift malam, Bos. Pulang subuh.','Sepi begini Jakarta enak juga.','Kopinya satu lagi, biar melek.','Awas, begini jamnya yang ngebut.','Belum tidur juga, Bang?','Pintu gangnya udah diportal, muter lewat depan.'],
 subuh:['Mumpung masih adem, jalan dulu.','Dagangan harus sampai pasar sebelum terang.','Kejar kereta pertama, biar dapat duduk.','Sayurnya baru turun, masih basah.','Bubur dulu, baru kerja.','Udah bangun aja, Pak?'],
 pagi:['Telat dikit, gajinya ikut dikit.','KRL-nya padat banget, nggak bisa napas.','Nasi uduknya satu, pakai semur.','Anterin anak dulu, baru ngantor.','Jangan lupa sarapan!','Misi, misi, ngejar absen.','Macetnya udah dari jam enam.'],
 siang:['Panas banget hari ini, ya.','Makan siang di mana kita?','Warteg langganan penuh, pindah yuk.','Es tehnya satu, yang manis.','Neduh dulu, Bang, terik.','Abis makan malah ngantuk.','Paketnya taruh di satpam aja.'],
 sore:['Akhirnya pulang juga.','Macet lagi, macet lagi.','Langitnya bagus, ya.','Bocah-bocah main bola lagi tuh.','Gorengan sepuluh ribu, Bu, campur.','Stasiun pasti numpuk jam segini.','Beli takjil, eh, cemilan dulu.'],
 malam:['Makan pecel lele, yuk.','Baru sampai rumah, udah mikirin besok.','Tendanya udah buka tuh.','Martabaknya satu, keju cokelat.','Ngopi dulu lah.','Udah malam, hati-hati pulangnya.','Jangan lupa ronda malam ini.'] };
const UMUM=['Udah makan belum?','Misi, numpang lewat.','Kontrakan naik lagi, coba.','Eh, diskon tanggal kembar!','Token listrik abis lagi.','Gas tiga kilo ada, Bu?','Parkir dua ribu, Bos.','Awas motor, Dek!','Prefer naik MRT sih gue.','Literally capek banget gue.'];
const CFDK=['Pelan-pelan, pemanasan dulu.','Tumben jalanan sebesar ini nggak ada mobil.','Abis lari, bubur ayam. Impas.','Foto dulu di tengah Thamrin!','Napasku habis di putaran kedua.'], MM=['Malam Minggu ke mana kita?','Jomblo malam Minggu, ya nongkrong.','Rame banget, cari parkir aja sejam.','Yang itu pacarnya, bukan sih?'], HUJAN=['Aduh, jemuran!','Neduh dulu, deras banget.','Payungnya ketinggalan di kantor.','Semoga nggak banjir.'];
let akhir=[]; export function celetuk(D,n){ const j=D.jam,A=D.hujan>.3?HUJAN:cfd(n,j)&&random()<.6?CFDK:malamMinggu(n,j)&&random()<.5?MM:random()<.72?KATA[fase(j).k]:UMUM; let t;for(let i=0;i<6;i++){t=pk(A);if(!akhir.includes(t))break} akhir.push(t);if(akhir.length>7)akhir.shift();return t }
// kalimat pembuka saat babak berganti
export const BABAK={dini:['Jalanan tinggal milik truk, ojol, dan tukang nasi goreng.','Rolling door turun semua. Yang menyala cuma minimarket.'],subuh:['Pasar sudah ramai sebelum langit terang.','Kereta pertama berangkat. Kota mulai bangun.'],pagi:['Semua orang berangkat pada jam yang sama.','Bau bubur ayam dan asap knalpot. Pagi, Jakarta.'],siang:['Terik. Warteg penuh, trotoar mencari bayangan.','Jam makan siang orang kantor turun ke jalan.'],sore:['Arus balik. Klakson sampai langit berubah oranye.','Anak-anak keluar gang, layangan naik.'],malam:['Tenda kaki lima berdiri, lampu toko menyala.','Kota ganti baju. Malam baru mulai.']};
export const babakTeks=(n,j)=>cfd(n,j)?'Hari bebas kendaraan. Sudirman–Thamrin milik pejalan kaki sampai jam 10.':malamMinggu(n,j)&&j>17?'Malam Minggu. Semua orang keluar rumah berdua.':akhirPekan(n)&&j>=5.5&&j<18.5?pk(j<10?['Libur. Kota bangun lebih siang.','Bubur ayam, sepeda, dan orang yang masih mengantuk.']:j<15?['Libur. Keluarga menuju mal, warung penuh pelan-pelan.','Panas. Yang di rumah memilih tidur siang.']:['Sore libur. Taman dan trotoar milik keluarga.','Anak-anak main bola sampai azan Magrib.']):pk(BABAK[fase(j).k]);
