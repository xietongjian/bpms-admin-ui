export type BusinessDictValueMode = 'id' | 'name';
export type BusinessDictSelectorSize = 'small' | 'middle' | 'large';

export interface BusinessDictOption {
  [key: string]: any;
  key: string;
  id: string;
  code: string;
  name: string;
  label: string;
  dictType: string;
  category: string;
  categoryId?: string;
  categoryName?: string;
}

export const BUSINESS_DICT_TYPE_LABELS: Record<string, string> = {
  form: '表单/单据',
  deliverable: '交付物',
  kpi: '绩效/KPI',
};

export function getBusinessDictTypeLabel(dictType?: string) {
  const type = String(dictType || '').trim();
  return BUSINESS_DICT_TYPE_LABELS[type] || '业务字典';
}

export function normalizeBusinessDictOptions(rows: any[], dictType?: string): BusinessDictOption[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((item: any) => item && (item.id || item.name))
    .map((item: any) => {
      const id = item.id === undefined || item.id === null ? '' : String(item.id);
      const code = item.code === undefined || item.code === null ? '' : String(item.code).trim();
      const name = item.name === undefined || item.name === null ? '' : String(item.name).trim();
      const label = code ? `${code} ${name}` : name;
      const categoryId = String(item.categoryId || '').trim();
      const categoryName = String(item.categoryName || item.category || '').trim();
      return {
        ...item,
        key: id || `${code}::${name}`,
        id,
        code,
        name,
        label,
        dictType: String(item.dictType || dictType || ''),
        categoryId,
        categoryName,
        category: categoryName,
      };
    })
    .filter((item: BusinessDictOption) => !!item.name);
}

export function getBusinessDictOptionValue(
  item: BusinessDictOption,
  valueMode: BusinessDictValueMode = 'id',
) {
  if (valueMode === 'name') return item.name;
  return item.id || item.name;
}
