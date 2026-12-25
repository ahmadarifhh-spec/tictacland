"""Mengubah data Overture Maps (OSM dll.) menjadi petak peta ringkas untuk game.
Pakai: python build_map.py <folder parquet> <folder keluaran>
Koordinat game: meter, pusat di Bundaran HI, x ke timur, z ke selatan."""
import sys, os, gzip, json, math, struct, heapq, collections, time, zlib
import multiprocessing as mp
import numpy as np, pyarrow.parquet as pq, pyarrow.compute as pc, shapely
from shapely import STRtree
from shapely.ops import substring

SRC, OUT = sys.argv[1], sys.argv[2]
LON0, LAT0 = 106.82300, -6.19500
KX, KZ = math.cos(math.radians(LAT0))*111320, 110574
TILE, PER = 512, 4            # petak 512 m, 4x4 petak per berkas
PACK = TILE*PER
T0 = time.time()
def log(*a): print(f'[{time.time()-T0:5.0f}s]', *a, flush=True)
def proj(g):
    return shapely.transform(g, lambda c: np.column_stack([(c[:,0]-LON0)*KX, -(c[:,1]-LAT0)*KZ]))
def load(name, cols):
    t = pq.read_table(f'{SRC}/{name}.parquet', columns=['geometry']+cols)
    g = proj(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))
    return g, [t[c].to_pylist() for c in cols]
nm = lambda n: (n or {}).get('primary') if n else None

# ---------------------------------------------------------------- kelas jalan
RC = {'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':5,
      'living_street':6,'service':7,'footway':8,'path':8,'pedestrian':8,'steps':8,'cycleway':8,'track':6,
      'unknown':6,'standard_gauge':9,'narrow_gauge':9,'light_rail':10,'subway':10,'link':11}
WID = {0:11.5,1:11.5,2:10.5,3:8,4:6.5,5:4.6,6:2.8,7:3.6,8:1.8,9:3.6,10:8.5,11:6}
LANDMARK = {  # nama: (lon, lat, jenis, radius kosong)
 'Monas':(106.82717,-6.17540,1,75),'Bundaran HI':(106.82300,-6.19500,2,20),'Masjid Istiqlal':(106.83108,-6.17015,3,85),
 'Gereja Katedral':(106.83326,-6.16920,4,32),'Stadion GBK':(106.80186,-6.21855,5,150),'Kota Tua':(106.81330,-6.13520,6,34),
 'Gedung DPR/MPR':(106.80005,-6.21010,7,62),'Patung Pancoran':(106.84368,-6.24295,8,8),'JIS':(106.8602,-6.1251,9,140),
 'Blok M Square':(106.80062,-6.24457,10,60)}

def split_rules(rules, at):
    v = 0
    for r in rules or []:
        b = r['between']
        if b is None or (b[0]-1e-6 <= at <= b[1]+1e-6): v = r['value'] or 0
    return v
def flags_at(fl, at):
    s=set()
    for r in fl or []:
        b=r['between']
        if b is None or (b[0]<=at<=b[1]): s.update(r['values'] or [])
    return s

