"""Free photo-scanned surfaces and real skies from Poly Haven (CC0: no credit needed, commercial use fine).

    python3 engine/tools/scans.py                      fetch everything listed in engine/web/scans.json
    python3 engine/tools/scans.py add ID [ID ...]      add a texture or a sky (IDs: polyhaven.com/a/ID) and pin it
    python3 engine/tools/scans.py find WORD [WORD ..]  list matching IDs, most used first

Files land in engine/web/scans/ (ignored by git). Each one is checked against the SHA-256 pinned in scans.json.
"""
import concurrent.futures as cf, hashlib, json, pathlib, sys, urllib.request

WEB = pathlib.Path(__file__).resolve().parents[1] / "web"
DIR, LIST = WEB / "scans", WEB / "scans.json"
MAPS = {"Diffuse": "col", "nor_gl": "nor", "arm": "arm"}  # colour, bumps, and (shade, roughness, metal) in one picture
API = "https://api.polyhaven.com"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "scans.py"}), timeout=90) as r:
        return r.read()


def info(what, i):
    return json.loads(get(f"{API}/{what}/{i}"))


def save(name, url, pin=None):
    f = DIR / name
    if pin and f.exists() and hashlib.sha256(f.read_bytes()).hexdigest() == pin:
        return pin
    data = get(url)
    sha = hashlib.sha256(data).hexdigest()
    if pin and sha != pin:
        raise SystemExit(f"{name}: the file on Poly Haven is not the one pinned in scans.json")
    f.write_bytes(data)
    print(f"{name}  {len(data) / 1e6:.1f} MB", flush=True)
    return sha


def add(i, res="1k"):
    files, meta = info("files", i), info("info", i)
    if "hdri" in files:
        res = "2k"
        url = files["hdri"][res]["hdr"]["url"]
        return i, {"sky": True, "files": {f"{i}.hdr": [url, save(f"{i}.hdr", url)]}}
    out = {}
    for k, short in MAPS.items():
        if k in files:
            url = files[k][res]["jpg"]["url"]
            out[f"{i}_{short}.jpg"] = [url, save(f"{i}_{short}.jpg", url)]
    return i, {"metres": round((meta.get("dimensions") or [2000])[0] / 1000, 2), "files": out}


if __name__ == "__main__":
    DIR.mkdir(exist_ok=True)
    pins = json.loads(LIST.read_text()) if LIST.exists() else {}
    cmd, args = (sys.argv[1], sys.argv[2:]) if len(sys.argv) > 1 else ("get", [])
    if cmd == "find":
        for kind in ("textures", "hdris"):
            d = json.loads(get(f"{API}/assets?t={kind}"))
            hit = [(v["download_count"], k, v.get("dimensions")) for k, v in d.items() if all(w.lower() in f"{k} {v['name']} {' '.join(v['categories'])} {' '.join(v['tags'])}".lower() for w in args)]
            for n, k, dim in sorted(hit, reverse=True)[:15]:
                print(f"{kind[:-1]:8s} {k:34s}" + (f"{dim[0] / 1000:.1f} m" if dim else ""))
    elif cmd == "add":
        with cf.ThreadPoolExecutor(4) as pool:
            pins.update(pool.map(add, args))
        LIST.write_text(json.dumps(dict(sorted(pins.items())), indent=1) + "\n")
    else:
        with cf.ThreadPoolExecutor(6) as pool:
            jobs = [pool.submit(save, n, u, s) for v in pins.values() for n, (u, s) in v["files"].items()]
            [j.result() for j in jobs]
        print(len(pins), "scans ready")
