import { requestClient } from '#/api/request';

export interface BusinessFlowAiIssue {
  id: string;
  level: string;
  category: string;
  title: string;
  description: string;
  nodeIds?: string[];
  edgeIds?: string[];
  suggestion?: string;
  fixable?: boolean;
  source?: string;
  basis?: string;
}

export interface BusinessFlowAiClause {
  clauseRef?: string;
  title?: string;
  content?: string;
  requirementSummary?: string;
  nodeIds?: string[];
}

export interface BusinessFlowAiRelationSuggestion {
  institutionId?: string;
  institutionName?: string;
  relationType?: string;
  clauseRef?: string;
  requirementSummary?: string;
  nodeIds?: string[];
}

export interface BusinessFlowAiRecord {
  id: string;
  actionType: string;
  threadId?: string;
  businessFlowId?: string;
  userName?: string;
  inputSummary?: string;
  outputSummary?: string;
  durationMs?: number;
  success?: number;
  errorMessage?: string;
  createTime?: string;
  resultJson?: string;
}

export interface BusinessFlowTemplate {
  code: string;
  name: string;
  category?: string;
  industry?: string;
  tags?: string[];
  description?: string;
  referenceArchitectureCode?: string;
  referenceArchitectureName?: string;
  referenceProcessName?: string;
  recommendScore?: number;
  flowMeta?: Record<string, any>;
  graph?: { nodes: Record<string, any>[]; edges: Record<string, any>[] };
}

export interface BusinessFlowReferenceArchitecture {
  code: string;
  name: string;
  industry?: string;
  description?: string;
  processGroups?: Array<{ name: string; processes?: string[] }>;
  recommendedTemplateCodes?: string[];
}

export interface BusinessFlowTemplateRecommendationResult {
  reason: string;
  templates: BusinessFlowTemplate[];
  architectures: BusinessFlowReferenceArchitecture[];
  suggestedProcesses: Array<Record<string, any>>;
}

export interface BusinessFlowAiSuggestion {
  id: string;
  title: string;
  type: string;
  priority: string;
  problem?: string;
  proposal?: string;
  expectedBenefit?: string;
  affectedNodeIds?: string[];
  risk?: string;
}

export interface BusinessFlowAiPatch {
  addNodes?: Record<string, any>[];
  updateNodes?: Record<string, any>[];
  removeNodeIds?: string[];
  addEdges?: Record<string, any>[];
  removeEdgeIds?: string[];
  updateFlowMeta?: Record<string, any>;
}

export interface BusinessFlowAiModelingResult {
  summary: string;
  flowMeta: Record<string, any>;
  graph: { nodes: Record<string, any>[]; edges: Record<string, any>[] };
  issues: BusinessFlowAiIssue[];
  suggestedActions: string[];
  clauses?: BusinessFlowAiClause[];
  relationSuggestions?: BusinessFlowAiRelationSuggestion[];
  templateCode?: string;
  referenceArchitectureCode?: string;
}

export interface BusinessFlowAiReviewResult {
  overallScore: number;
  summary: string;
  issues: BusinessFlowAiIssue[];
  suggestedActions: string[];
}

export interface BusinessFlowAiOptimizeResult {
  summary: string;
  suggestions: BusinessFlowAiSuggestion[];
}

export interface BusinessFlowAiPatchResult {
  summary: string;
  patch: BusinessFlowAiPatch;
  issues?: BusinessFlowAiIssue[];
  riskLevel?: string;
  riskReasons?: string[];
}

enum Api {
  Modeling = '/flow/ai/business-flow/modeling/generate',
  Review = '/flow/ai/business-flow/review',
  Optimize = '/flow/ai/business-flow/optimize',
  Patch = '/flow/ai/business-flow/optimize/patch',
  Templates = '/flow/ai/business-flow/templates',
  ReferenceArchitectures = '/flow/ai/business-flow/reference-architectures',
  RecommendTemplates = '/flow/ai/business-flow/templates/recommend',
  History = '/flow/ai/business-flow/history',
  Feedback = '/flow/ai/business-flow/feedback',
}

export interface BusinessFlowAiGenerateParams {
  content: string;
  threadId?: string;
  file?: File;
  currentGraphJson?: string;
  currentMetaJson?: string;
  mode?: string;
  institutionId?: string;
  templateCode?: string;
  industry?: string;
  businessFlowId?: string;
}

