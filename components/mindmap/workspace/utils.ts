import { COLOR_MAP, MindmapItem, MindmapNode } from "./types";

let nodeSequence = 1;

export function generateNodeId(prefix: string, currentCount: number): string {
  const seq = nodeSequence++;
  return `${prefix}-${currentCount + 1}-${seq}`;
}

export function formatSavedTime(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
}

interface RawMindmapRecord {
  _id?: string;
  id?: string;
  title?: string;
  nodeCount?: number;
  lastEdited?: string;
  rootNode?: string;
  branches?: string[];
  nodes?: MindmapNode[];
}

export function normalizeMindmapItem(raw: RawMindmapRecord): MindmapItem {
  const id = raw._id || raw.id || "";
  const title = raw.title || "새 마인드맵";
  return {
    id,
    _id: raw._id,
    title,
    nodeCount: raw.nodes?.length || raw.nodeCount || 5,
    lastEdited: raw.lastEdited || new Date().toISOString().slice(0, 10),
    rootNode: raw.rootNode || title,
    branches: Array.isArray(raw.branches) ? raw.branches : [],
    nodes: Array.isArray(raw.nodes) && raw.nodes.length > 0 ? raw.nodes : undefined,
  };
}

export function getNodesForItem(item: MindmapItem): MindmapNode[] {
  if (item.nodes && item.nodes.length > 0) {
    return item.nodes;
  }

  const branches = item.branches || [];
  const legacyPalette = ["emerald", "amber", "rose", "violet"];

  return [
    {
      id: "root",
      label: item.rootNode || item.title,
      x: 450,
      y: 300,
      isRoot: true,
      color: "primary",
    },
    ...branches.map((branchLabel, idx) => {
      const angle = (idx / Math.max(1, branches.length)) * Math.PI * 2;
      return {
        id: `b-${idx}`,
        label: branchLabel,
        x: Math.round(450 + Math.cos(angle) * 220),
        y: Math.round(300 + Math.sin(angle) * 160),
        parentId: "root",
        color: legacyPalette[idx % legacyPalette.length],
      };
    }),
  ];
}

export function createStarterMapNodes(title: string): MindmapNode[] {
  return [
    { id: "root-main", label: title, x: 450, y: 300, isRoot: true, color: "primary" },
    { id: "c-1", label: "주요 기획", x: 250, y: 200, parentId: "root-main", color: "emerald" },
    { id: "c-2", label: "일정 및 리소스", x: 650, y: 200, parentId: "root-main", color: "amber" },
    { id: "c-3", label: "핵심 과제", x: 450, y: 460, parentId: "root-main", color: "rose" },
  ];
}

export function collectDescendantIds(
  nodes: MindmapNode[],
  targetId: string
): Set<string> {
  const result = new Set<string>();
  const stack = [targetId];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (result.has(current)) continue;
    result.add(current);
    for (const node of nodes) {
      if (node.parentId === current) {
        stack.push(node.id);
      }
    }
  }

  return result;
}

export function computeAutoLayoutNodes(nodes: MindmapNode[]): MindmapNode[] {
  if (nodes.length === 0) return nodes;

  const rootNodes = nodes.filter((n) => n.isRoot || !n.parentId);
  if (rootNodes.length === 0) {
    rootNodes.push(nodes[0]);
  }

  const newPositions: Record<string, { x: number; y: number }> = {};

  rootNodes.forEach((root, rootIdx) => {
    const centerX = 520 + rootIdx * 720;
    const centerY = 360;
    newPositions[root.id] = { x: centerX, y: centerY };

    const children = nodes.filter((n) => n.parentId === root.id);
    if (children.length === 0) return;

    const half = Math.ceil(children.length / 2);
    const rightChildren = children.slice(0, half);
    const leftChildren = children.slice(half);

    const arrangeBranch = (branchNodes: MindmapNode[], isRight: boolean) => {
      const totalHeight = (branchNodes.length - 1) * 130;
      const startY = centerY - totalHeight / 2;

      branchNodes.forEach((node, idx) => {
        const posX = isRight ? centerX + 260 : centerX - 260;
        const posY = startY + idx * 130;
        newPositions[node.id] = { x: posX, y: posY };

        const subChildren = nodes.filter((n) => n.parentId === node.id);
        const subTotalHeight = (subChildren.length - 1) * 75;
        const subStartY = posY - subTotalHeight / 2;

        subChildren.forEach((sub, sIdx) => {
          const subX = isRight ? posX + 220 : posX - 220;
          const subY = subStartY + sIdx * 75;
          newPositions[sub.id] = { x: subX, y: subY };
        });
      });
    };

    arrangeBranch(rightChildren, true);
    arrangeBranch(leftChildren, false);
  });

  return nodes.map((node) => {
    const nextPos = newPositions[node.id];
    return nextPos ? { ...node, x: nextPos.x, y: nextPos.y } : node;
  });
}

export function computeConnectorGeometry(
  parent: MindmapNode,
  node: MindmapNode
): { pathData: string; strokeColor: string } {
  const isRight = node.x >= parent.x;
  const sourceHalfWidth = parent.isRoot ? 65 : 55;
  const targetHalfWidth = node.isRoot ? 65 : 55;

  const sourceX = isRight ? parent.x + sourceHalfWidth : parent.x - sourceHalfWidth;
  const sourceY = parent.y;
  const targetX = isRight ? node.x - targetHalfWidth : node.x + targetHalfWidth;
  const targetY = node.y;

  const dx = Math.abs(targetX - sourceX);
  const curvature = Math.max(30, Math.min(140, dx * 0.5));
  const cp1x = isRight ? sourceX + curvature : sourceX - curvature;
  const cp2x = isRight ? targetX - curvature : targetX + curvature;

  const colorStyle = COLOR_MAP[node.color || "primary"] || COLOR_MAP.primary;

  return {
    pathData: `M ${sourceX} ${sourceY} C ${cp1x} ${sourceY}, ${cp2x} ${targetY}, ${targetX} ${targetY}`,
    strokeColor: colorStyle.fill,
  };
}
