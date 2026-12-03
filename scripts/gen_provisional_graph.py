#!/usr/bin/env python3
"""Provisionally derive data/lab/graph.json from the committed lab dataset.

The real dependency graph will be emitted by harch-crypto-engine
(lab/export_demo.py, schema "harch-crypto-dependency-graph/1.0") and copied
here by scripts/refresh_demo.sh. Until the engine side lands, this script
derives a PROVISIONAL graph from the same committed dataset so the product
application can be built and tested against the frozen contract:

- system nodes    — distinct "protects" values in register.json
- asset nodes     — inventory.json assets (kind "source-reference" mapped to
                    the contract's "source" kind)
- algorithm nodes — one per (family, key_size) actually observed, classified
                    with the same knowledge base as src/lib/risk.ts
- edges           — protects (asset-register) and uses_algorithm (inventory)
                    are fully derivable; key_match is derived ONLY where the
                    established file-naming convention makes it unambiguous
                    (<name>.pem next to <name>.key), with the evidence string
                    "provisional:key-file-naming". issued_by / serves require
                    collector evidence (SPKI hashes, issuer DN) that does not
                    exist offline — they are omitted.
- chains          — one per system x quantum-vulnerable-algorithm reachable
                    pair, over ALL edge types; score / reasons come from
                    report.json's result for the terminal asset of the
                    representative (shortest) path; deadline 2030 for
                    quantum-vulnerable families per the NIST IR 8547
                    classification.

Deterministic: same inputs, same output. Laboratory demo dataset only — no
third-party system, no real data. Stdlib only.
"""
import json
import re
from pathlib import Path

LAB = Path(__file__).resolve().parent.parent / "data" / "lab"

SCHEMA = "harch-crypto-dependency-graph/1.0"
ENGINE = "harch-cryptomap/provisional-graph/0.2.0"

# Knowledge base mirror of src/lib/risk.ts (KB) — published properties only:
# identifier -> (family, quantum_vulnerable, min_ok_key_size, nist_status)
KB = {
    "rsaencryption": ("rsa", True, 2048, "deprecated_2030"),
    "rsa": ("rsa", True, 2048, "deprecated_2030"),
    "id-ecpublickey": ("ec", True, 256, "deprecated_2030"),
    "ec": ("ec", True, 256, "deprecated_2030"),
    "ecdsa-with-sha256": ("ec", True, 256, "deprecated_2030"),
    "ed25519": ("ed25519", True, 256, "deprecated_2030"),
    "ssh-ed25519": ("ed25519", True, 256, "deprecated_2030"),
    "ssh-rsa": ("rsa", True, 2048, "deprecated_2030"),
    "dh": ("dh", True, 2048, "deprecated_2030"),
    "rs256": ("rsa", True, 2048, "deprecated_2030"),
    "es256": ("ec", True, 256, "deprecated_2030"),
    "hs256": ("hmac", False, 256, "ok"),
    "sha1": ("sha1", False, 0, "disallowed_2030"),
    "sha256withrsaencryption": ("rsa", True, 2048, "deprecated_2030"),
    "sha1withrsaencryption": ("rsa", True, 2048, "deprecated_2030"),
    "sha2": ("sha2", False, 0, "ok"),
    "sha-256": ("sha2", False, 0, "ok"),
    "aes": ("aes", False, 128, "ok"),
    "3des": ("3des", False, 0, "broken"),
    "ml-kem": ("ml-kem", False, 0, "pqc_standard"),
    "ml-dsa": ("ml-dsa", False, 0, "pqc_standard"),
    "slh-dsa": ("slh-dsa", False, 0, "pqc_standard"),
}

# NIST IR 8547 status -> deadline year (mirror of NIST_DATES in src/lib/risk.ts)
NIST_DATES = {
    "ok": 2035,
    "deprecated_2030": 2030,
    "disallowed_2030": 2030,
    "disallowed_2035": 2035,
    "broken": 2026,
    "pqc_standard": None,
}

# inventory kind -> contract asset node type (frozen contract enumeration)
KIND_MAP = {"source-reference": "source"}

FAMILY_LABEL = {
    "rsa": "RSA", "ec": "EC", "dh": "DH", "ed25519": "Ed25519",
    "hmac": "HMAC", "sha1": "SHA-1", "sha2": "SHA-2", "aes": "AES",
    "3des": "3DES", "ml-kem": "ML-KEM", "ml-dsa": "ML-DSA", "slh-dsa": "SLH-DSA",
}


