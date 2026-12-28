<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';
import type {
  BusinessDictItem,
  BusinessDictType,
} from '#/api/bpm/businessDict';
import type { BusinessCategoryNode } from '#/api/bpm/businessCategory';

import { computed, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';

import { Page, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  DatePicker,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Tag,
  Textarea,
} from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteBusinessDict,
  getBusinessDictCounts,
  getBusinessDictPage,
  saveBusinessDict,
} from '#/api/bpm/businessDict';
import { getBusinessCategoryTree } from '#/api/bpm/businessCategory';
import { getAllExternalSystem } from '#/api/flow/externalSystem';
import { getOrgTree } from '#/api/org/dept';
import { getPersonalPageList } from '#/api/org/personal';
import { getPagerModel as getPositionPagerModel } from '#/api/org/positionInfo';
import { getRoleListByPage } from '#/api/org/role';
import { OrgSelector, PersonalSelector } from '#/components/selector';

import BusinessCategoryManageModal from './components/BusinessCategoryManageModal.vue';
import BusinessCategorySelector from './components/BusinessCategorySelector.vue';
import CategoryTree from './components/CategoryTree.vue';

defineOptions({ name: 'BusinessDictPage' });

interface MasterRow {
  id: string;
  code: string;
  name: string;
  category: string;
  source: string;
  status: number;
}

interface CategoryTreeNode {
  id: string;
  name: string;
  fullTitle: string;
  count: number;
  children?: CategoryTreeNode[];
}

const loading = ref(false);
const saving = ref(false);
const rows = ref<any[]>([]);
const total = ref(0);
const pageNum = ref(1);
const pageSize = ref(20);
const masterAllRows = ref<MasterRow[]>([]);
const masterCounts = ref<Record<string, number>>({});
const counts = ref<Record<string, number>>({});
const activeType = ref<BusinessDictType>('form');
const keyword = ref('');
const statusFilter = ref<number | undefined>(undefined);
const categoryFilter = ref('');
const categoryTree = ref<BusinessCategoryNode[]>([]);
const expandedCategoryKeys = ref<string[]>([]);
const categoryManageModalRef = ref();
const systemOptions = ref<Array<{ label: string; value: string }>>([]);

async function loadSystemOptions() {
  try {
    const res: any = await getAllExternalSystem();
    systemOptions.value = extractList(res)
      .map((item: any) => ({
        label: item.name || item.label || item.code || String(item.id || ''),
        value: String(item.id ?? item.code ?? ''),
      }))
      .filter((item: any) => item.value);
  } catch {
    systemOptions.value = [];
  }
}

function handleSystemSelectByValue(value?: string) {
  const item = systemOptions.value.find((opt) => opt.value === value);
  handleSystemSelect(item ? { id: item.value, name: item.label } : null);
}

const createEmptyForm = (): BusinessDictItem => ({
  id: undefined,
  dictType: activeType.value,
  code: '',
  name: '',
  categoryId: '',
  ownerDeptId: '',
  ownerDeptName: '',
  ownerUserCode: '',
  ownerUserName: '',
  versionNo: 'V1.0',
  effectiveDate: '',
  expireDate: '',
  formType: 'system',
  formKey: '',
  formUsageScene: '',
  formFillRole: '',
  formTemplateUrl: '',
  systemId: '',
  systemName: '',
  deliverableType: 'document',
  acceptanceCriteria: '',
  archiveRequired: 0,
  kpiFormula: '',
  kpiUnit: '',
  kpiTargetValue: '',
  kpiFrequency: 'monthly',
  kpiDataSource: '',
  status: 1,
  sortNo: 0,
  remark: '',
});
const form = reactive<BusinessDictItem>(createEmptyForm());

const supplementalTabs: Array<{ label: string; value: BusinessDictType }> = [
  { label: '表单/单据', value: 'form' },
  { label: '交付物', value: 'deliverable' },
  { label: '绩效/KPI', value: 'kpi' },
];
const masterTabs: Array<{ label: string; value: BusinessDictType }> = [
  { label: '系统/应用', value: 'system' },
  { label: '部门', value: 'dept' },
  { label: '岗位', value: 'position' },
  { label: '角色', value: 'role' },
  { label: '人员', value: 'person' },
];
const typeTabs = [...supplementalTabs, ...masterTabs];
const masterTabValues = new Set(masterTabs.map((item) => item.value));
const isMasterTab = computed(() => masterTabValues.has(activeType.value));
const statusOptions = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
];
const formTypeOptions = [
  { label: '系统表单', value: 'system' },
  { label: '电子表单', value: 'electronic' },
  { label: '纸质表单', value: 'paper' },
  { label: '台账', value: 'ledger' },
  { label: '其他', value: 'other' },
];
const deliverableTypeOptions = [
  { label: '文档', value: 'document' },
  { label: '数据', value: 'data' },
  { label: '系统输出', value: 'system' },
  { label: '其他', value: 'other' },
];
const archiveOptions = [
  { label: '需要归档', value: 1 },
  { label: '无需归档', value: 0 },
];
const kpiFrequencyOptions = [
  { label: '每日', value: 'daily' },
  { label: '每周', value: 'weekly' },
  { label: '每月', value: 'monthly' },
  { label: '每季度', value: 'quarterly' },
  { label: '每年', value: 'yearly' },
  { label: '按项目/流程周期', value: 'project' },
];