export function generateBusinessFlowDraft(
  params: BusinessFlowAiGenerateParams,
  options?: { signal?: AbortSignal },
) {
  const formData = new FormData();
  formData.append('content', params.content || '');
  if (params.threadId) formData.append('threadId', params.threadId);
  if (params.file) formData.append('file', params.file);
  if (params.currentGraphJson) formData.append('currentGraphJson', params.currentGraphJson);
  if (params.currentMetaJson) formData.append('currentMetaJson', params.currentMetaJson);
  if (params.mode) formData.append('mode', params.mode);
  if (params.institutionId) formData.append('institutionId', params.institutionId);
  if (params.templateCode) formData.append('templateCode', params.templateCode);
  if (params.industry) formData.append('industry', params.industry);
  if (params.businessFlowId) formData.append('businessFlowId', params.businessFlowId);
  return requestClient.post<BusinessFlowAiModelingResult>(Api.Modeling, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300_000,
    signal: options?.signal,
  });
}

export function reviewBusinessFlow(params: {
  content?: string;
  threadId?: string;
  currentGraphJson: string;
  currentMetaJson?: string;
  selectedNodeIds?: string[];
  businessFlowId?: string;
  industry?: string;
}) {
  return requestClient.post<BusinessFlowAiReviewResult>(Api.Review, params, { timeout: 300000 });
}

export function optimizeBusinessFlow(params: {
  content?: string;
  threadId?: string;
  currentGraphJson: string;
  currentMetaJson?: string;
  selectedNodeIds?: string[];
  scope?: string;
  businessFlowId?: string;
  industry?: string;
}) {
  return requestClient.post<BusinessFlowAiOptimizeResult>(Api.Optimize, params, { timeout: 300000 });
}

export function generateBusinessFlowPatch(params: {
  threadId?: string;
  currentGraphJson: string;
  currentMetaJson?: string;
  suggestionJson: string;
  content?: string;
  businessFlowId?: string;
  industry?: string;
}) {
  return requestClient.post<BusinessFlowAiPatchResult>(Api.Patch, params, { timeout: 300000 });
}

export function getBusinessFlowTemplates(params?: { industry?: string; keyword?: string }) {
  return requestClient.get<BusinessFlowTemplate[]>(Api.Templates, { params });
}

export function getBusinessFlowTemplateDetail(code: string) {
  return requestClient.get<BusinessFlowTemplate>(
    `${Api.Templates}/${encodeURIComponent(code)}`,
  );
}

export function getBusinessFlowReferenceArchitectures(params?: {
  industry?: string;
  keyword?: string;
}) {
  return requestClient.get<BusinessFlowReferenceArchitecture[]>(
    Api.ReferenceArchitectures,
    { params },
  );
}

export function recommendBusinessFlowTemplates(params: { content?: string; industry?: string }) {
  return requestClient.post<BusinessFlowTemplateRecommendationResult>(Api.RecommendTemplates, params, { timeout: 60000 });
}

export function getBusinessFlowAiHistory(params?: {
  actionType?: string;
  threadId?: string;
  businessFlowId?: string;
  limit?: number;
}) {
  return requestClient.get<BusinessFlowAiRecord[]>(Api.History, { params });
}

export function getBusinessFlowAiHistoryDetail(id: string) {
  return requestClient.get<BusinessFlowAiRecord>(
    `${Api.History}/${encodeURIComponent(id)}`,
  );
}

export function saveBusinessFlowAiFeedback(params: {
  feedbackType: 'ISSUE' | 'SUGGESTION' | 'MODELING';
  feedbackItemId: string;
  feedbackAction: 'ADOPT' | 'IGNORE' | 'EDIT';
  threadId?: string;
  businessFlowId?: string;
  feedbackContent?: string;
  feedbackItemTitle?: string;
}) {
  return requestClient.post<any>(Api.Feedback, params);
}

export function getBusinessFlowAiFeedback(params?: {
  feedbackType?: string;
  threadId?: string;
  businessFlowId?: string;
}) {
  return requestClient.get<any[]>(Api.Feedback, { params });
}

/**
 * 将 AI 优化补丁合并到当前流程图，返回合并后的新图。
 */
