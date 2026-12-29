<script lang="ts" setup>
import type {
  BusinessFlowRelationEdge,
  BusinessFlowRelationGraph,
  BusinessFlowRelationNode,
} from '#/api/bpm/businessflow';

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  CloseOutlined,
  CompressOutlined,
  DownloadOutlined,
  DownOutlined,
  ExpandOutlined,
  ReloadOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  Drawer,
  Empty,
  Input,
  message,
  Select,
  Space,
  Tag,
} from 'ant-design-vue';

import { getBusinessFlowRelationGraph } from '#/api/bpm/businessflow';

import {
  flowStatusColor,
  flowStatusText,
  processLevelLabel,
  processTypeLabel,
} from '../businessFlowDisplay';
import BusinessFlowSelectorModal from '../components/BusinessFlowSelectorModal.vue';
import { collectRelationImpactIds } from './relationImpact';

defineOptions({ name: 'BusinessFlowRelationPage' });

type RelationItem = BusinessFlowRelationNode & { direct: boolean };
type LayoutTone = 'current' | 'down' | 'up';

interface LayoutNode {
  node: BusinessFlowRelationNode;
  x: number;
  y: number;
  col: number;
  level: number;
  group?: string;
}

interface LayoutEdge {
  edge: BusinessFlowRelationEdge;
  source: LayoutNode;
  target: LayoutNode;
}

interface RoutedEdge {
  key: string;
  edge: BusinessFlowRelationEdge;
  source: LayoutNode;
  target: LayoutNode;
  path: string;
}

interface CollapsedCard {
  key: string;
  x: number;
  y: number;
  count: number;
  col: number;
}

interface ColumnHeader {
  key: string;
  x: number;
  y: number;
  width: number;
  label: string;
  tone: LayoutTone;
}

interface GroupHeader {
  key: string;
  x: number;
  y: number;
  width: number;
  label: string;
  count: number;
}

interface LayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  routes: RoutedEdge[];
  collapsed: CollapsedCard[];
  headers: ColumnHeader[];
  groups: GroupHeader[];
  width: number;
  height: number;
}

const CARD_W = 188;
const CARD_H = 62;
const COL_GAP = 84;
const ROW_GAP = 18;
const PADDING_LEFT = 36;
const PADDING_RIGHT = 36;
const PADDING_TOP = 48;
const PADDING_BOTTOM = 28;
const COLLAPSE_LIMIT = 4;
const MIN_SCALE = 0.15;
const MAX_SCALE = 2;

const router = useRouter();
const loading = ref(false);
const loadError = ref('');
const graph = ref<BusinessFlowRelationGraph>({
  nodes: [],
  edges: [],
  cycles: [],
  orphanFlowIds: [],
});
const viewMode = ref<'global' | 'single'>('single');
const selectedFlowId = ref<string>('');
const includeAll = ref(false);
const systemFilter = ref<string | undefined>(undefined);
const keyword = ref('');
const orphanDrawerOpen = ref(false);
const orphanKeyword = ref('');
const showIndirectUp = ref(false);
const showIndirectDown = ref(false);
const expandedColumns = ref<Set<string>>(new Set());
const canvasViewport = ref<HTMLDivElement | null>(null);
const scale = ref(1);
const tx = ref(0);
const ty = ref(0);
const isPanning = ref(false);
const isFullscreen = ref(false);
const fullscreenPanelOpen = ref(false);
const flowPickerOpen = ref(false);
const hoveredEdgeKey = ref('');
const edgeTipX = ref(0);
const edgeTipY = ref(0);
let savedView: null | { scale: number; tx: number; ty: number } = null;

const nodeMap = computed(() => {
  const map = new Map<string, BusinessFlowRelationNode>();
  graph.value.nodes.forEach((item) => map.set(item.id, item));
  return map;
});

const flowPickerValue = computed(() =>
  selectedFlowId.value ? [selectedFlowId.value] : [],
);

const selectedFlowPath = computed(() => {
  const node = selectedNode.value;
  if (!node) return '选择业务流程';
  return [
    node.systemName || '未归属体系',
    node.frameworkName || '未归属架构',
    `${node.code ? `${node.code} ` : ''}${node.name || node.id}`,
  ].join(' / ');
});

const systemOptions = computed(() => {
  const names = new Set<string>();
  graph.value.nodes.forEach((item) => {
    if (item.systemName) names.add(item.systemName);
  });
  return [...names].map((name) => ({ label: name, value: name }));
});

const connectedNodeIds = computed(() => {
  const ids = new Set<string>();
  graph.value.edges.forEach((edge) => {
    ids.add(edge.source);
    ids.add(edge.target);
  });
  return ids;
});

const connectedCount = computed(() => connectedNodeIds.value.size);
const coveragePercent = computed(() => {
  if (graph.value.nodes.length === 0) return 0;
  return Math.round((connectedCount.value / graph.value.nodes.length) * 100);
});

const selectedNode = computed(() =>
  selectedFlowId.value ? nodeMap.value.get(selectedFlowId.value) : undefined,
);

const cycleNodeIds = computed(() => {
  const ids = new Set<string>();
  graph.value.cycles.forEach((cycle) => cycle.forEach((id) => ids.add(id)));
  return ids;
});

function collectRelated(
  startId: string,
  direction: 'down' | 'up',
): RelationItem[] {
  const directIds: string[] = [];
  const allIds: string[] = [];
  const visited = new Set<string>();
  const queue = [startId];
  visited.add(startId);
  while (queue.length > 0) {
    const current = queue.shift() as string;
    graph.value.edges.forEach((edge) => {
      const next = direction === 'up' ? edge.source : edge.target;
      const from = direction === 'up' ? edge.target : edge.source;
      if (from === current && !visited.has(next)) {
        visited.add(next);
        if (!allIds.includes(next)) allIds.push(next);
        if (current === startId && !directIds.includes(next))
          directIds.push(next);
        queue.push(next);
      }
    });
  }
  return allIds
    .map((id) => ({
      ...(nodeMap.value.get(id) || { id, name: id }),
      direct: directIds.includes(id),
    }))
    .filter((item) => !!item.name);
}

const upstreamList = computed<RelationItem[]>(() =>
  selectedFlowId.value ? collectRelated(selectedFlowId.value, 'up') : [],
);
const downstreamList = computed<RelationItem[]>(() =>
  selectedFlowId.value ? collectRelated(selectedFlowId.value, 'down') : [],
);
const directUpList = computed(() =>
  upstreamList.value.filter((item) => item.direct),
);
const indirectUpList = computed(() =>
  upstreamList.value.filter((item) => !item.direct),
);
const directDownList = computed(() =>
  downstreamList.value.filter((item) => item.direct),
);
const indirectDownList = computed(() =>
  downstreamList.value.filter((item) => !item.direct),
);

const highlightUpIds = computed(
  () => new Set(upstreamList.value.map((item) => item.id)),
);
const highlightDownIds = computed(
  () => new Set(downstreamList.value.map((item) => item.id)),
);

const hasRelationForSelected = computed(
  () => upstreamList.value.length > 0 || downstreamList.value.length > 0,
);

const selectedCrossSystem = computed(() => {
  const node = selectedNode.value;
  if (!node?.systemName) return { up: 0, down: 0 };
  const countCross = (list: RelationItem[]) =>
    list.filter(
      (item) => item.systemName && item.systemName !== node.systemName,
    ).length;
  return {
    up: countCross(upstreamList.value),
    down: countCross(downstreamList.value),
  };
});

