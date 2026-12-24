"""Spatial methods shared by the private builder and public synthetic tests."""
from math import comb, erfc, sqrt
from fractions import Fraction
from collections import Counter
from statistics import pvariance
import calendar
import shapely as sh


def ensure(ok, message):
    if not ok:
        raise ValueError(message)


def check_months(months):
    ensure(
        len(months) == 12 and all(m is None or (type(m) is int and m >= 0) for m in months),
        "invalid months",
    )
    return [
        i
        for i, v in enumerate(months, 1)
        if v is not None and v > sum(calendar.monthrange(y, i)[1] for y in range(1999, 2023))
    ]


def graphs(geoms):
    """Classify unordered UTM pairs once, then add both arcs to each graph."""
    ensure(
        all(
            not g.is_empty and g.is_valid and g.geom_type in ("Polygon", "MultiPolygon")
            for g in geoms
        ),
        "invalid geometry",
    )
    tables = {k: [set() for _ in geoms] for k in ("queen", "rook", "intersects")}
    overlap = []
    for a, b in zip(*sh.STRtree(geoms).query(geoms, predicate="intersects")):
        i, j = int(a), int(b)
        if i >= j:
            continue
        u, v = geoms[i], geoms[j]
        names = ["intersects"]
        if u.touches(v):
            names.append("queen")
            if u.boundary.intersection(v.boundary).length > 0.01:
                names.append("rook")
        else:
            overlap.append((i, j, u.intersection(v).area))
        for t in names:
            tables[t][i].add(j)
            tables[t][j].add(i)
    return tables, overlap


def adjust(p):
    ensure(len(p) > 0 and all(0 <= x <= 1 for x in p), "invalid probability")
    out = [None] * len(p)
    limit = 1
    for rank, i in enumerate(sorted(range(len(p)), key=p.__getitem__, reverse=True)):
        limit = min(limit, p[i] * len(p) / (len(p) - rank))
        out[i] = limit
    return out


def distribution(x, cap):
    """Integer subset counts. A fixed-width digit can hold even the largest binomial count."""
    n = len(x)
    ensure(0 < cap < n and all(type(v) is int and v >= 0 for v in x), "invalid distribution")
    width = (max(comb(n, m) for m in range(cap + 1)).bit_length() + 7) // 8
    poly = [1] + [0] * cap
    for j, v in enumerate(sorted(x)):
        for m in range(min(j + 1, cap), 0, -1):
            poly[m] += poly[m - 1] << (8 * v * width)
    total = sum(x)
    tables = {}
    for m in range(1, cap + 1):
        buf = poly[m].to_bytes((total + 1) * width, "little")
        hist = Counter()
        for s in range(total + 1):
            k = int.from_bytes(buf[s * width : (s + 1) * width], "little")
            if k:
                hist[abs(s * n - m * total)] += k
        count = comb(n, m)
        ensure(sum(hist.values()) == count, "mass")
        ensure(
            sum(t * t * v for t, v in hist.items()) * (n - 1)
            == count * m * (n - m) * (n * sum(i * i for i in x) - total**2),
            "moment",
        )
        above = 0
        tables[m] = {}
        for t in sorted(hist, reverse=True):
            above += hist[t]
            tables[m][t] = Fraction(above, count)
    return tables


def infer(x, graph, dist):
    n = len(x)
    total = sum(x)
    var = pvariance(x)
    ensure(var > 0 and len(graph) == n, "undefined variance or length")
    z = []
    tails = []
    for i, neighbors in enumerate(graph):
        ensure(i not in neighbors and len(neighbors) + 1 < n, "undefined neighborhood")
        m = 1 + len(neighbors)
        dev = n * (x[i] + sum(x[j] for j in neighbors)) - m * total
        z.append(dev / n / sqrt(var * m * (n - m) / (n - 1)))
        tails.append(dist[m][abs(dev)])
    return z, adjust([erfc(abs(a) / sqrt(2)) for a in z]), adjust(tails)


def rings(g):
    return [(p.exterior, *p.interiors) for p in sh.get_parts(g)]


def path(g):
    """One even-odd subpath per ring, no polygon union across cells."""

    def render(r):
        positions = [f"{(lon+123)*665:.3f},{(48.3-lat)*1000:.3f}" for lon, lat in r.coords[:-1]]
        ensure(len(set(positions)) >= 3, "collapsed ring")
        return "M" + " ".join(positions) + "Z"

    return "".join(render(r) for poly in rings(g) for r in poly)
