import struct
class R:
    def __init__(s,d,o=0): s.d=d; s.o=o
    def u8(s): v=s.d[s.o]; s.o+=1; return v
    def u16(s): v=struct.unpack_from('<H',s.d,s.o)[0]; s.o+=2; return v
    def u32(s): v=struct.unpack_from('<I',s.d,s.o)[0]; s.o+=4; return v
    def i32(s): v=struct.unpack_from('<i',s.d,s.o)[0]; s.o+=4; return v
    def bytes(s,n): v=s.d[s.o:s.o+n]; s.o+=n; return v
    def str16(s): n=s.u16(); return s.bytes(n).decode('latin1')

def rle(d,start,npx,bpp):
    out=bytearray(npx*bpp); o=0; i=start
    while o<npx*bpp:
        c=d[i]; i+=1
        n=c&0x3f
        if c&0x40: n=(n<<8)|d[i]; i+=1
        n+=1
        if c&0x80:
            px=d[i:i+bpp]; i+=bpp; out[o:o+n*bpp]=px*n
        else:
            out[o:o+n*bpp]=d[i:i+n*bpp]; i+=n*bpp
        o+=n*bpp
    return bytes(out),i

def read_image(r):
    """returns dict with type,w,h,bbox, rgba bytes for bbox"""
    st=r.o
    ver=r.u8(); typ=r.u8(); bpp=r.u8(); w=r.u32(); h=r.u32(); x=r.u16()
    l,t,rr,b=r.i32(),r.i32(),r.i32(),r.i32()
    bw=max(0,rr-l+1); bh=max(0,b-t+1)
    img=dict(type=typ,w=w,h=h,bbox=(l,t,rr,b),bw=bw,bh=bh,hdrx=x,ver=ver,bpp=bpp)
    if typ==5:
        sv=r.u8(); X=r.u32(); size=r.u32(); blob=r.bytes(size)
        img['rgba']=decode_alphargb(blob,bw,bh) if bw and bh else b''
    elif typ==1:
        sv=r.u8(); X=r.u32()
        if bh:
            r.o+=bh*4; tot=r.u32()
            px,e=rle(r.d,r.o,bw*bh,3); r.o=e
            img['rgb']=px
    elif typ==3:
        sv=r.u8()
        if bh:
            r.o+=bh*4; poff=r.u32()
            px,e=rle(r.d,r.o,bw*bh,1); r.o=e
            img['idx']=px
            img['pal_hdr']=r.bytes(3); img['pal']=r.bytes(768)
    else:
        raise Exception('unknown image type %d at %x'%(typ,st))
    return img

def decode_alphargb(blob,bw,bh):
    out=bytearray(bw*bh*4)
    r=R(blob)
    for stream,bpp in ((0,3),(1,4)):
        lens=[r.u16() for _ in range(bh)]
        for y in range(bh):
            e=r.o+lens[y]; x=0
            while r.o<e:
                skip=r.u8(); nb=r.u8(); x+=skip//bpp
                if nb==1:
                    nb=r.u16(); n=nb//bpp; px=blob[r.o:r.o+bpp]; r.o+=bpp
                    for k in range(n):
                        p=(y*bw+x)*4
                        if bpp==3: out[p:p+3]=px; out[p+3]=255
                        else: out[p:p+3]=px[1:4]; out[p+3]=px[0]
                        x+=1
                    continue
                n=nb//bpp
                for k in range(n):
                    p=(y*bw+x)*4
                    if bpp==3:
                        out[p:p+3]=blob[r.o:r.o+3]; out[p+3]=255; r.o+=3
                    else:
                        a=blob[r.o]; out[p:p+3]=blob[r.o+1:r.o+4]; out[p+3]=a; r.o+=4
                    x+=1
            r.o=e
    assert r.o==len(blob),(r.o,len(blob))
    return bytes(out)

def read_dirtyrects(r):
    n=r.u32(); return [struct.unpack_from('<5i',r.d,r.o+20*k) for k in range(n)] if not r.__setattr__('o',r.o+20*n) else None

