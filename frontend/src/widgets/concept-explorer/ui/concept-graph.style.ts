import type { CytoscapeOptions } from "cytoscape";

export const conceptGraphStyle: CytoscapeOptions["style"] = [
    {
        selector: "node",
        style: {
            label: "data(name)",
            "background-color": "#29B6F6",
            color: "#333",
            "font-size": 12,
            width: 48,
            height: 48,
            "text-valign": "bottom",
        },
    },
    {
        selector: "edge",
        style: {
            label: "data(label)",
            "curve-style": "bezier",
            "font-size": 10,
            width: 2,
            "line-color": "#BDBDBD",
            "target-arrow-shape": "triangle",
            "target-arrow-color": "#BDBDBD",
        },
    },
    {
        selector: 'node[entityType = "STATEMENT"]',
        style: {
            shape: "diamond",
            "background-color": "#FFA726",
        },
    },
    {
        selector: 'edge[edgeType = "PARTICIPANT"][label = "KEY"]',
        style: { "line-style": "dashed" },
    },
    {
        selector: 'edge[edgeType = "EQUIVALENT"]',
        style: {
            "line-style": "dashed",
            "line-color": "#6550ae",
            "target-arrow-shape": "none",
            "font-size": 18,
        },
    },
    {
        selector: "node:selected",
        style: {
            "background-color": "#4CAF50",
            "border-width": 3,
            "border-color": "#81C784",
        },
    },
];
