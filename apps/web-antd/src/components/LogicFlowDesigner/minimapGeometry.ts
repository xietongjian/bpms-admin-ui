export interface MinimapWorldNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  container: boolean;
  tone: string;
  isArrow?: boolean;
  arrowDirection?: 'right' | 'left' | 'up' | 'down';
}

export interface MinimapWorldEdge {
  id: string;
  points: Array<{ x: number; y: number }>;
}

export interface MinimapView {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface MinimapBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface MinimapMappedNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  ry: number;
  container: boolean;
  tone: string;
  isArrow: boolean;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}

export interface MinimapSnapshotGeometry {
  nodes: MinimapMappedNode[];
  edges: Array<{ id: string; points: string }>;
  viewport: { x: number; y: number; width: number; height: number };
  bounds: MinimapBounds;
  scale: number;
  offsetX: number;
  offsetY: number;
}

function round2(value: number) {
  return Number(value.toFixed(2));
}

export function buildMinimapSnapshot(
  worldNodes: MinimapWorldNode[],
  worldEdges: MinimapWorldEdge[],
  view: MinimapView,
  width: number,
  height: number,
): MinimapSnapshotGeometry {
  const padding = worldNodes.length ? 24 : 28;
  let left = Math.min(view.left, view.right);
  let top = Math.min(view.top, view.bottom);
  let right = Math.max(view.left, view.right);
  let bottom = Math.max(view.top, view.bottom);
  if (worldNodes.length) {
    left = Math.min(left, ...worldNodes.map((node) => node.x - node.width / 2));
    right = Math.max(right, ...worldNodes.map((node) => node.x + node.width / 2));
    top = Math.min(top, ...worldNodes.map((node) => node.y - node.height / 2));
    bottom = Math.max(bottom, ...worldNodes.map((node) => node.y + node.height / 2));
  }
  left -= padding;
  right += padding;
  top -= padding;
  bottom += padding;
  const realWidth = Math.max(right - left, 1);
  const realHeight = Math.max(bottom - top, 1);
  const scale = Math.min(width / realWidth, height / realHeight);
  const offsetX = (width - realWidth * scale) / 2;
  const offsetY = (height - realHeight * scale) / 2;
  const mapX = (value: number) => (value - left) * scale + offsetX;
  const mapY = (value: number) => (value - top) * scale + offsetY;
  const nodes: MinimapMappedNode[] = worldNodes.map((node) => {
    const nodeWidth = Math.max(node.width * scale, 2);
    const nodeHeight = Math.max(node.height * scale, 2);
    const x = mapX(node.x) - nodeWidth / 2;
    const y = mapY(node.y) - nodeHeight / 2;
    const mapped: MinimapMappedNode = {
      id: node.id,
      x: round2(x),
      y: round2(y),
      width: round2(nodeWidth),
      height: round2(nodeHeight),
      rx: node.container ? 1.5 : 1,
      ry: node.container ? 1.5 : 1,
      container: node.container,
      tone: node.tone,
      isArrow: !!node.isArrow,
    };
    if (node.isArrow) {
      const centerX = x + nodeWidth / 2;
      const centerY = y + nodeHeight / 2;
      const direction = node.arrowDirection || 'right';
      if (direction === 'left') {
        mapped.x1 = round2(x + nodeWidth);
        mapped.x2 = round2(x);
        mapped.y1 = round2(centerY);
        mapped.y2 = round2(centerY);
      } else if (direction === 'up') {
        mapped.x1 = round2(centerX);
        mapped.x2 = round2(centerX);
        mapped.y1 = round2(y + nodeHeight);
        mapped.y2 = round2(y);
      } else if (direction === 'down') {
        mapped.x1 = round2(centerX);
        mapped.x2 = round2(centerX);
        mapped.y1 = round2(y);
        mapped.y2 = round2(y + nodeHeight);
      } else {
        mapped.x1 = round2(x);
        mapped.x2 = round2(x + nodeWidth);
        mapped.y1 = round2(centerY);
        mapped.y2 = round2(centerY);
      }
    }
    return mapped;
  });
  const edges = worldEdges.map((edge) => ({
    id: edge.id,
    points: edge.points
      .map((point) => `${mapX(point.x).toFixed(2)},${mapY(point.y).toFixed(2)}`)
      .join(' '),
  }));
  const bounds = { left, top, right, bottom };
  const viewport = {
    x: mapX(view.left),
    y: mapY(view.top),
    width: Math.max((view.right - view.left) * scale, 4),
    height: Math.max((view.bottom - view.top) * scale, 4),
  };
  return { nodes, edges, viewport, bounds, scale, offsetX, offsetY };
}

export function getMinimapNodeToneFromType(typeValue: string) {
  if (typeValue.includes('review')) return 'orange';
  if (typeValue.includes('deliverable') || typeValue.includes('annotation')) return 'yellow';
  if (typeValue.includes('form')) return 'green';
  if (typeValue.includes('rule')) return 'purple';
  if (typeValue.includes('risk')) return 'red';
  if (typeValue.includes('milestone') || typeValue.includes('kpi')) return 'teal';
  return 'blue';
}

export function collectMinimapWorldGeometry(rawNodes: any[], rawEdges: any[]) {
  const nodes: MinimapWorldNode[] = (Array.isArray(rawNodes) ? rawNodes : []).map((node: any) => {
    const properties = node?.properties || {};
    const type = String(node?.type || '');
    const container =
      type.includes('stage') ||
      type.includes('pool') ||
      type.includes('lane') ||
      properties.kind === 'stage';
    const rawDirection = String(properties.arrowDirection || 'right');
    const arrowDirection = (
      ['right', 'left', 'up', 'down'].includes(rawDirection) ? rawDirection : 'right'
    ) as MinimapWorldNode['arrowDirection'];
    return {
      id: String(node?.id || ''),
      x: Number(node?.x) || 0,
      y: Number(node?.y) || 0,
      width: Math.max(Number(node?.width ?? properties.width) || 120, 4),
      height: Math.max(Number(node?.height ?? properties.height) || 60, 4),
      container,
      tone: container ? 'container' : getMinimapNodeToneFromType(type),
      isArrow: type === 'biz:arrow',
      arrowDirection,
    };
  });
  // 阶段/泳道作为背景容器先绘制，普通节点覆盖在其上
  nodes.sort((a, b) => {
    if (a.container !== b.container) return a.container ? -1 : 1;
    return b.width * b.height - a.width * a.height;
  });
  const edges: MinimapWorldEdge[] = (Array.isArray(rawEdges) ? rawEdges : [])
    .map((edge: any) => {
      const points =
        Array.isArray(edge?.pointsList) && edge.pointsList.length
          ? edge.pointsList
          : [edge?.startPoint, edge?.endPoint].filter(Boolean);
      return {
        id: String(edge?.id || ''),
        points: points.map((point: any) => ({
          x: Number(point?.x) || 0,
          y: Number(point?.y) || 0,
        })),
      };
    })
    .filter((edge) => edge.points.length >= 2);
  return { worldNodes: nodes, worldEdges: edges };
}