def build_roads(area):
    g,(cls,sub,names,conn,rf,railf,lev,acc,wr) = load('segment',['class','subclass','names','connectors','road_flags','rail_flags','level_rules','access_restrictions','width_rules'])
    inside = shapely.intersects(g, area)
    E=[]
    for i in np.flatnonzero(inside):
        c=cls[i]
        if c not in RC or sub[i] in('crosswalk','cycle_crossing','parking_aisle'): continue
        k=RC[c]; line=g[i]; L=line.length
        if L<1.5: continue
        link = sub[i]=='link'
        cuts={0.0,1.0}
        for q in conn[i] or []: cuts.add(min(1,max(0,q['at'])))
        for q in (lev[i] or []):
            if q['between']: cuts.update(q['between'])
        cuts=sorted(cuts); m=[cuts[0]]
        for q in cuts[1:]:
            if (q-m[-1])*L>0.6: m.append(q)
        m[-1]=1.0
        if len(m)<2: m=[0.0,1.0]
        one=False; moto=False
        for a in acc[i] or []:
            w=a.get('when') or {}
            if a['access_type']=='denied' and w.get('heading')=='backward' and not w.get('mode'): one=True
            if a['access_type']=='denied' and 'car' in (w.get('mode') or []): moto=True
        w=None
        for r in wr[i] or []:
            if r['value']: w=float(r['value'])
        n=nm(names[i])
        for a,b in zip(m,m[1:]):
            mid=(a+b)/2; lv=split_rules(lev[i],mid); fl=flags_at(rf[i] or railf[i],mid)
            if 'is_under_construction' in fl or 'is_abandoned' in fl or 'is_disused' in fl: continue
            if k>=9 and k!=11 and lv<0: continue
            s = line if (a==0 and b==1) else substring(line,a,b,normalized=True)
            if s.geom_type!='LineString' or s.length<0.6: continue
            if c=='subway' and lv<=0: continue
            if k==8 and lv<0: continue
            E.append(dict(k=11 if link else k,g=s,n=n,one=one,moto=moto,w=w,lv=lv,br='is_bridge' in fl))
    log('ruas', len(E)); return E

def key(p): return (round(p[0]*10),round(p[1]*10))
def elevate(E):
    """Tinggi jalan layang: hanya bila melintasi jalan/rel lain; lalu dibuatkan tanjakan."""
    BIG={0,1,2,3,4,11,9,10}
    idx=[i for i,e in enumerate(E) if e['k'] in BIG or (e['lv']>0 and e['k']==8)]
    G=np.array([E[i]['g'] for i in idx],dtype=object); tr=STRtree(G)
    up=[j for j,i in enumerate(idx) if E[i]['lv']>0]
    a,b=tr.query(G[up],predicate='crosses')
    crossing=collections.Counter()
    for x,y in zip(a,b):
        i,o=idx[up[x]],idx[y]
        if E[o]['lv']<E[i]['lv'] and E[o]['k']!=8: crossing[i]+=1
    node=collections.defaultdict(list)
    for i in idx:
        c=shapely.get_coordinates(E[i]['g']); E[i]['a'],E[i]['b']=key(c[0]),key(c[-1])
        node[E[i]['a']].append(i); node[E[i]['b']].append(i)
    seen={}; H={}
    for i in idx:
        e=E[i]
        if e['lv']<=0 or i in seen: continue
        st=[i]; comp=[]; seen[i]=1
        while st:
            q=st.pop(); comp.append(q)
            for n in(E[q]['a'],E[q]['b']):
                for o in node[n]:
                    if o not in seen and E[o]['lv']>0 and E[o]['k']!=8 and e['k']!=8: seen[o]=1; st.append(o)
        L=sum(E[q]['g'].length for q in comp)
        if any(crossing[q] for q in comp) or (L>220 and e['k'] in(0,9,10,11)) :
            for q in comp: E[q]['H']=min(3,E[q]['lv'])*6.4
    nh={}
    for i in idx:
        e=E[i]
        if 'H' in e and e['k']!=8:
            for n in(e['a'],e['b']): nh[n]=max(nh.get(n,0),e['H']) if False else min(nh.get(n,99),e['H'])
    S=0.062; pq_=[(-h,n) for n,h in nh.items()]; heapq.heapify(pq_); done={}
    while pq_:
        h,n=heapq.heappop(pq_); h=-h
        if n in done: continue
        done[n]=h
        for i in node[n]:
            e=E[i]
            if 'H' in e or e['k'] not in(0,1,2,3,11,9,10): continue
            o=e['b'] if e['a']==n else e['a']; h2=h-S*e['g'].length
            if h2>0.2 and h2>done.get(o,-1) and o not in done: heapq.heappush(pq_,(-h2,o))
    cnt=0
    for i in idx:
        e=E[i]
        if e['k']==8:
            if 'H' in e:
                L=e['g'].length; e['g']=shapely.segmentize(e['g'],6); c=shapely.get_coordinates(e['g'])
                e['h']=np.full(len(c),5.6); cnt+=1
            continue
        ha,hb=done.get(e['a'],0),done.get(e['b'],0)
        if 'H' not in e and ha<=0.2 and hb<=0.2: continue
        if 'H' not in e and e['k'] not in(0,1,2,3,11,9,10): continue
        e['g']=shapely.segmentize(e['g'],14); c=shapely.get_coordinates(e['g'])
        s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; L=s[-1]
        if 'H' in e:
            H0=e['H']; h=np.maximum(np.minimum.reduce([np.full_like(s,H0),ha+s*S,hb+(L-s)*S]),0)
        else: h=np.maximum.reduce([np.zeros_like(s),ha-S*s,hb-S*(L-s)])
        e['h']=h; cnt+=1
    log('ruas layang',cnt)

