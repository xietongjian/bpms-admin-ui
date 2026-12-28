export const PROCESS_TYPE_OPTIONS = [
  { label: '核心流程', value: 'core' },
  { label: '支持流程', value: 'support' },
  { label: '管理流程', value: 'management' },
];

export const PROCESS_LEVEL_OPTIONS = [
  { label: '一级流程', value: 'level1' },
  { label: '二级流程', value: 'level2' },
  { label: '三级流程', value: 'level3' },
];

export const PROCESS_LEVEL_HELP_TEXT =
  '一级流程：端到端流程域，通常跨架构、跨部门；二级流程：架构下的主干业务流程；三级流程：主干流程下属的子流程或执行流程；活动与任务步骤请在流程设计器中绘制，不纳入流程分级。';

export const IMPORTANCE_OPTIONS = [
  { label: '高', value: 'high' },
  { label: '中', value: 'medium' },
  { label: '低', value: 'low' },
];

export const MATURITY_OPTIONS = [
  { label: '初始', value: 'initial' },
  { label: '已定义', value: 'defined' },
  { label: '已管理', value: 'managed' },
  { label: '已优化', value: 'optimized' },
];

export const KPI_FREQUENCY_OPTIONS = [
  { label: '实时', value: 'realtime' },
  { label: '每日', value: 'daily' },
  { label: '每周', value: 'weekly' },
  { label: '每月', value: 'monthly' },
  { label: '每季度', value: 'quarterly' },
  { label: '每年', value: 'yearly' },
];

export const FLOW_STATUS_OPTIONS = [
  { label: '草稿', value: 0 },
  { label: '已发布', value: 1 },
  { label: '审批中', value: 2 },
  { label: '已驳回', value: 3 },
  { label: '已废止', value: 4 },
];

function optionLabel(options: Array<{ label: string; value: any }>, value?: string | number) {
  const found = options.find((item) => String(item.value) === String(value));
  return found ? found.label : '';
}

export function processTypeLabel(value?: string) {
  return optionLabel(PROCESS_TYPE_OPTIONS, value) || '-';
}

export function processLevelLabel(value?: string) {
  return optionLabel(PROCESS_LEVEL_OPTIONS, value) || '-';
}

export function processLevelDescription(value?: string) {
  switch (value) {
    case 'level1':
      return '端到端流程域，通常跨架构、跨部门';
    case 'level2':
      return '架构下的主干业务流程';
    case 'level3':
      return '主干流程下属的子流程或执行流程';
    default:
      return PROCESS_LEVEL_HELP_TEXT;
  }
}

export function importanceLabel(value?: string) {
  return optionLabel(IMPORTANCE_OPTIONS, value) || '-';
}

export function importanceColor(value?: string) {
  if (value === 'high') return 'red';
  if (value === 'medium') return 'orange';
  if (value === 'low') return 'blue';
  return 'default';
}

export function maturityLabel(value?: string) {
  return optionLabel(MATURITY_OPTIONS, value) || '-';
}

export function kpiFrequencyLabel(value?: string) {
  return optionLabel(KPI_FREQUENCY_OPTIONS, value) || value || '-';
}

export function flowStatusText(status?: number | string) {
  if (status === undefined || status === null || status === '') return '-';
  return optionLabel(FLOW_STATUS_OPTIONS, status) || String(status);
}

export function flowStatusColor(status?: number | string) {
  switch (Number(status)) {
    case 1:
      return 'green';
    case 2:
      return 'blue';
    case 3:
      return 'red';
    case 4:
      return 'default';
    default:
      return 'gold';
  }
}

export function parseFlowIdList(raw: any): string[] {
  if (Array.isArray(raw)) {
    return raw.filter(Boolean).map(String);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) return data.filter(Boolean).map(String);
    } catch (e) {
      return raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function formatRelationNames(
  raw: any,
  options: Array<{ label: string; value: string }> = [],
  enriched?: Array<{ id?: string; name?: string; code?: string }>,
) {
  if (Array.isArray(enriched) && enriched.length) {
    return enriched
      .map((item) => {
        const picked = options.find((opt) => opt.value === item.id);
        if (picked) return picked.label;
        if (item.code && item.name) return `${item.code} ${item.name}`;
        return item.name || item.id || '';
      })
      .filter(Boolean)
      .join('、');
  }
  const ids = parseFlowIdList(raw);
  if (!ids.length) return '';
  return ids.map((id) => options.find((opt) => opt.value === id)?.label || id).join('、');
}
