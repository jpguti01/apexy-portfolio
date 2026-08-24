from __future__ import annotations

import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

import networkx as nx
import numpy as np


def normalized_positions(
    graph: nx.Graph,
    *,
    iterations: int,
    seed: int,
    scaling_ratio: float,
    gravity: float,
) -> dict[str | int, np.ndarray]:
    if graph.number_of_nodes() == 1:
        node = next(iter(graph))
        return {node: np.zeros(2)}

    ordered_nodes = list(graph)
    adjacency = nx.to_numpy_array(
        graph,
        nodelist=ordered_nodes,
        weight="weight",
        dtype=np.float32,
    )
    adjacency = np.log1p(adjacency)
    rng = np.random.default_rng(seed)
    values = rng.uniform(-0.5, 0.5, size=(len(ordered_nodes), 2)).astype(np.float32)
    ideal_distance = max(
        0.08,
        min(1.2, scaling_ratio / math.sqrt(max(graph.number_of_nodes(), 1))),
    )
    temperature = 0.12
    cooling = temperature / max(iterations, 1)
    for _ in range(iterations):
        delta = values[:, np.newaxis, :] - values[np.newaxis, :, :]
        distance = np.linalg.norm(delta, axis=-1)
        np.clip(distance, 0.01, None, out=distance)
        force = ideal_distance**2 / distance**2 - adjacency * distance / ideal_distance
        displacement = np.einsum("ijk,ij->ik", delta, force)
        length = np.linalg.norm(displacement, axis=-1)
        np.clip(length, 0.01, None, out=length)
        values += displacement * (temperature / length)[:, np.newaxis]
        values -= values.mean(axis=0)
        values *= 1.0 - min(0.015, gravity * 0.0015)
        temperature = max(0.002, temperature - cooling)

    if not np.isfinite(values).all():
        angle_step = math.pi * (3.0 - math.sqrt(5.0))
        values = np.asarray(
            [
                [
                    math.cos(index * angle_step) * math.sqrt(index + 1),
                    math.sin(index * angle_step) * math.sqrt(index + 1),
                ]
                for index in range(len(ordered_nodes))
            ],
            dtype=float,
        )
    center = values.mean(axis=0)
    values -= center
    span = max(float(np.ptp(values[:, 0])), float(np.ptp(values[:, 1])), 1.0)
    values /= span
    return {
        node: values[index]
        for index, node in enumerate(ordered_nodes)
    }


def community_map_positions(graph: nx.Graph) -> dict[str, np.ndarray]:
    components = sorted(
        nx.connected_components(graph),
        key=lambda members: (-len(members), sorted(members)[0]),
    )
    output: dict[str, np.ndarray] = {}
    satellite_index = 0
    golden_angle = math.pi * (3.0 - math.sqrt(5.0))
    largest_size = max((len(component) for component in components), default=1)

    for component_index, members in enumerate(components):
        subgraph = graph.subgraph(members).copy()
        if component_index == 0:
            local = normalized_positions(
                subgraph,
                iterations=180,
                seed=42,
                scaling_ratio=5.0,
                gravity=1.0,
            )
            for node, point in local.items():
                output[str(node)] = point * 1.05
            continue

        angle = satellite_index * golden_angle
        orbit = 0.78 + 0.028 * math.sqrt(satellite_index + 1)
        center = np.asarray(
            [math.cos(angle) * orbit, math.sin(angle) * orbit],
            dtype=float,
        )
        if len(members) == 1:
            output[str(next(iter(members)))] = center
        else:
            local = normalized_positions(
                subgraph,
                iterations=90,
                seed=420 + component_index,
                scaling_ratio=3.0,
                gravity=1.2,
            )
            scale = 0.13 + 0.18 * math.sqrt(len(members) / largest_size)
            for node, point in local.items():
                output[str(node)] = center + point * scale
        satellite_index += len(members)

    return output


def build_layout(graph_path: Path) -> dict:
    payload = json.loads(graph_path.read_text(encoding="utf-8"))
    nodes = payload.get("nodes", [])
    links = payload.get("links", payload.get("edges", []))
    node_by_id = {str(node["id"]): node for node in nodes}
    communities: dict[str, list[str]] = defaultdict(list)
    for node_id, node in node_by_id.items():
        communities[str(node.get("community", "unknown"))].append(node_id)

    full_graph = nx.Graph()
    full_graph.add_nodes_from(node_by_id)
    community_graph = nx.Graph()
    community_graph.add_nodes_from(communities)

    for link in links:
        source = str(link.get("source", link.get("from", "")))
        target = str(link.get("target", link.get("to", "")))
        if source not in node_by_id or target not in node_by_id or source == target:
            continue
        weight = float(link.get("weight", 1.0) or 1.0)
        if full_graph.has_edge(source, target):
            full_graph[source][target]["weight"] += weight
        else:
            full_graph.add_edge(source, target, weight=weight)

        source_community = str(node_by_id[source].get("community", "unknown"))
        target_community = str(node_by_id[target].get("community", "unknown"))
        if source_community != target_community:
            if community_graph.has_edge(source_community, target_community):
                community_graph[source_community][target_community]["weight"] += weight
            else:
                community_graph.add_edge(
                    source_community,
                    target_community,
                    weight=weight,
                )

    community_positions = community_map_positions(community_graph)

    radii = {
        community: 42.0 + 13.5 * math.sqrt(len(members))
        for community, members in communities.items()
    }
    max_radius = max(radii.values(), default=100.0)
    center_scale = max(2600.0, math.sqrt(len(communities)) * (max_radius + 36.0) * 1.35)
    positions: dict[str, list[float]] = {}
    community_output: dict[str, dict[str, float | int]] = {}

    for index, (community, members) in enumerate(
        sorted(communities.items(), key=lambda item: (-len(item[1]), item[0]))
    ):
        center = community_positions[community] * center_scale
        radius = radii[community]
        ordered_members = sorted(
            members,
            key=lambda node_id: (-full_graph.degree(node_id), node_id),
        )
        golden_angle = math.pi * (3.0 - math.sqrt(5.0))
        phase = (index * 0.61803398875 % 1.0) * math.pi * 2.0
        for member_index, node_id in enumerate(ordered_members):
            local_radius = 0.0 if member_index == 0 else 13.5 * math.sqrt(member_index)
            angle = phase + member_index * golden_angle
            positions[node_id] = [
                round(float(center[0] + math.cos(angle) * local_radius), 2),
                round(float(center[1] + math.sin(angle) * local_radius), 2),
            ]
        community_output[community] = {
            "x": round(float(center[0]), 2),
            "y": round(float(center[1]), 2),
            "radius": round(radius, 2),
            "count": len(members),
        }

    return {
        "algorithm": "multiscale-spring",
        "nodes": positions,
        "communities": community_output,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("graph")
    parser.add_argument("output")
    args = parser.parse_args()

    result = build_layout(Path(args.graph))
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(result, ensure_ascii=True, separators=(",", ":")),
        encoding="utf-8",
    )
    print(
        f"Organic layout: {len(result['nodes'])} nodes, "
        f"{len(result['communities'])} communities"
    )


if __name__ == "__main__":
    main()
