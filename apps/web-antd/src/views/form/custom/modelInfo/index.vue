<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import type { VxeGridListeners, VxeGridProps } from '#/adapter/vxe-table';

import { ref, unref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { ColPage } from '@vben/common-ui';

import { PictureFilled } from '@ant-design/icons-vue';
import { Avatar, Button, message, Popconfirm, Tooltip } from 'ant-design-vue';

import { useVbenVxeGrid, VbenTableAction } from '#/adapter/vxe-table';
import { downloadFormBpmn } from '#/api/flowable/bpmn/modelInfo';
import {
  deployForm,
  getCustomPagerModel,
  stopForm,
} from '#/api/form/customForm';
import { PerEnum } from '#/enums/perEnum';
import { downloadBlob } from '#/utils/file/download';
import BpmnModelStatus from '#/views/components/common/widgets/BpmnModelStatus.vue';
import FlowCategoryTree from '#/views/components/leftTree/FlowCategoryTree.vue';
import { BpmnPreviewModal } from '#/views/components/preview';
import BpmnDesignerModal from '#/views/form/components/BpmnDesignerModal.vue';
import CopyModelInfoModal from '#/views/form/components/CopyModelInfoModal.vue';
import TaskFormDesignerModal from '#/views/form/components/TaskFormDesignerModal.vue';

import { columns, searchFormSchema } from './modelInfo.data';

const PerPrefix = 'Custom:';
const router = useRouter();

const bpmnDesignerModalRef = ref();
  const copyModelInfoModalRef = ref();
  const bpmnPreviewModalRef = ref();

const currentModelInfo = ref<Recordable<any>>({});
const currentCategory = ref<Recordable<any>>({});
const showPublishBtn = ref(false);
const showStopBtn = ref(false);

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitOnEnter: true,
  commonConfig: {
    labelWidth: 60,
  },
  wrapperClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  actionWrapperClass: 'pl-2 !justify-end md:!justify-start',
  actionPosition: 'left',
  actionLayout: 'inline',
  resetButtonOptions: {
    show: false,
  },
  schema: searchFormSchema,
};

const gridOptions: VxeGridProps = {
  columns,
  columnConfig: { resizable: true },
  height: 'auto',
  border: false,
  keepSource: true,
  autoResize: false,
  stripe: true,
  round: false,
  showOverflow: false,
  radioConfig: {
    highlight: true,
    labelField: 'name',
    trigger: 'row',
  },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        currentModelInfo.value = {};
        formValues.categoryCode = unref(currentCategory)?.code;
        return await getCustomPagerModel({
          query: {
            pageNum: page.currentPage,
            pageSize: page.pageSize,
          },
          entity: formValues || {},
        });
      },
    },
  },
};

const gridEvents: VxeGridListeners = {
  radioChange: ({ row }) => {
    clickRow(row);
  },
};

const [BasicTable, tableApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
  gridEvents,
});

watch(
  () => unref(currentModelInfo),
  (v) => {
    if (v.modelKey) {
      showPublishBtn.value = true;
      showStopBtn.value = true;
    } else {
      showPublishBtn.value = false;
      showStopBtn.value = false;
    }
  },
);

function handleCreate() {
  if (!unref(currentCategory).code) {
    message.warning('请选择分类！', 2);
    return;
  }

  bpmnDesignerModalRef.value.setData({
    modelKey: '',
    modelId: '',
    formType: 'custom',
    categoryCode: unref(currentCategory).code,
  });
  bpmnDesignerModalRef.value.open();
}

function createActions(record: Recordable<any>) {
  return [
    {
      auth: [PerPrefix + PerEnum.UPDATE],
      icon: 'clarity:note-edit-line',
      tooltip: '修改',
      onClick: handleEdit.bind(null, record),
    },
    {
      icon: 'ant-design:partition-outlined',
      tooltip: '流程图预览',
      onClick: handleBpmnPreview.bind(null, record.modelKey),
    },
    {
      icon: 'ant-design:cloud-download-outlined',
      tooltip: '下载',
      onClick: handleDownload.bind(null, record),
    },
  ];
}

async function handleDownload(record: Recordable<any>) {
  try {
    const res = await downloadFormBpmn(record.modelKey);
    downloadBlob(res, `${record.name || record.modelKey}.zip`);
  } catch (error) {
    console.error(error);
    message.error('下载失败');
  }
}

function handleBpmnPreview(modelKey: string) {
  bpmnPreviewModalRef.value.setData({ modelKey }).open();
}

function handleEdit(record: Recordable<any>) {
  const { modelKey, modelId, categoryCode } = record;
  const query = { modelKey, modelId, categoryCode, formType: 'custom' };
  bpmnDesignerModalRef.value.setData(query);
  bpmnDesignerModalRef.value.open();
}

// 复制
function handleCopy() {
  const selectedRow = tableApi.grid.getRadioRecord();
  if (!selectedRow) {
    message.warn('请选择行！');
    return;
  }
  copyModelInfoModalRef.value.setData(selectedRow);
  copyModelInfoModalRef.value.open();
  copyModelInfoModalRef.value.setState({
    title: `复制【${selectedRow.name}】表单、流程`,
  });
}