const ownerDeptSelectorValue = computed(() => {
  if (!form.ownerDeptName) return [];
  const key = form.ownerDeptId || `legacy:${form.ownerDeptName}`;
  return [
    {
      id: key,
      code: key,
      name: form.ownerDeptName,
      shortName: form.ownerDeptName,
      fullDeptName: form.ownerDeptName,
      label: form.ownerDeptName,
      key,
      value: key,
      sourceType: '2',
    },
  ];
});
const ownerUserSelectorValue = computed(() => {
  if (!form.ownerUserName) return [];
  const key = form.ownerUserCode || `legacy:${form.ownerUserName}`;
  return [
    {
      id: key,
      code: key,
      name: form.ownerUserName,
      label: form.ownerUserName,
      key,
      value: key,
    },
  ];
});
const columns: any[] = [
  { title: '编码', field: 'code', width: 150 },
  { title: '名称', field: 'name', width: 200, showOverflow: 'tooltip' },
  { title: '业务分类', field: 'category', width: 230, slots: { default: 'category' } },
  { title: '归口部门', field: 'ownerDeptName', width: 130, showOverflow: 'tooltip' },
  { title: '责任人', field: 'ownerUserName', width: 100, showOverflow: 'tooltip' },
];
const typeColumns = computed(() => {
  if (activeType.value === 'form') {
    return [
      { title: '表单类型', field: 'formType', width: 100 },
      { title: '关联系统', field: 'systemName', width: 150, showOverflow: 'tooltip' },
    ];
  }
  if (activeType.value === 'deliverable') {
    return [
      { title: '交付物类型', field: 'deliverableType', width: 110 },
      { title: '验收标准', field: 'acceptanceCriteria', width: 220, showOverflow: 'tooltip' },
      { title: '归档要求', field: 'archiveRequired', width: 100, slots: { default: 'archiveRequired' } },
    ];
  }
  return [
    { title: '目标值', field: 'kpiTargetValue', width: 120 },
    { title: '统计频率', field: 'kpiFrequency', width: 100 },
    { title: '指标口径/公式', field: 'kpiFormula', width: 220, showOverflow: 'tooltip' },
  ];
});
const activeColumns = computed<VxeGridProps['columns']>(() => {
  if (isMasterTab.value) {
    return [
      { title: '编码', field: 'code', width: 180 },
      { title: '名称', field: 'name', width: 240, showOverflow: 'tooltip' },
      { title: '所属/分类', field: 'category', width: 260, showOverflow: 'tooltip' },
      { title: '来源', field: 'source', width: 140 },
      { title: '状态', field: 'status', width: 90, slots: { default: 'masterStatus' } },
    ];
  }
  return [
    ...columns,
    ...typeColumns.value,
    { title: '状态', field: 'status', width: 90, slots: { default: 'status' } },
    { title: '排序', field: 'sortNo', width: 70, slots: { default: 'sortNo' } },
    { title: '更新时间', field: 'updateTime', width: 170 },
    { title: '操作', width: 190, fixed: 'right', slots: { default: 'action' } },
  ];
});

const categoryTotalCount = computed(() => counts.value[activeType.value] || 0);

const categoryTreeData = computed<CategoryTreeNode[]>(() => {
  const buildNodes = (nodes: BusinessCategoryNode[], parentPath = ''): CategoryTreeNode[] =>
    (Array.isArray(nodes) ? nodes : []).map((item) => {
      const fullTitle = parentPath ? `${parentPath} / ${item.name}` : item.name;
      const children = buildNodes(item.children || [], fullTitle);
      const count = Number(item.dictCount ?? 0);
      return {
        id: String(item.id),
        name: item.name,
        fullTitle,
        count,
        children: children.length ? children : undefined,
      } as CategoryTreeNode;
    });
  return buildNodes(categoryTree.value);
});

function lifecycleInfo(record: any) {
  const status = Number(record?.status ?? 1);
  if (status === 0) return { label: '已停用', color: 'default' };
  const today = dayjs().format('YYYY-MM-DD');
  const effective = record?.effectiveDate ? String(record.effectiveDate).slice(0, 10) : '';
  const expire = record?.expireDate ? String(record.expireDate).slice(0, 10) : '';
  if (effective && today < effective) return { label: '未生效', color: 'orange' };
  if (expire && today > expire) return { label: '已失效', color: 'red' };
  return { label: '生效中', color: 'green' };
}

function disabledExpireDate(current: any) {
  if (!current || !form.effectiveDate) return false;
  return dayjs(current).isBefore(dayjs(form.effectiveDate), 'day');
}