function filterGlobalNodes() {
  const text = keyword.value.trim().toLowerCase();
  return graph.value.nodes.filter((node) => {
    if (!connectedNodeIds.value.has(node.id)) return false;
    if (systemFilter.value && node.systemName !== systemFilter.value)
      return false;
    if (
      text &&
      ![
        node.name,
        node.code,
        node.ownerName,
        node.deptName,
        node.systemName,
        node.frameworkName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(text)
    ) {
      return false;
    }
    return true;
  });
}

const globalFilteredNodes = computed(() => filterGlobalNodes());

function emptyLayout(): LayoutResult {
  return {
    nodes: [],
    edges: [],
    routes: [],
    collapsed: [],
    headers: [],
    groups: [],
    width: 0,
    height: 0,
  };
}

function compareFlowNode(
  a: BusinessFlowRelationNode,
  b: BusinessFlowRelationNode,
) {
  return (
    (a.code || '').localeCompare(b.code || '') ||
    (a.name || '').localeCompare(b.name || '')
  );
}

/**
 * 按相邻列节点的平均位置做两轮重心排序，减少连线交叉。
 */
function orderLevelNodes(
  levelNodes: Map<number, BusinessFlowRelationNode[]>,
  edges: BusinessFlowRelationEdge[],
) {
  const keys = [...levelNodes.keys()].toSorted((a, b) => a - b);
  if (keys.length === 0) return;
  keys.forEach((level) => {
    const nodes = levelNodes.get(level);
    if (nodes) levelNodes.set(level, nodes.toSorted(compareFlowNode));
  });
  const adjacency = new Map<string, string[]>();
  const addAdjacency = (from: string, to: string) => {
    const list = adjacency.get(from) || [];
    if (!list.includes(to)) {
      list.push(to);
      adjacency.set(from, list);
    }
  };
  edges.forEach((edge) => {
    addAdjacency(edge.source, edge.target);
    addAdjacency(edge.target, edge.source);
  });
  const buildPositions = () => {
    const positions = new Map<string, { level: number; index: number }>();
    keys.forEach((level) => {
      levelNodes.get(level)?.forEach((node, index) => {
        positions.set(node.id, { level, index });
      });
    });
    return positions;
  };
  const sortLevel = (
    level: number,
    acceptNeighbor: (neighborLevel: number) => boolean,
    positions: Map<string, { level: number; index: number }>,
  ) => {
    const nodes = levelNodes.get(level);
    if (!nodes) return;
    const currentIndex = new Map(nodes.map((node, index) => [node.id, index]));
    const score = (node: BusinessFlowRelationNode) => {
      const neighbors = (adjacency.get(node.id) || []).filter((id) => {
        const neighbor = positions.get(id);
        return !!neighbor && acceptNeighbor(neighbor.level);
      });
      if (neighbors.length === 0) return currentIndex.get(node.id) ?? 0;
      return (
        neighbors.reduce(
          (sum, id) => sum + (positions.get(id)?.index ?? 0),
          0,
        ) / neighbors.length
      );
    };
    nodes.sort(
      (a, b) =>
        score(a) - score(b) ||
        (currentIndex.get(a.id) ?? 0) - (currentIndex.get(b.id) ?? 0) ||
        compareFlowNode(a, b),
    );
  };
  for (let pass = 0; pass < 2; pass += 1) {
    let positions = buildPositions();
    keys.forEach((level, index) => {
      if (index === 0) return;
      sortLevel(level, (neighborLevel) => neighborLevel < level, positions);
      positions = buildPositions();
    });
    positions = buildPositions();
    [...keys].toReversed().forEach((level, index) => {
      if (index === 0) return;
      sortLevel(level, (neighborLevel) => neighborLevel > level, positions);
      positions = buildPositions();
    });
  }
}

function roundedOrthogonalPath(points: Array<[number, number]>, radius = 6) {
  const filtered = points.filter(
    (point, index) =>
      index === 0 ||
      point[0] !== points[index - 1][0] ||
      point[1] !== points[index - 1][1],
  );
  if (filtered.length < 2) return '';
  let path = `M ${filtered[0][0]} ${filtered[0][1]}`;
  for (let index = 1; index < filtered.length - 1; index += 1) {
    const previous = filtered[index - 1];
    const current = filtered[index];
    const next = filtered[index + 1];
    const inX = current[0] - previous[0];
    const inY = current[1] - previous[1];
    const outX = next[0] - current[0];
    const outY = next[1] - current[1];
    const inLength = Math.hypot(inX, inY);
    const outLength = Math.hypot(outX, outY);
    if (!inLength || !outLength) {
      path += ` L ${current[0]} ${current[1]}`;
      continue;
    }
    const r = Math.min(radius, inLength / 2, outLength / 2);
    const beforeX = current[0] - (inX / inLength) * r;
    const beforeY = current[1] - (inY / inLength) * r;
    const afterX = current[0] + (outX / outLength) * r;
    const afterY = current[1] + (outY / outLength) * r;
    path += ` L ${beforeX} ${beforeY} Q ${current[0]} ${current[1]} ${afterX} ${afterY}`;
  }
  const last = filtered[filtered.length - 1];
  path += ` L ${last[0]} ${last[1]}`;
  return path;
}

/**
 * 为节点左右两侧按关联边数量分配不同接入点，并按列间隙通道/底部跨列通道生成圆角正交连线。
 */
function finalizeLayout(base: LayoutResult): LayoutResult {
  if (base.nodes.length === 0 || base.edges.length === 0)
    return { ...base, routes: [] };
  const nodeById = new Map(base.nodes.map((item) => [item.node.id, item]));
  const anchors = new Map<
    LayoutEdge,
    { sx: number; sy: number; tx: number; ty: number }
  >();
  base.edges.forEach((item) => {
    anchors.set(item, { sx: 0, sy: 0, tx: 0, ty: 0 });
  });
  const outgoing = new Map<string, LayoutEdge[]>();
  const incoming = new Map<string, LayoutEdge[]>();
  base.edges.forEach((item) => {
    const outList = outgoing.get(item.source.node.id) || [];
    outList.push(item);
    outgoing.set(item.source.node.id, outList);
    const inList = incoming.get(item.target.node.id) || [];
    inList.push(item);
    incoming.set(item.target.node.id, inList);
  });
  const allocateSide = (
    nodeId: string,
    edges: LayoutEdge[],
    side: 'left' | 'right',
  ) => {
    const node = nodeById.get(nodeId);
    if (!node || edges.length === 0) return;
    const sorted = [...edges].toSorted((a, b) => {
      if (side === 'right') {
        return a.target.y - b.target.y || a.target.x - b.target.x;
      }
      return a.source.y - b.source.y || a.source.x - b.source.x;
    });
    const inset = 10;
    const available = CARD_H - inset * 2;
    sorted.forEach((item, index) => {
      const anchor = anchors.get(item);
      if (!anchor) return;
      const y =
        sorted.length === 1
          ? node.y + CARD_H / 2
          : node.y + inset + ((index + 1) * available) / (sorted.length + 1);
      if (side === 'right') {
        anchor.sx = node.x + CARD_W;
        anchor.sy = y;
      } else {
        anchor.tx = node.x;
        anchor.ty = y;
      }
    });
  };
  outgoing.forEach((edges, nodeId) => allocateSide(nodeId, edges, 'right'));
  incoming.forEach((edges, nodeId) => allocateSide(nodeId, edges, 'left'));

  const pathByEdge = new Map<LayoutEdge, string>();
  const adjacentGroups = new Map<string, LayoutEdge[]>();
  const longEdges: LayoutEdge[] = [];
  base.edges.forEach((item) => {
    const { source, target } = item;
    const sameGroup = (source.group || '') === (target.group || '');
    const gap = target.x - (source.x + CARD_W);
    if (sameGroup && target.col === source.col + 1 && gap > 0) {
      const key = `${Math.round(source.x + CARD_W)}-${Math.round(target.x)}`;
      const list = adjacentGroups.get(key) || [];
      list.push(item);
      adjacentGroups.set(key, list);
    } else {
      longEdges.push(item);
    }
  });

  adjacentGroups.forEach((edges) => {
    const first = edges[0];
    const gapStart = first.source.x + CARD_W;
    const gapWidth = first.target.x - gapStart;
    const sorted = [...edges].toSorted(
      (a, b) =>
        a.source.y - b.source.y ||
        a.target.y - b.target.y ||
        a.target.x - b.target.x,
    );
    const lanePad = Math.min(14, Math.max(8, gapWidth * 0.18));
    const available = Math.max(4, gapWidth - lanePad * 2);
    sorted.forEach((item, index) => {
      const anchor = anchors.get(item);
      if (!anchor) return;
      const laneX =
        sorted.length === 1
          ? gapStart + gapWidth / 2
          : gapStart +
            lanePad +
            ((index + 1) * available) / (sorted.length + 1);
      const points: Array<[number, number]> =
        Math.abs(anchor.sy - anchor.ty) < 0.5
          ? [
              [anchor.sx, anchor.sy],
              [anchor.tx, anchor.ty],
            ]
          : [
              [anchor.sx, anchor.sy],
              [laneX, anchor.sy],
              [laneX, anchor.ty],
              [anchor.tx, anchor.ty],
            ];
      pathByEdge.set(item, roundedOrthogonalPath(points));
    });
  });

  let height = base.height;
  if (longEdges.length > 0) {
    const maxBottom = Math.max(
      ...base.nodes.map((item) => item.y + CARD_H),
      ...base.collapsed.map((card) => card.y + CARD_H),
    );
    const laneBaseY = maxBottom + 26;
    const laneStep = 12;
    const sortedLong = [...longEdges].toSorted(
      (a, b) =>
        a.source.y + a.target.y - (b.source.y + b.target.y) ||
        Math.abs(a.target.x - a.source.x) - Math.abs(b.target.x - b.source.x),
    );
    sortedLong.forEach((item, index) => {
      const anchor = anchors.get(item);
      if (!anchor) return;
      const laneY = laneBaseY + index * laneStep;
      const stubOffset = 5 + (index % 2) * 4;
      const rightStubX = item.source.x + CARD_W + stubOffset;
      const leftStubX = item.target.x - stubOffset;
      const points: Array<[number, number]> = [
        [anchor.sx, anchor.sy],
        [rightStubX, anchor.sy],
        [rightStubX, laneY],
        [leftStubX, laneY],
        [leftStubX, anchor.ty],
        [anchor.tx, anchor.ty],
      ];
      pathByEdge.set(item, roundedOrthogonalPath(points));
    });
    height = Math.max(
      height,
      laneBaseY + (sortedLong.length - 1) * laneStep + 24,
    );
  }

  const routes: RoutedEdge[] = base.edges.map((item, index) => ({
    key: `${item.edge.source}-${item.edge.target}-${index}`,
    edge: item.edge,
    source: item.source,
    target: item.target,
    path: pathByEdge.get(item) || '',
  }));
  return { ...base, routes, height };
}

function headerLabel(level: number) {
  if (level === 0) return '当前流程';
  if (level < 0) {
    return level === -1 ? '直接上游' : `上游 ${Math.abs(level)} 级`;
  }
  return level === 1 ? '直接下游' : `下游 ${level} 级`;
}

function headerTone(level: number): LayoutTone {
  if (level < 0) return 'up';
  if (level > 0) return 'down';
  return 'current';
}

function buildSingleLayout(): LayoutResult {
  const id = selectedFlowId.value;
  if (!id || !nodeMap.value.has(id)) return emptyLayout();
  const allowedIds = new Set<string>([id]);
  if (includeAll.value) {
    upstreamList.value.forEach((item) => allowedIds.add(item.id));
    downstreamList.value.forEach((item) => allowedIds.add(item.id));
  } else {
    directUpList.value.forEach((item) => allowedIds.add(item.id));
    directDownList.value.forEach((item) => allowedIds.add(item.id));
  }

  const levels = new Map<string, number>();
  levels.set(id, 0);
  if (includeAll.value) {
    const upQueue = [id];
    const upVisited = new Set<string>([id]);
    while (upQueue.length > 0) {
      const current = upQueue.shift() as string;
      const currentLevel = levels.get(current) ?? 0;
      graph.value.edges.forEach((edge) => {
        if (edge.target !== current || !allowedIds.has(edge.source)) return;
        if (!upVisited.has(edge.source)) {
          upVisited.add(edge.source);
          levels.set(edge.source, currentLevel - 1);
          upQueue.push(edge.source);
        }
      });
    }
    const downQueue = [id];
    const downVisited = new Set<string>([id]);
    while (downQueue.length > 0) {
      const current = downQueue.shift() as string;
      const currentLevel = levels.get(current) ?? 0;
      graph.value.edges.forEach((edge) => {
        if (edge.source !== current || !allowedIds.has(edge.target)) return;
        if (!downVisited.has(edge.target)) {
          downVisited.add(edge.target);
          levels.set(edge.target, currentLevel + 1);
          downQueue.push(edge.target);
        }
      });
    }
  } else {
    directUpList.value.forEach((item) => levels.set(item.id, -1));
    directDownList.value.forEach((item) => levels.set(item.id, 1));
  }

  const grouped = new Map<number, BusinessFlowRelationNode[]>();
  levels.forEach((level, nodeId) => {
    if (!allowedIds.has(nodeId)) return;
    const node = nodeMap.value.get(nodeId);
    if (!node) return;
    if (!grouped.has(level)) grouped.set(level, []);
    grouped.get(level)?.push(node);
  });
  const sortedLevels = [...grouped.keys()].toSorted((a, b) => a - b);
  if (sortedLevels.length === 0) return emptyLayout();
  orderLevelNodes(
    grouped,
    graph.value.edges.filter(
      (edge) => allowedIds.has(edge.source) && allowedIds.has(edge.target),
    ),
  );

  const columnData = sortedLevels.map((level, colIndex) => {
    const nodesInLevel = [...(grouped.get(level) ?? [])];
    const key = `single-${level}`;
    const expanded = expandedColumns.value.has(key);
    const visible =
      nodesInLevel.length > COLLAPSE_LIMIT && !expanded
        ? nodesInLevel.slice(0, COLLAPSE_LIMIT)
        : nodesInLevel;
    const hiddenCount = nodesInLevel.length - visible.length;
    return {
      level,
      colIndex,
      nodesInLevel,
      visible,
      hiddenCount,
      key,
      totalRows: visible.length + (hiddenCount ? 1 : 0),
    };
  });

  const maxRows = Math.max(...columnData.map((item) => item.totalRows), 1);
  const nodes: LayoutNode[] = [];
  const collapsed: CollapsedCard[] = [];
  const headers: ColumnHeader[] = [];
  const positions = new Map<string, LayoutNode>();

  columnData.forEach((column) => {
    const x = PADDING_LEFT + column.colIndex * (CARD_W + COL_GAP);
    const startY =
      PADDING_TOP + ((maxRows - column.totalRows) * (CARD_H + ROW_GAP)) / 2;
    headers.push({
      key: column.key,
      x,
      y: 14,
      width: CARD_W,
      label: headerLabel(column.level),
      tone: headerTone(column.level),
    });
    column.visible.forEach((node, rowIndex) => {
      const positioned: LayoutNode = {
        node,
        x,
        y: startY + rowIndex * (CARD_H + ROW_GAP),
        col: column.colIndex,
        level: column.level,
        group: 'single',
      };
      nodes.push(positioned);
      positions.set(node.id, positioned);
    });
    if (column.hiddenCount) {
      collapsed.push({
        key: column.key,
        x,
        y: startY + column.visible.length * (CARD_H + ROW_GAP),
        count: column.hiddenCount,
        col: column.colIndex,
      });
    }
  });

  const edges: LayoutEdge[] = [];
  graph.value.edges.forEach((edge) => {
    const source = positions.get(edge.source);
    const target = positions.get(edge.target);
    if (source && target) edges.push({ edge, source, target });
  });
  const width =
    PADDING_LEFT +
    columnData.length * (CARD_W + COL_GAP) -
    COL_GAP +
    PADDING_RIGHT;
  const height =
    PADDING_TOP + maxRows * (CARD_H + ROW_GAP) - ROW_GAP + PADDING_BOTTOM;
  return {
    nodes,
    edges,
    routes: [],
    collapsed,
    headers,
    groups: [],
    width,
    height,
  };
}

function buildGlobalLayout(): LayoutResult {
  const visibleNodes = globalFilteredNodes.value;
  if (visibleNodes.length === 0) return emptyLayout();

  const visibleIds = new Set(visibleNodes.map((node) => node.id));
  const visibleEdges = graph.value.edges.filter(
    (edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target),
  );
  const groupedBySystem = new Map<string, BusinessFlowRelationNode[]>();
  visibleNodes.forEach((node) => {
    const systemName = node.systemName || '未归属体系';
    if (!groupedBySystem.has(systemName)) groupedBySystem.set(systemName, []);
    groupedBySystem.get(systemName)?.push(node);
  });

  const nodes: LayoutNode[] = [];
  const collapsed: CollapsedCard[] = [];
  const groups: GroupHeader[] = [];
  const positions = new Map<string, LayoutNode>();
  let cursorY = 12;
  let maxRight = PADDING_LEFT;

  groupedBySystem.forEach((groupNodes, systemName) => {
    const groupIds = new Set(groupNodes.map((node) => node.id));
    const localEdges = visibleEdges.filter(
      (edge) => groupIds.has(edge.source) && groupIds.has(edge.target),
    );
    const inDegree = new Map<string, number>();
    groupNodes.forEach((node) => inDegree.set(node.id, 0));
    localEdges.forEach((edge) => {
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    });
    const roots = groupNodes
      .filter((node) => (inDegree.get(node.id) || 0) === 0)
      .map((node) => node.id);
    const startIds = roots.length > 0 ? roots : [groupNodes[0].id];
    const levels = new Map<string, number>();
    const queue: string[] = [];
    startIds.forEach((nodeId) => {
      levels.set(nodeId, 0);
      queue.push(nodeId);
    });
    let guard = 0;
    while (queue.length > 0 && guard < 10_000) {
      guard += 1;
      const current = queue.shift() as string;
      const currentLevel = levels.get(current) || 0;
      localEdges
        .filter((edge) => edge.source === current)
        .forEach((edge) => {
          const nextLevel = currentLevel + 1;
          const existing = levels.get(edge.target);
          if (existing === undefined || existing < nextLevel) {
            levels.set(edge.target, nextLevel);
            queue.push(edge.target);
          }
        });
    }
    groupNodes.forEach((node) => {
      if (!levels.has(node.id)) levels.set(node.id, 0);
    });

    const levelGroups = new Map<number, BusinessFlowRelationNode[]>();
    groupNodes.forEach((node) => {
      const level = levels.get(node.id) || 0;
      if (!levelGroups.has(level)) levelGroups.set(level, []);
      levelGroups.get(level)?.push(node);
    });
    const sortedLevels = [...levelGroups.keys()].toSorted((a, b) => a - b);
    orderLevelNodes(levelGroups, localEdges);
    const columnData = sortedLevels.map((level, colIndex) => {
      const levelNodes = [...(levelGroups.get(level) ?? [])];
      const key = `global-${systemName}-${level}`;
      const expanded = expandedColumns.value.has(key);
      const visible =
        levelNodes.length > COLLAPSE_LIMIT && !expanded
          ? levelNodes.slice(0, COLLAPSE_LIMIT)
          : levelNodes;
      const hiddenCount = levelNodes.length - visible.length;
      return {
        level,
        colIndex,
        visible,
        hiddenCount,
        key,
        totalRows: visible.length + (hiddenCount ? 1 : 0),
      };
    });
    const maxRows = Math.max(...columnData.map((item) => item.totalRows), 1);
    const groupWidth = columnData.length * (CARD_W + COL_GAP) - COL_GAP + 24;
    const headerX = PADDING_LEFT - 12;
    groups.push({
      key: `group-${systemName}`,
      x: headerX,
      y: cursorY,
      width: groupWidth,
      label: systemName,
      count: groupNodes.length,
    });
    const startY = cursorY + 38;
    columnData.forEach((column) => {
      const x = PADDING_LEFT + column.colIndex * (CARD_W + COL_GAP);
      column.visible.forEach((node, rowIndex) => {
        const positioned: LayoutNode = {
          node,
          x,
          y: startY + rowIndex * (CARD_H + ROW_GAP),
          col: column.colIndex,
          level: column.level,
          group: systemName,
        };
        nodes.push(positioned);
        positions.set(node.id, positioned);
      });
      if (column.hiddenCount) {
        collapsed.push({
          key: column.key,
          x,
          y: startY + column.visible.length * (CARD_H + ROW_GAP),
          count: column.hiddenCount,
          col: column.colIndex,
        });
      }
    });
    const groupHeight = 38 + maxRows * (CARD_H + ROW_GAP) - ROW_GAP + 14;
    maxRight = Math.max(maxRight, headerX + groupWidth);
    cursorY += groupHeight + 22;
  });

  const edges: LayoutEdge[] = [];
  visibleEdges.forEach((edge) => {
    const source = positions.get(edge.source);
    const target = positions.get(edge.target);
    if (source && target) edges.push({ edge, source, target });
  });
  return {
    nodes,
    edges,
    routes: [],
    collapsed,
    headers: [],
    groups,
    width: maxRight + PADDING_RIGHT,
    height: cursorY + PADDING_BOTTOM,
  };
}

const layout = computed<LayoutResult>(() => {
  const base =
    viewMode.value === 'single' ? buildSingleLayout() : buildGlobalLayout();
  return finalizeLayout(base);
});

const showEmptyState = computed(() => {
  if (viewMode.value === 'single') {
    return !selectedFlowId.value || !hasRelationForSelected.value;
  }
  return layout.value.nodes.length === 0;
});

const emptyTitle = computed(() => {
  if (viewMode.value === 'single') {
    if (!selectedFlowId.value) return '请选择业务流程';
    return '当前流程尚未配置上下游关系';
  }
  return graph.value.edges.length === 0
    ? '暂无业务流程关系数据'
    : '当前筛选条件下暂无流程关系';
});

const emptyDesc = computed(() => {
  if (viewMode.value === 'single') {
    if (!selectedFlowId.value) {
      return '请先在顶部选择一个业务流程，查看它的上游来源与下游影响范围。';
    }
    return '请在业务建模中为该业务流程选择“上游业务流程 / 下游业务流程”，配置后会在此处生成端到端链路。';
  }
  if (graph.value.edges.length === 0) {
    return '当前所有业务流程均未配置上下游关系，可前往业务建模补充后再查看全局流程关系。';
  }
  return '当前所属体系或关键词筛选没有匹配到有上下游关系的流程，请调整筛选条件后重试。';
});

const contentStyle = computed(() => ({
  width: `${layout.value.width}px`,
  height: `${layout.value.height}px`,
  transform: `translate(${tx.value}px, ${ty.value}px) scale(${scale.value})`,
}));

const renderedEdges = computed(() => {
  const toneColor: Record<string, string> = {
    current: '#0096f5',
    up: '#4a9eff',
    down: '#fa8c16',
    default: '#c2c8d2',
  };
  const activeHoverKey = hoveredEdgeKey.value;
  return layout.value.routes.map((route) => {
    const item = route;
    let tone = 'default';
    if (
      selectedFlowId.value &&
      (item.edge.source === selectedFlowId.value ||
        item.edge.target === selectedFlowId.value)
    ) {
      tone = 'current';
    } else if (
      highlightUpIds.value.has(item.edge.source) &&
      highlightUpIds.value.has(item.edge.target)
    ) {
      tone = 'up';
    } else if (
      highlightDownIds.value.has(item.edge.source) &&
      highlightDownIds.value.has(item.edge.target)
    ) {
      tone = 'down';
    }
    const isHovered = activeHoverKey === route.key;
    let opacity = 1;
    if (activeHoverKey) {
      opacity = isHovered ? 1 : 0.15;
    } else if (tone === 'default' && selectedFlowId.value) {
      opacity = 0.34;
    }
    const baseWidth = tone === 'default' ? 1.4 : 2.2;
    return {
      key: route.key,
      path: route.path,
      sourceId: route.edge.source,
      targetId: route.edge.target,
      tone,
      color: toneColor[tone],
      width: isHovered ? 2.8 : baseWidth,
      opacity,
      isHovered,
    };
  });
});

const hoveredEdge = computed(() =>
  renderedEdges.value.find((edge) => edge.key === hoveredEdgeKey.value),
);

const hoveredEndpointIds = computed(() => {
  const ids = new Set<string>();
  if (hoveredEdge.value) {
    ids.add(hoveredEdge.value.sourceId);
    ids.add(hoveredEdge.value.targetId);
  }
  return ids;
});

function flowLabel(id: string) {
  const node = nodeMap.value.get(id);
  return node ? node.name || node.code || id : id;
}

const hoveredEdgeLabel = computed(() =>
  hoveredEdge.value
    ? `${flowLabel(hoveredEdge.value.sourceId)} → ${flowLabel(hoveredEdge.value.targetId)}`
    : '',
);

const edgeTooltipStyle = computed(() => ({
  left: `${edgeTipX.value}px`,
  top: `${edgeTipY.value}px`,
}));

function updateEdgeTip(event: MouseEvent) {
  const viewport = canvasViewport.value;
  if (!viewport) return;
  const rect = viewport.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  edgeTipX.value = Math.min(x + 14, Math.max(8, viewport.clientWidth - 300));
  edgeTipY.value = Math.max(8, y + 14);
}

function handleEdgeEnter(edge: { key: string }, event: MouseEvent) {
  hoveredEdgeKey.value = edge.key;
  updateEdgeTip(event);
}

function handleEdgeMove(event: MouseEvent) {
  if (hoveredEdgeKey.value) updateEdgeTip(event);
}

function handleEdgeLeave() {
  hoveredEdgeKey.value = '';
}

function nodeClass(item: LayoutNode) {
  // oxlint-disable-next-line better-tailwindcss/no-concatenated-classes
  const classes = [`is-status-${Number(item.node.status ?? 0)}`];
  if (item.node.id === selectedFlowId.value) {
    classes.push('is-current');
  } else if (highlightUpIds.value.has(item.node.id)) {
    classes.push('is-up');
  } else if (highlightDownIds.value.has(item.node.id)) {
    classes.push('is-down');
  }
  if (cycleNodeIds.value.has(item.node.id)) {
    classes.push('is-cycle');
  }
  if (hoveredEdge.value) {
    if (hoveredEndpointIds.value.has(item.node.id)) {
      classes.push('is-hover-endpoint');
    } else {
      classes.push('is-dimmed');
    }
  }
  return classes;
}

function nodeTooltip(node: BusinessFlowRelationNode) {
  return [
    node.name || '-',
    `编号：${node.code || '-'}`,
    `状态：${flowStatusText(node.status)}`,
    `类型：${processTypeLabel(node.processType)} / ${processLevelLabel(node.processLevel)}`,
    `负责人：${node.ownerName || '-'}`,
    `责任部门：${node.deptName || '-'}`,
    `所属架构：${node.systemName || '-'} / ${node.frameworkName || '-'}`,
  ].join('\n');
}

function selectNode(id: string) {
  if (!id) return;
  if (viewMode.value === 'global') {
    const visibleIds = new Set(
      globalFilteredNodes.value.map((node) => node.id),
    );
    if (!visibleIds.has(id)) {
      selectedFlowId.value = id;
      viewMode.value = 'single';
      return;
    }
  }
  selectedFlowId.value = id;
  if (viewMode.value === 'global') {
    nextTick(() => {
      const positioned = layout.value.nodes.find((item) => item.node.id === id);
      if (positioned) centerNode(positioned);
    });
  }
}

function handleNodeClick(node: BusinessFlowRelationNode) {
  selectNode(node.id);
}

function handleNodeDblClick(node: BusinessFlowRelationNode) {
  if (viewMode.value === 'global') {
    selectedFlowId.value = node.id;
    viewMode.value = 'single';
    return;
  }
  const positioned = layout.value.nodes.find(
    (item) => item.node.id === node.id,
  );
  if (positioned) nextTick(() => centerNode(positioned));
}

function expandColumn(key: string) {
  const next = new Set(expandedColumns.value);
  next.add(key);
  expandedColumns.value = next;
}

function openFlow(node?: BusinessFlowRelationNode) {
  router.push({
    name: 'BusinessFlow',
    query: node?.id
      ? { flowId: node.id, frameworkId: node.frameworkId }
      : undefined,
  });
}

function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

function fitView() {
  const viewport = canvasViewport.value;
  const currentLayout = layout.value;
  if (!viewport || currentLayout.nodes.length === 0) return;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (!width || !height) return;
  const nextScale = clampScale(
    Math.min(
      (width - 40) / Math.max(currentLayout.width, 1),
      (height - 40) / Math.max(currentLayout.height, 1),
      1,
    ),
  );
  scale.value = nextScale;
  tx.value = (width - currentLayout.width * nextScale) / 2;
  ty.value = (height - currentLayout.height * nextScale) / 2;
}

function resetView() {
  const viewport = canvasViewport.value;
  const currentLayout = layout.value;
  if (!viewport || currentLayout.nodes.length === 0) return;
  scale.value = 1;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  tx.value = Math.max(12, (width - currentLayout.width) / 2);
  ty.value = Math.max(12, (height - currentLayout.height) / 2);
}

function zoomBy(factor: number) {
  const viewport = canvasViewport.value;
  if (!viewport) return;
  const cx = viewport.clientWidth / 2;
  const cy = viewport.clientHeight / 2;
  const nextScale = clampScale(scale.value * factor);
  const graphX = (cx - tx.value) / scale.value;
  const graphY = (cy - ty.value) / scale.value;
  scale.value = nextScale;
  tx.value = cx - graphX * nextScale;
  ty.value = cy - graphY * nextScale;
}

function centerNode(item: LayoutNode) {
  const viewport = canvasViewport.value;
  if (!viewport) return;
  const nextScale = clampScale(Math.max(scale.value, 1));
  scale.value = nextScale;
  tx.value = viewport.clientWidth / 2 - (item.x + CARD_W / 2) * nextScale;
  ty.value = viewport.clientHeight / 2 - (item.y + CARD_H / 2) * nextScale;
}

function handleWheel(event: WheelEvent) {
  const viewport = canvasViewport.value;
  if (!viewport) return;
  const rect = viewport.getBoundingClientRect();
  const px = event.clientX - rect.left;
  const py = event.clientY - rect.top;
  const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
  const nextScale = clampScale(scale.value * factor);
  const graphX = (px - tx.value) / scale.value;
  const graphY = (py - ty.value) / scale.value;
  scale.value = nextScale;
  tx.value = px - graphX * nextScale;
  ty.value = py - graphY * nextScale;
}

let dragState: null | {
  startX: number;
  startY: number;
  originX: number;
  originY: number;
} = null;

function handleDragMove(event: MouseEvent) {
  if (!dragState) return;
  tx.value = dragState.originX + (event.clientX - dragState.startX);
  ty.value = dragState.originY + (event.clientY - dragState.startY);
}

function handleDragEnd() {
  dragState = null;
  isPanning.value = false;
  window.removeEventListener('mousemove', handleDragMove);
  window.removeEventListener('mouseup', handleDragEnd);
}

function handleCanvasMouseDown(event: MouseEvent) {
  if (event.button !== 0) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('.fr-node, .fr-collapsed-card, .fr-canvas-controls'))
    return;
  dragState = {
    startX: event.clientX,
    startY: event.clientY,
    originX: tx.value,
    originY: ty.value,
  };
  isPanning.value = true;
  window.addEventListener('mousemove', handleDragMove);
  window.addEventListener('mouseup', handleDragEnd);
  event.preventDefault();
}