export function applyBusinessFlowAiPatch(currentGraph: any, patch: BusinessFlowAiPatch) {
  const graph = {
    nodes: Array.isArray(currentGraph?.nodes) ? [...currentGraph.nodes] : [],
    edges: Array.isArray(currentGraph?.edges) ? [...currentGraph.edges] : [],
  };
  const nodeMap = new Map<string, any>();
  graph.nodes = graph.nodes.map((node: any) => {
    const copy = JSON.parse(JSON.stringify(node || {}));
    if (copy?.id) nodeMap.set(String(copy.id), copy);
    return copy;
  });
  const removeNodeIds = new Set((patch.removeNodeIds || []).map(String));
  graph.nodes = graph.nodes.filter((node: any) => !removeNodeIds.has(String(node?.id)));
  removeNodeIds.forEach((id) => nodeMap.delete(id));
  graph.edges = graph.edges.filter(
    (edge: any) =>
      !removeNodeIds.has(String(edge?.sourceNodeId)) &&
      !removeNodeIds.has(String(edge?.targetNodeId)),
  );
  (patch.updateNodes || []).forEach((update: any) => {
    if (!update?.id) return;
    const id = String(update.id);
    const existing = nodeMap.get(id);
    if (!existing) return;
    const merged = { ...existing, ...update };
    merged.properties = {
      ...(existing.properties || {}),
      ...(update.properties || {}),
    };
    if (existing.properties?.style || update.properties?.style) {
      merged.properties.style = {
        ...(existing.properties?.style || {}),
        ...(update.properties?.style || {}),
      };
    }
    nodeMap.set(id, merged);
    graph.nodes = graph.nodes.map((node: any) => (String(node?.id) === id ? merged : node));
  });
  (patch.addNodes || []).forEach((node: any) => {
    if (!node?.id) return;
    const id = String(node.id);
    if (nodeMap.has(id)) {
      return;
    }
    const copy = JSON.parse(JSON.stringify(node));
    nodeMap.set(id, copy);
    graph.nodes.push(copy);
  });
  const removeEdgeIds = new Set((patch.removeEdgeIds || []).map(String));
  graph.edges = graph.edges.filter((edge: any) => !removeEdgeIds.has(String(edge?.id)));
  (patch.addEdges || []).forEach((edge: any) => {
    if (!edge?.sourceNodeId || !edge?.targetNodeId) return;
    if (!nodeMap.has(String(edge.sourceNodeId)) || !nodeMap.has(String(edge.targetNodeId))) return;
    const id = edge.id ? String(edge.id) : `biz-edge-ai-${Date.now()}-${graph.edges.length}`;
    const copy = { ...JSON.parse(JSON.stringify(edge)), id };
    const index = graph.edges.findIndex((item: any) => String(item?.id) === id);
    if (index >= 0) graph.edges[index] = copy;
    else graph.edges.push(copy);
  });
  return graph;
}

/**
 * 将 AI 生成流程图与当前流程图合并（按节点/连线 id 去重，新图覆盖同 id 节点）。
 */
export function mergeBusinessFlowGraph(currentGraph: any, incomingGraph: any) {
  const current = {
    nodes: Array.isArray(currentGraph?.nodes) ? currentGraph.nodes : [],
    edges: Array.isArray(currentGraph?.edges) ? currentGraph.edges : [],
  };
  const incoming = {
    nodes: Array.isArray(incomingGraph?.nodes) ? incomingGraph.nodes : [],
    edges: Array.isArray(incomingGraph?.edges) ? incomingGraph.edges : [],
  };
  const nodeMap = new Map<string, any>();
  current.nodes.forEach((node: any) => {
    if (node?.id) nodeMap.set(String(node.id), JSON.parse(JSON.stringify(node)));
  });
  incoming.nodes.forEach((node: any) => {
    if (node?.id) nodeMap.set(String(node.id), JSON.parse(JSON.stringify(node)));
  });
  const edgeMap = new Map<string, any>();
  current.edges.forEach((edge: any) => {
    if (edge?.id) edgeMap.set(String(edge.id), JSON.parse(JSON.stringify(edge)));
  });
  incoming.edges.forEach((edge: any) => {
    if (edge?.id) edgeMap.set(String(edge.id), JSON.parse(JSON.stringify(edge)));
  });
  return { nodes: Array.from(nodeMap.values()), edges: Array.from(edgeMap.values()) };
}