function extractList(res: any): any[] {
  const data = res?.data ?? res;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.list)) return data.list;
  if (Array.isArray(data?.records)) return data.records;
  return [];
}

function extractPage(res: any): { rows: any[]; total: number } {
  const data = res?.data ?? res;
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.rows)
      ? data.rows
      : Array.isArray(data?.records)
        ? data.records
        : [];
  const totalValue = Number(data?.total ?? list.length);
  return { rows: list, total: Number.isFinite(totalValue) ? totalValue : list.length };
}

function flattenDepartments(tree: any[], result: MasterRow[] = []): MasterRow[] {
  (Array.isArray(tree) ? tree : []).forEach((node) => {
    if (String(node?.sourceType) === '2') {
      const name = node.shortName || node.name || node.fullDeptName || node.id;
      result.push({
        id: `dept-${node.id}`,
        code: node.code || '',
        name,
        category: node.fullDeptName || node.companyName || '部门',
        source: '组织主数据',
        status: 1,
      });
    }
    if (Array.isArray(node?.children)) flattenDepartments(node.children, result);
  });
  return result;
}

async function loadSupplementalCounts() {
  try {
    const res: any = await getBusinessDictCounts();
    const data = res?.data ?? res;
    if (data && typeof data === 'object') {
      counts.value = {
        ...masterCounts.value,
        ...Object.fromEntries(
          Object.entries(data).map(([key, value]) => [key, Number(value) || 0]),
        ),
      };
    }
  } catch (e) {
    console.error(e);
  }
}

async function loadMasterCounts() {
  const tasks = [
    getAllExternalSystem()
      .then((res: any) => {
        masterCounts.value = { ...masterCounts.value, system: extractList(res).length };
      })
      .catch(() => {}),
    getOrgTree()
      .then((res: any) => {
        const tree = Array.isArray(res) ? res : extractList(res);
        masterCounts.value = { ...masterCounts.value, dept: flattenDepartments(tree).length };
      })
      .catch(() => {}),
    getPositionPagerModel({ query: { pageNum: 1, pageSize: 1 }, entity: {} })
      .then((res: any) => {
        masterCounts.value = {
          ...masterCounts.value,
          position: Number(res?.total ?? extractList(res).length ?? 0),
        };
      })
      .catch(() => {}),
    getRoleListByPage({ query: { pageNum: 1, pageSize: 1 }, entity: {} })
      .then((res: any) => {
        masterCounts.value = {
          ...masterCounts.value,
          role: Number(res?.total ?? extractList(res).length ?? 0),
        };
      })
      .catch(() => {}),
    getPersonalPageList({ query: { pageNum: 1, pageSize: 1 }, entity: {} })
      .then((res: any) => {
        masterCounts.value = {
          ...masterCounts.value,
          person: Number(res?.total ?? extractList(res).length ?? 0),
        };
      })
      .catch(() => {}),
  ];
  await Promise.allSettled(tasks);
  counts.value = { ...masterCounts.value, ...counts.value };
}

function mapPositionRow(item: any): MasterRow {
  return {
    id: `position-${item.id ?? item.code ?? item.name}`,
    code: item.code || '',
    name: item.name || '',
    category: item.positionSeqName || item.seqName || '岗位',
    source: '岗位主数据',
    status: item.status === undefined || Number(item.status) === 1 ? 1 : 0,
  };
}

function mapRoleRow(item: any): MasterRow {
  return {
    id: `role-${item.id ?? item.sn ?? item.name}`,
    code: item.sn || item.code || '',
    name: item.name || '',
    category:
      item.companyName ||
      item.roleTypeName ||
      (Number(item.type) === 0 ? '公司角色' : Number(item.type) === 1 ? '部门角色' : '角色'),
    source: '角色主数据',
    status: 1,
  };
}

function mapPersonRow(item: any): MasterRow {
  return {
    id: `person-${item.code ?? item.id ?? item.name}`,
    code: item.code || '',
    name: item.name || '',
    category:
      [item.companyName, item.deptName].filter(Boolean).join(' / ') || item.deptName || '人员',
    source: '人员主数据',
    status: 1,
  };
}

async function loadMasterRows(type: BusinessDictType): Promise<MasterRow[]> {
  if (type === 'system') {
    const res: any = await getAllExternalSystem();
    return extractList(res).map((item: any) => ({
      id: `system-${item.id ?? item.code ?? item.name}`,
      code: item.code || '',
      name: item.name || item.label || '',
      category: item.description || item.url || '外部系统',
      source: '系统主数据',
      status: 1,
    }));
  }
  if (type === 'dept') {
    const res: any = await getOrgTree();
    const tree = Array.isArray(res) ? res : extractList(res);
    return flattenDepartments(tree);
  }
  return [];
}

