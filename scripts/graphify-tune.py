from __future__ import annotations

import argparse
import json
import math
import statistics
import time
from pathlib import Path

from graphify.build import build_from_json
from graphify.cluster import cluster


def percentile(values: list[int], fraction: float) -> int:
    if not values:
        return 0
    index = min(len(values) - 1, math.ceil(len(values) * fraction) - 1)
    return sorted(values)[index]


def score_candidate(
    count: int,
    sizes: list[int],
    total_nodes: int,
    target: dict[str, int],
) -> float:
    ideal = target["ideal"]
    count_distance = abs(count - ideal) / max(ideal, 1)
    outside_band = 0.0
    if count < target["min"]:
        outside_band = (target["min"] - count) / max(target["min"], 1)
    elif count > target["max"]:
        outside_band = (count - target["max"]) / max(target["max"], 1)

    largest_ratio = max(sizes, default=0) / max(total_nodes, 1)
    singleton_ratio = sum(size == 1 for size in sizes) / max(count, 1)
    oversized_penalty = max(0.0, largest_ratio - 0.04) * 5
    return count_distance + (outside_band * 2) + oversized_penalty + (singleton_ratio * 0.08)


def main() -> None:
    parser = argparse.ArgumentParser(description="Select a Graphify clustering resolution.")
    parser.add_argument("--graph", required=True)
    parser.add_argument("--config", required=True)
    args = parser.parse_args()

    graph_path = Path(args.graph)
    config = json.loads(Path(args.config).read_text(encoding="utf-8"))
    raw = json.loads(graph_path.read_text(encoding="utf-8"))
    graph = build_from_json(raw, directed=bool(raw.get("directed", False)))
    candidates = []

    for resolution in config["resolutionCandidates"]:
        started = time.perf_counter()
        communities = cluster(graph, resolution=float(resolution))
        sizes = [len(nodes) for nodes in communities.values()]
        candidate = {
            "resolution": float(resolution),
            "communities": len(communities),
            "nontrivialCommunities": sum(size >= 3 for size in sizes),
            "largestCommunity": max(sizes, default=0),
            "medianCommunity": statistics.median(sizes) if sizes else 0,
            "p95Community": percentile(sizes, 0.95),
            "singletons": sum(size == 1 for size in sizes),
            "seconds": round(time.perf_counter() - started, 3),
        }
        candidate["score"] = round(
            score_candidate(
                candidate["communities"],
                sizes,
                graph.number_of_nodes(),
                config["targetCommunities"],
            ),
            6,
        )
        candidates.append(candidate)

    best = min(candidates, key=lambda item: (item["score"], item["seconds"]))
    print(
        json.dumps(
            {
                "nodes": graph.number_of_nodes(),
                "edges": graph.number_of_edges(),
                "selected": best,
                "candidates": candidates,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
