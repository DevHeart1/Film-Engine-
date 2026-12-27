"""Fits the mouth shapes in engine/beyond/visemes.json to the free GNM body.  GNM=.../google-gnm-v4/assets python3 mouthfit.py OUT.json   (needs numpy)
For each organ of the mouth, say where lips, jaw and tongue should go (mm), then find the mix of the model's own face
controls that does it with the least effort, so skin around the mouth moves as it does on real faces.
"""
import os, sys
import gzip,struct,json,glob,numpy as np
D=os.path.join(os.environ.get('GNM','google-gnm-v4/assets'),''); T={'<f4':np.float32,'<u2':np.uint16,'<i2':np.int16,'u1':np.uint8,'i1':np.int8}
def chunk(f):
    b=gzip.decompress(open(D+f,'rb').read()); n=struct.unpack('<I',b[:4])[0]; d=json.JSONDecoder().raw_decode(b[4:4+n].decode())[0]
    return d,(lambda e:np.frombuffer(b,T[e['type']],e['size'],4+n+e['at']))
man=json.load(open(D+'manifest.json')); modes={}
for f in man['files']:
    d,rd=chunk(f['file'])
    if f['file']=='core.bin': core,crd=d,rd
    for m in d['modes']:
        ids=np.cumsum(rd(m['indices']).astype(np.int64)) if m.get('indices') else None; modes[m['id']]=(m['scale'],ids,rd(m['delta']).reshape(-1,3))
tmpl=crd(core['template']).reshape(-1,3)*1000; tri=np.cumsum(crd(core['triangles']).astype(np.int64)%65536)
tri=None
groups={k:np.cumsum(crd(v).astype(np.int64)) for k,v in core['groups'].items()}
def mode(i):
    s,ids,d=modes[i]; o=np.zeros((37105,3)); 
    if ids is None: o[:]=d*s*1000
    else: o[ids]=d*s*1000
    return o

U,L=groups['upper_lip'],groups['lower_lip']; T=groups['teeth']; LT=np.intersect1d(T,groups['lower_teeth_and_gums']); UT=np.intersect1d(T,groups['upper_teeth_and_gums'])
TG=groups['tongue']; chin=groups['chin_region']; nose=np.array([i for i in groups['nose_region'] if tmpl[i][2]>112]); NM=110
def near(x,y,z,r):
    d=np.linalg.norm(tmpl-np.array([x,y,z]),axis=1); d[groups['mouth_sock']]=1e9; return int(np.argmin(d))
chk=np.array([i for g in ('left_cheek_region','right_cheek_region','left_zygomatic_region','right_zygomatic_region') for i in groups[g]])
modesL=np.stack([mode(352+200+k) for k in range(NM)],2)   # V,3,NM
modesT=np.stack([mode(352+350+k) for k in range(32)],2)
print('tongue under jaw mode',modesL[TG,:,0].mean(0).round(2))
ux,lx=tmpl[U][:,0],tmpl[L][:,0]; s=lambda x:np.clip(1-(np.abs(x)/24.2)**2,0,1); sg=np.sign
def lips(up,low,cor):
    # up/low: displacement at the middle; cor: at the corner (x given outward)
    o=[]
    for x,m in ((ux,up),(lx,low)):
        k=s(x)[:,None]; c=np.stack([sg(x)*cor[0]*(np.abs(x)/24)**1.0,np.full_like(x,cor[1]),np.full_like(x,cor[2])],1); mm=np.tile(np.array(m,float),(len(x),1)); mm[:,0]=c[:,0]
        o.append(mm*k+c*(1-k)); o[-1][:,0]=c[:,0]
    return o
def roll(d,g,amt):  # outer edge of a lip away from the mouth line, inner edge stays: turns the lip out (+) or in (-)
    y=tmpl[g][:,1]; h=(y-1533.8); d=d.copy(); d[:,1]+=amt*h/8*s(tmpl[g][:,0]); d[:,2]+=-abs(amt)*0*h; return d
def solve(up,low,jaw=(0,0,0),ch=None,lam=.35,wc=1.):
    ch=jaw if ch is None else ch; rows=[];rhs=[]
    def add(g,d,w): 
        d=np.broadcast_to(np.asarray(d,float),(len(g),3)); rows.append((modesL[g]*w/np.sqrt(len(g))).reshape(-1,NM)); rhs.append((d*w/np.sqrt(len(g))).ravel())
    add(U,up,6);add(L,low,6);add(LT,jaw,4);add(UT,(0,0,0),4);add(chin,ch,3*wc);add(nose,(0,0,0),2);add(chk,(0,0,0),1)
    A=np.concatenate(rows);b=np.concatenate(rhs); c=np.linalg.solve(A.T@A+lam**2*np.eye(NM),A.T@b); 
    r=lambda g,d:np.linalg.norm(modesL[g]@c-d,axis=1).mean()
    return c,(round(r(U,up),2),round(r(L,low),2),round(float((modesL[LT]@c)[:,1].mean()),2),round(np.abs(c).max(),2))
