import type { VxeGridProps } from '#/adapter/vxe-table';

export const joinTypeList = [
  { label: 'LEFT JOIN', value: 'LEFT JOIN' },
  { label: 'INNER JOIN', value: 'INNER JOIN' },
  { label: 'RIGHT JOIN', value: 'RIGHT JOIN' },
];

export const matchTypeList = [
  { label: '包含', value: 'like' },
  { label: '等于', value: '=' },
  { label: '不等于', value: '<>' },
  { label: '大于', value: '>' },
  { label: '大于等于', value: '>=' },
  { label: '小于', value: '<' },
  { label: '小于等于', value: '<=' },
  { label: '介于', value: 'between' },
  { label: '不介于', value: 'not between' },
  { label: '不为空', value: 'is not null' },
  { label: '为空', value: 'is null' },
  { label: '在列表中', value: 'in' },
  { label: '不在列表中', value: 'not in' },
];

export const fieldTypeList = [
  { label: '查询条件', value: 'search' },
  { label: '数据权限-公司', value: 'company' },
  { label: '数据权限-部门', value: 'dept' },
  { label: '数据权限-人员', value: 'user' },
  { label: '数据权限-应用', value: 'app' },
];

export const componentTypeList = [
  { label: '输入框', value: 'AInput' },
  { label: '数字输入', value: 'AInputNumber' },
  { label: '日期选择', value: 'ADatePicker' },
  { label: '日期时间选择', value: 'ADateTimePicker' },
];

export const orderTypeList = [
  { label: '升序', value: 'asc' },
  { label: '降序', value: 'desc' },
];

export const joinConfigColumns: VxeGridProps['columns'] = [
  { field: 'joinType', title: '关联类型', width: 140, align: 'center', slots: { default: 'joinType' } },
  { field: 'rightTableName', title: '关联表', minWidth: 180, align: 'left', slots: { default: 'rightTableName' } },
  { field: 'leftTableField', title: '左表字段', minWidth: 180, align: 'left', slots: { default: 'leftTableField' } },
  { field: 'equal', title: '=', width: 40, align: 'center' },
  { field: 'rightTableField', title: '右表字段', minWidth: 180, align: 'left', slots: { default: 'rightTableField' } },
  { field: 'action', title: '操作', width: 70, align: 'center', slots: { default: 'action' } },
];

export const whereConfigColumns: VxeGridProps['columns'] = [
  { field: 'matchColumn', title: '字段', minWidth: 220, align: 'left', slots: { default: 'matchColumn' } },
  { field: 'matchColumnLabel', title: '显示名称', minWidth: 160, align: 'left', slots: { default: 'matchColumnLabel' } },
  { field: 'type', title: '条件类型', width: 140, align: 'center', slots: { default: 'type' } },
  { field: 'component', title: '组件', width: 150, align: 'center', slots: { default: 'component' } },
  { field: 'matchType', title: '匹配符', width: 130, align: 'center', slots: { default: 'matchType' } },
  { field: 'action', title: '操作', width: 70, align: 'center', slots: { default: 'action' } },
];

export const staticWhereConfigColumns: VxeGridProps['columns'] = [
  { field: 'matchColumn', title: '字段', minWidth: 220, align: 'left', slots: { default: 'matchColumn' } },
  { field: 'matchType', title: '匹配符', width: 130, align: 'center', slots: { default: 'matchType' } },
  { field: 'value', title: '值', minWidth: 180, align: 'left', slots: { default: 'matchValue' } },
  { field: 'action', title: '操作', width: 70, align: 'center', slots: { default: 'action' } },
];

export const columnConfigColumns: VxeGridProps['columns'] = [
  { field: 'dataIndex', title: '字段', minWidth: 200, align: 'left', slots: { default: 'dataIndex' } },
  { field: 'title', title: '列标题', minWidth: 180, align: 'left', slots: { default: 'title' } },
  { field: 'width', title: '宽度', width: 90, align: 'center', slots: { default: 'width' } },
  { field: 'align', title: '对齐', width: 90, align: 'center', slots: { default: 'align' } },
  { field: 'action', title: '操作', width: 70, align: 'center', slots: { default: 'action' } },
];

export const orderConfigColumns: VxeGridProps['columns'] = [
  { type: 'seq', title: '序号', width: 48, align: 'center' },
  { field: 'matchColumn', title: '排序字段', minWidth: 220, align: 'left', slots: { default: 'matchColumn' } },
  { field: 'orderType', title: '排序方式', width: 140, align: 'center', slots: { default: 'orderType' } },
  { field: 'action', title: '操作', width: 70, align: 'center', slots: { default: 'action' } },
];

/** 表字段元数据 */
export interface TableColumnMeta {
  columnName: string;
  columnComment?: string;
}

/** 表元数据 */
export interface TableMeta {
  tableName: string;
  tableComment?: string;
  tableAlias: string;
  columns: TableColumnMeta[];
}

/** 构建 "表 -> 字段" 级联选项 */
export function buildFieldCascaderOptions(tableMap: Record<string, TableMeta>) {
  return Object.entries(tableMap || {}).map(([tableName, table]) => ({
    label: table.tableComment || tableName,
    value: tableName,
    children: (table.columns || []).map((col) => ({
      value: `${table.tableAlias}.${col.columnName}`,
      label: col.columnComment || col.columnName,
    })),
  }));
}

/** 根据 "别名.字段" 查找字段注释 */
export function getFieldComment(
  fieldName: string,
  tableMap: Record<string, TableMeta>,
): string | null {
  if (!fieldName || typeof fieldName !== 'string') return null;
  const parts = fieldName.split('.');
  if (parts.length !== 2) return null;
  const [alias, columnName] = parts;
  for (const [tableKey, table] of Object.entries(tableMap || {})) {
    if (table.tableAlias === alias) {
      const tableComment = table.tableComment || tableKey;
      const column = (table.columns || []).find((c) => c.columnName === columnName);
      if (column) {
        return `${tableComment}.${column.columnComment || column.columnName}`;
      }
    }
  }
  return null;
}

/** 根据 "别名.字段" 获取字段注释（仅字段注释） */
export function getColumnComment(
  fieldName: string,
  tableMap: Record<string, TableMeta>,
): string | null {
  if (!fieldName || typeof fieldName !== 'string') return null;
  const parts = fieldName.split('.');
  if (parts.length !== 2) return null;
  const [alias, columnName] = parts;
  for (const table of Object.values(tableMap || {})) {
    if (table.tableAlias === alias) {
      const column = (table.columns || []).find((c) => c.columnName === columnName);
      if (column) {
        return column.columnComment || column.columnName;
      }
    }
  }
  return null;
}

/** 根据别名查找表名 */
export function getTableNameByAlias(
  alias: string,
  tableMap: Record<string, TableMeta>,
): string | null {
  for (const [tableKey, table] of Object.entries(tableMap || {})) {
    if (table.tableAlias === alias) return tableKey;
  }
  return null;
}