async function loadPagedMasterList(type: BusinessDictType): Promise<void> {
  const text = keyword.value.trim() || undefined;
  let res: any;
  let mapper: (item: any) => MasterRow;
  if (type === 'position') {
    res = await getPositionPagerModel({
      query: { pageNum: pageNum.value, pageSize: pageSize.value },
      entity: { keyword: text },
    });
    mapper = mapPositionRow;
  } else if (type === 'role') {
    res = await getRoleListByPage({
      query: { pageNum: pageNum.value, pageSize: pageSize.value },
      entity: { keyword: text },
    });
    mapper = mapRoleRow;
  } else {
    res = await getPersonalPageList({
      query: { pageNum: pageNum.value, pageSize: pageSize.value },
      entity: { keyword: text },
    });
    mapper = mapPersonRow;
  }
  const page = extractPage(res);
  rows.value = page.rows.map(mapper);
  total.value = page.total;
}

async function loadCategories() {
  try {
    const res: any = await getBusinessCategoryTree(activeType.value);
    const data = res?.data ?? res;
    categoryTree.value = Array.isArray(data) ? data : [];
  } catch (e) {
    console.error(e);
    categoryTree.value = [];
  }
}

async function loadList() {
  const res: any = await getBusinessDictPage({
    dictType: activeType.value,
    status: statusFilter.value === undefined ? undefined : statusFilter.value,
    keyword: keyword.value.trim() || undefined,
    categoryId: categoryFilter.value || undefined,
    pageNum: pageNum.value,
    pageSize: pageSize.value,
  });
  const page = extractPage(res);
  rows.value = page.rows;
  total.value = page.total;
}

function applyMasterPage() {
  const start = (pageNum.value - 1) * pageSize.value;
  rows.value = masterAllRows.value.slice(start, start + pageSize.value);
  total.value = masterAllRows.value.length;
}

async function loadMasterList() {
  const type = activeType.value;
  if (type === 'position' || type === 'role' || type === 'person') {
    await loadPagedMasterList(type);
    return;
  }
  const allRows = await loadMasterRows(type);
  const text = keyword.value.trim().toLowerCase();
  masterAllRows.value = allRows.filter((item) => {
    if (!text) return true;
    return [item.name, item.code, item.category, item.source]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(text);
  });
  applyMasterPage();
}

async function queryRows(cfg: { page?: { currentPage: number; pageSize: number } } = {}) {
  const page = cfg.page;
  if (page) {
    pageNum.value = page.currentPage || 1;
    pageSize.value = page.pageSize || 20;
  }
  loading.value = true;
  try {
    if (isMasterTab.value) {
      await loadMasterList();
    } else {
      await loadList();
    }
    return { rows: rows.value, total: total.value };
  } catch (e) {
    console.error(e);
    message.error(isMasterTab.value ? '加载主数据失败' : '加载业务字典失败');
    rows.value = [];
    total.value = 0;
    return { rows: [], total: 0 };
  } finally {
    loading.value = false;
  }
}

const gridOptions: VxeGridProps = {
  columns: activeColumns.value,
  height: 'auto',
  minHeight: 380,
  keepSource: true,
  border: false,
  stripe: true,
  showOverflow: false,
  scrollX: { enabled: true, gt: 0 },
  proxyConfig: {
    autoLoad: false,
    ajax: {
      query: async ({ page }) => await queryRows({ page }),
    },
  },
};

const [BasicGrid, tableApi] = useVbenVxeGrid({ gridOptions });

const [BasicDrawer, drawerApi] = useVbenDrawer({
  class: 'w-[720px]',
  title: '新增字典项',
  onCancel() {
    drawerApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      drawerApi.setState({ title: form.id ? '编辑字典项' : '新增字典项' });
    }
  },
  onConfirm() {
    void handleSave();
  },
});

async function refreshActive() {
  if (isMasterTab.value) {
    await Promise.all([tableApi.reload(), loadMasterCounts()]);
    return;
  }
  await Promise.all([tableApi.reload(), loadCategories(), loadSupplementalCounts()]);
}

function handleQuery() {
  pageNum.value = 1;
  void tableApi.reload();
}

function switchType(type: BusinessDictType) {
  activeType.value = type;
  keyword.value = '';
  statusFilter.value = undefined;
  categoryFilter.value = '';
  categoryTree.value = [];
  expandedCategoryKeys.value = [];
  pageNum.value = 1;
  pageSize.value = 20;
  tableApi.setState({ columns: activeColumns.value });
  void tableApi.grid?.reloadColumn?.(activeColumns.value);
  if (!isMasterTab.value) {
    void loadCategories();
    void loadSupplementalCounts();
  }
  void tableApi.reload();
}

function resetFilters() {
  keyword.value = '';
  statusFilter.value = undefined;
  categoryFilter.value = '';
  pageNum.value = 1;
  void tableApi.reload();
}

let keywordTimer: ReturnType<typeof setTimeout> | undefined;
function handleKeywordChange() {
  if (keywordTimer) clearTimeout(keywordTimer);
  keywordTimer = setTimeout(() => {
    pageNum.value = 1;
    void tableApi.reload();
  }, 350);
}