org={}
u,l=lips((0,.5,-.2),(0,-9.6,-1.8),(-1.2,-3.6,-1)); org['jaw']=(solve(u,l,(0,-9.6,-2.2),(0,-10,-2.4)),.3)
u,l=lips((0,-.35,0),(0,.65,0),(0,0,0)); org['seal']=(solve(u,l),1)
u,l=lips((0,1.4,0),(0,2.2,-5.0),(0,.3,-.6)); l=roll(l,L,-.8); org['bite']=(solve(u,l,(0,0,0),(0,.6,-.6)),1)
u,l=lips((0,1.5,5.2),(0,-1.9,5.0),(-9.5,0,4.)); org['round']=(solve(u,l,(0,0,0),(0,.4,.6)),1)
u,l=lips((0,1.6,4.4),(0,-1.6,4.2),(-4.8,0,2.6)); u=roll(u,U,2.2); l=roll(l,L,2.2); org['flare']=(solve(u,l,(0,0,0),(0,0,.4)),1)
u,l=lips((0,.5,-1.2),(0,-.3,-1.2),(5.4,.9,-3.4)); org['wide']=(solve(u,l),1)
u,l=lips((0,3.8,.3),(0,0,0),(0,.8,0)); org['upper']=(solve(u,l),1)
u,l=lips((0,0,0),(0,-4.4,.4),(0,-1.,0)); org['lower']=(solve(u,l,(0,0,0),(0,-.4,0)),1)
u,l=lips((0,-.5,-1.),(0,.5,-1.),(.8,-.2,-.6)); u=roll(u,U,-1.4); l=roll(l,L,-1.4); org['press']=(solve(u,l),1)
u,l=lips((0,.9,-.8),(0,-.3,-.8),(5.2,4.6,-3.8)); 
smile_t=(u,l); rows=0
org['smile']=(solve(u,l,wc=.4),1)
u,l=lips((0,-.2,0),(0,.4,.2),(.5,-3.6,-.4)); org['frown']=(solve(u,l),1)
out={}
for k,((c,r),at) in org.items():
    print(k.ljust(6),'miss mm upper %.2f lower %.2f, teeth dy %.2f, largest control %.2f'%r); out[k]=(c/at)
# inner gap at the middle per unit of organ
iu,il=26027,26026; gap={k:float((modesL[iu,1]-modesL[il,1])@c) for k,c in out.items()}; print('gap',{k:round(v,2) for k,v in gap.items()})
def fitT(d,lam=.3):
    A=modesT[TG].reshape(-1,32); c=np.linalg.solve(A.T@A/len(TG)*9+lam**2*np.eye(32),A.T@d.ravel()/len(TG)*9); return c,np.linalg.norm(modesT[TG]@c-d,axis=1).mean(),np.abs(c).max()
z=tmpl[TG][:,2]; tipw=np.clip((z-98)/30,0,1)**1.5; midw=np.exp(-((z-98)/18)**2); backw=np.exp(-((z-78)/16)**2); jw=np.zeros((len(TG),3)); 
tg={'tip':np.stack([0*z,7*tipw,1*tipw],1),'front':np.stack([0*z,5*midw+2*tipw,2*tipw],1),'back':np.stack([0*z,5*backw,-3*tipw],1),'out':np.stack([0*z,1.2*tipw,9*tipw+3*midw],1)}
jawT=modesL[TG]@out['jaw']; print('tongue with jaw 1.0:',jawT.mean(0).round(1),'teeth',(modesL[LT]@out['jaw']).mean(0).round(1))
tout={}
for k,d in tg.items(): c,m,mx=fitT(d); print(k,'miss',round(m,2),'max',round(mx,2)); tout[k]=c
json.dump({'about':'Mouth shapes on the free GNM body, found by engine/tools/mouthfit.py. Lower-face controls from 200, tongue controls from 350.','gap':{k:round(v,3) for k,v in gap.items()},'mouth':{k:[round(float(x),3) for x in c] for k,c in out.items()},'tongue':{k:[round(float(x),3) for x in c] for k,c in tout.items()}},open(sys.argv[1],'w'))
