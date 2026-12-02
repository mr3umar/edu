"""The long island's outline (catalogue 'long', v4): a superellipse lens, narrow all along with pointed ends, gently
bent and leaning; traced as an evenly spaced coast polygon (x east, z south)."""
import math
def long_island(scale=11.4, a=1.32, b=0.46, n=1.35, bend=0.16, lean=-0.32, M=640):
    pts = []
    for i in range(4000):
        th = i / 4000 * 2 * math.pi
        c, s = math.cos(th), math.sin(th)
        x = a * math.copysign(abs(c) ** (2 / n), c)
        z = b * math.copysign(abs(s) ** (2 / n), s)
        z -= bend * (x * x) / a                       # gently bent: the ends lift north
        z += 0.05 * math.sin(3 * th + 0.7)              # a little uneven
        xr, zr = x * math.cos(lean) - z * math.sin(lean), x * math.sin(lean) + z * math.cos(lean)
        pts.append((xr * scale, zr * scale))
    cz = sum(p[1] for p in pts) / len(pts); pts = [(x, z - cz) for x, z in pts]
    L = [0]
    for k in range(1, len(pts) + 1): L.append(L[-1] + math.dist(pts[k - 1], pts[k % len(pts)]))
    tot = L[-1]; out = []; j = 0
    for k in range(M):
        tgt = k / M * tot
        while L[j + 1] < tgt: j += 1
        f = (tgt - L[j]) / (L[j + 1] - L[j]); p = pts[j]; q = pts[(j + 1) % len(pts)]
        out.append((p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f))
    return out, tot
if __name__ == '__main__':
    poly, tot = long_island()
    print('perim', round(tot, 1))
    for k in range(0, 640, 20): print(k, round(poly[k][0], 1), round(poly[k][1], 1))