function toggleCategoryExpand(key: string) {
  expandedCategoryKeys.value = expandedCategoryKeys.value.includes(key)
    ? expandedCategoryKeys.value.filter((item) => item !== key)
    : [...expandedCategoryKeys.value, key];
}

function handleCategorySelect(key: string) {
  categoryFilter.value = key || '';
  pageNum.value = 1;
  void tableApi.reload();
}

function handleCategoryChange(category: { id: string; name: string; path: string } | null) {
  form.categoryId = category?.id || '';
}

async function handleCategoryChanged() {
  await loadCategories();
  if (categoryFilter.value && !findCategoryNode(categoryTree.value, categoryFilter.value)) {
    categoryFilter.value = '';
  }
  await Promise.all([tableApi.reload(), loadSupplementalCounts()]);
}

function findCategoryNode(nodes: BusinessCategoryNode[], id: string): boolean {
  return Boolean(findCategoryById(nodes, id));
}

function handleOwnerDeptChange(items: any[]) {
  const item = Array.isArray(items) && items.length ? items[0] : null;
  if (!item) {
    form.ownerDeptId = '';
    form.ownerDeptName = '';
    return;
  }
  form.ownerDeptId = String(item.id || '');
  form.ownerDeptName = item.shortName || item.name || item.fullDeptName || item.label || '';
}

function handleOwnerUserChange(items: any[]) {
  const item = Array.isArray(items) && items.length ? items[0] : null;
  if (!item) {
    form.ownerUserCode = '';
    form.ownerUserName = '';
    return;
  }
  form.ownerUserCode = item.code || item.id || '';
  form.ownerUserName = item.name || item.label || '';
}

function handleSystemSelect(item: any) {
  if (!item) {
    form.systemId = '';
    form.systemName = '';
    return;
  }
  form.systemId = String(item.id || '');
  form.systemName = item.name || item.label || '';
}

function resetForm() {
  Object.assign(form, createEmptyForm());
}

function findCategoryById(
  nodes: BusinessCategoryNode[],
  id: string,
): BusinessCategoryNode | null {
  for (const node of nodes || []) {
    if (String(node.id) === id) return node;
    const found = findCategoryById(node.children || [], id);
    if (found) return found;
  }
  return null;
}

function openCreate() {
  if (isMasterTab.value) return;
  resetForm();
  if (categoryFilter.value && categoryFilter.value !== '__uncategorized__') {
    const node = findCategoryById(categoryTree.value, categoryFilter.value);
    if (node && !(node.children && node.children.length)) {
      form.categoryId = categoryFilter.value;
    }
  }
  drawerApi.open();
}

function openEdit(record: any) {
  Object.assign(form, {
    ...createEmptyForm(),
    ...record,
    categoryId: record.categoryId || '',
    effectiveDate: record.effectiveDate ? String(record.effectiveDate).slice(0, 10) : '',
    expireDate: record.expireDate ? String(record.expireDate).slice(0, 10) : '',
    status: record.status ?? 1,
    sortNo: record.sortNo ?? 0,
    archiveRequired: record.archiveRequired ?? 0,
  });
  drawerApi.open();
}

function normalizeOptionalDate(value?: string | null) {
  return String(value || '').trim();
}

async function handleSave() {
  if (!form.name?.trim()) {
    message.warning('请输入字典名称');
    return;
  }
  if (form.code && !/^[A-Za-z0-9_\-./]+$/.test(form.code.trim())) {
    message.warning('编码仅支持字母、数字、下划线、中划线、点和斜杠');
    return;
  }
  const effectiveDate = normalizeOptionalDate(form.effectiveDate);
  const expireDate = normalizeOptionalDate(form.expireDate);
  if (effectiveDate && !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) {
    message.warning('生效日期格式应为 YYYY-MM-DD');
    return;
  }
  if (expireDate && !/^\d{4}-\d{2}-\d{2}$/.test(expireDate)) {
    message.warning('失效日期格式应为 YYYY-MM-DD');
    return;
  }
  if (effectiveDate && expireDate && dayjs(expireDate).isBefore(dayjs(effectiveDate), 'day')) {
    message.warning('失效日期不能早于生效日期');
    return;
  }
  try {
    saving.value = true;
    const payload: any = {
      ...form,
      name: form.name.trim(),
      code: form.code?.trim() || '',
      categoryId: form.categoryId || '',
      archiveRequired: Number(form.archiveRequired ?? 0),
    };
    if (effectiveDate) payload.effectiveDate = effectiveDate;
    else delete payload.effectiveDate;
    if (expireDate) payload.expireDate = expireDate;
    else delete payload.expireDate;
    await saveBusinessDict(payload);
    message.success('保存成功');
    drawerApi.close();
    await Promise.all([tableApi.reload(), loadCategories(), loadSupplementalCounts()]);
  } catch (e) {
    console.error(e);
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(record: any) {
  try {
    const payload: any = {
      ...record,
      status: Number(record.status) === 1 ? 0 : 1,
    };
    if (record.effectiveDate) {
      payload.effectiveDate = String(record.effectiveDate).slice(0, 10);
    } else {
      delete payload.effectiveDate;
    }
    if (record.expireDate) {
      payload.expireDate = String(record.expireDate).slice(0, 10);
    } else {
      delete payload.expireDate;
    }
    await saveBusinessDict(payload);
    message.success('状态已更新');
    await tableApi.reload();
  } catch (e) {
    console.error(e);
  }
}

function handleDelete(record: any) {
  if (!record.id) return;
  Modal.confirm({
    title: '删除字典项',
    content: `确定删除「${record.name}」吗？删除后历史流程中已填写的内容仍会保留。`,
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        await deleteBusinessDict(record.id as string);
        message.success('删除成功');
        await Promise.all([tableApi.reload(), loadCategories(), loadSupplementalCounts()]);
      } catch (e) {
        console.error(e);
      }
    },
  });
}