# ---------------------------------------------------------------- jenis tempat
SHOP = [ # kode papan nama
 (1,('restaurant','casual_eatery','food_stand','fast_food','eatery','diner')),(2,('coffee','cafe','tea','bubble')),
 (3,('convenience','grocery','supermarket','food_and_beverage_store')),(4,('fashion','clothing','shoe','jewelry')),
 (5,('beauty','hair','barber','spa','salon')),(6,('automotive','auto_','motorcycle','tire','vehicle','car_wash')),
 (7,('pharmacy','drug','medical','clinic','doctor','dentist','health')),(8,('muslim','mosque')),
 (9,('laundry','dry_clean')),(10,('bank','atm','financial','credit')),(11,('electronics','mobile_phone','computer','telecom')),
 (12,('bakery','dessert','ice_cream','sweet')),(13,('hardware','home_and_garden','building_supply','furniture')),
 (14,('school','education','college','university')),(15,('hotel','lodging','inn')),(16,('christian','church')),
 (17,('hospital',)),(18,('print','copy','professional','service','shopping','store'))]
def shopcode(c):
    if not c: return 0
    for k,ws in SHOP:
        if any(w in c for w in ws): return k
    return 0

BT = {'kampung':0,'rumah':1,'ruko':2,'kaca':3,'kantor':4,'apartemen':5,'gudang':6,'mal':7,'sekolah':8,'masjid':9,'gereja':10,'rs':11,'hotel':12,'stasiun':13,'warung':14}
def btype(cls,sub,area,fl,h,dbig,dany,shop,land,nbig):
    f = fl or (round(h/3.6) if h else 0)
    if cls in('mosque',) or shop==8 and area<2500: return 9,f or 1
    if cls in('church','temple','chapel','cathedral') : return 10,f or 1
    if cls in('school','kindergarten','college','university') or sub=='education' or land=='education': return 8,f or (2 if area>250 else 1)
    if cls=='hospital' or sub=='medical': return 11,f or (4 if area>900 else 2)
    if cls in('warehouse','industrial') or (land=='industrial' and area>250): return 6,f or 2
    if cls in('train_station','transportation','roof','carport','parking'): return 13,f or 1
    if cls=='hotel' : return 12,f or 6
    if cls=='apartments' and (f>=6 or not f): return 5,f or 14
    if f>=13: return (5 if land=='residential' else 3 if area<2600 else 4),f
    if f>=6: return 4,f
    if area>3500: return ((7 if (dbig<90 and land!='industrial') else 6),f or (4 if dbig<90 else 2))
    if area>900: return (4,f or 4) if dbig<60 else (6,f or 2)
    if dbig<26 and area>35: return 2,f or nbig
    if area<14: return 14,1
    if area>230: return 1,f or 2
    if land=='residential' and area>90 and dany<14: return 1,f or 2
    return 0,f or 0

