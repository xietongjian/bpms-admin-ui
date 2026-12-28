export interface RelationImpactEdge {
  source?: string | null;
  target?: string | null;
}

export interface RelationImpactResult {
  directIds: string[];
  indirectIds: string[];
}

/**
 * 计算流程链路图中某个节点的直接/间接上游或下游节点ID集合
 * up：沿 edge.target -> edge.source 方向查找来源
 * down：沿 edge.source -> edge.target 方向查找影响范围
 */
export function collectRelationImpactIds(
  nodeId: string,
  direction: 'up' | 'down',
  edges: RelationImpactEdge[],
): RelationImpactResult {
  const directIds: string[] = [];
  const indirectIds: string[] = [];
  if (!nodeId) return { directIds, indirectIds };
  const list = Array.isArray(edges) ? edges : [];
  const neighborOf = (edge: RelationImpactEdge) => (direction === 'up' ? edge.source : edge.target);
  const matched = (edge: RelationImpactEdge, current: string) =>
    (direction === 'up' ? edge.target : edge.source) === current;

  const directSet = new Set<string>();
  list.forEach((edge) => {
    if (!matched(edge, nodeId)) return;
    const other = neighborOf(edge);
    if (other && other !== nodeId && !directSet.has(other)) {
      directSet.add(other);
      directIds.push(other);
    }
  });

  const visited = new Set<string>([nodeId, ...directIds]);
  const queue = [...directIds];
  while (queue.length) {
    const current = queue.shift() as string;
    list.forEach((edge) => {
      if (!matched(edge, current)) return;
      const other = neighborOf(edge);
      if (other && !visited.has(other)) {
        visited.add(other);
        indirectIds.push(other);
        queue.push(other);
      }
    });
  }
  return { directIds, indirectIds };
}