async function publish(modelKey: string) {
  try {
    const { success, msg } = await deployForm(modelKey);
    if (success) {
      message.success(msg, 2);
      tableApi.reload();
    } else {
      message.error(msg, 2);
    }
  } catch (error) {
    console.error(error);
  }
}

async function stop(modelKey: string) {
  try {
    const { success, msg } = await stopForm(modelKey);
    if (success) {
      message.success(msg, 2);
      tableApi.reload();
    } else {
      message.error(msg, 2);
    }
  } catch (error) {
    console.error(error);
  }
}

async function handlePublish(record: Recordable<any>) {
  if (record.modelKey) {
    return publish(record.modelKey);
  } else {
    const selectedRow = tableApi.grid.getRadioRecord();

    if (!selectedRow) {
      message.warn('请选择行！');
      return;
    }
    return publish(selectedRow.modelKey);
  }
}

async function handleStop(record: Recordable<any>) {
  if (record.modelKey) {
    return stop(record.modelKey);
  } else {
    const selectedRow = tableApi.grid.getRadioRecord();
    if (!selectedRow) {
      message.warn('请选择行！');
      return;
    }
    return stop(selectedRow.modelKey);
  }
}

function handleSuccess() {
  tableApi.reload();
}

function handleBpmnDesignerModalSuccess() {
  tableApi.query();
}

function changePublishStopBtnShow(status) {
  if (status === 2) {
    showPublishBtn.value = true;
  } else {
    showPublishBtn.value = false;
  }
  if (status === 3 || status === 2) {
    showStopBtn.value = true;
  } else {
    showStopBtn.value = false;
  }
}

function clickRow(row: Recordable<any>) {
  if (row) {
    changePublishStopBtnShow(row.status);
    currentModelInfo.value = row;
  } else {
    changePublishStopBtnShow(0);
    currentModelInfo.value = {};
  }
}

async function handleSelect(node: any) {
  currentCategory.value = node;
  tableApi.reload();
}

function handleTaskFormSuccess() {
  tableApi.reload();
}
</script>
<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="15"
    :split-handle="false"
    :split-line="false"
    :resizable="true"
    :left-collapsible="false"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <FlowCategoryTree @select="handleSelect" />
    </template>
    <div class="h-full">
      <BasicTable>
        <template #toolbar-tools>
          <div class="flex flex-row gap-2">
            <div v-access:code="PerPrefix + PerEnum.PUBLISH">
              <Tooltip placement="bottom">
                <template #title>
                  <span>只有状态为【待发布】的数据才能发布</span>
                </template>
                <Popconfirm
                  :title="`确定要发布【${currentModelInfo.name}】流程吗？`"
                  @confirm="handlePublish"
                  :disabled="!showPublishBtn"
                >
                  <Button :disabled="!showPublishBtn" type="primary">
发布
</Button>
                </Popconfirm>
              </Tooltip>
            </div>

            <div v-access:code="PerPrefix + PerEnum.PUBLISH">
              <Tooltip placement="bottom">
                <template #title>
                  <span>只有状态为【待发布/已发布】的数据才能停用</span>
                </template>
                <Popconfirm
                  :title="`确定要停用【${currentModelInfo.name}】流程吗？`"
                  @confirm="handleStop"
                  :disabled="!showStopBtn"
                  :ok-button-props="{ danger: true }"
                >
                  <Button :disabled="!showStopBtn" type="primary" danger>
停用
</Button>
                </Popconfirm>
              </Tooltip>
            </div>

            <Button
              v-access:code="PerPrefix + PerEnum.ADD"
              type="primary"
              @click="handleCreate"
            >
              新建
</Button>
            <Button
              v-access:code="PerPrefix + PerEnum.ADD"
              type="primary"
              @click="handleCopy"
            >
              复制
</Button>
          </div>
        </template>
        <template #action="{ row }">
          <VbenTableAction :actions="createActions(row)" />
        </template>
        <template #name="{ row }">
          <Avatar :src="row.modelIcon">
            <template #icon>
              <PictureFilled />
            </template>
          </Avatar>
          {{ row.name }}
        </template>
        <template #appName="{ row }">
          <span v-if="!row.appName">未设置</span>
          <Tooltip v-else placement="top" :mouse-enter-delay="0.3">
            <template #title> {{ row.appName }}【{{ row.appSn }}】</template>
            {{ row.appName }}
          </Tooltip>
        </template>
        <template #statusName="{ row }">
          <BpmnModelStatus :status="row.status" :status-name="row.statusName" />
        </template>
      </BasicTable>
    </div>
    <CopyModelInfoModal
      ref="copyModelInfoModalRef"
      @success="handleSuccess"
      form-type="custom"
    />
    <TaskFormDesignerModal
      ref="taskFormDesignerModalRef"
      @success="handleTaskFormSuccess"
    />
    <BpmnPreviewModal ref="bpmnPreviewModalRef" />
    <BpmnDesignerModal
      ref="bpmnDesignerModalRef"
      @success="handleBpmnDesignerModalSuccess"
    />
  </ColPage>
</template>