def main():
    os.makedirs(OUT,exist_ok=True)
    d=pq.read_table(f'{SRC}/division_area.parquet').to_pylist()
    dv=[(r['subtype'],nm(r['names']),proj(shapely.from_wkb(r['geometry']))) for r in d if r['region']=='ID-JK' and r['class']=='land']
    kota=shapely.union_all([g for s,n,g in dv if s=='county' and n.startswith('Jakarta')])
    main_=max(shapely.get_parts(kota),key=lambda p:p.area); shapely.prepare(main_)
    area=main_.buffer(250).simplify(20); shapely.prepare(area)
    log('luas km2',main_.area/1e6,main_.bounds)
    E=build_roads(area); elevate(E)
    # lebar dari jarak bangunan nyata
    bg,(bcls,bsub,bh,bf,bn)=load('building',['class','subtype','height','num_floors','names'])
    bg=shapely.make_valid(bg)
    cen=shapely.centroid(bg); cx,cz=shapely.get_x(cen),shapely.get_y(cen)
    ok=shapely.contains_xy(area,cx,cz)&(shapely.area(bg)>5)
    lm=[((lo-LON0)*KX,-(la-LAT0)*KZ,t,r) for lo,la,t,r in LANDMARK.values()]
    for x,z,t,r in lm: ok&=np.hypot(cx-x,cz-z)>r
    ii=np.flatnonzero(ok); bg=bg[ii]; cx,cz=cx[ii],cz[ii]
    bcls=[bcls[i] for i in ii];bsub=[bsub[i] for i in ii];bh=[bh[i] for i in ii];bf=[bf[i] for i in ii]
    log('bangunan',len(bg)); bt=STRtree(bg); log('indeks')
    global S; S={}
    small=[i for i,e in enumerate(E) if e['k'] in(5,6,7,8)]
    pts=[];own=[]
    for i in small:
        g=E[i]['g'];n=max(1,min(6,int(g.length/14)))
        for q in range(n): pts.append(((q+.5)/n,i)); 
    ln=np.array([E[i]['g'] for _,i in pts],dtype=object); P=shapely.line_interpolate_point(ln,np.array([a for a,_ in pts]),normalized=True)
    S.update(bt=bt,P=P)
    with mp.Pool(4) as pool: R=np.concatenate(pool.map(near_job,[(a,min(a+40000,len(P))) for a in range(0,len(P),40000)]))
    log('jarak dinding',len(P))
    acc=collections.defaultdict(list)
    for (q,i),r in zip(pts,R): acc[i].append(r)
    for i in small:
        e=E[i]; r=np.array(acc[i]); r=r[r>0.4]; base=e['w'] or WID[e['k']]
        free=2*np.percentile(r,40)-0.35 if len(r) else base
        lo={5:2.6,6:1.5,7:2.4,8:1.2}[e['k']]; e['w']=float(min(max(min(base,free),lo),9))
    for e in E:
        if e['w'] is None or e['k'] not in(5,6,7,8):
            b=WID[e['k']]
            if not e['one'] and e['k'] in(1,2): b=13
            if e['k']==3 and not e['one']: b=9.5
            e['w']=float(min(max(e['w'] or b,b*.75),24)) if e['k']<9 else b
    # tempat usaha -> bangunan terdekat
    pg,(pcat,pn,conf)=load('place',['basic_category','names','confidence'])
    codes=np.array([shopcode(c) for c in pcat]); m=codes>0; pg=pg[m];codes=codes[m]
    q=bt.query_nearest(pg,max_distance=14,all_matches=False); shop=np.zeros(len(bg),np.uint8)
    for a,b in zip(*q):
        c=codes[a]
        if shop[b]==0 or c in(8,): shop[b]=c
    log('toko',int((shop>0).sum()))
    lg,(lsub,lcls,ln_)=load('land_use',['subtype','class','names'])
    lp=[i for i in range(len(lg)) if lg[i].geom_type in('Polygon','MultiPolygon')]
    LK={'park':1,'garden':1,'recreation_ground':1,'grass':2,'meadow':2,'greenfield':2,'farmland':3,'orchard':3,'cemetery':4,'pitch':5,'golf_course':2,'fairway':2,'green':2,'playground':1,'school':6,'university':6,'pedestrian':7,'brownfield':8,'construction':8,'village_green':2}
    A=[(LK[lcls[i]],lg[i]) for i in lp if lcls[i] in LK]
    zone=[i for i in lp if lsub[i] in('residential','education') or lcls[i]=='industrial']
    zt=STRtree(lg[zone]); a,b=zt.query(shapely.points(cx,cz),predicate='within'); land=[None]*len(bg)
    for x,y in zip(a,b):
        t='industrial' if lcls[zone[y]]=='industrial' else lsub[zone[y]]
        if land[x]!='education': land[x]=t
    wg,(wsub,wcls)=load('water',['subtype','class'])
    for i in range(len(wg)):
        g=wg[i]
        if wcls[i]=='swimming_pool': A.append((11,g)) if 'Poly' in g.geom_type else None; continue
        if 'Poly' in g.geom_type: A.append((10,g))
        elif 'Line' in g.geom_type and wsub[i] in('river','canal','stream'): A.append((10 if wsub[i]!='stream' else 12,g.buffer({'river':7,'canal':4}.get(wsub[i],1.4),cap_style='flat')))
    dg,(dsub,dcls)=load('land',['subtype','class'])
    for i in range(len(dg)):
        if 'Poly' in dg[i].geom_type and dsub[i] in('forest','grass','shrub','wetland'): A.append((9 if dsub[i]=='forest' else 2,dg[i]))
    trees=[g for i,g in enumerate(dg) if dcls[i]=='tree' and g.geom_type=='Point']
    ig,(isub,icls)=load('infrastructure',['subtype','class'])
    PK={'traffic_signals':2,'bus_stop':3,'crossing':4,'gate':5,'lift_gate':6,'communication_tower':7,'power_tower':8,'bus_station':3}
    PT=[(1,g) for g in trees]+[(PK[icls[i]],ig[i]) for i in range(len(ig)) if icls[i] in PK and ig[i].geom_type=='Point']
    big=[e['g'] for e in E if e['k']<=4]; anyr=[e['g'] for e in E if e['k']<=8]; akl=np.array([e['k'] for e in E if e['k']<=8]); alv=np.array([0 if e.get('h') is None else 1 for e in E if e['k']<=8]); aw=np.array([e['w'] for e in E if e['k']<=8])
    S.update(big=np.array(big,object),bigT=STRtree(big),any=np.array(anyr,object),anyT=STRtree(anyr),akl=akl,alv=alv,aw=aw,bg=bg,cx=cx,cz=cz,bcls=bcls,bsub=bsub,bh=bh,bf=bf,shop=shop,land=land,area=area,main=main_,
        E=E,A=A,AT=STRtree([g for _,g in A]),PT=PT,PTT=STRtree([g for _,g in PT]),ET=STRtree([e['g'] for e in E]),
        kel=[(n,g) for s,n,g in dv if s=='locality'],kec=[(n,g) for s,n,g in dv if s=='county'])
    pk=np.floor(cx/PACK).astype(int),np.floor(cz/PACK).astype(int); S['pk']=pk
    x0,z0,x1,z1=area.bounds
    jobs=[(i,j) for i in range(math.floor(x0/PACK),math.floor(x1/PACK)+1) for j in range(math.floor(z0/PACK),math.floor(z1/PACK)+1) if area.intersects(shapely.box(i*PACK,j*PACK,(i+1)*PACK,(j+1)*PACK))]
    log('petak besar',len(jobs))
    with mp.Pool(4) as pool: res=pool.map(pack_job,jobs,chunksize=1)
    log('berkas', sum(r[1] for r in res)/1e6,'MB', {k:sum(r[2][k] for r in res) for k in res[0][2]})
    overview(E,A,main_,area,res,dv)
    log('selesai')

