import math, json
def crescent(scale=12.0, d=1.1, rc=1.15, turn=0.14, sx=0.82, sz=1.32, shift=0.52, M=640):
    # bay circle centre turned a little so one horn is longer
    bx, bz = d*math.cos(turn), d*math.sin(turn)
    # intersections of unit circle and bay circle
    # solve numerically along the unit circle
    def outside_bay(a): x,z=math.cos(a),math.sin(a); return math.hypot(x-bx,z-bz) > rc
    A=[i/4000*2*math.pi for i in range(4000)]
    pts=[]
    # outer arc: angles outside bay, walk from first transition
    flags=[outside_bay(a) for a in A]
    i0=next(i for i in range(4000) if flags[i] and not flags[i-1])
    i=i0
    while flags[i%4000]: pts.append((math.cos(A[i%4000]),math.sin(A[i%4000]))); i+=1
    end=pts[-1]; start=pts[0]
    # bay arc from end back to start, inside unit circle
    a1=math.atan2(end[1]-bz,end[0]-bx); a2=math.atan2(start[1]-bz,start[0]-bx)
    # go the way that stays inside the unit circle
    def arc(a1,a2,dirn):
        out=[]; a=a1
        while True:
            a+=dirn*2*math.pi/4000
            if (dirn>0 and ((a-a2)%(2*math.pi))<2*math.pi/4000*1.5) or (dirn<0 and ((a2-a)%(2*math.pi))<2*math.pi/4000*1.5): break
            out.append((bx+rc*math.cos(a), bz+rc*math.sin(a)))
            if len(out)>8000: return None
        return out
    for dirn in (1,-1):
        b=arc(a1,a2,dirn)
        if b and all(math.hypot(x,z)<=1.0001 for x,z in b[5:-5]): break
    poly=pts+b
    # shift, stretch, mirror (bay faces west), scale
    P=[(-(x+shift)*sx*scale, z*sz*scale) for x,z in poly]
    # resample evenly
    L=[0]
    for k in range(1,len(P)+1): L.append(L[-1]+math.dist(P[k-1],P[k%len(P)]))
    tot=L[-1]; out=[]; j=0
    for k in range(M):
        tgt=k/M*tot
        while L[j+1]<tgt: j+=1
        f=(tgt-L[j])/(L[j+1]-L[j]); a=P[j]; b2=P[(j+1)%len(P)]
        out.append((a[0]+(b2[0]-a[0])*f, a[1]+(b2[1]-a[1])*f))
    return out, tot
if __name__ == '__main__':
    poly,tot=crescent()
    xs=[p[0] for p in poly]; zs=[p[1] for p in poly]
    print('perimeter',round(tot,1),'x',round(min(xs),1),round(max(xs),1),'z',round(min(zs),1),round(max(zs),1))
    for k in range(0,640,40): print(k, [round(v,1) for v in poly[k]])
    json.dump([[round(x,3),round(z,3)] for x,z in poly], open('poly.json','w'))
