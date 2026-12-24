"""Recompute derived outputs. Writes ONLY to a private sibling folder, never into dist."""
from pathlib import Path
import csv, json, hashlib, math
import shapely as sh
from shapely.geometry import shape
from pyproj import Transformer
from science import check_months, graphs, path, rings, distribution, infer, ensure, adjust

base = Path(__file__).resolve().parents[2]
src = base / "Orca_P5_Submission"
out = base / "atlas-private"
out.mkdir(exist_ok=True)


def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def rows(p):
    with p.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


manifest = {r["Path"]: r["SHA256"] for r in rows(base / "audit/original_manifest.csv")}


def check():
    current = {p.relative_to(src).as_posix(): digest(p) for p in src.rglob("*") if p.is_file()}
    ensure(len(current) == 97 and current == manifest, "archive mismatch")


check()
source = src / "data/orca_quadrats.geojson"
ensure(
    digest(source) == "002e19b330d7d7aced419e47df77806274f97aa87ca340e2e1fc1ea54bac7159",
    "unexpected data",
)
features = sorted(
    json.loads(source.read_bytes())["features"], key=lambda f: f["properties"]["Quad"]
)
ids = [f["properties"]["Quad"] for f in features]
ensure(len(ids) == len(set(ids)) == 445, "IDs")
geo = sh.make_valid([shape(f["geometry"]) for f in features])


def project(a, b, g):
    return sh.transform(g, Transformer.from_crs(a, b, always_xy=True).transform, interleaved=False)


utm = project(4326, 32610, geo)
tables, overlap = graphs(utm)
for t in ("queen", "rook"):
    pairs = {(ids[i], ids[j]) for i, adj in enumerate(tables[t]) for j in adj}
    ref = [
        (int(r["quad"]), int(r["neighbor_quad"]))
        for r in rows(src / "results/neighbor_pairs.csv")
        if r["neighborhood"] == t
    ]
    ensure(pairs == set(ref) and len(ref) == len(pairs), "edge mismatch")
ensure(len(overlap) == 123, "Unexpected coverage")
display = project(32610, 4326, sh.simplify(utm, 22, preserve_topology=True))
months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
periods = ["TOTAL", "Winter", "Spring", "Summer", "Fall"]
cells = []
flags = []
holes = 0
probes = []
for i, f in enumerate(features):
    props = f["properties"]
    v = [props[m] for m in months]
    conflicts = check_months(v)
    flags.extend([(ids[i], k) for k in conflicts])
    groups = [v, [v[11], v[0], v[1]], v[2:5], v[5:8], v[8:11]]
    counts = [sum(a or 0 for a in g) for g in groups]
    ensure(counts[0] == props["TOTAL"] == sum(counts[1:]), "total")
    shape_path = path(display[i])
    count = sum(len(poly) - 1 for poly in rings(utm[i]))
    ensure(shape_path.count("M") - len(rings(display[i])) == count, "missing hole")
    holes += count
    if count:
        # Sample the largest hole and a true interior of every affected quadrat.
        # Use display coordinates so the browser checks the actual serialized path.
        p = display[i]
        void = max(
            (sh.Polygon(r) for part in rings(p) for r in part[1:]), key=lambda shape: shape.area
        ).difference(p)
        for polygon, inside in ((void, False), (p, True)):
            pt = polygon.representative_point()
            probes.append(
                dict(id=ids[i], x=(pt.x + 123) * 665, y=(48.3 - pt.y) * 1000, inside=inside)
            )
    cells.append(
        dict(
            id=ids[i],
            calendarConflict=bool(conflicts),
            d=shape_path,
            counts=counts,
            present=[sum(a is not None for a in g) for g in groups],
            degree=[len(g[i]) for g in tables.values()],
            stats=[],
            rank=[],
        )
    )
ensure(
    len(flags) == 4 and len({cell for cell, _ in flags}) == 2 and holes == 1157,
    "unexpected measurement or ring count",
)


