// Daftar lapisan tekstur dinding/atap. w,h = ukuran nyata (meter) satu ulangan tekstur; cx,cy = jumlah jendela per ulangan.
export const LAPIS = {
  kampungA:{w:7,h:3,cx:2,cy:1}, kampungB:{w:7,h:3,cx:2,cy:1}, kampungAtas:{w:6,h:3,cx:2,cy:1},
  plester:{w:8,h:6,cx:1,cy:1}, bata:{w:4,h:3,cx:1,cy:1}, rumah:{w:10,h:3.4,cx:2,cy:1}, rumahAtas:{w:8,h:3.4,cx:2,cy:1},
  rukoTutup:{w:4.5,h:3.8,cx:1,cy:1}, rukoBuka:{w:4.5,h:3.8,cx:1,cy:1}, kafe:{w:6,h:3.8,cx:2,cy:1},
  rukoA:{w:4.5,h:3.4,cx:2,cy:1}, rukoB:{w:4.5,h:3.4,cx:3,cy:1}, rukoC:{w:9,h:6.8,cx:4,cy:2},
  kacaBiru:{w:12,h:15.2,cx:8,cy:4}, kacaHijau:{w:12,h:15.2,cx:8,cy:4}, pita:{w:12,h:7.6,cx:6,cy:2}, grid:{w:9,h:7.6,cx:4,cy:2},
  apartemen:{w:10,h:6.4,cx:4,cy:2}, hotel:{w:8,h:7.2,cx:4,cy:2}, gudang:{w:6,h:6,cx:1,cy:1}, mal:{w:14,h:9,cx:4,cy:2},
  sekolah:{w:9,h:3.6,cx:3,cy:1}, lobi:{w:8,h:5,cx:4,cy:1}, masjid:{w:6,h:4.5,cx:2,cy:1}, warung:{w:4,h:2.7,cx:1,cy:1},
  genteng:{w:4,h:4,cx:1,cy:1}, seng:{w:4,h:4,cx:1,cy:1}, dak:{w:8,h:8,cx:1,cy:1}, asbes:{w:4,h:4,cx:1,cy:1},
  pagar:{w:3,h:1.6,cx:1,cy:1}, paving:{w:2,h:2,cx:1,cy:1}, kanstin:{w:2,h:.3,cx:1,cy:1}, aspal:{w:8,h:8,cx:1,cy:1}, beton:{w:6,h:6,cx:1,cy:1}, putih:{w:1,h:1,cx:1,cy:1},
  kampungC:{w:6,h:3,cx:1,cy:1}, kampungD:{w:5,h:3,cx:1,cy:1}, sampingK:{w:8,h:3,cx:2,cy:1},
  tokoMakan:{w:4.5,h:3.8,cx:1,cy:1}, tokoBaju:{w:4.5,h:3.8,cx:1,cy:1}, tokoHP:{w:4.5,h:3.8,cx:1,cy:1}, tokoBengkel:{w:4.5,h:3.8,cx:1,cy:1}, tokoSalon:{w:4.5,h:3.8,cx:1,cy:1}, tokoKaca:{w:4.5,h:3.8,cx:1,cy:1}, rukoTutup2:{w:4.5,h:3.8,cx:1,cy:1},
  rukoD:{w:4.5,h:3.4,cx:1,cy:1}, rukoE:{w:4.5,h:3.4,cx:3,cy:1}, sirip:{w:12,h:7.6,cx:8,cy:2}, balkon:{w:10,h:6.4,cx:4,cy:2}, acp:{w:12,h:7.6,cx:4,cy:2}, hijauan:{w:2.4,h:1.2,cx:1,cy:1}, spanduk:{w:6,h:1.6,cx:1,cy:1},
  kolonial:{w:8,h:4.6,cx:2,cy:1}, kolonialB:{w:8,h:5,cx:2,cy:1}, kisi:{w:15.2,h:15.2,cx:8,cy:4}, perak:{w:12,h:15.2,cx:8,cy:4}, kain:{w:4.5,h:3.8,cx:1,cy:1}, led:{w:4,h:4,cx:1,cy:1},
};
let i=0; for(const k in LAPIS) LAPIS[k].i=i++;
export const NLAPIS=i;
export const TANAH={ aspal:0, aspalTua:1, semen:2, paving:3, tanah:4, rumput:5, air:6, balas:7, lapangan:8, hijau:9, halaman:10 };
// jenis perabot jalan yang digambar berulang
export const PROP=['pohonA','pohonB','palem','pisang','tiang','lampu','gerobakA','gerobakB','gerobakC','motor','mobil','pot','toren','jemuran','galon','kursi','sampah','gapura','lampuMerah','halte','nisan','menara','sutet','posRonda','ac','portal','semak','tumpukBan','payung','paku','rambat','tenda','kios','umbul','baliho','teralisT','teralisP','balkon','meter','renceng','dagangan','kabelD','papanB','onthel','bolabatu','lampuAntik','lampion','rakbaju','bal'];
export const PI_={}; PROP.forEach((p,k)=>PI_[p]=k);
export const NSIGN={kol:4,bar:32};
// kode usaha -> rentang papan nama pada atlas
export const PAPAN={1:[0,15],19:[15,3],2:[18,10],3:[28,16],4:[44,8],5:[52,8],6:[60,8],7:[68,8],9:[76,5],10:[81,5],11:[86,7],12:[93,5],13:[98,7],14:[105,4],15:[109,5],17:[114,2],18:[116,12]};