def parse_video_file(d):
    r=R(d)
    n=r.u32(); ver=r.u8(); offs=[r.u32() for _ in range(n)]
    vids=[]
    for vo in offs:
        r.o=vo
        v=dict(off=vo,ver=r.u8(),type=r.u32())
        nl=r.u32(); av=r.u8(); v['x18']=r.u32()
        n1=r.u32(); A=[struct.unpack_from('<5i',d,r.o+20*k) for k in range(n1)]; r.o+=20*n1
        n2=r.u32(); B=[struct.unpack_from('<5i',d,r.o+20*k) for k in range(n2)]; r.o+=20*n2
        n3=r.u32(); C=[]
        C=list(struct.unpack_from('<%dI'%n3,d,r.o)); r.o+=4*n3
        v['A']=A; v['B']=B; v['C']=C
        loffs=[r.u32() for _ in range(nl)]
        layers=[]
        for lo in loffs:
            L=dict(off=r.o)
            ni=r.u32(); L['ver']=r.u8(); L['strs']=[r.str16() for _ in range(3)]
            nf=r.u32(); fv=r.u8() if nf else None
            fr=[]
            for k in range(nf):
                fl=r.u8(); rect=(r.i32(),r.i32(),r.i32(),r.i32()); img=r.u16(); dur=r.u16()
                fr.append(dict(flag=fl,rect=rect,img=img,dur=dur))
            L['frames']=fr
            nn=r.u32(); L['names']=[r.str16() for _ in range(nn)]
            L['images']=[read_image(r) for _ in range(ni)]
            L['end']=r.o
            layers.append(L)
        v['layers']=layers
        vids.append(v)
    return vids
VT=['Nil','Integer','Decimal','String','Logical','Point','Rectangle','@Integer','@Decimal','@String','@Logical','@Point','@Rectangle','@Sprite','@Video','@Audio','@Scenario']
RK=['None','Me','Scenario','Adventure','System','Control','Parameter','Local','Sprite']
class A(R):
    def cstr(s):
        n=s.u8()
        if n==0xff:
            n=s.u16()
            if n==0xffff: n=s.u32()
        return s.bytes(n).decode('latin1')
    def count(s):
        n=s.u16()
        if n==0xffff: n=s.u32()
        return n
    def idb(s):
        v=s.u8(); assert v in (1,2),('idb ver',v,hex(s.o))
        return s.cstr(), s.cstr()
    def ver(s,what=''):
        v=s.u8(); assert v in (1,2),(what,'ver',v,hex(s.o-1)); return v
def coll(a,fn):
    return [fn(a) for _ in range(a.count())]
def reference(a):
    a.ver('ref'); kind=a.u32(); typ=a.u32(); x=a.u32(); owner=a.cstr(); name=a.cstr(); i1=a.i32(); i2=a.i32()
    return dict(kind=RK[kind] if kind<len(RK) else kind,type=typ,x=x,owner=owner,name=name,i1=i1,i2=i2)
def variable(a):
    name,s2=a.idb(); a.ver('var'); t=a.u32(); fl=a.u32()
    if t==0: v=None
    elif t in (1,4): v=a.i32()
    elif t==2: v=struct.unpack_from('<d',a.d,a.o)[0]; a.o+=8
    elif t==3: v=a.cstr()
    elif t==5: v=(a.i32(),a.i32())
    elif t==6: v=(a.i32(),a.i32(),a.i32(),a.i32())
    elif 7<=t<=16: v=reference(a)
    else: raise Exception('vt %d at %x'%(t,a.o))
    return dict(name=name,type=VT[t],flags=fl,value=v,s2=s2)
def parameter(a):
    name,s2=a.idb(); a.ver('param'); k=a.u32()
    if k==0: v=None
    elif k==1: v=('const',variable(a))
    elif k==2: v=('ref',reference(a))
    else: raise Exception('pk %d at %x'%(k,a.o))
    return dict(name=name,v=v)
def message(a):
    a.ver('msg'); lvl=a.u32(); x10=a.u32()
    res=reference(a); h=reference(a); params=coll(a,parameter); s=a.cstr(); x8c=a.u32()
    return dict(level=lvl,x10=x10,result=res,handler=h,params=params,comment=s,x8c=x8c)
