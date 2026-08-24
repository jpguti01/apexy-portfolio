from __future__ import annotations

import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path


def endpoint(edge: dict, primary: str, fallback: str):
    return edge.get(primary, edge.get(fallback))


def main() -> None:
    parser = argparse.ArgumentParser(description="Sanitize Graphify post-build edge defects.")
    parser.add_argument("--graph", required=True)
    parser.add_argument("--report", required=True)
    args = parser.parse_args()

    graph_path = Path(args.graph)
    report_path = Path(args.report)
    data = json.loads(graph_path.read_text(encoding="utf-8"))
    edge_key = "links" if "links" in data else "edges"
    edges = data.get(edge_key, [])
    clean = []
    removed = []
    seen = set()

    for edge in edges:
        source = endpoint(edge, "source", "from")
        target = endpoint(edge, "target", "to")
        reason = None
        if source == target:
            reason = "self_loop"
        exact_key = json.dumps(edge, sort_keys=True, ensure_ascii=False)
        if reason is None and exact_key in seen:
            reason = "exact_duplicate"
        seen.add(exact_key)
        if reason is None:
            clean.append(edge)
        else:
            removed.append({"reason": reason, "edge": edge})

    if removed:
        data[edge_key] = clean
        temporary = graph_path.with_suffix(graph_path.suffix + ".sanitize.tmp")
        temporary.write_text(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        os.replace(temporary, graph_path)

    report = {
        "sanitizedAt": datetime.now(timezone.utc).isoformat(),
        "inputEdges": len(edges),
        "outputEdges": len(clean),
        "removedCount": len(removed),
        "removed": removed,
    }
    report_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(
        f"Sanitization: {len(edges)} input edges, {len(removed)} removed, {len(clean)} retained."
    )


if __name__ == "__main__":
    main()
