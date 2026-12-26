<script lang="ts" setup>
import { onMounted, ref, nextTick } from 'vue';
import { Page, useVbenForm, useVbenModal } from '@vben/common-ui';
import {
  Input,
  message,
  Popconfirm,
  Collapse,
} from 'ant-design-vue';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons-vue';
import { useSortable } from '@vben/hooks';
import {
  getActivityMarkerList,
  saveActivityMarker,
  deleteActivityMarker,
  updateActivityMarkerSort,
} from '#/api/flowsetting/extend';

const activityMarkerList = ref<any[]>([]);
const activityMarkerSortableListRef = ref<HTMLElement>();

const [MarkerForm, markerFormApi] = useVbenForm({
  commonConfig: { labelWidth: 100 },
  showDefaultActions: false,
  schema: [
    { component: 'Input', fieldName: 'id', hide: true },
    {
      component: 'Input',
      fieldName: 'markerName',
      label: '标签名称',
      rules: 'required',
    },
    {
      component: 'ColorPicker',
      fieldName: 'markerColor',
      label: '颜色',
    },
    {
      component: 'Switch',
      fieldName: 'status',
      label: '状态',
      defaultValue: true,
      componentProps: { checkedChildren: '启用', unCheckedChildren: '禁用' },
    },
  ],
});

const [MarkerModal, markerModalApi] = useVbenModal({
  showCancelButton: false,
  showConfirmButton: true,
  confirmText: '确定',
  onOpenChange: async (isOpen) => {
    if (isOpen) {
      const data = markerModalApi.getData() as { record: any } | undefined;
      await markerFormApi.resetForm();
      if (data?.record) {
        markerFormApi.setValues({
          ...data.record,
          // 后端 status 为 1/0，Switch 需要布尔值
          status: data.record.status === 1,
        });
      }
    }
  },
  onConfirm: async () => {
    const { valid } = await markerFormApi.validate();
    if (!valid) return;
    const values = await markerFormApi.getValues();
    // 状态为 Switch 布尔值，转换为 1/0
    values.status = values.status ? 1 : 0;
    markerModalApi.setState({ confirmLoading: true });
    try {
      await saveActivityMarker(values);
      message.success('保存成功');
      markerModalApi.close();
      await fetchMarkers();
    } catch {
      // 保存失败由请求层提示，这里静默处理
    } finally {
      markerModalApi.setState({ confirmLoading: false });
    }
  },
});

async function fetchMarkers() {
  try {
    activityMarkerList.value = await getActivityMarkerList();
  } catch {
    activityMarkerList.value = [];
  }
}

function handleAddActivityMarker() {
  markerModalApi.setData({ record: null });
  markerModalApi.setState({ title: '新增标记' });
  markerModalApi.open();
}

function handleEditActivityMarker(item: any) {
  markerModalApi.setData({ record: item });
  markerModalApi.setState({ title: '编辑标记' });
  markerModalApi.open();
}

async function handleDeleteActivityMarker(item: any) {
  await deleteActivityMarker({ id: item.id });
  message.success('删除成功');
  await fetchMarkers();
}

function initActivityMarkerSort() {
  const container = activityMarkerSortableListRef.value;
  if (!container) return;
  const { initializeSortable } = useSortable(container, {
    animation: 150,
    handle: '.my-handle',
    onEnd: (evt: any) => {
      const { newIndex, oldIndex } = evt;
      if (
        oldIndex === undefined ||
        newIndex === undefined ||
        oldIndex === newIndex
      ) {
        return;
      }
      const movedItem = activityMarkerList.value.splice(oldIndex, 1)[0];
      activityMarkerList.value.splice(newIndex, 0, movedItem);
      nextTick(() => {
        updateActivityMarkerSort(activityMarkerList.value);
      });
    },
  });
  initializeSortable();
}

onMounted(() => {
  fetchMarkers();
  nextTick(() => {
    initActivityMarkerSort();
  });
});
</script>

<template>
  <Page>
    <div class="p-4">
      <Collapse :default-active-key="['1', '2']">
        <Collapse.Panel key="1" header="任务节点标签配置">
          <div class="flex flex-wrap gap-3 p-4">
            <div ref="activityMarkerSortableListRef" class="flex flex-wrap gap-3">
              <div
                v-for="item in activityMarkerList"
                :key="item.id"
                class="my-handle group relative h-10 border border-gray-300 rounded-(--radius) flex cursor-move items-center justify-center px-6 hover:border-blue-400"
              >
                <span :style="{ color: item.markerColor }">
                  {{ item.markerName }}
                </span>
                <div
                  class="absolute -top-4 -right-2 gap-x-1 hidden group-hover:flex"
                >
                  <span
                    class="cursor-pointer block p-1 text-blue-500"
                    @click="handleEditActivityMarker(item)"
                    ><EditOutlined
                  /></span>
                  <Popconfirm
                    title="确定要删除吗？"
                    ok-text="删除"
                    cancel-text="取消"
                    :ok-button-props="{ danger: true }"
                    @confirm="handleDeleteActivityMarker(item)"
                  >
                    <span class="cursor-pointer block p-1 text-red-500"
                      ><DeleteOutlined
                    /></span>
                  </Popconfirm>
                </div>
              </div>
            </div>
            <div
              class="h-10 border border-dotted border-gray-300 rounded-(--radius) flex items-center justify-center px-6 cursor-pointer hover:border-blue-500 hover:text-blue-500"
              @click="handleAddActivityMarker"
            >
              <PlusOutlined class="mr-2 text-gray-400" />
              <span class="text-gray-500">新增标记</span>
            </div>
          </div>
        </Collapse.Panel>

        <Collapse.Panel key="2" header="流程编号生成规则配置">
          <div class="p-4">
            <Input
              placeholder="流程编号生成规则表达式，如：PROCESS-{yyyyMMdd}-{seq}"
              style="max-width: 600px"
            />
          </div>
        </Collapse.Panel>
      </Collapse>
    </div>
    <MarkerModal><MarkerForm /></MarkerModal>
  </Page>
</template>