def handler(a):
    name,s2=a.idb(); a.ver('handler')
    params=coll(a,variable); locals_=coll(a,variable); result=variable(a); msgs=coll(a,message)
    t=(a.u32(),a.u32(),a.u32())
    return dict(name=name,params=params,locals=locals_,result=result,messages=msgs,tail=t)
def named(a):
    n,s2=a.idb(); return n
def sprite(a):
    name,s2=a.idb(); sv=a.ver('sprite'); x24=a.u32()
    vars_=coll(a,variable); hs=coll(a,handler); auds=coll(a,named); vids=coll(a,named)
    c88=coll(a,named)
    if sv==2: cv2_=coll(a,named)  # versão 2 do formato (Monster Mix, holandês): coleção extra
    tail=[a.i32() for _ in range(5)]
    if sv==2: tail2=a.i32()  # e um inteiro a mais no fim
    return dict(name=name,x24=x24,vars=vars_,handlers=hs,audios=auds,videos=vids,c88=c88,tail=tail)
def scenario(d):
    a=A(d)
    name,s2=a.idb(); a.ver('scen'); bg=a.cstr()
    vars_=coll(a,variable); sps=coll(a,sprite); hs=coll(a,handler)
    auds=coll(a,named); vids=coll(a,named)
    x=a.u32()
    return dict(name=name,bg=bg,vars=vars_,sprites=sps,handlers=hs,audios=auds,videos=vids,rest_off=a.o)
def adventure(d):
    a=A(d)
    name,s2=a.idb(); a.ver('adv'); x24=a.u32(); start=reference(a)
    scen=[a.cstr() for _ in range(a.count())]
    vars_=coll(a,variable); hs=coll(a,handler); auds=coll(a,named); vids=coll(a,named)
    return dict(name=name,x24=x24,start=start,scenarios=scen,vars=vars_,handlers=hs,audios=auds,videos=vids,end=a.o,size=len(d))

import numpy as np
def decode_alphargb_fast(blob, bw, bh):
    out = np.zeros((bh, bw, 4), np.uint8)
    o = 0
    for bpp in (3, 4):
        lens = struct.unpack_from('<%dH' % bh, blob, o); o += 2 * bh
        for y in range(bh):
            e = o + lens[y]; x = 0; row = out[y]
            while o < e:
                skip = blob[o]; nb = blob[o + 1]; o += 2; x += skip // bpp
                if nb == 1:
                    nb = blob[o] | (blob[o + 1] << 8); o += 2; n = nb // bpp
                    px = np.frombuffer(blob, np.uint8, bpp, o); o += bpp
                    if bpp == 3: row[x:x + n, :3] = px; row[x:x + n, 3] = 255
                    else: row[x:x + n, :3] = px[1:4]; row[x:x + n, 3] = px[0]
                else:
                    n = nb // bpp
                    px = np.frombuffer(blob, np.uint8, n * bpp, o).reshape(n, bpp); o += n * bpp
                    if bpp == 3: row[x:x + n, :3] = px; row[x:x + n, 3] = 255
                    else: row[x:x + n, :3] = px[:, 1:4]; row[x:x + n, 3] = px[:, 0]
                x += n
            o = e
    assert o == len(blob), (o, len(blob))
    return out.tobytes()
decode_alphargb = decode_alphargb_fast

def read_c6(d):
    im = read_image(R(d))
    l, t, r, b = im['bbox']
    can = np.zeros((im['h'], im['w'], 3), np.uint8)
    can[t:t + im['bh'], l:l + im['bw']] = np.frombuffer(im['rgb'], np.uint8).reshape(im['bh'], im['bw'], 3)
    return can

def parse_audio_file(d):
    r = R(d); n = r.u32(); r.u8(); offs = [r.u32() for _ in range(n)]
    res = []
    for o in offs:
        r.o = o; r.u8()
        tag, ch, rate, bps, align, bits, cb = struct.unpack_from('<HHIIHHH', d, r.o); r.o += 18
        ln = r.u32(); res.append(({'ch': ch, 'rate': rate, 'bits': bits}, d[r.o:r.o + ln]))
    return res
