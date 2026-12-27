import type { VbenFormSchema as FormSchema } from '@vben/common-ui';

import type { VxeGridProps } from '#/adapter/vxe-table';

import { z } from '#/adapter/form';
import { RemarkDefaultEnum } from '#/enums/commonEnum';

export type ExternalApiType = 'DUBBO' | 'MQ' | 'REST' | 'SC' | 'SQL' | 'WS';

export interface ExternalApiTypeOption {
  label: string;
  value: ExternalApiType;
}

export const EXTERNAL_API_TYPES: ExternalApiTypeOption[] = [
  { label: '微服务', value: 'SC' },
  { label: 'Restful', value: 'REST' },
  { label: '消息', value: 'MQ' },
  { label: 'Dubbo', value: 'DUBBO' },
  { label: 'Web Service', value: 'WS' },
  { label: 'SQL', value: 'SQL' },
];

export const EXTERNAL_API_STATUS_MAP: Record<
  number,
  { color: string; text: string }
> = {
  0: { color: 'gray', text: '已创建' },
  1: { color: 'green', text: '测试通过' },
  2: { color: 'red', text: '测试失败' },
};

export const EXTERNAL_API_METHODS = [
  { label: 'POST', value: 'POST' },
  { label: 'GET', value: 'GET' },
  { label: 'PUT', value: 'PUT' },
  { label: 'DELETE', value: 'DELETE' },
];

/** 不需要返回内容设置的类型 */
export const WITHOUT_RESPONSE_TYPES: ExternalApiType[] = ['MQ'];
/** 不需要 token 设置的类型 */
export const WITHOUT_TOKEN_TYPES: ExternalApiType[] = [
  'DUBBO',
  'MQ',
  'WS',
  'SQL',
];

export const USE_BODY_TYPES: ExternalApiType[] = [
  'REST',
  'SC',
  'DUBBO',
  'MQ',
  'WS',
];
export const USE_PATH_TYPES: ExternalApiType[] = ['REST', 'SC'];
export const USE_QUERY_TYPES: ExternalApiType[] = ['REST', 'SC', 'SQL'];
export const USE_HEADER_TYPES: ExternalApiType[] = ['REST', 'SC'];

export const PARAM_TYPE_OPTIONS = [
  { label: '布尔', value: 'BOOLEAN' },
  { label: '字符串', value: 'STRING' },
  { label: '整形', value: 'INTEGER' },
  { label: '浮点', value: 'FLOAT' },
  { label: '双精度', value: 'DOUBLE' },
  { label: '日期', value: 'DATE' },
];

export const SIMPLE_PARAM_TYPE_OPTIONS = [
  { label: '字符串', value: 'STRING' },
  { label: '整形', value: 'INTEGER' },
  { label: '日期', value: 'DATE' },
];

export const PARAM_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/;

/** 列表查询表单 */
export const searchFormSchema: FormSchema[] = [
  {
    fieldName: 'keyword',
    label: '名称',
    component: 'Input',
    componentProps: { placeholder: '请输入名称', allowClear: true },
  },
  {
    fieldName: 'type',
    label: '类型',
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: EXTERNAL_API_TYPES,
      placeholder: '全部',
    },
  },
];

/** 列表列（对齐旧项目） */
export const columns: VxeGridProps['columns'] = [
  { type: 'seq', width: 60, align: 'center' },
  {
    field: 'status',
    title: '状态',
    width: 100,
    align: 'left',
    slots: { default: 'status' },
  },
  { field: 'name', title: '名称', width: 150, align: 'left', resizable: true },
  {
    field: 'type',
    title: '类型',
    width: 120,
    align: 'left',
    formatter: ({ cellValue }) =>
      EXTERNAL_API_TYPES.find((item) => item.value === cellValue)?.label || '-',
  },
  {
    field: 'systemName',
    title: '所属系统',
    width: 120,
    align: 'left',
  },
  {
    field: 'categoryName',
    title: '分类',
    width: 120,
    align: 'left',
  },
  { field: 'description', title: '描述', align: 'left', minWidth: 150 },
  { field: 'createTime', title: '创建时间', width: 150, align: 'left' },
  {
    field: 'action',
    fixed: 'right',
    slots: { default: 'action' },
    title: '操作',
    width: 140,
  },
];

