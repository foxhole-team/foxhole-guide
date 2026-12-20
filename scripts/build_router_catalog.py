#!/usr/bin/env python3
"""Create an offline hardware index from official OpenWrt data files."""
import argparse
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
RELEASES = ("25.12.6", "25.12.5")


def clean(value):
    if value is None or value == "-":
        return ""
    if not isinstance(value, str) or len(value) > 160:
        raise ValueError("Invalid hardware field")
    return " ".join(unicodedata.normalize("NFC", value).split())


def key(text):
    return "".join(c for c in text.casefold() if c.isalnum())


def strings(values):
    if values is None:
        return []
    if not isinstance(values, list):
        raise ValueError("Expected a hardware list")
    return [clean(x) for x in values if clean(x)]


def mib(value):
    return int(value) if re.fullmatch(r"[1-9][0-9]{0,4}", value) and int(value) <= 65536 else None


def build(directory, captured):
    sources = {}

    def load(name, url):
        payload = (directory / name).read_bytes()
        if len(payload) > 35_000_000:
            raise ValueError("Unexpected file size")
        sources[name] = dict(url=url, sha256=hashlib.sha256(payload).hexdigest())
        return json.loads(payload)

    table = load("toh.json", "https://toh.openwrt.org/toh.json")
    if len(set(table["columns"])) != len(table["columns"]):
        raise ValueError("Repeated hardware column")
    profiles = {}
    for release in RELEASES:
        listing = load(f"overview-{release}.json", f"https://downloads.openwrt.org/releases/{release}/.overview.json")
        if listing["release"] != release:
            raise ValueError("Unexpected firmware release")
        for row in listing["profiles"]:
            target = clean(row["target"])
            for item in row["titles"]:
                model = clean(item.get("model") or item.get("title"))
                brand = clean(item.get("vendor") or row["titles"][0].get("vendor") or "Generic")
                rev = clean(item.get("variant"))
                if not model or not brand:
                    raise ValueError("Incomplete device title")
                signature = (target, key(brand), key(model), key(rev))
                profiles.setdefault(signature, (row["id"], brand, model, rev, release))

    devices = []
    known = set()
    ids = set()
    for values in table["entries"]:
        r = dict(zip(table["columns"], values, strict=True))
        ident, brand, model = (clean(r[k]) for k in ("deviceid", "brand", "model"))
        if not brand or not model or not ident or ident in ids:
            raise ValueError("Invalid Table of Hardware identity")
        ids.add(ident)
        target = "/".join(filter(None, [clean(r["target"]), clean(r["subtarget"])]))
        ram = mib(clean(r["rammb"]))
        flash = strings(r["flashmb"])
        size = mib(flash[0].removesuffix("NAND")) if len(flash) == 1 else None
        storage = "NAND" if size and flash[0].endswith("NAND") else ""
        arch = clean(r["packagearchitecture"])
        version = clean(r["supportedcurrentrel"])
        for rev in strings(r["version"]) or [""]:
            signature = (target, key(brand), key(model), key(rev))
            if signature in profiles:
                known.add(signature)
                version_for_board = profiles[signature][4]
            else:
                version_for_board = version
            devices.append([brand, model, rev, version_for_board, target, arch, ram, size, storage, ident])

    # Keep firmware-only revisions separate. Never inherit RAM or storage from a similar SKU.
    for signature, (profile, brand, model, rev, release) in profiles.items():
        if signature in known:
            continue
        target = signature[0]
        arch = "x86_64" if target == "x86/64" else ""
        devices.append([brand, model, rev, release, target, arch, None, None, "", "fw:" + clean(profile)])
    devices.sort(key=lambda row: tuple(clean(row[i]).casefold() for i in (0, 1, 2, 4, 9)))
    for model, ident, release, capacity in [
        ("WR3000", "cudy:cudy_wr3000_v1", "25.12.5", 16),
        ("WR3000S", "cudy:cudy_wr3000s_v1", "25.12.6", 128),
    ]:
        row, = [r for r in devices if r[9] == ident]
        if (row[:3] != ["Cudy", model, "v1"] or row[4:8] != ["mediatek/filogic", "aarch64_cortex-a53", 256, capacity]
                or ("mediatek/filogic", "cudy", key(model), "v1") not in profiles):
            raise ValueError(f"Review updated hardware record {ident} for {release}")
    if len(ids) < 3000 or len(profiles) < 1800:
        raise ValueError("Incomplete upstream snapshot")
    return dict(captured=captured.isoformat(), sources=sources, tableEntries=len(ids),
                license="CC-BY-SA-4.0", devices=devices)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", type=Path)
    cli.add_argument("--date", type=date.fromisoformat, required=True)
    cli.add_argument("--out", type=Path, default=ROOT / "assets/router-catalog.js")
    args = cli.parse_args()
    data = build(args.directory, args.date)
    raw = json.dumps(data, ensure_ascii=True, separators=(",", ":"), allow_nan=False)
    args.out.write_text("window.FH_ROUTER_CATALOG=" + raw.replace("<", "\\u003c").replace(">", "\\u003e") + ";\n")
    print(len(data["devices"]), "model and revision records", len({r[0] for r in data["devices"]}), "brands")
