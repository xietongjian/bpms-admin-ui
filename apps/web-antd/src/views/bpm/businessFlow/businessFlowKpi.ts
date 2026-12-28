export interface BusinessFlowKpiRow {
  key: string;
  dictItemId: string;
  code: string;
  name: string;
  targetValue: string;
  targetDirection: string;
  frequency: string;
  owner: string;
  ownerId: string;
  ownerCode: string;
  formula: string;
  unit: string;
  dataSource: string;
}

export const FLOW_KPI_FREQUENCY_OPTIONS = [
  { label: '实时', value: 'realtime' },
  { label: '每日', value: 'daily' },
  { label: '每周', value: 'weekly' },
  { label: '每月', value: 'monthly' },
  { label: '每季度', value: 'quarterly' },
  { label: '每年', value: 'yearly' },
];

let kpiRowSeq = 0;
export function createFlowKpiRow(partial: Partial<BusinessFlowKpiRow> = {}): BusinessFlowKpiRow {
  kpiRowSeq += 1;
  return {
    key: partial.key || `flow-kpi-${Date.now()}-${kpiRowSeq}`,
    dictItemId: partial.dictItemId ? String(partial.dictItemId) : '',
    code: partial.code || '',
    name: partial.name || '',
    targetValue: partial.targetValue || '',
    targetDirection: partial.targetDirection || 'up',
    frequency: partial.frequency || '',
    owner: partial.owner || '',
    ownerId: partial.ownerId || '',
    ownerCode: partial.ownerCode || '',
    formula: partial.formula || '',
    unit: partial.unit || '',
    dataSource: partial.dataSource || '',
  };
}

function buildStableKpiKey(item: any): string | undefined {
  const raw = item?.key || item?.kpiId || item?.dictItemId || item?.id || item?.code || item?.name;
  if (!raw) return undefined;
  const safe = String(raw)
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
  return safe ? `kpi-${safe}` : undefined;
}

function normalizeRow(item: any): BusinessFlowKpiRow {
  return createFlowKpiRow({
    key: item?.key || item?.kpiId || buildStableKpiKey(item),
    dictItemId: item?.dictItemId ?? item?.id ?? '',
    code: item?.code || '',
    name: item?.name || item?.label || '',
    targetValue: item?.targetValue ?? item?.kpiTargetValue ?? '',
    targetDirection: item?.targetDirection || 'up',
    frequency: item?.frequency ?? item?.kpiFrequency ?? '',
    owner: item?.owner ?? item?.ownerName ?? item?.kpiOwner ?? '',
    ownerId: item?.ownerId ?? '',
    ownerCode: item?.ownerCode ?? '',
    formula: item?.formula ?? item?.kpiFormula ?? '',
    unit: item?.unit ?? item?.kpiUnit ?? '',
    dataSource: item?.dataSource ?? item?.kpiDataSource ?? '',
  });
}

export function parseFlowKpiRows(raw: any, dictRows: any[] = []): BusinessFlowKpiRow[] {
  const enrich = (row: BusinessFlowKpiRow) => {
    const matched = dictRows.find(
      (item) =>
        (row.dictItemId && String(item?.id || '') === row.dictItemId) ||
        (row.code && String(item?.code || '') === row.code) ||
        (row.name && String(item?.name || '').trim() === row.name),
    );
    if (!matched) return row;
    return createFlowKpiRow({
      ...row,
      dictItemId: row.dictItemId || String(matched.id || ''),
      code: row.code || String(matched.code || ''),
      name: row.name || String(matched.name || ''),
      formula: row.formula || String(matched.kpiFormula || ''),
      unit: row.unit || String(matched.kpiUnit || ''),
      dataSource: row.dataSource || String(matched.kpiDataSource || ''),
      targetValue: row.targetValue || String(matched.kpiTargetValue || '').trim(),
      frequency: row.frequency || String(matched.kpiFrequency || '').trim(),
    });
  };

  if (Array.isArray(raw)) {
    return raw.filter(Boolean).map((item) => enrich(normalizeRow(item)));
  }
  const text = String(raw ?? '').trim();
  if (!text || !text.startsWith('[')) return [];
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(Boolean).map((item) => enrich(normalizeRow(item)));
  } catch (e) {
    return [];
  }
}

export function serializeFlowKpiRows(rows: BusinessFlowKpiRow[]): string | null {
  const cleaned = (Array.isArray(rows) ? rows : [])
    .filter((row) => row && (row.name || row.dictItemId || row.code))
    .map((row) => ({
      key: row.key || '',
      dictItemId: row.dictItemId || '',
      code: row.code || '',
      name: row.name || '',
      targetValue: row.targetValue || '',
      targetDirection: row.targetDirection || 'up',
      frequency: row.frequency || '',
      owner: row.owner || '',
      ownerId: row.ownerId || '',
      ownerCode: row.ownerCode || '',
      formula: row.formula || '',
      unit: row.unit || '',
      dataSource: row.dataSource || '',
    }));
  return cleaned.length ? JSON.stringify(cleaned) : null;
}

export function buildLegacyFlowKpiFields(rows: BusinessFlowKpiRow[]) {
  const activeRows = (Array.isArray(rows) ? rows : []).filter(
    (row) => row && (row.name || row.dictItemId),
  );
  const uniqueJoin = (values: string[], separator: string, maxLength: number) => {
    const list = Array.from(
      new Set(values.map((item) => String(item || '').trim()).filter(Boolean)),
    );
    if (!list.length) return null;
    return list.join(separator).slice(0, maxLength);
  };
  return {
    kpiTarget: uniqueJoin(
      activeRows.map((row) => row.targetValue),
      '；',
      255,
    ),
    kpiFrequency: activeRows.find((row) => row.frequency)?.frequency || null,
    kpiOwner: uniqueJoin(
      activeRows.map((row) => row.owner),
      '、',
      128,
    ),
  };
}

export function formatFlowKpiText(raw: any): string {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item?.name || item?.label || item || '').trim())
      .filter(Boolean)
      .join('、');
  }
  const text = String(raw ?? '').trim();
  if (!text) return '';
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item?.name || item?.label || item || '').trim())
        .filter(Boolean)
        .join('、');
    }
  } catch (e) {
    // 非结构化历史文本直接返回
  }
  return text;
}