/** 接口基础信息表单 */
export const apiBasicFormSchema: FormSchema[] = [
  { fieldName: 'id', label: 'ID', component: 'Input', hide: true },
  {
    fieldName: 'systemId',
    label: '所属系统ID',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'categoryId',
    label: '所属分类',
    component: 'TreeSelect',
    rules: z.string().min(1, '所属分类不能为空！'),
    componentProps: {
      treeDefaultExpandAll: true,
      fieldNames: { label: 'name', value: 'id' },
      treeData: [],
      getPopupContainer: () => document.body,
    },
  },
  {
    fieldName: 'type',
    label: '接口类型',
    component: 'Select',
    rules: z.string().min(1, '接口类型不能为空！'),
    componentProps: { options: EXTERNAL_API_TYPES },
  },
  {
    fieldName: 'name',
    label: '名称',
    component: 'Input',
    componentProps: { placeholder: '请输入接口名称' },
    rules: z
      .string()
      .trim()
      .min(1, '名称不能为空！')
      .max(255, '名称长度不能大于255！'),
  },
  {
    fieldName: 'ignoreException',
    label: '忽略异常',
    component: 'RadioGroup',
    defaultValue: true,
    componentProps: {
      options: [
        { label: '是', value: true },
        { label: '否', value: false },
      ],
    },
  },
  {
    fieldName: 'saveResponseParameters',
    label: '保存结果',
    component: 'RadioGroup',
    defaultValue: false,
    hide: true,
  },
  {
    fieldName: 'variableName',
    label: '结果变量名',
    component: 'Input',
    hide: true,
  },
  {
    fieldName: 'isToken',
    label: '使用Token',
    component: 'RadioGroup',
    defaultValue: false,
    hide: true,
  },
  {
    fieldName: 'tokenId',
    label: '认证',
    component: 'Select',
    hide: true,
  },
  {
    fieldName: 'description',
    label: '描述',
    component: 'Textarea',
    componentProps: {
      autoSize: {
        minRows: RemarkDefaultEnum.MIN_ROWS,
        maxRows: RemarkDefaultEnum.MAX_ROWS,
      },
    },
    rules: z.string().max(200, '字符长度不能大于200！').nullish().optional(),
  },
];

/** 各协议结构表单字段 */
export const STRUCTURE_FIELDS_BY_TYPE: Record<ExternalApiType, string[]> = {
  REST: ['requestMethod', 'requestUrl'],
  SC: [
    'serviceId',
    'method',
    'url',
    'showMore',
    'serverAddr',
    'namespaceId',
    'groupName',
    'username',
    'password',
  ],
  DUBBO: [
    'applicationName',
    'dubboType',
    'clazzName',
    'showMore',
    'registryAddress',
    'group',
    'version',
  ],
  MQ: ['queue'],
  WS: ['targetNamespace', 'method', 'url'],
  SQL: ['dbId', 'sql', 'sqlType', 'tableName', 'fields'],
};

/** 全量结构表单 schema（切换类型时按 hide 控制显示，避免 updateSchema 合并残留） */
export function getAllStructureFormSchema(
  dbOptions: { label: string; value: string }[] = [],
): FormSchema[] {
  return [
    {
      fieldName: 'requestMethod',
      label: '请求地址',
      component: 'Select',
      componentProps: { options: EXTERNAL_API_METHODS },
      help: '以 http 或者 https 开头的请求地址',
      hide: true,
    },
    {
      fieldName: 'requestUrl',
      label: '请求地址',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'serviceId',
      label: '服务 ID',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'method',
      label: '请求地址',
      component: 'Select',
      componentProps: { options: EXTERNAL_API_METHODS },
      hide: true,
    },
    { fieldName: 'url', label: '请求地址', component: 'Input', hide: true },
    {
      fieldName: 'showMore',
      label: '更多',
      component: 'Switch',
      defaultValue: false,
      hide: true,
    },
    {
      fieldName: 'serverAddr',
      label: 'Nacos 地址',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'namespaceId',
      label: 'Nacos 命名空间',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'groupName',
      label: 'Nacos 分组',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'username',
      label: 'Nacos 用户名',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'password',
      label: 'Nacos 密码',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'applicationName',
      label: 'Client名称',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'dubboType',
      label: '参数类型',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'clazzName',
      label: '方法与类名',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'registryAddress',
      label: '注册中心地址',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'group',
      label: '分组',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'version',
      label: '版本',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'queue',
      label: '队列名称',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'targetNamespace',
      label: '命名空间',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'dbId',
      label: '数据库',
      component: 'Select',
      componentProps: { options: dbOptions },
      hide: true,
    },
    {
      fieldName: 'sql',
      label: 'SQL语句',
      component: 'Textarea',
      componentProps: { autoSize: { minRows: 2, maxRows: 8 } },
      help: '暂时只支持 SELECT 操作',
      hide: true,
    },
    {
      fieldName: 'sqlType',
      label: 'SQL操作类型',
      component: 'Input',
      hide: true,
    },
    {
      fieldName: 'tableName',
      label: '编码表名',
      component: 'Input',
      hide: true,
    },
    { fieldName: 'fields', label: '字段列表', component: 'Input', hide: true },
  ];
}

/** 仅作为组合控件或解析结果的隐藏字段，始终不单独显示 */
const ALWAYS_HIDDEN_STRUCTURE_FIELDS = new Set([
  'fields',
  'requestUrl',
  'sqlType',
  'tableName',
  'url',
]);

const METHOD_FIELD_LABELS: Record<string, string> = {
  DUBBO: '方法与类名',
  WS: '请求方法和地址',
};

/** 生成切换协议类型时的 schema 更新项 */
export function getStructureSchemaUpdates(
  type?: ExternalApiType,
  dbOptions: { label: string; value: string }[] = [],
): FormSchema[] {
  const active = (type && STRUCTURE_FIELDS_BY_TYPE[type]) || [];
  return getAllStructureFormSchema(dbOptions).map((schema) => ({
    ...schema,
    hide:
      ALWAYS_HIDDEN_STRUCTURE_FIELDS.has(schema.fieldName || '') ||
      !active.includes(schema.fieldName || ''),
    ...(schema.fieldName === 'method'
      ? { label: (type && METHOD_FIELD_LABELS[type]) || '请求地址' }
      : {}),
  }));
}