function handleExport() {
  const typeLabel = (value: string) =>
    typeTabs.find((tab) => tab.value === value)?.label || value;
  const escape = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  let headers: string[];
  let lines: string[];
  if (isMasterTab.value) {
    headers = ['分类', '编码', '名称', '所属/分类', '来源', '状态'];
    lines = rows.value.map((item: MasterRow) =>
      [
        typeLabel(activeType.value),
        item.code,
        item.name,
        item.category,
        item.source,
        Number(item.status) === 1 ? '启用' : '停用',
      ]
        .map(escape)
        .join(','),
    );
  } else {
    headers = [
      '字典类型',
      '业务分类',
      '编码',
      '名称',
      '状态',
      '版本',
      '归口部门',
      '责任人',
      '生效日期',
      '失效日期',
      '排序',
      '说明',
    ];
    lines = rows.value.map((item: BusinessDictItem) =>
      [
        typeLabel(item.dictType),
        item.categoryName || '未分类',
        item.code,
        item.name,
        Number(item.status) === 1 ? '启用' : '停用',
        item.versionNo,
        item.ownerDeptName,
        item.ownerUserName,
        item.effectiveDate,
        item.expireDate,
        item.sortNo,
        item.remark,
      ]
        .map(escape)
        .join(','),
    );
  }
  const csv = [headers.map(escape).join(','), ...lines].join('\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${typeLabel(activeType.value)}${isMasterTab.value ? '主数据' : '字典'}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

onMounted(() => {
  void tableApi.reload();
  void loadCategories();
  void loadSupplementalCounts();
  void loadMasterCounts();
  void loadSystemOptions();
});
</script>

<template>
  <Page>
    <div class="flex h-full flex-col gap-3">
      <div class="flex items-start justify-between gap-4">
        <div>
          <div class="text-lg font-semibold leading-7 text-foreground">业务字典</div>
          <div class="mt-1 text-xs leading-5 text-muted-foreground">
            业务对象目录：维护表单/单据、交付物、绩效/KPI 的分类、归属、版本与属性；系统、部门、岗位、角色、人员引用主数据
          </div>
        </div>
        <Space :size="8" class="shrink-0">
          <Button :loading="loading" @click="refreshActive">
            <template #icon><IconifyIcon icon="ant-design:reload-outlined" /></template>
            刷新
          </Button>
          <Button @click="handleExport">
            <template #icon><IconifyIcon icon="ant-design:download-outlined" /></template>
            导出当前页 CSV
          </Button>
          <Button v-if="!isMasterTab" type="primary" @click="openCreate">
            <template #icon><IconifyIcon icon="ant-design:plus-outlined" /></template>
            新增字典项
          </Button>
        </Space>
      </div>

      <div class="flex flex-wrap items-center gap-1 border-b border-border pb-2">
        <template v-for="(tab, index) in typeTabs" :key="tab.value">
          <span
            v-if="index === supplementalTabs.length"
            class="mx-2 border-l border-border pl-3 text-xs text-muted-foreground"
          >
            主数据引用
          </span>
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] transition-colors"
            :class="
              activeType === tab.value
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-foreground/80 hover:bg-muted/70'
            "
            @click="switchType(tab.value)"
          >
            {{ tab.label }}
            <span
              class="rounded-full px-1.5 py-0.5 text-[11px] leading-4"
              :class="activeType === tab.value ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'"
            >
              {{ counts[tab.value] || 0 }}
            </span>
          </button>
        </template>
      </div>

      <div
        v-if="isMasterTab"
        class="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
      >
        <span>
          当前分类来自
          {{ typeTabs.find((item) => item.value === activeType)?.label }}主数据，仅用于统一查看和引用，不在业务字典重复维护。
        </span>
        <Button type="link" size="small" @click="refreshActive">刷新主数据</Button>
      </div>

      <div class="flex min-h-0 flex-1 gap-3">
        <div
          v-if="!isMasterTab"
          class="flex w-[240px] shrink-0 flex-col rounded-lg border border-border bg-card p-2"
        >
          <div class="flex items-center justify-between px-1 pb-2">
            <span class="text-sm font-semibold text-foreground">业务分类</span>
            <Button type="link" size="small" @click="categoryManageModalRef?.open()">
              管理分类
            </Button>
          </div>
          <button
            type="button"
            class="flex h-[34px] items-center justify-between rounded-md px-2 text-[13px] transition-colors"
            :class="
              !categoryFilter
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-foreground hover:bg-muted/70'
            "
            @click="handleCategorySelect('')"
          >
            <span>全部</span>
            <span
              class="min-w-[24px] rounded-[10px] px-1.5 py-0.5 text-center text-[11px] leading-4"
              :class="!categoryFilter ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'"
            >
              {{ categoryTotalCount }}
            </span>
          </button>
          <div class="min-h-0 flex-1 overflow-auto">
            <CategoryTree
              v-if="categoryTreeData.length"
              :nodes="categoryTreeData"
              :active-key="categoryFilter"
              :expanded-keys="expandedCategoryKeys"
              :show-count="true"
              variant="page"
              @select="handleCategorySelect"
              @toggle="toggleCategoryExpand"
            />
            <div v-else class="px-2 py-6 text-center text-xs text-muted-foreground">暂无分类数据</div>
          </div>
        </div>

        <div class="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <Input
              v-model:value="keyword"
              allow-clear
              :placeholder="
                isMasterTab ? '搜索名称 / 编码 / 分类' : '搜索名称 / 编码 / 分类 / 负责人 / 系统'
              "
              class="w-[280px]"
              @press-enter="handleQuery"
              @change="handleKeywordChange"
            />
            <Select
              v-if="!isMasterTab"
              v-model:value="statusFilter"
              allow-clear
              placeholder="状态"
              :options="statusOptions"
              class="w-[120px]"
              @change="handleQuery"
            />
            <Button type="primary" @click="handleQuery">查询</Button>
            <Button @click="resetFilters">重置</Button>
          </div>

          <BasicGrid class="min-h-0 flex-1">
            <template #category="{ row }">
              <span class="truncate" :title="row.categoryName || row.category">
                {{ row.categoryName || row.category || '未分类' }}
              </span>
            </template>
            <template #status="{ row }">
              <Tag :color="lifecycleInfo(row).color">{{ lifecycleInfo(row).label }}</Tag>
            </template>
            <template #masterStatus="{ row }">
              <Tag :color="Number(row.status) === 1 ? 'green' : 'default'">
                {{ Number(row.status) === 1 ? '启用' : '停用' }}
              </Tag>
            </template>
            <template #sortNo="{ row }">
              {{ row.sortNo ?? 0 }}
            </template>
            <template #archiveRequired="{ row }">
              {{ Number(row.archiveRequired) === 1 ? '需归档' : '无需归档' }}
            </template>
            <template #action="{ row }">
              <div @click.stop>
                <Space :size="2">
                  <Button type="link" size="small" @click="openEdit(row)">编辑</Button>
                  <Button type="link" size="small" @click="toggleStatus(row)">
                    {{ Number(row.status) === 1 ? '停用' : '启用' }}
                  </Button>
                  <Button type="link" size="small" danger @click="handleDelete(row)">删除</Button>
                </Space>
              </div>
            </template>
          </BasicGrid>
        </div>
      </div>

      <BasicDrawer>
        <div class="flex flex-col gap-4 px-1">
          <div class="text-sm font-semibold text-foreground">基础信息</div>
          <div class="grid grid-cols-2 gap-x-4 gap-y-3">
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">
                <span class="text-red-500">*</span>字典类型
              </label>
              <Select v-model:value="form.dictType" :options="supplementalTabs" class="w-full" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">
                <span class="text-red-500">*</span>名称
              </label>
              <Input v-model:value="form.name" :maxlength="128" placeholder="请输入字典名称" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">编码</label>
              <Input
                v-model:value="form.code"
                :maxlength="64"
                placeholder="如：FORM-CW-001，同类型唯一"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">业务分类</label>
              <BusinessCategorySelector
                :value="form.categoryId"
                placeholder="请选择业务分类（按层级选择）"
                title="选择业务分类"
                @change="handleCategoryChange"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">归口部门</label>
              <OrgSelector
                :value="ownerDeptSelectorValue"
                :multiple="false"
                select-type="2"
                title="选择归口部门"
                placeholder="请选择归口部门"
                @change="handleOwnerDeptChange"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">责任人</label>
              <PersonalSelector
                :value="ownerUserSelectorValue"
                :multiple="false"
                title="选择责任人"
                placeholder="请选择责任人"
                @change="handleOwnerUserChange"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">版本号</label>
              <Input v-model:value="form.versionNo" :maxlength="32" placeholder="如：V1.0" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">状态</label>
              <div class="flex gap-2" role="radiogroup" aria-label="字典状态">
                <label
                  v-for="option in statusOptions"
                  :key="option.value"
                  class="flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-[13px] transition-colors"
                  :class="
                    form.status === option.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-foreground hover:bg-muted/60'
                  "
                >
                  <input
                    type="radio"
                    name="dict-status"
                    :value="option.value"
                    :checked="form.status === option.value"
                    @change="form.status = option.value"
                  />
                  <span>{{ option.label }}</span>
                </label>
              </div>
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">生效日期</label>
              <DatePicker
                v-model:value="form.effectiveDate"
                value-format="YYYY-MM-DD"
                format="YYYY-MM-DD"
                placeholder="请选择生效日期"
                class="w-full"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">失效日期</label>
              <DatePicker
                v-model:value="form.expireDate"
                value-format="YYYY-MM-DD"
                format="YYYY-MM-DD"
                placeholder="请选择失效日期"
                :disabled-date="disabledExpireDate"
                class="w-full"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[13px] text-foreground">排序号</label>
              <InputNumber
                v-model:value="form.sortNo"
                :min="0"
                :max="99999"
                :precision="0"
                class="w-full"
              />
            </div>
          </div>

          <template v-if="form.dictType === 'form'">
            <div class="text-sm font-semibold text-foreground">表单/单据属性</div>
            <div class="grid grid-cols-2 gap-x-4 gap-y-3">
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">表单类型</label>
                <Select v-model:value="form.formType" :options="formTypeOptions" class="w-full" />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">模板/表单标识</label>
                <Input
                  v-model:value="form.formKey"
                  :maxlength="128"
                  placeholder="如：FORM-BUDGET-001 / formKey"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">使用场景</label>
                <Input
                  v-model:value="form.formUsageScene"
                  :maxlength="500"
                  placeholder="如：部门预算申报"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">填报角色</label>
                <Input
                  v-model:value="form.formFillRole"
                  :maxlength="255"
                  placeholder="如：部门预算员 / 财务专员"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">关联系统</label>
                <Select
                  :value="form.systemId || undefined"
                  allow-clear
                  show-search
                  option-filter-prop="label"
                  placeholder="请选择关联系统"
                  :options="systemOptions"
                  class="w-full"
                  @change="handleSystemSelectByValue"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">模板地址</label>
                <Input
                  v-model:value="form.formTemplateUrl"
                  :maxlength="500"
                  placeholder="可选：模板/表单链接"
                />
              </div>
            </div>
          </template>

          <template v-if="form.dictType === 'deliverable'">
            <div class="text-sm font-semibold text-foreground">交付物属性</div>
            <div class="grid grid-cols-2 gap-x-4 gap-y-3">
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">交付物类型</label>
                <Select
                  v-model:value="form.deliverableType"
                  :options="deliverableTypeOptions"
                  class="w-full"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">是否归档</label>
                <Select
                  v-model:value="form.archiveRequired"
                  :options="archiveOptions"
                  class="w-full"
                />
              </div>
              <div class="col-span-2 flex flex-col gap-1">
                <label class="text-[13px] text-foreground">验收标准</label>
                <Textarea
                  v-model:value="form.acceptanceCriteria"
                  :auto-size="{ minRows: 3 }"
                  :maxlength="1000"
                  show-count
                  placeholder="如：内容完整、数据口径一致、审批签字齐全"
                />
              </div>
            </div>
          </template>

          <template v-if="form.dictType === 'kpi'">
            <div class="text-sm font-semibold text-foreground">绩效/KPI 属性</div>
            <div class="grid grid-cols-2 gap-x-4 gap-y-3">
              <div class="col-span-2 flex flex-col gap-1">
                <label class="text-[13px] text-foreground">指标口径/公式</label>
                <Textarea
                  v-model:value="form.kpiFormula"
                  :auto-size="{ minRows: 2 }"
                  :maxlength="1000"
                  show-count
                  placeholder="填写指标统计口径或计算公式"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">指标单位</label>
                <Input v-model:value="form.kpiUnit" :maxlength="64" placeholder="如：%、天、万元" />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">目标值</label>
                <Input v-model:value="form.kpiTargetValue" :maxlength="255" placeholder="如：≥95%" />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">统计频率</label>
                <Select
                  v-model:value="form.kpiFrequency"
                  :options="kpiFrequencyOptions"
                  class="w-full"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[13px] text-foreground">数据来源</label>
                <Input
                  v-model:value="form.kpiDataSource"
                  :maxlength="500"
                  placeholder="如：全面预算系统 / 财务月报"
                />
              </div>
            </div>
          </template>

          <div class="text-sm font-semibold text-foreground">补充信息</div>
          <div class="flex flex-col gap-1">
            <label class="text-[13px] text-foreground">说明</label>
            <Textarea
              v-model:value="form.remark"
              :auto-size="{ minRows: 3 }"
              :maxlength="500"
              show-count
              placeholder="补充说明该字典项的适用范围或定义"
            />
          </div>
        </div>
      </BasicDrawer>

      <BusinessCategoryManageModal ref="categoryManageModalRef" @changed="handleCategoryChanged" />
    </div>
  </Page>
</template>