function handleWindowResize() {
  fitView();
}

function handleFullscreenKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) {
    exitFullscreen();
  }
}

function enterFullscreen() {
  if (isFullscreen.value) return;
  savedView = { scale: scale.value, tx: tx.value, ty: ty.value };
  isFullscreen.value = true;
  fullscreenPanelOpen.value = false;
  document.body.style.overflow = 'hidden';
  nextTick(() => fitView());
}

function exitFullscreen() {
  if (!isFullscreen.value) return;
  isFullscreen.value = false;
  fullscreenPanelOpen.value = false;
  document.body.style.overflow = '';
  const restore = savedView;
  savedView = null;
  nextTick(() => {
    if (restore) {
      scale.value = restore.scale;
      tx.value = restore.tx;
      ty.value = restore.ty;
    } else {
      fitView();
    }
  });
}

function handleFlowPicked(ids: string[]) {
  selectedFlowId.value = Array.isArray(ids) && ids.length > 0 ? ids[0] : '';
}

function clearSelectedFlow() {
  selectedFlowId.value = '';
  flowPickerOpen.value = false;
}

function clearGlobalFilters() {
  systemFilter.value = undefined;
  keyword.value = '';
}

const orphanNodes = computed(() =>
  graph.value.orphanFlowIds
    .map((id) => nodeMap.value.get(id))
    .filter((item): item is BusinessFlowRelationNode => !!item),
);