def classify(algorithm, signature=None):
    """Mirror of classify() in src/lib/risk.ts -> (family, qv, min_ok, nist)."""
    algo = (algorithm or "").lower()
    sig = (signature or "").lower()
    for key in (algo, sig, algo.replace(" ", "")):
        if key in KB:
            return KB[key]
    for prefix in ("rsa", "ec", "ed25519", "dilithium", "ml-", "sha1", "sha-1"):
        if algo.startswith(prefix):
            fam = "ml-dsa" if prefix == "dilithium" else ("sha1" if prefix == "sha-1" else prefix)
            return KB.get(fam, (algo, False, 0, "unknown"))
    return None


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")


def basename(location):
    return (location or "").rstrip("/").rsplit("/", 1)[-1]


def build():
    inventory = json.loads((LAB / "inventory.json").read_text())
    register = json.loads((LAB / "register.json").read_text())
    report = json.loads((LAB / "report.json").read_text())
    generated_at = report["summary"]["generated_at"]

    nodes = []
    edges = []
    node_ids = set()

    def add_node(node):
        assert node["id"] not in node_ids, f"duplicate node id: {node['id']}"
        node_ids.add(node["id"])
        nodes.append(node)

    # --- system nodes: distinct register "protects" values -----------------
    systems = {}  # protects value -> node id
    for ctx in register.values():
        protects = ctx.get("protects")
        if not protects or protects in systems:
            continue
        sid = "sys:" + slugify(protects)
        systems[protects] = sid
        add_node({"id": sid, "type": "system", "label": protects})

    # --- asset nodes: inventory assets -------------------------------------
    # One node per inventory asset. The contract keys asset ids by location;
    # where several inventory assets share a location (e.g. one source file
    # referencing two algorithms), the id is disambiguated with "#<algorithm>"
    # so ids stay unique while the "location" field stays truthful.
    loc_counts = {}
    for a in inventory["assets"]:
        loc_counts[a["location"]] = loc_counts.get(a["location"], 0) + 1

    assets_at = {}  # location -> [asset node]
    by_loc_algo = {}  # (location, algorithm) -> asset node
    for a in inventory["assets"]:
        loc = a["location"]
        algo = a.get("algorithm")
        prior = assets_at.get(loc, [])
        node_id = "asset:" + loc
        if any(n["algorithm"] == algo for n in prior):
            raise SystemExit(f"unsupported inventory duplicate: {loc} / {algo}")
        if prior:
            node_id += f"#{algo}"
        kind = KIND_MAP.get(a["kind"], a["kind"])
        label = basename(loc)
        if a["kind"] == "certificate" and a.get("subject"):
            label = a["subject"]
        if loc_counts[loc] > 1:
            label = f"{basename(loc)} ({algo})"
        node = {
            "id": node_id,
            "type": kind,
            "label": label,
            "location": loc,
            "algorithm": algo,
        }
        if a.get("key_size") is not None:
            node["key_size"] = a["key_size"]
        prior.append(node)
        assets_at[loc] = prior
        by_loc_algo[(loc, algo)] = node
        add_node(node)

    # --- algorithm nodes: one per (family, key_size) observed --------------
    algo_nodes = {}  # (family, key_size|None) -> node
    asset_algo = {}  # asset node id -> algo node
    for a in inventory["assets"]:
        entry = classify(a.get("algorithm"), a.get("signature"))
        if entry is None:
            continue  # unknown algorithm — nothing to link
        family, qv, min_ok, _nist = entry
        key_size = a.get("key_size")
        key = (family, key_size if key_size else None)
        if key not in algo_nodes:
            display = FAMILY_LABEL.get(family, family.upper())
            if key_size:
                label = f"{display} {key_size}"
            elif min_ok > 0:
                label = f"{display} (unspecified)"
            else:
                label = display
            node_id = f"algo:{family}-{key_size}" if key_size else f"algo:{family}"
            node = {
                "id": node_id,
                "type": "algorithm",
                "label": label,
                "family": family,
                "quantum_vulnerable": qv,
            }
            if key_size:
                node["key_size"] = key_size
            algo_nodes[key] = node
            add_node(node)
        asset_algo[by_loc_algo[(a["location"], a.get("algorithm"))]["id"]] = algo_nodes[key]

    # --- edges --------------------------------------------------------------
    # protects: system -> asset (one per registered location x asset node)
    for loc, ctx in register.items():
        protects = ctx.get("protects")
        if protects not in systems:
            continue
        for asset in assets_at.get(loc, []):
            edges.append({
                "from": systems[protects],
                "to": asset["id"],
                "type": "protects",
                "evidence": "asset-register",
            })
    # key_match: certificate -> private-key, ONLY via the established
    # file-naming convention (<name>.pem next to <name>.key)
    keys_by_dir_stem = {}
    for asset in (n for n in nodes if n["type"] == "private-key"):
        loc = asset["location"]
        d, _, f = loc.rpartition("/")
        keys_by_dir_stem[(d, f[:-4] if f.endswith(".key") else None)] = asset
    for asset in (n for n in nodes if n["type"] == "certificate"):
        loc = asset["location"]
        d, _, f = loc.rpartition("/")
        if not f.endswith(".pem"):
            continue
        key = keys_by_dir_stem.get((d, f[:-4]))
        if key is not None:
            edges.append({
                "from": asset["id"],
                "to": key["id"],
                "type": "key_match",
                "evidence": "provisional:key-file-naming",
            })
    # uses_algorithm: asset -> algorithm
    for asset in (n for n in nodes if n["type"] != "system" and n["type"] != "algorithm"):
        target = asset_algo.get(asset["id"])
        if target is not None:
            edges.append({
                "from": asset["id"],
                "to": target["id"],
                "type": "uses_algorithm",
                "evidence": "inventory",
            })
    # issued_by / serves: NOT derivable offline — deliberately omitted.

    # --- chains: system x quantum-vulnerable algorithm reachable pairs -----
    adjacency = {}
    for e in edges:
        adjacency.setdefault(e["from"], []).append(e["to"])

    def simple_paths(start):
        """All simple paths from start, depth-first, deterministic order."""
        out = []

        def walk(node, trail):
            for nxt in adjacency.get(node, []):
                if nxt in trail:
                    continue
                path = trail + [nxt]
                out.append(path)
                walk(nxt, path)

        walk(start, [start])
        return out

    report_by_loc_algo = {
        (p["asset"]["location"], p["asset"].get("algorithm")): p
        for p in report["priorities"]
    }
    node_by_id = {n["id"]: n for n in nodes}

    chains = []
    for protects, sid in systems.items():
        grouped = {}
        for path in simple_paths(sid):
            terminal = node_by_id[path[-1]]
            if terminal.get("type") != "algorithm" or not terminal.get("quantum_vulnerable"):
                continue
            grouped.setdefault(terminal["id"], []).append(path)
        for algo_id, paths in grouped.items():
            representative = min(paths, key=lambda p: (len(p), p))
            terminal_asset = next(
                (node_by_id[n] for n in reversed(representative) if node_by_id[n]["type"] not in ("system", "algorithm")),
                None,
            )
            if terminal_asset is None:
                raise SystemExit(f"chain without asset node: {representative}")
            result = report_by_loc_algo.get((terminal_asset["location"], terminal_asset["algorithm"]))
            if result is None:
                raise SystemExit(
                    f"no report result for terminal asset {terminal_asset['location']}"
                )
            entry = classify(terminal_asset["algorithm"], terminal_asset.get("signature"))
            deadline = NIST_DATES[entry[3]] if entry else None
            chains.append({
                "system": sid,
                "trigger": "quantum-deprecation",
                "deadline": deadline,
                "path": representative,
                "score": result["score"],
                "reasons": list(result["reasons"]),
                "paths_count": len(paths),
            })
    chains.sort(key=lambda c: (-c["score"], c["system"], c["path"]))

    graph = {
        "schema": SCHEMA,
        "engine": ENGINE,
        "generated_at": generated_at,
        "nodes": nodes,
        "edges": edges,
        "chains": chains,
    }

    # self-check: contract invariants the application's parseGraph enforces
    edge_endpoints = all(e["from"] in node_by_id and e["to"] in node_by_id for e in edges)
    chain_paths = all(
        all(n in node_by_id for n in c["path"]) and c["path"][0] == c["system"]
        for c in chains
    )
    assert edge_endpoints and chain_paths, "generated graph violates the contract"

    (LAB / "graph.json").write_text(json.dumps(graph, indent=1, ensure_ascii=False))
    print(
        f"graph.json: {len(nodes)} nodes ({len(systems)} systems, "
        f"{len(assets_at)} locations, {len(algo_nodes)} algorithms), "
        f"{len(edges)} edges, {len(chains)} chains"
    )


if __name__ == "__main__":
    build()
