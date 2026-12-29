<script setup lang="ts">
import type { VxeGridProps } from '#/adapter/vxe-table';

import { computed, nextTick, ref, shallowRef } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import { BpmnViewer } from '@dragon-x/bpmn-viewer';
import { message, RadioGroup } from 'ant-design-vue';
import NavigatedViewer from 'bpmn-js/lib/NavigatedViewer';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  addActivityFormItemDef,
  deleteActivityFormItemDef,
  getActivityFormItemDefsByProcDefIdAndActivityId,
  loadXmlByProcessDefinitionId,
} from '#/api/flowoperation/processDefinition';

defineOptions({ name: 'EditActivityFormPermissionModal' });

const { isDark } = usePreferences();
const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const selectedActivityIds = shallowRef<string[]>([]);
const selectedActivityName = ref('');
const procDefId = ref('');
const procDefKey = ref('');
const navigatedViewer = shallowRef<NavigatedViewer>();
const bpmnViewer = shallowRef<any>();

const operationItems = [
  { label: '必填', value: 3 },
  { label: '可编辑', value: 2 },
  { label: '只读', value: 1 },
  { label: '隐藏', value: 0 },
];

const gridOptions: VxeGridProps = {
  columns: [
    { title: '字段名称', field: 'labelName', align: 'left' },
    {
      title: '操作',
      field: 'operation',
      width: 250,
      align: 'center',
      slots: { default: 'operation' },
    },
  ],
  height: 400,
  border: false,
  pagerConfig: { enabled: false },
  toolbarConfig: { enabled: false },
  proxyConfig: {
    autoLoad: false,
    ajax: {
      query: async () => {
        const activityId = selectedActivityIds.value[0];
        if (!activityId || !procDefId.value) return { rows: [], total: 0 };
        const res = await getActivityFormItemDefsByProcDefIdAndActivityId({
          procDefId: procDefId.value,
          activityId,
        });
        const rows = res || [];
        return { rows, total: rows.length };
      },
    },
  },
};

const [BasicGrid, gridApi] = useVbenVxeGrid({ gridOptions });

async function clearGridData() {
  await nextTick();
  gridApi.grid?.loadData?.([]);
}

function handleViewerInit(v: any) {
  navigatedViewer.value = v;
  v.on('element.click', 1000, ({ element }: any) => {
    setTimeout(() => handleSelectElement(element), 40);
    return false;
  });
}

function handleSelectElement(element: any) {
  const selection = navigatedViewer.value?.get('selection') as any;
  if (selectedActivityIds.value.includes(element.id)) {
    selection?.deselect(element);
    selectedActivityIds.value = [];
    selectedActivityName.value = '';
    void clearGridData();
    return;
  }
  selection?.select([element]);
  selectedActivityIds.value = [element.id];

  if (element.type === 'bpmn:UserTask') {
    selectedActivityName.value = element.businessObject?.name || '';
    gridApi.query();
  } else {
    void clearGridData();
  }
}

const [BasicModal, modalApi] = useVbenModal<Record<string, any>>({
  showConfirmButton: false,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  onOpenChange: async (isOpen: boolean) => {
    if (!isOpen) return;
    const data = modalApi.getData() || {};
    const record = data.record || {};
    modalApi.setState({ title: data.title || '编辑表单字段权限' });
    procDefId.value = record.id || '';
    procDefKey.value = record.key || '';
    selectedActivityIds.value = [];
    selectedActivityName.value = '';
    await clearGridData();
    try {
      modalApi.setState({ loading: true });
      const modelXml = await loadXmlByProcessDefinitionId({
        processDefinitionId: record.id,
      });
      await bpmnViewer.value?.createNewProcess(modelXml);
    } catch (error) {
      console.error(error);
    } finally {
      modalApi.setState({ loading: false });
    }
  },
});

async function handleEditPermission(record: any) {
  const activityId = selectedActivityIds.value[0];
  if (!activityId) {
    message.warning('请先选择节点');
    return;
  }
  const params = {
    procDefId: procDefId.value,
    activityId,
    operateType: record.operateType,
    formInfoDefId: record.formInfoDefId,
    formItemDefId: record.id,
    activityName: selectedActivityName.value,
    labelName: record.labelName,
    fieldName: record.fieldName,
    formCode: procDefKey.value,
  };
  const res =
    record.operateType === 1
      ? await deleteActivityFormItemDef(params)
      : await addActivityFormItemDef(params);
  if (res?.success) {
    message.success(res.msg);
  } else {
    message.error(res?.msg || '操作失败');
  }
}
defineExpose(modalApi);
</script>

<template>
  <BasicModal class="w-[80%]">
    <div class="flex h-[500px] w-full flex-row">
      <div class="relative min-w-0 flex-1 border">
        <BpmnViewer
          ref="bpmnViewer"
          :toolbar="false"
          local="zh_CN"
          translate-prefix="bpmn.information."
          :theme="getTheme"
          @viewer-init="handleViewerInit"
        />
      </div>
      <div class="w-[420px] flex flex-col">
        <div class="p-2">节点名称：{{ selectedActivityName || '-' }}</div>
        <div class="min-h-0 flex-1">
          <BasicGrid>
            <template #operation="{ row }">
              <RadioGroup
                v-model:value="row.operateType"
                button-style="solid"
                option-type="button"
                size="small"
                :options="operationItems"
                @change="handleEditPermission(row)"
              />
            </template>
          </BasicGrid>
        </div>
      </div>
    </div>
  </BasicModal>
</template>
