<script lang="ts" setup>
import { onMounted, ref, unref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  CaretDownOutlined,
  CaretUpOutlined,
  MinusOutlined,
  PlusOutlined,
  RetweetOutlined,
  RightOutlined,
} from '@ant-design/icons-vue';
import { message, Space } from 'ant-design-vue';
// import { useGo } from '@/hooks/web/usePage';
// import { useMessage } from '@/hooks/web/useMessage';
import svgPanZoom from 'svg-pan-zoom';

// import { useTabs } from '@/hooks/web/useTabs';
import { getById } from '#/api/bpm/framework';

// import { Description } from '@/components/Description/index';
import { detailSchema } from './framework.data';

const router = useRouter();
const allParentsFrameworkAndSystem = ref([]);
const svgImgCode = ref('');
const currentRoute = useRoute();
const {
  query: { id, dataType },
} = unref(currentRoute);
const businessFlowApply = ref({});
const panZoomTrigger = ref({});
const showBaseInfoVisible = ref(false);
// const { setTitle, closeCurrent } = useTabs();

onMounted(() => {
  getById({ id }).then((res) => {
    businessFlowApply.value = res;
    loadShowHeader(res?.frameworkId);
    loadSvgXml(res?.diagramsInfoXml);
  });
});

function loadShowHeader(frameworkId) {
  /* getBusinessFlowApplyByFrameworkId({frameworkId}).then(res=> {
      allParentsFrameworkAndSystem.value = res.treeNodes.reverse();
    });*/
}

function loadSvgXml(svgXml) {
  document.querySelector('#svgContainer').innerHTML = svgXml; // res为从服务器获取的xml字符串
  const svgObj = document.querySelector('#svgContainer').querySelector('svg');

  svgObj?.setAttribute('id', 'svg-trigger');
  svgObj?.setAttribute('width', '100%');
  svgObj?.setAttribute('height', '100%');

  try {
    panZoomTrigger.value = svgPanZoom('#svg-trigger');
  } catch (error) {
    console.error(error);
  }
  /*
    // 用法示例
    svgPanZoom('#svg-triger', {
      zoomEnabled: true,
      fit: true,
      controlIconsEnabled: true,
      contain:true
    });
    */
}

function handleBaseInfoVisible() {
  showBaseInfoVisible.value = !unref(showBaseInfoVisible);
  setTimeout(() => {
    const myEvent = new Event('resize');
    window.dispatchEvent(myEvent);
  }, 200);
}

function handleBack() {
  // closeCurrent();
  // go();
  router.push({ name: 'ProcessFramework' });
}
function handleSvgZoomIn() {
  try {
    panZoomTrigger.value?.zoomIn();
  } catch {
    message.error('图形加载失败！无法操作！');
  }
}
function handleSvgZoomReset() {
  try {
    panZoomTrigger.value?.resetZoom();
    panZoomTrigger.value?.fit();
    panZoomTrigger.value?.center();
  } catch {
    message.error('图形加载失败！无法操作！');
  }
}
function handleSvgZoomOut() {
  try {
    panZoomTrigger.value?.zoomOut();
  } catch {
    message.error('图形加载失败！无法操作！');
  }
}

// 编辑流程
function handleEditFlow() {
  // go("/bpm/framework/designer?id=" + businessFlow.value.id);
  router.push({
    name: 'FrameworkDesigner',
    query: { id: unref(businessFlowApply).id },
  });
}

// 审批记录
function historicalRecords() {}
/* export default defineComponent({
    components: {
      Tooltip,
      CaretUpOutlined,
      CaretDownOutlined,
      PageWrapper,
      Space,
      RightOutlined,
      Description,
      PlusOutlined,
      MinusOutlined,
      RetweetOutlined,
      OneToOneOutlined,
    },
    setup() {
      const go = useGo();
      const { createMessage } = useMessage();


      return {
        allParentsFrameworkAndSystem,
        businessFlowApply,
        detailSchema,
        svgImgCode,
        dataType,
        handleBack,
        handleEditFlow,
        historicalRecords,
        handleSvgZoomIn,
        handleSvgZoomReset,
        handleSvgZoomOut,
        handleBaseInfoVisible,
        showBaseInfoVisible,
      };
    },
  });*/
</script>
<template>
  <Page
    auto-content-height
    fixed-height
    content-background
    content-full-height
    content-class="p-2"
    class="custom-wrapper-content"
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
            <a-button @click="handleBack()" type="primary"> 返回 </a-button>
            <a-button @click="handleEditFlow()"> 修改 </a-button>
          </Space>
        </div>
      </div>
      <div class="base-info" :class="{ hide: !showBaseInfoVisible }">
        <Description
          v-if="showBaseInfoVisible"
          size="middle"
          :bordered="false"
          :column="3"
          :data="businessFlowApply"
          :schema="detailSchema"
        />
        <div class="base-info-ctrl-box">
          <div class="base-info-ctrl" @click="handleBaseInfoVisible">
            <CaretUpOutlined v-if="showBaseInfoVisible" />
            <CaretDownOutlined v-if="!showBaseInfoVisible" />
          </div>
        </div>
      </div>
    </template>
    <div
      class="content-container relative h-full overflow-hidden p-[10px] [&_.svg-controller]:absolute [&_.svg-controller]:top-[-60px] [&_.svg-controller]:z-[9] [&_.svg-controller]:m-auto [&_.svg-controller]:w-full [&_.svg-controller]:text-center [&_.svg-controller]:opacity-0 [&_.svg-controller]:transition-all [&_.svg-controller]:duration-800 [&:hover_.svg-controller]:top-[8px] [&:hover_.svg-controller]:opacity-100 [&_.svg-container]:h-full [&_.svg-container]:cursor-move"
    >
      <div class="svg-controller">
        <Space>
          <a-button shape="circle" @click="handleSvgZoomIn" type="primary">
            <PlusOutlined />
          </a-button>
          <a-button shape="circle" @click="handleSvgZoomReset" type="primary">
            <RetweetOutlined />
          </a-button>
          <a-button shape="circle" @click="handleSvgZoomOut" type="primary">
            <MinusOutlined />
          </a-button>
        </Space>
      </div>
      <div id="svgContainer" class="svg-container"></div>
    </div>
  </Page>
</template>
