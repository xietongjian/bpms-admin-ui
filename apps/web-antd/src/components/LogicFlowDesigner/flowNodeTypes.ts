export const NON_FLOW_NODE_TYPES = new Set([
  'text',
  'circle',
  'ellipse',
  'biz:basicRect',
  'biz:roundedRect',
  'biz:basicDiamond',
  'biz:arrow',
  'pool',
  'lane',
  'biz:stage',
  'biz:deliverable',
  'biz:form',
  'biz:annotation',
  'biz:dataObject',
  'biz:dataStore',
  'biz:system',
  'biz:rule',
  'biz:riskControl',
  'biz:kpi',
  'biz:archOrg',
  'bpmn:boundaryEvent',
  'biz:boundaryTimerEvent',
  'biz:boundaryErrorEvent',
]);

export const NON_FLOW_KINDS = new Set(['stage', 'lane', 'deliverable', 'rule', 'annotation']);

export function getNodeText(data: any) {
  const raw = typeof data?.text === 'object' ? data?.text?.value : data?.text;
  return String(raw ?? '').trim();
}

export function getEdgeText(edge: any) {
  const raw = typeof edge?.text === 'object' ? edge?.text?.value : edge?.text;
  return String(raw ?? '').trim();
}

export function isSequenceEdge(edge: any) {
  const flowType = edge?.properties?.flowType;
  return !flowType || flowType === 'normal' || flowType === 'condition' || flowType === 'exception';
}

export function inferExecutorType(nodeType?: string) {
  if (nodeType === 'bpmn:serviceTask' || nodeType === 'biz:system') return 'system';
  return 'human';
}

export function isStartNode(node: any) {
  return node?.type === 'bpmn:startEvent';
}

export function isEndNode(node: any) {
  return node?.type === 'bpmn:endEvent';
}

export function isParallelGatewayNode(node: any) {
  return node?.type === 'bpmn:parallelGateway' || node?.type === 'biz:parallelGateway';
}

export function isGatewayNode(node: any) {
  const kind = node?.properties?.kind;
  if (kind === 'review') return false;
  return (
    node?.type === 'diamond' ||
    node?.type === 'bpmn:exclusiveGateway' ||
    node?.type === 'bpmn:parallelGateway' ||
    node?.type === 'bpmn:inclusiveGateway' ||
    node?.type === 'biz:parallelGateway' ||
    node?.type === 'biz:inclusiveGateway'
  );
}

export function isNonFlowNode(node: any) {
  const kind = node?.properties?.kind;
  return NON_FLOW_NODE_TYPES.has(node?.type) || NON_FLOW_KINDS.has(kind);
}

export function getValidationIssueSection(message: string) {
  if (message.includes('未填写名称') || message.includes('【命名】')) {
    return 'basic';
  }
  if (
    message.includes('【分支】') ||
    message.includes('【职责】') ||
    message.includes('【系统】') ||
    message.includes('【协同】') ||
    message.includes('【控制】') ||
    message.includes('【事件】') ||
    message.includes('【风险控制】') ||
    message.includes('【业务规则】') ||
    message.includes('【流程绑定】') ||
    message.includes('【数据】') ||
    message.includes('【架构】') ||
    message.includes('【评审】') ||
    message.includes('【泳池】')
  ) {
    return 'business';
  }
  return '';
}