def near_job(ab):
    P=S['P'][ab[0]:ab[1]]; r=np.full(len(P),9.0)
    (i,_),d=S['bt'].query_nearest(P,max_distance=9,all_matches=False,return_distance=True); r[i]=d
    return r

def rects(g):
    """Persegi terorientasi minimum: pusat, setengah ukuran, sudut."""
    r=shapely.minimum_rotated_rectangle(g); c=shapely.get_coordinates(r)
    if len(c)<5: return None
    e1,e2=c[1]-c[0],c[2]-c[1]; return (c[0]+c[2])/2,np.hypot(*e1),np.hypot(*e2),math.atan2(e1[1],e1[0]),r.area

def pack_job(ij):
    pi,pj=ij; ox,oz=pi*PACK,pj*PACK
    st=collections.Counter(rect=0,poly=0,road=0,drop=0)
    B=[bytearray() for _ in range(16)];BN=[0]*16; PO=[bytearray() for _ in range(16)];PN=[0]*16
    sel=np.flatnonzero((S['pk'][0]==pi)&(S['pk'][1]==pj))
    if len(sel):
        g=S['bg'][sel]; c=shapely.points(S['cx'][sel],S['cz'][sel])
        dbig=np.full(len(sel),999.);(i,k),d=S['bigT'].query_nearest(g,max_distance=120,all_matches=False,return_distance=True); dbig[i]=d
        dany=np.full(len(sel),999.);near=np.full(len(sel),-1);(i,k),d=S['anyT'].query_nearest(c,max_distance=120,all_matches=False,return_distance=True); dany[i]=d;near[i]=k
        kb=np.full(len(sel),-1);(i,k),d=S['bigT'].query_nearest(c,max_distance=120,all_matches=False,return_distance=True); kb[i]=k
        # potong bangunan yang menutupi jalan
        a,b=S['anyT'].query(g,predicate='dwithin',distance=S['aw'].max()/2)
        cut=collections.defaultdict(list)
        for x,y in zip(a,b):
            if not S['alv'][y]: cut[x].append(y)
        for n,s in enumerate(sel):
            q=g[n]; 
            if q.geom_type!='Polygon': q=max(shapely.get_parts(q),key=lambda p:p.area)
            if q.geom_type!='Polygon': continue
            ar0=q.area
            cc=[y for y in cut.get(n,()) if S['any'][y].distance(q)<S['aw'][y]/2-0.05]
            if cc and ar0<9000:
                u=shapely.union_all([S['any'][y].buffer(S['aw'][y]/2+.1,cap_style='flat') for y in cc]); q=q.difference(u)
                if q.is_empty: st['drop']+=1; continue
                q=max(shapely.get_parts(q),key=lambda p:p.area)
                if q.geom_type!='Polygon' or q.area<7: st['drop']+=1; continue
            ar=q.area; R=rects(q)
            if R is None: continue
            (mx,mz),w,dp,an,ra=R
            h=zlib.crc32(struct.pack('ii',int(mx*10),int(mz*10)))
            t,f=btype(S['bcls'][s],S['bsub'][s],ar,S['bf'][s],S['bh'][s],dbig[n],dany[n],S['shop'][s],S['land'][s],2+h%3)
            if f>70: f=2
            if f>20 and ar<180: f=3
            if t==0 and f==0: f=1+(h>>4)%100//42 if ar>28 else 1
            f=int(max(1,min(f,90)))
            # sisi depan menghadap jalan
            tgt=S['big'][kb[n]] if dbig[n]<22 and kb[n]>=0 else S['any'][near[n]] if near[n]>=0 else None
            if tgt is not None:
                p=shapely.get_coordinates(shapely.shortest_line(shapely.points(mx,mz),tgt))[-1]; dx,dz=p[0]-mx,p[1]-mz
            else: dx,dz=0,1
            best=max(range(4),key=lambda r:(-math.sin(an+r*math.pi/2)*dx+math.cos(an+r*math.pi/2)*dz)/(1+0.25*0))
            an+=best*math.pi/2
            if best%2: w,dp=dp,w
            tx,tz=int((mx-ox)//TILE),int((mz-oz)//TILE)
            if not(0<=tx<4 and 0<=tz<4): continue
            ti=tz*4+tx; lx,lz=mx-ox-tx*TILE,mz-oz-tz*TILE
            shop=int(S['shop'][s])
            if (ar/ra>.74 or ar<220) and max(w,dp)<63:
                k=math.sqrt(min(1,ar/ra)) if ar/ra<.95 else 1
                B[ti]+=struct.pack('<HHBBBBBB',int(lx*64)&65535,int(lz*64)&65535,max(6,int(w*k*4)),max(6,int(dp*k*4)),int(round(an/(2*math.pi)*256))&255,f,t,shop); BN[ti]+=1; st['rect']+=1
            else:
                q=q.simplify(.8); c2=shapely.get_coordinates(q.exterior)[:-1]
                if len(c2)>60: q=q.simplify(2.5); c2=shapely.get_coordinates(q.exterior)[:-1]
                if len(c2)<3 or len(c2)>250: continue
                if shapely.is_ccw(q.exterior): c2=c2[::-1]
                PO[ti]+=struct.pack('<BBBB',f,t,shop,len(c2))
                for x,z in c2: PO[ti]+=struct.pack('<hh',max(-32768,min(32767,int(round((x-ox-tx*TILE)*20)))),max(-32768,min(32767,int(round((z-oz-tz*TILE)*20)))))
                PN[ti]+=1; st['poly']+=1
    tiles=[]
    for ti in range(16):
        tx,tz=ti%4,ti//4; x0,z0=ox+tx*TILE,oz+tz*TILE; box=shapely.box(x0,z0,x0+TILE,z0+TILE)
        names=[];nid={};RB=bytearray();rn=0
        for i in S['ET'].query(box,predicate='intersects'):
            e=S['E'][i]; c=shapely.get_coordinates(e['g']); hh=e.get('h')
            if hh is not None: c=np.column_stack([c,hh]); 
            ln=shapely.linestrings(c); parts=[ln] if box.contains(ln) else list(shapely.get_parts(shapely.intersection(ln,box)))
            for p in parts:
                if p.geom_type!='LineString' or p.length<.05: continue
                if not (box.contains(ln)) :
                    c0=p.coords[0]; # ruas di garis batas dimiliki satu petak saja
                    if all(abs(q[0]-x0-TILE)<1e-6 for q in p.coords) or all(abs(q[1]-z0-TILE)<1e-6 for q in p.coords): continue
                if hh is None and len(p.coords)>3: p=p.simplify(.25)
                co=shapely.get_coordinates(p,include_z=hh is not None)
                if hh is not None: co[:,2]=np.nan_to_num(co[:,2])
                if len(co)>250: co=co[:250]
                n=e['n'] or ''
                if n not in nid: nid[n]=len(names); names.append(n)
                RB+=struct.pack('<BBBBH',e['k'],(1 if e['one'] else 0)|(2 if hh is not None else 0)|(4 if e['moto'] else 0)|(8 if 'H' in e else 0),int(min(255,e['w']*10)),len(co),nid[n])
                for q in co:
                    RB+=struct.pack('<HH',int(round((q[0]-x0)*10)),int(round((q[1]-z0)*10)))
                    if hh is not None: RB+=struct.pack('<B',int(min(255,max(0,q[2]*10))))
                rn+=1; st['road']+=1
        AB=bytearray();an=0
        for i in S['AT'].query(box,predicate='intersects'):
            k,g=S['A'][i]
            try: q=shapely.intersection(shapely.make_valid(g),box)
            except Exception: continue
            for p in shapely.get_parts(q):
                if p.geom_type!='Polygon' or p.area<12: continue
                p=p.simplify(.6)
                if p.is_empty or p.geom_type!='Polygon': continue
                rs=[p.exterior]+[r for r in p.interiors if shapely.Polygon(r).area>20][:200]
                AB+=struct.pack('<BB',k,len(rs))
                for r in rs:
                    co=np.asarray(r.coords)[:-1]; AB+=struct.pack('<H',len(co))
                    for x,z in co: AB+=struct.pack('<HH',int(round((x-x0)*10)),int(round((z-z0)*10)))
                an+=1
        XB=bytearray();xn=0
        for i in S['PTT'].query(box):
            k,p=S['PT'][i]; x,z=p.x-x0,p.y-z0
            if 0<=x<TILE and 0<=z<TILE: XB+=struct.pack('<BHH',k,int(x*10),int(z*10)); xn+=1
        # kelurahan tiap 128 m
        kel=[];kb=bytearray()
        for a in range(16):
            p=shapely.Point(x0+(a%4+.5)*128,z0+(a//4+.5)*128); s=''
            for n,g in S['kel']:
                if g.contains(p):
                    s=n
                    for n2,g2 in S['kec']:
                        if g2.contains(p): s+=', '+n2; break
                    break
            if s not in kel: kel.append(s)
            kb.append(kel.index(s))
        js=json.dumps([names,kel],ensure_ascii=False,separators=(',',':')).encode()
        body=struct.pack('<IIIII',BN[ti],PN[ti],rn,an,xn)+struct.pack('<IIIII',len(B[ti]),len(PO[ti]),len(RB),len(AB),len(XB))+struct.pack('<I',len(js))+bytes(kb)+bytes(B[ti])+bytes(PO[ti])+bytes(RB)+bytes(AB)+bytes(XB)+js
        tiles.append(body)
    head=struct.pack('<16I',*[len(t) for t in tiles]); raw=head+b''.join(tiles)
    z=gzip.compress(raw,9,mtime=0); open(f'{OUT}/p_{pi}_{pj}.bin','wb').write(z)
    return ij,len(z),dict(st)

def overview(E,A,mainp,area,res,dv):
    from PIL import Image, ImageDraw
    PX=8.0; x0,z0,x1,z1=area.bounds; W,Hh=int((x1-x0)/PX),int((z1-z0)/PX); SS=2
    im=Image.new('RGB',(W*SS,Hh*SS),(16,30,42)); d=ImageDraw.Draw(im); q=SS/PX
    def pol(g,c):
        for p in shapely.get_parts(g):
            if p.geom_type=='Polygon': d.polygon([((x-x0)*q,(z-z0)*q) for x,z in p.exterior.coords],fill=c)
    pol(mainp,(36,46,54))
    for k,g in A:
        if k in(1,2,3,4,9) and g.area>1500: pol(g,(38,72,56))
    for k,g in A:
        if k==10: pol(g,(28,70,98))
    ST={6:((52,64,74),1),7:((52,64,74),1),5:((62,75,86),1),4:((104,118,128),2),3:((146,156,160),3),2:((214,206,170),4),11:((190,170,110),2),1:((236,205,110),4),0:((242,166,62),5),9:((120,96,140),2),10:((90,170,190),3)}
    for k in(6,7,5,9,4,3,11,2,1,0,10):
        c,w=ST[k]
        for e in E:
            if e['k']==k: d.line([((x-x0)*q,(z-z0)*q) for x,z in e['g'].coords],fill=c,width=w)
    im=im.resize((W,Hh),Image.LANCZOS).quantize(96,method=Image.Quantize.FASTOCTREE,dither=0); im.save(f'{OUT}/peta.png',optimize=True)
    # jaringan jalan utama untuk rute GPS
    nid={};nodes=[];ed=[]
    def N(p):
        k=key(p)
        if k not in nid: nid[k]=len(nodes); nodes.append(k)
        return nid[k]
    for e in E:
        if e['k']<=5 or e['k']==11 or (e['k']==6 and not e['moto'] and e['w']>3.4):
            c=shapely.get_coordinates(e['g'].simplify(3)); ids=[N(p) for p in c]
            for a,b in zip(ids,ids[1:]):
                if a!=b: ed.append((a,b,e['k']|(128 if e['one'] else 0)))
    raw=struct.pack('<II',len(nodes),len(ed))+np.array(nodes,'<i4').tobytes()+np.array([(a,b) for a,b,_ in ed],'<u4').tobytes()+bytes([k for *_,k in ed])
    open(f'{OUT}/rute.bin','wb').write(gzip.compress(raw,9,mtime=0))
    json.dump(dict(tile=TILE,per=PER,packs=[list(r[0]) for r in res],map=dict(x0=round(x0,1),z0=round(z0,1),px=PX,w=W,h=Hh),
      landmarks=[dict(n=n,x=round((lo-LON0)*KX,1),z=round(-(la-LAT0)*KZ,1),t=t,r=r) for n,(lo,la,t,r) in LANDMARK.items()],
      kec=[dict(n=n,x=round(g.representative_point().x),z=round(g.representative_point().y)) for s,n,g in dv if s=='localadmin'],
      sumber='Overture Maps Foundation 2026-12-16; © OpenStreetMap contributors (ODbL); Google Open Buildings; Microsoft ML Buildings'),open(f'{OUT}/index.json','w'),ensure_ascii=False,separators=(',',':'))
    log('peta',W,Hh,'simpul rute',len(nodes),len(ed))
if __name__=='__main__': main()
