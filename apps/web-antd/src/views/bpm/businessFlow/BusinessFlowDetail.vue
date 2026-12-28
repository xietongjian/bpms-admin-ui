<script lang="ts" setup>
import { onMounted, ref, shallowRef, unref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  RightOutlined,
} from '@ant-design/icons-vue';
import { BpmnViewer } from '@dragon-x/bpmn-viewer';
import { Button, Space, Tooltip } from 'ant-design-vue';

// import { BasicForm, useForm } from '@/components/Form';
import { useVbenForm } from '#/adapter/form';
import { getBusinessFlowById } from '#/api/bpm/businessFlowApply';
import { getAllParentsById } from '#/api/bpm/framework';
// import { useGo } from '@/hooks/web/usePage';
// import { useModal } from '@/components/Modal';
// import { useTabs } from '@/hooks/web/useTabs';
import ApproveHistoryModal from '#/views/flowoperation/processInst/ApproveHistoryModal.vue';

import { businessFlowApplyFormSchema } from './businessFlowApply.data';

// const go = useGo();
// const [registerApproveHistoryModal, { openModal: openApproveHistoryModal, setModalProps }] =
//   useModal();
const allParentsFrameworkAndSystem = ref<Record<string, any>[]>([]);
const currentRoute = useRoute();
const {
  query: { id, dataType },
} = unref(currentRoute);
const businessFlowApply = ref<Record<string, any>>({});
const unCollapsed = ref(true);
// const { closeCurrent } = useTabs();

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 100,
  },
  disabled: true,
  schema: businessFlowApplyFormSchema,
  showDefaultActions: false,
});

onMounted(() => {
  // 查看主表详情
  if (dataType === 'flow') {
    getBusinessFlowById({ id }).then((res) => {
      formApi.setValues({
        ...res,
        modelKey: [{ modelKey: res.modelKey, name: res.modelName }],
        ownerCode: [{ code: res.ownerCode, name: res.ownerName }],
      });
      businessFlowApply.value = res;
      loadShowHeader(res.frameworkId);
      loadSvgXml(res.diagramsInfoXml);
      // 判断修改按钮是否需要显示-判断当前状态下是否允许修改
      // 如果主表按钮不显示，则查申请表的最后一条审批记录
      // if (!res.showButton) {
      //   getBusinessFlowApplyByParams({ businessFlowId: id })
      //     .then((subRes) => {
      //       if (subRes) {
      //         // 得到有草稿的一条数据则允许编辑
      //         const subEditItems = subRes.filter((itm) => itm.status === 'CG');
      //         if (subEditItems && subEditItems[0]) {
      //           businessFlowApplySubEdit.value = subEditItems[0];
      //         }
      //       }
      //     })
      //     .finally(() => {
      //       // formTableLoading.value = false;
      //     });
      // }
    });
  }
  // else {
  //   // 查看申请表详情
  //   getBusinessFlowApplyDetailById({ id }).then((res) => {
  //     businessFlow.value = res;
  //     loadShowHeader(res.frameworkId);
  //     loadSvgXml(res.diagramsInfoXml);
  //   });
  // }
});

async function loadShowHeader(frameworkId: string) {
  const allParents = await getAllParentsById({ frameworkId });
  if (allParents) {
    const currentParent = allParents[0];
    if (currentParent.ownerCode) {
      await formApi.setValues({
        ownerCode: [
          {
            code: currentParent.ownerCode,
            name: currentParent.ownerName,
          },
        ],
        frameworkId: currentParent.id,
      });
    }
  }
  allParentsFrameworkAndSystem.value = allParents.toReversed();
}

const viewerRef = shallowRef<any>();
const approveHistoryModalRef = ref();

function loadSvgXml(xml: string) {
  viewerRef.value?.createNewProcess(xml);
}

function handleBack() {
  // closeCurrent();
  // go({ name: 'BusinessFlow' });
}

// 审批记录
function approvalRecord(record: Recordable<any>) {
  approveHistoryModalRef.value?.setData({
    processInstanceId: record.procInstId,
  });
  approveHistoryModalRef.value?.open();
}
</script>

<template>
  <Page
    auto-content-height
    fixed-height
    content-background
    content-full-height
    content-class="p-2"
    class="custom-wrapper-content [&_.ant-page-header-content]:!pt-0"
    style="overflow: hidden"
  >
    <template #headerContent>
      <div class="flex">
        <div class="w-full" style="font-size: 14px; line-height: 32px">
          <Space size="small">
            <span v-for="(item, i) in allParentsFrameworkAndSystem" :key="i">
              {{ item.name }}
              <RightOutlined />
            </span>
            <span>
              {{ businessFlowApply.name }}
            </span>
          </Space>
        </div>
        <div class="text-right">
          <Space size="middle">
            <Button @click="handleBack()" type="primary"> 返回 </Button>
            <Button
              v-if="dataType === 'flowApply' && businessFlowApply.procInstId"
              @click="approvalRecord(businessFlowApply)"
            >
              审批记录
            </Button>
          </Space>
        </div>
      </div>
      <ApproveHistoryModal ref="approveHistoryModalRef" />
    </template>

    <div class="flex h-full" style="min-height: inherit">
      <BpmnViewer ref="viewerRef" />

      <div
        class="ml-4 h-full w-1/3 shrink-0 overflow-y-auto bg-white p-2 pt-[10px] transition-[width] duration-[250ms]"
        :class="unCollapsed ? 'w-1/3' : '!w-[40px] text-center'"
      >
        <Tooltip
          :title="!unCollapsed ? '展开' : '收起'"
          @click="unCollapsed = !unCollapsed"
        >
          <span style="cursor: pointer" class="font-bold text-md cursor">
            <MenuFoldOutlined v-show="!unCollapsed" /><!-- 左箭头 -->
            <MenuUnfoldOutlined v-show="unCollapsed" /><!-- 右箭头 -->
            基本信息
          </span>
        </Tooltip>

        <BasicForm v-show="unCollapsed" class="!mt-4" />
      </div>
    </div>
  </Page>
</template>