const orphanGroups = computed(() => {
  const text = orphanKeyword.value.trim().toLowerCase();
  const groups = new Map<string, BusinessFlowRelationNode[]>();
  orphanNodes.value.forEach((item) => {
    const haystack = [item.name, item.code, item.frameworkName, item.systemName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (text && !haystack.includes(text)) return;
    const systemName = item.systemName || '未归属体系';
    if (!groups.has(systemName)) groups.set(systemName, []);
    groups.get(systemName)?.push(item);
  });
  return [...groups.entries()].map(([systemName, flows]) => ({
    systemName,
    flows,
  }));
});

function pickDefaultFlow(nodes: BusinessFlowRelationNode[]) {
  if (nodes.length === 0) return '';
  const connected = nodes.filter((node) => connectedNodeIds.value.has(node.id));
  if (connected.length === 0) return nodes[0].id;
  const upCount = new Map<string, number>();
  const downCount = new Map<string, number>();
  graph.value.edges.forEach((edge) => {
    downCount.set(edge.source, (downCount.get(edge.source) || 0) + 1);
    upCount.set(edge.target, (upCount.get(edge.target) || 0) + 1);
  });
  const withBoth = connected.find(
    (node) =>
      (upCount.get(node.id) || 0) > 0 && (downCount.get(node.id) || 0) > 0,
  );
  if (withBoth) return withBoth.id;
  const sorted = [...connected].toSorted((a, b) => {
    const degreeA = (upCount.get(a.id) || 0) + (downCount.get(a.id) || 0);
    const degreeB = (upCount.get(b.id) || 0) + (downCount.get(b.id) || 0);
    return degreeB - degreeA;
  });
  return sorted[0]?.id || connected[0].id;
}

async function loadGraph() {
  loading.value = true;
  loadError.value = '';
  try {
    const res: any = await getBusinessFlowRelationGraph();
    const data = res?.data ?? res;
    graph.value = {
      nodes: Array.isArray(data?.nodes) ? data.nodes : [],
      edges: Array.isArray(data?.edges) ? data.edges : [],
      cycles: Array.isArray(data?.cycles) ? data.cycles : [],
      orphanFlowIds: Array.isArray(data?.orphanFlowIds)
        ? data.orphanFlowIds
        : [],
    };
    if (
      selectedFlowId.value &&
      !graph.value.nodes.some((item: any) => item.id === selectedFlowId.value)
    ) {
      selectedFlowId.value = '';
    }
    if (!selectedFlowId.value && graph.value.nodes.length > 0) {
      selectedFlowId.value = pickDefaultFlow(graph.value.nodes);
    }
    await nextTick();
    fitView();
  } catch (error) {
    console.error(error);
    loadError.value = '请检查网络或稍后重试，加载成功后会自动展示流程链路。';
    message.error('加载流程链路失败');
  } finally {
    loading.value = false;
  }
}

function collectImpactFlowNames(nodeId: string, direction: 'down' | 'up') {
  const { directIds, indirectIds } = collectRelationImpactIds(
    nodeId,
    direction,
    graph.value.edges || [],
  );
  return {
    direct: directIds.map((id) => flowLabel(id)).join('、'),
    indirect: indirectIds.map((id) => flowLabel(id)).join('、'),
  };
}

function handleExport() {
  const headers = [
    '流程编号',
    '流程名称',
    '所属体系',
    '归属架构',
    '状态',
    '流程类型',
    '流程分级',
    '负责人',
    '责任部门',
    '上游流程',
    '下游流程',
    '直接上游',
    '间接上游',
    '直接下游',
    '间接下游',
  ];
  const escape = (value: any) =>
    `"${String(value ?? '').replaceAll('"', '""')}"`;
  const lines = graph.value.nodes.map((node) => {
    const upstreamNames = graph.value.edges
      .filter((edge) => edge.target === node.id)
      .map((edge) => flowLabel(edge.source))
      .join('、');
    const downstreamNames = graph.value.edges
      .filter((edge) => edge.source === node.id)
      .map((edge) => flowLabel(edge.target))
      .join('、');
    const upImpact = collectImpactFlowNames(node.id, 'up');
    const downImpact = collectImpactFlowNames(node.id, 'down');
    return [
      node.code,
      node.name,
      node.systemName,
      node.frameworkName,
      flowStatusText(node.status),
      processTypeLabel(node.processType),
      processLevelLabel(node.processLevel),
      node.ownerName,
      node.deptName,
      upstreamNames,
      downstreamNames,
      upImpact.direct,
      upImpact.indirect,
      downImpact.direct,
      downImpact.indirect,
    ]
      .map((value: string) => escape(value))
      .join(',');
  });
  const csv = [
    headers.map((value: string) => escape(value)).join(','),
    ...lines,
  ].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `业务流程关系清单-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

watch([selectedFlowId, includeAll, viewMode], () => {
  expandedColumns.value = new Set();
  showIndirectUp.value = false;
  showIndirectDown.value = false;
});
watch(viewMode, (mode) => {
  if (
    mode === 'global' &&
    !systemFilter.value &&
    selectedNode.value?.systemName
  ) {
    systemFilter.value = selectedNode.value.systemName;
  }
});
watch([systemFilter, keyword, viewMode, graph], () => {
  if (viewMode.value !== 'global') return;
  const ids = new Set(globalFilteredNodes.value.map((item) => item.id));
  if (!selectedFlowId.value || !ids.has(selectedFlowId.value)) {
    selectedFlowId.value = globalFilteredNodes.value[0]?.id || '';
  }
});
watch(keyword, () => {
  hoveredEdgeKey.value = '';
  nextTick(() => fitView());
});
watch(orphanDrawerOpen, (open) => {
  if (open) orphanKeyword.value = '';
});
onMounted(() => {
  window.addEventListener('resize', handleWindowResize);
  window.addEventListener('keydown', handleFullscreenKeydown);
  loadGraph();
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', handleWindowResize);
  window.removeEventListener('keydown', handleFullscreenKeydown);
  window.removeEventListener('mousemove', handleDragMove);
  window.removeEventListener('mouseup', handleDragEnd);
  document.body.style.overflow = '';
});
</script>

<template>
  <Page class="flow-relation-page">
    <div
      v-loading="loading"
      class="fr-shell flex flex-col box-border [&.is-fullscreen]:fixed [&.is-fullscreen]:inset-[0] [&.is-fullscreen]:z-[2000] [&.is-fullscreen]:p-[0] [&.is-fullscreen]:bg-card [&.is-fullscreen]:[&.fr-header]:hidden [&.is-fullscreen]:[&.fr-stats]:hidden [&.is-fullscreen]:[&.fr-main]:gap-[0] [&.is-fullscreen]:[&.fr-chart-card]:rounded-[0] [&.is-fullscreen]:[&.fr-chart-wrap]:min-h-[0] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:absolute [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:top-[62px] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:right-[16px] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:bottom-[16px] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:z-[30] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:w-[340px] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:max-h-[none] [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:border [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:border-border [&.is-fullscreen]:[&.fr-impact-card]:[&.is-overlay]:shadow-[0_8px_28px_rgba(0,0,0,0.18)] h-full [&.is-fullscreen]:inset-0 [&.is-fullscreen]:p-0 [&.is-fullscreen]:bg-card [&.is-fullscreen_.fr-header]:hidden [&.is-fullscreen_.fr-stats]:hidden [&.is-fullscreen_.fr-main]:gap-0 [&.is-fullscreen_.fr-chart-card]:rounded-none [&.is-fullscreen_.fr-chart-wrap]:min-h-0 [&.is-fullscreen_.fr-impact-card.is-overlay]:absolute [&.is-fullscreen_.fr-impact-card.is-overlay]:top-[62px] [&.is-fullscreen_.fr-impact-card.is-overlay]:right-[16px] [&.is-fullscreen_.fr-impact-card.is-overlay]:bottom-[16px] [&.is-fullscreen_.fr-impact-card.is-overlay]:z-[30] [&.is-fullscreen_.fr-impact-card.is-overlay]:w-[340px] [&.is-fullscreen_.fr-impact-card.is-overlay]:max-h-none [&.is-fullscreen_.fr-impact-card.is-overlay]:border [&.is-fullscreen_.fr-impact-card.is-overlay]:border-border [&.is-fullscreen_.fr-impact-card.is-overlay]:shadow-[0_8px_28px_rgba(0,0,0,0.18)] p-[16px] bg-muted/40"
      :class="{ 'is-fullscreen': isFullscreen }"
    >
      <div
        class="fr-header flex items-center justify-between bg-card gap-[16px] px-[16px] py-[14px] rounded-[8px]"
      >
        <div>
          <div class="fr-title font-semibold text-foreground text-[16px]">
            流程链路
          </div>
          <div class="fr-subtitle mt-[3px] text-muted-foreground text-[12px]">
            以业务流程为中心查看端到端上下游链路，支持影响范围分析与循环依赖检查
          </div>
        </div>
        <Space :size="8">
          <Button :loading="loading" @click="loadGraph">
            <template #icon><ReloadOutlined /></template>
            刷新
          </Button>
          <Button @click="handleExport">
            <template #icon><DownloadOutlined /></template>
            导出关系清单
          </Button>
          <Button @click="enterFullscreen">
            <template #icon><ExpandOutlined /></template>
            全屏查看
          </Button>
        </Space>
      </div>

      <div
        class="fr-stats grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[10px] m-[12px_0] max-[1100px]:grid-cols-[repeat(2,minmax(0,1fr))]"
      >
        <div
          class="fr-stat flex flex-col bg-card [&.is-clickable]:cursor-pointer [&.is-clickable]:transition-shadow [&.is-clickable]:duration-150 [&.is-clickable:hover]:shadow-[0_2px_8px_rgba(0,150,245,0.12)] px-[14px] py-[10px] rounded-[8px]"
        >
          <span
            class="fr-stat-value font-semibold text-foreground text-[20px] leading-[26px]"
            >{{ graph.nodes.length }}</span>
          <span class="fr-stat-label mt-[2px] text-muted-foreground text-[12px]">业务流程</span>
        </div>
        <div
          class="fr-stat flex flex-col bg-card [&.is-clickable]:cursor-pointer [&.is-clickable]:transition-shadow [&.is-clickable]:duration-150 [&.is-clickable:hover]:shadow-[0_2px_8px_rgba(0,150,245,0.12)] px-[14px] py-[10px] rounded-[8px]"
        >
          <span
            class="fr-stat-value font-semibold text-foreground text-[20px] leading-[26px]"
            >{{ graph.edges.length }}</span>
          <span class="fr-stat-label mt-[2px] text-muted-foreground text-[12px]">流程关系</span>
        </div>
        <div
          class="fr-stat flex flex-col bg-card [&.is-clickable]:cursor-pointer [&.is-clickable]:transition-shadow [&.is-clickable]:duration-150 [&.is-clickable:hover]:shadow-[0_2px_8px_rgba(0,150,245,0.12)] px-[14px] py-[10px] rounded-[8px]"
        >
          <span
            class="fr-stat-value font-semibold text-foreground text-[20px] leading-[26px]"
            >{{ coveragePercent }}%</span>
          <span
            class="fr-stat-label mt-[2px] text-muted-foreground text-[12px]"
          >
            关系覆盖率（{{ connectedCount }}/{{ graph.nodes.length }}）
          </span>
        </div>
        <div
          class="fr-stat is-clickable flex flex-col bg-card [&.is-clickable]:cursor-pointer [&.is-clickable]:transition-shadow [&.is-clickable]:duration-150 [&.is-clickable:hover]:shadow-[0_2px_8px_rgba(0,150,245,0.12)] px-[14px] py-[10px] rounded-[8px]"
          @click="orphanDrawerOpen = true"
        >
          <span
            class="fr-stat-value font-semibold text-foreground text-[20px] leading-[26px]"
            >{{ graph.orphanFlowIds.length }}</span>
          <span class="fr-stat-label mt-[2px] text-muted-foreground text-[12px]">孤立流程（点击查看）</span>
        </div>
      </div>

      <div
        class="fr-main relative flex flex-1 min-h-0 gap-[12px] max-[1100px]:flex-col max-[1100px]:overflow-y-auto"
      >
        <div
          class="fr-chart-card flex-1 min-w-0 flex flex-col bg-card overflow-hidden rounded-[8px] max-[1100px]:flex-[1_0_420px] max-[1100px]:min-h-[420px]"
        >
          <div
            class="fr-toolbar flex flex-wrap items-center border-b gap-[10px] px-[14px] py-[10px] border-border"
          >
            <div
              v-if="isFullscreen"
              class="fr-fs-title font-semibold whitespace-nowrap mr-[4px] text-foreground text-[15px]"
            >
              流程链路
            </div>
            <div
              class="fr-view-switch inline-flex p-[2px] rounded-[6px] bg-muted/40"
            >
              <button
                type="button"
                class="fr-view-btn border-none bg-transparent cursor-pointer whitespace-nowrap [&.is-active]:bg-card [&.is-active]:text-primary [&.is-active]:font-medium [&.is-active]:shadow-[0_1px_3px_rgba(0,0,0,0.06)] px-[12px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px]"
                :class="{ 'is-active': viewMode === 'single' }"
                @click="viewMode = 'single'"
              >
                单流程链路
              </button>
              <button
                type="button"
                class="fr-view-btn border-none bg-transparent cursor-pointer whitespace-nowrap [&.is-active]:bg-card [&.is-active]:text-primary [&.is-active]:font-medium [&.is-active]:shadow-[0_1px_3px_rgba(0,0,0,0.06)] px-[12px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px]"
                :class="{ 'is-active': viewMode === 'global' }"
                @click="viewMode = 'global'"
              >
                全局关系
              </button>
            </div>
            <template v-if="viewMode === 'single'">
              <button
                type="button"
                class="fr-flow-picker inline-flex items-center box-border border bg-card text-left cursor-pointer duration-150 hover:border-primary hover:shadow-[0_0_0_2px_rgba(0,150,245,0.08)] gap-[8px] w-[320px] min-h-[36px] px-[8px] py-[3px] border-border rounded-[6px] font-[inherit] transition-[border-color,box-shadow]"
                :title="selectedFlowPath"
                @click="flowPickerOpen = true"
              >
                <span
                  class="fr-flow-picker-main flex flex-1 min-w-0 flex-col gap-[1px]"
                >
                  <span
                    class="fr-flow-picker-top flex items-center min-w-0 gap-[5px] leading-[18px]"
                  >
                    <template v-if="selectedNode">
                      <span
                        class="fr-flow-picker-code shrink-0 px-[4px] rounded-[3px] bg-muted/40 text-foreground/80 text-[10px] leading-[16px]"
                      >
                        {{ selectedNode.code || '未编号' }}
                      </span>
                      <span
                        class="fr-flow-picker-name min-w-0 overflow-hidden font-medium text-ellipsis whitespace-nowrap text-foreground text-[12px]"
                        >{{ selectedNode.name }}</span>
                    </template>
                    <span
                      v-else
                      class="fr-flow-picker-placeholder text-muted-foreground text-[12px]"
                      >请选择业务流程</span>
                  </span>
                  <span
                    class="fr-flow-picker-path overflow-hidden text-ellipsis whitespace-nowrap text-muted-foreground text-[10px] leading-[14px]"
                  >
                    <template v-if="selectedNode">
                      {{ selectedNode.systemName || '未归属体系' }} /
                      {{ selectedNode.frameworkName || '未归属架构' }}
                    </template>
                    <template v-else>按 体系 → 架构 → 业务流程 选择</template>
                  </span>
                </span>
                <span
                  class="fr-flow-picker-actions inline-flex shrink-0 items-center gap-[4px]"
                >
                  <span
                    v-if="selectedNode"
                    class="fr-flow-picker-clear inline-flex items-center justify-center rounded-full hover:bg-destructive/10 hover:text-destructive w-[18px] h-[18px] text-muted-foreground text-[11px]"
                    title="清空选择"
                    @click.stop="clearSelectedFlow"
                  >
                    <CloseOutlined />
                  </span>
                  <span
                    class="fr-flow-picker-action inline-flex items-center whitespace-nowrap gap-[2px] text-primary text-[11px]"
                  >
                    <DownOutlined />
                    选择
                  </span>
                </span>
              </button>
              <div
                class="fr-level-switch inline-flex p-[2px] rounded-[6px] bg-muted/40"
              >
                <button
                  type="button"
                  class="fr-level-btn border-none bg-transparent cursor-pointer whitespace-nowrap [&.is-active]:bg-card [&.is-active]:text-primary [&.is-active]:font-medium [&.is-active]:shadow-[0_1px_3px_rgba(0,0,0,0.06)] px-[12px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px]"
                  :class="{ 'is-active': !includeAll }"
                  @click="includeAll = false"
                >
                  直接上下游
                </button>
                <button
                  type="button"
                  class="fr-level-btn border-none bg-transparent cursor-pointer whitespace-nowrap [&.is-active]:bg-card [&.is-active]:text-primary [&.is-active]:font-medium [&.is-active]:shadow-[0_1px_3px_rgba(0,0,0,0.06)] px-[12px] py-[4px] rounded-[5px] text-foreground/80 font-[inherit] text-[12px]"
                  :class="{ 'is-active': includeAll }"
                  @click="includeAll = true"
                >
                  展开全部层级
                </button>
              </div>
            </template>
            <template v-else>
              <Select
                v-model:value="systemFilter"
                allow-clear
                placeholder="所属体系"
                :options="systemOptions"
                style="width: 180px"
              />
              <Input
                v-model:value="keyword"
                allow-clear
                placeholder="搜索流程名称 / 编号 / 负责人"
                style="width: 210px"
              />
            </template>
            <div class="fr-toolbar-right flex items-center ml-auto gap-[8px]">
              <template v-if="isFullscreen">
                <Button
                  size="small"
                  @click="fullscreenPanelOpen = !fullscreenPanelOpen"
                >
                  {{ fullscreenPanelOpen ? '收起影响分析' : '影响分析' }}
                </Button>
                <Button size="small" type="primary" @click="exitFullscreen">
                  <template #icon><CompressOutlined /></template>
                  退出全屏
                </Button>
              </template>
              <span
                v-else
                class="fr-toolbar-tip text-muted-foreground text-[11px]"
                >连线方向：上游 → 下游</span>
            </div>
          </div>

          <div
            v-if="viewMode === 'global' && systemFilter"
            class="fr-scope-hint border-b px-[14px] py-[6px] border-border bg-warning/10 text-warning text-[11px]"
          >
            当前仅展示「{{
              systemFilter
            }}」体系内部关系，点击节点可查看跨体系完整链路
          </div>

          <div
            class="fr-legend flex flex-wrap items-center border-b gap-[12px] px-[14px] py-[7px] border-border bg-card text-muted-foreground text-[11px]"
          >
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-current border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>当前流程</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-up border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>上游流程</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-down border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>下游流程</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-line is-up [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-default]:bg-muted-foreground/30 w-[18px] h-[2px] rounded-[1px] bg-muted-foreground/30"
              ></i>上游关系</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-line is-down [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-default]:bg-muted-foreground/30 w-[18px] h-[2px] rounded-[1px] bg-muted-foreground/30"
              ></i>下游关系</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-line is-default [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-default]:bg-muted-foreground/30 w-[18px] h-[2px] rounded-[1px] bg-muted-foreground/30"
              ></i>普通关系</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-published border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>已发布</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-draft border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>草稿</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-review border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>审批中</span>
            <span class="fr-legend-item inline-flex items-center gap-[4px]"><i
                class="fr-dot is-rejected border [&.is-current]:bg-primary [&.is-current]:border-primary [&.is-up]:bg-primary/10 [&.is-up]:border-primary/60 [&.is-down]:bg-warning/10 [&.is-down]:border-warning/60 [&.is-published]:bg-success/10 [&.is-published]:border-success [&.is-draft]:bg-card [&.is-draft]:border-border [&.is-review]:bg-primary/10 [&.is-review]:border-primary [&.is-rejected]:bg-destructive/10 [&.is-rejected]:border-destructive w-[10px] h-[10px] rounded-[3px] border-border bg-card"
              ></i>已驳回</span>
          </div>

          <div
            class="fr-chart-wrap flex-1 min-h-0 relative overflow-hidden bg-card"
          >
            <div
              ref="canvasViewport"
              class="fr-canvas-viewport absolute inset-0 overflow-hidden cursor-grab select-none [&.is-panning]:cursor-grabbing bg-[radial-gradient(#eef0f4_1px,transparent_1px)] bg-[length:18px_18px]"
              :class="{ 'is-panning': isPanning }"
              @wheel.prevent="handleWheel"
              @mousedown="handleCanvasMouseDown"
            >
              <div
                class="fr-canvas-content absolute top-0 left-0 origin-[0_0]"
                :style="contentStyle"
              >
                <svg
                  class="fr-canvas-svg absolute top-0 left-0 overflow-visible pointer-events-none"
                  :width="layout.width"
                  :height="layout.height"
                  :viewBox="`0 0 ${Math.max(layout.width, 1)} ${Math.max(layout.height, 1)}`"
                >
                  <defs>
                    <marker
                      id="fr-arrow-current"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#0096f5" />
                    </marker>
                    <marker
                      id="fr-arrow-up"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#4a9eff" />
                    </marker>
                    <marker
                      id="fr-arrow-down"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#fa8c16" />
                    </marker>
                    <marker
                      id="fr-arrow-default"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#b5bcc8" />
                    </marker>
                  </defs>
                  <path
                    v-for="edge in renderedEdges"
                    :key="`line-${edge.key}`"
                    class="fr-edge-line pointer-events-none [stroke-linecap:round] [stroke-linejoin:round] duration-100 transition-[stroke-width,stroke-opacity]"
                    :d="edge.path"
                    fill="none"
                    :stroke="edge.color"
                    :stroke-width="edge.width"
                    :stroke-opacity="edge.opacity"
                    :marker-end="`url(#fr-arrow-${edge.tone})`"
                  />
                  <path
                    v-for="edge in renderedEdges"
                    :key="`hit-${edge.key}`"
                    class="fr-edge-hit stroke-transparent [stroke-width:14px] pointer-events-stroke cursor-pointer"
                    :d="edge.path"
                    fill="none"
                    @mouseenter="handleEdgeEnter(edge, $event)"
                    @mousemove="handleEdgeMove($event)"
                    @mouseleave="handleEdgeLeave"
                  />
                </svg>

                <div
                  v-for="header in layout.headers"
                  :key="header.key"
                  class="fr-col-header absolute border-b border-dashed text-center whitespace-nowrap [&.is-current]:text-primary [&.is-current]:font-semibold [&.is-up]:text-primary [&.is-down]:text-warning h-[22px] leading-[22px] border-border text-muted-foreground text-[11px]"
                  :class="`is-${header.tone}`"
                  :style="{
                    left: `${header.x}px`,
                    top: `${header.y}px`,
                    width: `${header.width}px`,
                  }"
                >
                  {{ header.label }}
                </div>

                <div
                  v-for="group in layout.groups"
                  :key="group.key"
                  class="fr-group-header absolute box-border overflow-hidden border font-semibold text-ellipsis whitespace-nowrap [&_span]:ml-[8px] [&_span]:text-muted-foreground [&_span]:text-[11px] [&_span]:font-normal h-[26px] px-[10px] border-border rounded-[4px] bg-card text-foreground/80 text-[12px] leading-[24px]"
                  :style="{
                    left: `${group.x}px`,
                    top: `${group.y}px`,
                    width: `${group.width}px`,
                  }"
                >
                  {{ group.label }}
                  <span>{{ group.count }} 条流程</span>
                </div>

                <div
                  v-for="item in layout.nodes"
                  :key="item.node.id"
                  class="fr-node absolute box-border border-solid bg-card cursor-pointer duration-150 hover:z-[2] hover:shadow-[0_4px_12px_rgba(29,33,41,0.12)] [&.is-up]:border-primary/60 [&.is-up]:bg-primary/10 [&.is-down]:border-warning/60 [&.is-down]:bg-warning/10 [&.is-cycle:not(.is-current)]:border-dashed [&.is-current]:border-primary [&.is-current]:bg-primary [&.is-current]:shadow-[0_4px_12px_rgba(0,150,245,0.25)] [&.is-dimmed]:opacity-[0.28] [&.is-hover-endpoint]:z-[3] [&.is-hover-endpoint]:opacity-100 [&.is-hover-endpoint]:border-primary [&.is-hover-endpoint]:shadow-[0_0_0_3px_rgba(0,150,245,0.18)] w-[188px] h-[62px] px-[10px] py-[8px] border-[1.5px] border-border rounded-[8px] shadow-[0_1px_2px_rgba(29,33,41,0.04)] transition-[box-shadow,border-color]"
                  :class="nodeClass(item)"
                  :style="{
                    left: `${item.x}px`,
                    top: `${item.y}px`,
                  }"
                  :title="nodeTooltip(item.node)"
                  @mousedown.stop
                  @click.stop="handleNodeClick(item.node)"
                  @dblclick.stop="handleNodeDblClick(item.node)"
                >
                  <div
                    class="fr-node-code flex items-center justify-between whitespace-nowrap [.fr-node.is-current_&]:text-primary-foreground/90 gap-[6px] text-muted-foreground text-[10px] leading-[14px]"
                  >
                    <span
                      class="fr-node-code-text min-w-0 overflow-hidden text-ellipsis"
                      >{{ item.node.code || '未编号' }}</span>
                    <span
                      class="fr-node-status inline-flex shrink-0 items-center gap-[3px]"
                    >
                      <i
                        class="fr-status-dot rounded-full [.fr-node.is-status-1_&]:bg-success [.fr-node.is-status-2_&]:bg-primary [.fr-node.is-status-3_&]:bg-destructive [.fr-node.is-status-0_&]:bg-warning [.fr-node.is-status-4_&]:bg-muted-foreground [.fr-node.is-current_&]:bg-card w-[6px] h-[6px] bg-muted-foreground/30"
                      ></i>
                      {{ flowStatusText(item.node.status) }}
                    </span>
                  </div>
                  <div
                    class="fr-node-title overflow-hidden font-semibold text-ellipsis whitespace-nowrap [.fr-node.is-current_&]:text-white mt-[2px] text-foreground text-[12px] leading-[17px]"
                  >
                    {{ item.node.name || item.node.id }}
                  </div>
                  <div
                    class="fr-node-sub overflow-hidden text-ellipsis whitespace-nowrap [.fr-node.is-current_&]:text-primary-foreground/90 mt-[1px] text-muted-foreground text-[10px] leading-[14px]"
                  >
                    {{ processTypeLabel(item.node.processType) }} ·
                    {{ processLevelLabel(item.node.processLevel) }}
                  </div>
                </div>

                <div
                  v-for="card in layout.collapsed"
                  :key="card.key"
                  class="fr-collapsed-card absolute flex items-center justify-center box-border border border-dashed cursor-pointer hover:border-primary hover:bg-primary/10 hover:text-primary w-[188px] h-[62px] border-border rounded-[8px] bg-card text-foreground/80 text-[12px]"
                  :style="{
                    left: `${card.x}px`,
                    top: `${card.y}px`,
                  }"
                  @mousedown.stop
                  @click.stop="expandColumn(card.key)"
                >
                  +{{ card.count }} 展开更多
                </div>
              </div>

              <div
                v-if="hoveredEdge"
                class="fr-edge-tooltip absolute inline-flex items-center overflow-hidden text-white text-ellipsis whitespace-nowrap pointer-events-none z-[8] gap-[5px] max-w-[300px] px-[8px] py-[5px] rounded-[5px] bg-[rgba(29,33,41,0.92)] shadow-[0_4px_12px_rgba(0,0,0,0.18)] text-[11px] leading-[16px]"
                :style="edgeTooltipStyle"
              >
                <i
                  class="fr-edge-tooltip-dot shrink-0 rounded-full w-[6px] h-[6px]"
                  :style="{ background: hoveredEdge.color }"
                ></i>
                {{ hoveredEdgeLabel }}
              </div>

              <div
                class="fr-canvas-controls absolute flex items-center top-[10px] right-[12px] z-[6] gap-[2px] p-[3px] rounded-[6px] bg-[rgba(255,255,255,0.96)] shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                @mousedown.stop
              >
                <button
                  type="button"
                  class="fr-ctrl-btn border-none bg-transparent cursor-pointer hover:bg-muted/40 px-[8px] py-[3px] rounded-[4px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
                  title="缩小"
                  @click="zoomBy(0.88)"
                >
                  −
                </button>
                <span
                  class="fr-ctrl-scale text-center min-w-[44px] text-foreground/80 text-[12px]"
                  >{{ Math.round(scale * 100) }}%</span>
                <button
                  type="button"
                  class="fr-ctrl-btn border-none bg-transparent cursor-pointer hover:bg-muted/40 px-[8px] py-[3px] rounded-[4px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
                  title="放大"
                  @click="zoomBy(1.14)"
                >
                  +
                </button>
                <button
                  type="button"
                  class="fr-ctrl-btn border-none bg-transparent cursor-pointer hover:bg-muted/40 px-[8px] py-[3px] rounded-[4px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
                  @click="fitView"
                >
                  适应画布
                </button>
                <button
                  type="button"
                  class="fr-ctrl-btn border-none bg-transparent cursor-pointer hover:bg-muted/40 px-[8px] py-[3px] rounded-[4px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
                  @click="resetView"
                >
                  重置视图
                </button>
                <button
                  v-if="!isFullscreen"
                  type="button"
                  class="fr-ctrl-btn border-none bg-transparent cursor-pointer hover:bg-muted/40 px-[8px] py-[3px] rounded-[4px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
                  @click="enterFullscreen"
                >
                  全屏查看
                </button>
                <button
                  v-else
                  type="button"
                  class="fr-ctrl-btn border-none bg-transparent cursor-pointer hover:bg-muted/40 px-[8px] py-[3px] rounded-[4px] text-foreground/80 font-[inherit] text-[12px] leading-[18px]"
                  @click="exitFullscreen"
                >
                  退出全屏
                </button>
              </div>

              <div
                class="fr-canvas-hint absolute pointer-events-none bottom-[8px] left-[12px] z-[4] px-[8px] py-[2px] rounded-[4px] bg-[rgba(255,255,255,0.88)] text-muted-foreground text-[11px]"
              >
                拖拽画布平移 · 滚轮缩放 · 双击节点居中/查看链路
                <template v-if="isFullscreen"> · ESC 退出全屏</template>
              </div>
            </div>

            <div
              v-if="loadError"
              class="fr-empty absolute inset-0 flex flex-col items-center justify-center text-center z-[5] p-[24px] bg-[rgba(255,255,255,0.96)]"
            >
              <Empty
                :image="Empty.PRESENTED_IMAGE_SIMPLE"
                description="加载流程链路失败"
              />
              <div
                class="fr-empty-desc max-w-[460px] mt-[6px] text-muted-foreground text-[12px] leading-[20px]"
              >
                {{ loadError }}
              </div>
              <Space :size="8" class="fr-empty-actions mt-[14px]">
                <Button type="primary" :loading="loading" @click="loadGraph">
                  重新加载
                </Button>
              </Space>
            </div>
            <div
              v-else-if="showEmptyState"
              class="fr-empty absolute inset-0 flex flex-col items-center justify-center text-center z-[5] p-[24px] bg-[rgba(255,255,255,0.96)]"
            >
              <Empty
                :image="Empty.PRESENTED_IMAGE_SIMPLE"
                :description="emptyTitle"
              />
              <div
                class="fr-empty-desc max-w-[460px] mt-[6px] text-muted-foreground text-[12px] leading-[20px]"
              >
                {{ emptyDesc }}
              </div>
              <Space :size="8" class="fr-empty-actions mt-[14px]">
                <Button
                  type="primary"
                  @click="openFlow(selectedNode || undefined)"
                >
                  去业务建模配置上下游
                </Button>
                <Button
                  v-if="viewMode === 'global' && (systemFilter || keyword)"
                  @click="clearGlobalFilters"
                >
                  清除筛选
                </Button>
                <Button
                  v-if="graph.orphanFlowIds.length"
                  @click="orphanDrawerOpen = true"
                >
                  查看孤立流程清单
                </Button>
              </Space>
            </div>
          </div>
        </div>

        <aside
          v-if="!isFullscreen || fullscreenPanelOpen"
          class="fr-impact-card shrink-0 overflow-y-auto bg-card box-border w-[340px] p-[14px] rounded-[8px] max-[1100px]:w-full max-[1100px]:max-h-[360px]"
          :class="{ 'is-overlay': isFullscreen }"
        >
          <div
            class="fr-impact-title flex items-center justify-between font-semibold mb-[10px] text-foreground text-[14px]"
          >
            <span>影响分析</span>
            <Button
              v-if="isFullscreen"
              type="text"
              size="small"
              @click="fullscreenPanelOpen = false"
            >
              收起
            </Button>
          </div>
          <template v-if="selectedNode">
            <div
              class="fr-node-card border p-[10px] border-border rounded-[6px] bg-card"
            >
              <div
                class="fr-node-name font-semibold break-words mb-[6px] text-foreground text-[14px]"
                :title="selectedNode.name"
              >
                {{ selectedNode.name }}
              </div>
              <div
                class="fr-node-meta flex flex-wrap items-center gap-[5px] mt-[4px] text-muted-foreground text-[11px]"
              >
                <span>{{ selectedNode.code || '未编号' }}</span>
                <Tag
                  :color="flowStatusColor(selectedNode.status)"
                  class="fr-tag m-0 text-[10px] leading-[16px]"
                >
                  {{ flowStatusText(selectedNode.status) }}
                </Tag>
              </div>
              <div
                class="fr-node-meta flex flex-wrap items-center gap-[5px] mt-[4px] text-muted-foreground text-[11px]"
              >
                <span>{{ processTypeLabel(selectedNode.processType) }}</span>
                <span>/</span>
                <span>{{ processLevelLabel(selectedNode.processLevel) }}</span>
              </div>
              <div
                class="fr-node-meta flex flex-wrap items-center gap-[5px] mt-[4px] text-muted-foreground text-[11px]"
              >
                <span>{{ selectedNode.systemName || '未归属体系' }}</span>
                <span>/</span>
                <span>{{ selectedNode.frameworkName || '未归属架构' }}</span>
              </div>
              <div
                class="fr-node-meta flex flex-wrap items-center gap-[5px] mt-[4px] text-muted-foreground text-[11px]"
              >
                <span>负责人：{{ selectedNode.ownerName || '-' }}</span>
                <span>责任部门：{{ selectedNode.deptName || '-' }}</span>
              </div>
              <div
                v-if="selectedCrossSystem.up || selectedCrossSystem.down"
                class="fr-node-meta fr-cross-meta flex flex-wrap items-center gap-[5px] mt-[4px] text-muted-foreground text-[11px] text-warning"
              >
                <span>跨体系上游：{{ selectedCrossSystem.up }}</span>
                <span>/</span>
                <span>跨体系下游：{{ selectedCrossSystem.down }}</span>
              </div>
              <Space :size="8" class="fr-open-actions mt-[10px]">
                <Button
                  size="small"
                  type="primary"
                  @click="openFlow(selectedNode)"
                >
                  打开流程详情
                </Button>
                <Button size="small" @click="openFlow(selectedNode)">
                  配置上下游
                </Button>
              </Space>
            </div>

            <div
              class="fr-impact-overview grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[6px] mt-[10px]"
            >
              <div
                class="fr-impact-metric is-up border px-[9px] py-[7px] border-border rounded-[5px] bg-card"
              >
                <div
                  class="fr-impact-metric-value font-semibold [.fr-impact-metric.is-up_&]:text-primary [.fr-impact-metric.is-up.is-indirect_&]:text-primary [.fr-impact-metric.is-down_&]:text-warning [.fr-impact-metric.is-down.is-indirect_&]:text-warning text-foreground text-[16px] leading-[20px]"
                >
                  {{ directUpList.length }}
                </div>
                <div
                  class="fr-impact-metric-label mt-[1px] text-muted-foreground text-[10px]"
                >
                  直接上游
                </div>
              </div>
              <div
                class="fr-impact-metric is-up is-indirect border px-[9px] py-[7px] border-border rounded-[5px] bg-card"
              >
                <div
                  class="fr-impact-metric-value font-semibold [.fr-impact-metric.is-up_&]:text-primary [.fr-impact-metric.is-up.is-indirect_&]:text-primary [.fr-impact-metric.is-down_&]:text-warning [.fr-impact-metric.is-down.is-indirect_&]:text-warning text-foreground text-[16px] leading-[20px]"
                >
                  {{ indirectUpList.length }}
                </div>
                <div
                  class="fr-impact-metric-label mt-[1px] text-muted-foreground text-[10px]"
                >
                  间接上游
                </div>
              </div>
              <div
                class="fr-impact-metric is-down border px-[9px] py-[7px] border-border rounded-[5px] bg-card"
              >
                <div
                  class="fr-impact-metric-value font-semibold [.fr-impact-metric.is-up_&]:text-primary [.fr-impact-metric.is-up.is-indirect_&]:text-primary [.fr-impact-metric.is-down_&]:text-warning [.fr-impact-metric.is-down.is-indirect_&]:text-warning text-foreground text-[16px] leading-[20px]"
                >
                  {{ directDownList.length }}
                </div>
                <div
                  class="fr-impact-metric-label mt-[1px] text-muted-foreground text-[10px]"
                >
                  直接下游
                </div>
              </div>
              <div
                class="fr-impact-metric is-down is-indirect border px-[9px] py-[7px] border-border rounded-[5px] bg-card"
              >
                <div
                  class="fr-impact-metric-value font-semibold [.fr-impact-metric.is-up_&]:text-primary [.fr-impact-metric.is-up.is-indirect_&]:text-primary [.fr-impact-metric.is-down_&]:text-warning [.fr-impact-metric.is-down.is-indirect_&]:text-warning text-foreground text-[16px] leading-[20px]"
                >
                  {{ indirectDownList.length }}
                </div>
                <div
                  class="fr-impact-metric-label mt-[1px] text-muted-foreground text-[10px]"
                >
                  间接下游
                </div>
              </div>
            </div>

            <div
              class="fr-impact-section border-t mt-[14px] pt-[12px] border-border"
            >
              <div
                class="fr-impact-section-title flex items-center justify-between font-semibold gap-[8px] mb-[8px] text-foreground text-[12px]"
              >
                <span>上游流程（{{ upstreamList.length }}）</span>
                <span
                  class="fr-impact-hint font-normal text-muted-foreground text-[10px]"
                  >流程输入来源</span>
              </div>
              <div
                v-if="!upstreamList.length"
                class="fr-impact-empty py-[8px] text-muted-foreground text-[12px] leading-[18px]"
              >
                无上游流程
              </div>
              <template v-else>
                <div v-if="directUpList.length" class="fr-impact-group">
                  <div
                    class="fr-impact-group-title mb-[2px] text-muted-foreground text-[11px]"
                  >
                    直接上游（{{ directUpList.length }}）
                  </div>
                  <div
                    v-for="item in directUpList"
                    :key="`up-direct-${item.id}`"
                    class="fr-impact-item flex items-center cursor-pointer hover:bg-primary/10 gap-[6px] px-[6px] py-[5px] rounded-[4px]"
                    @click="selectNode(item.id)"
                  >
                    <span
                      class="fr-impact-dot is-up rounded-full shrink-0 [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-indirect]:opacity-[0.45] w-[7px] h-[7px] bg-muted-foreground/30"
                    ></span>
                    <span
                      class="fr-impact-name flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-foreground/80 text-[12px]"
                      :title="item.name"
                      >{{ item.name }}</span>
                    <span
                      v-if="item.code"
                      class="fr-impact-code shrink-0 text-muted-foreground text-[10px]"
                      >{{ item.code }}</span>
                  </div>
                </div>
                <div v-if="indirectUpList.length" class="fr-impact-group">
                  <button
                    type="button"
                    class="fr-indirect-toggle flex w-full items-center justify-between border-none cursor-pointer hover:bg-muted my-[4px] px-[6px] py-[4px] rounded-[4px] bg-card text-foreground/80 font-[inherit] text-[11px]"
                    @click="showIndirectUp = !showIndirectUp"
                  >
                    <span>间接上游（{{ indirectUpList.length }}）</span>
                    <span>{{ showIndirectUp ? '收起' : '展开' }}</span>
                  </button>
                  <template v-if="showIndirectUp">
                    <div
                      v-for="item in indirectUpList"
                      :key="`up-indirect-${item.id}`"
                      class="fr-impact-item flex items-center cursor-pointer hover:bg-primary/10 gap-[6px] px-[6px] py-[5px] rounded-[4px]"
                      @click="selectNode(item.id)"
                    >
                      <span
                        class="fr-impact-dot is-up is-indirect rounded-full shrink-0 [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-indirect]:opacity-[0.45] w-[7px] h-[7px] bg-muted-foreground/30"
                      ></span>
                      <span
                        class="fr-impact-name flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-foreground/80 text-[12px]"
                        :title="item.name"
                        >{{ item.name }}</span>
                      <span
                        v-if="item.code"
                        class="fr-impact-code shrink-0 text-muted-foreground text-[10px]"
                        >{{ item.code }}</span>
                    </div>
                  </template>
                </div>
              </template>
            </div>

            <div
              class="fr-impact-section border-t mt-[14px] pt-[12px] border-border"
            >
              <div
                class="fr-impact-section-title flex items-center justify-between font-semibold gap-[8px] mb-[8px] text-foreground text-[12px]"
              >
                <span>下游流程（{{ downstreamList.length }}）</span>
                <span
                  class="fr-impact-hint font-normal text-muted-foreground text-[10px]"
                  >流程变更受影响范围</span>
              </div>
              <div
                v-if="!downstreamList.length"
                class="fr-impact-empty py-[8px] text-muted-foreground text-[12px] leading-[18px]"
              >
                无下游流程
              </div>
              <template v-else>
                <div v-if="directDownList.length" class="fr-impact-group">
                  <div
                    class="fr-impact-group-title mb-[2px] text-muted-foreground text-[11px]"
                  >
                    直接下游（{{ directDownList.length }}）
                  </div>
                  <div
                    v-for="item in directDownList"
                    :key="`down-direct-${item.id}`"
                    class="fr-impact-item flex items-center cursor-pointer hover:bg-primary/10 gap-[6px] px-[6px] py-[5px] rounded-[4px]"
                    @click="selectNode(item.id)"
                  >
                    <span
                      class="fr-impact-dot is-down rounded-full shrink-0 [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-indirect]:opacity-[0.45] w-[7px] h-[7px] bg-muted-foreground/30"
                    ></span>
                    <span
                      class="fr-impact-name flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-foreground/80 text-[12px]"
                      :title="item.name"
                      >{{ item.name }}</span>
                    <span
                      v-if="item.code"
                      class="fr-impact-code shrink-0 text-muted-foreground text-[10px]"
                      >{{ item.code }}</span>
                  </div>
                </div>
                <div v-if="indirectDownList.length" class="fr-impact-group">
                  <button
                    type="button"
                    class="fr-indirect-toggle flex w-full items-center justify-between border-none cursor-pointer hover:bg-muted my-[4px] px-[6px] py-[4px] rounded-[4px] bg-card text-foreground/80 font-[inherit] text-[11px]"
                    @click="showIndirectDown = !showIndirectDown"
                  >
                    <span>间接下游（{{ indirectDownList.length }}）</span>
                    <span>{{ showIndirectDown ? '收起' : '展开' }}</span>
                  </button>
                  <template v-if="showIndirectDown">
                    <div
                      v-for="item in indirectDownList"
                      :key="`down-indirect-${item.id}`"
                      class="fr-impact-item flex items-center cursor-pointer hover:bg-primary/10 gap-[6px] px-[6px] py-[5px] rounded-[4px]"
                      @click="selectNode(item.id)"
                    >
                      <span
                        class="fr-impact-dot is-down is-indirect rounded-full shrink-0 [&.is-up]:bg-primary [&.is-down]:bg-warning [&.is-indirect]:opacity-[0.45] w-[7px] h-[7px] bg-muted-foreground/30"
                      ></span>
                      <span
                        class="fr-impact-name flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-foreground/80 text-[12px]"
                        :title="item.name"
                        >{{ item.name }}</span>
                      <span
                        v-if="item.code"
                        class="fr-impact-code shrink-0 text-muted-foreground text-[10px]"
                        >{{ item.code }}</span>
                    </div>
                  </template>
                </div>
              </template>
            </div>

            <div
              v-if="graph.cycles.length"
              class="fr-cycle-box border mt-[14px] px-[10px] py-[8px] border-warning/40 rounded-[6px] bg-warning/10"
            >
              <div
                class="fr-cycle-title font-semibold mb-[4px] text-warning text-[12px]"
              >
                发现循环依赖（{{ graph.cycles.length }}）
              </div>
              <div
                v-for="(cycle, index) in graph.cycles"
                :key="index"
                class="fr-cycle-item is-clickable break-words [&.is-clickable]:cursor-pointer [&.is-clickable]:rounded-[3px] [&.is-clickable:hover]:underline [&.is-clickable:hover]:text-warning text-warning text-[11px] leading-[18px]"
                title="点击定位到循环中的第一个流程"
                @click="selectNode(cycle[0])"
              >
                {{ cycle.map(flowLabel).join(' → ') }}
              </div>
            </div>
          </template>
          <div
            v-else
            class="fr-impact-empty py-[8px] text-muted-foreground text-[12px] leading-[18px]"
          >
            请在左侧选择业务流程，查看其上游来源和下游影响范围。
          </div>
        </aside>
      </div>
    </div>

    <BusinessFlowSelectorModal
      v-model:open="flowPickerOpen"
      title="选择业务流程"
      :value="flowPickerValue"
      :multiple="false"
      @confirm="handleFlowPicked"
    />

    <Drawer
      v-model:open="orphanDrawerOpen"
      :title="`孤立流程（${graph.orphanFlowIds.length}）`"
      :width="480"
      placement="right"
    >
      <div
        class="fr-orphan-tip mb-[10px] px-[10px] py-[8px] rounded-[6px] bg-card text-muted-foreground text-[12px] leading-[18px]"
      >
        以下流程尚未配置上游或下游关系，可点击流程进入业务建模补充上下游关联。
      </div>
      <Input
        v-model:value="orphanKeyword"
        allow-clear
        placeholder="搜索孤立流程名称 / 编号 / 体系"
        class="fr-orphan-search mb-[12px]"
      />
      <div
        v-if="!orphanGroups.length"
        class="fr-impact-empty py-[8px] text-muted-foreground text-[12px] leading-[18px]"
      >
        暂无匹配的孤立流程
      </div>
      <div
        v-for="group in orphanGroups"
        :key="group.systemName"
        class="fr-orphan-group"
      >
        <div
          class="fr-orphan-group-title flex items-center justify-between font-semibold [&_span]:text-muted-foreground [&_span]:text-[11px] [&_span]:font-normal mb-[6px] text-foreground text-[12px]"
        >
          {{ group.systemName }}
          <span>{{ group.flows.length }} 条</span>
        </div>
        <div
          v-for="item in group.flows"
          :key="item.id"
          class="fr-orphan-item flex items-center border cursor-pointer hover:border-primary/40 hover:bg-primary/10 gap-[8px] px-[8px] py-[7px] border-border rounded-[6px]"
          @click="openFlow(item)"
        >
          <div class="fr-orphan-item-main flex-1 min-w-0">
            <div
              class="fr-orphan-name overflow-hidden font-medium text-ellipsis whitespace-nowrap text-foreground text-[12px]"
              :title="item.name"
            >
              {{ item.name }}
            </div>
            <div
              class="fr-orphan-meta overflow-hidden text-ellipsis whitespace-nowrap mt-[2px] text-muted-foreground text-[11px]"
            >
              {{ item.code || '未编号' }} ·
              {{ item.frameworkName || '未归属架构' }}
            </div>
          </div>
          <Tag
            :color="flowStatusColor(item.status)"
            class="fr-tag m-0 text-[10px] leading-[16px]"
          >
            {{ flowStatusText(item.status) }}
          </Tag>
          <Button type="link" size="small" @click.stop="openFlow(item)">
            去配置
          </Button>
        </div>
      </div>
    </Drawer>
  </Page>
</template>