def keyed(name):
    rr = rows(src / "results" / name)
    idx = {(int(r["Quad"]), r["season"], r["neighborhood"]): r for r in rr}
    ensure(len(idx) == len(rr) == 4450, "missing/duplicate row")
    return idx


old = keyed("gistar_recomputed.csv")
sim = keyed("random_label_sensitivity.csv")
stats = []
high_diff = []
cap = max(len(a) + 1 for g in tables.values() for a in g)
for s, season in enumerate(periods):
    x = [c["counts"][s] for c in cells]
    order = sorted(range(445), key=lambda i: (-x[i], ids[i]))
    for rank, i in enumerate(order, 1):
        cells[i]["rank"].append(rank)
    dist = distribution(x, cap)
    per = []
    for t, g in tables.items():
        z, q, exact = infer(x, g, dist)
        if t != "intersects":
            mc = [sim[id, season, t] for id in ids]
            perm = adjust([float(r["p_random_label"]) for r in mc])
            for i, id in enumerate(ids):
                r = old[id, season, t]
                ensure(
                    math.isclose(z[i], float(r["z_score"]), rel_tol=1e-11, abs_tol=1e-13)
                    and math.isclose(q[i], float(r["p_bh"]), rel_tol=1e-11),
                    "analytic parity",
                )
                ensure(
                    math.isclose(perm[i], float(mc[i]["p_bh_random_label"]), rel_tol=1e-13)
                    and mc[i]["permutations"] == "99999"
                    and mc[i]["seed"] == "20261207",
                    "simulation parity",
                )
                if z[i] > 0 and (perm[i] <= 0.05) != (exact[i] <= 0.05):
                    high_diff.append([id, season, t])
        else:
            perm = [None] * len(ids)
        for i, c in enumerate(cells):
            c["stats"].append([z[i], q[i], perm[i], float(exact[i])])
        per.append(
            [
                [sum(v <= alpha and a > 0 for a, v in zip(z, p)) for alpha in (0.01, 0.05, 0.10)]
                if p[0] != None
                else None
                for p in (q, perm, exact)
            ]
        )
    stats.append(per)
ensure(
    len(high_diff) == 1 and high_diff[0][1:] == ["Winter", "queen"],
    "expected single simulation difference",
)
payload = dict(version=2, cells=cells, overlap=[[ids[i], ids[j]] for i, j, _ in overlap])
target = out / "research.atlas"
target.write_bytes(json.dumps(payload, separators=(",", ":"), allow_nan=False).encode())
report = dict(
    verified_files=len(manifest),
    cases=4450,
    sim_diff=high_diff,
    overlap_pairs=len(overlap),
    overlap_m2=sum(v for _, _, v in overlap),
    holes=holes,
    rings=sum(c["d"].count("M") for c in cells),
    calendar_conflicts=len(flags),
    dataHash=digest(target),
    paperHash=manifest["report/P5_Orca_Final_Report.pdf"],
    n=len(cells),
)
(out / "checks.json").write_text(json.dumps(report, indent=2))
(out / "summary.json").write_text(json.dumps(stats))
check()
(out / "render-checks.json").write_text(json.dumps(probes))

# Test provider rendering against the original geometry, independent of SVG simplification.
native_probes = []
for key, geom in zip(ids, geo, strict=True):
    parts = list(sh.get_parts(geom))
    voids = [sh.Polygon(r).difference(geom) for part in parts for r in part.interiors]
    for regions, inside in ((parts, True), (voids, False)):
        for region in regions:
            pt = region.representative_point()
            ensure(geom.contains(pt) == inside, "ambiguous control point")
            native_probes.append(
                dict(id=key, x=(pt.x + 123) * 665, y=(48.3 - pt.y) * 1000, inside=inside)
            )
ensure(len(native_probes) == 1610, "provider geometry probe count")
(out / "provider-probes.json").write_text(json.dumps(native_probes))
print(report)
