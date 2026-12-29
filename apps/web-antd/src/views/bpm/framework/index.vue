<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { createVNode, nextTick, ref, shallowRef, unref } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { ColPage } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import {
  DeleteOutlined,
  DownloadOutlined,
  ExclamationCircleOutlined,
  FormOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MoreOutlined,
  NodeIndexOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  Descriptions,
  Dropdown,
  Menu,
  MenuItem,
  message,
  Modal,
  Space,
  Spin,
  Tooltip,
} from 'ant-design-vue';

import {
  deleteByIds,
  downloadFrameWorkTemplate,
  getById,
  moveFramework,
} from '#/api/bpm/framework';
import { IntegralDesigner } from '#/components/LogicFlowDesigner';
import { PerEnum } from '#/enums/perEnum';
import { downloadByUrl } from '#/utils/file/download';
import BpmFrameWorkTree from '#/views/bpm/components/BpmFrameWorkTree.vue';
import FrameworkDesignerModal from '#/views/bpm/framework/FrameworkDesignerModal.vue';
import FrameworkUploadModal from '#/views/bpm/framework/FrameworkUploadModal.vue';

import { detailSystemViewSchema, detailViewSchema } from './framework.data';

import '#/assets/hilight-js/index.css';
import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css';

const { isDark } = usePreferences();
const router = useRouter();

const DescriptionsItem = Descriptions.Item;
const PerPrefix = 'ProcessFramework:';

const frameworkDesignerModalRef = ref();
const frameworkUploadModalRef = ref();

const { hasAccessByCodes } = useAccess();
const frameworkInfo = ref<Record<string, any>>({});
const treeLoading = ref<boolean>(false);
const collapseBaseInfo = ref(false);
const previewLoading = ref(false);

const selectedNode = ref<Recordable<any>>({});
const currentNode = shallowRef<Recordable<any>>();
const basicTreeRef = shallowRef<any>();
const framePageRef = shallowRef<any>();

async function handleFrameworkDesignerModalSuccess(data) {
  if (data.id) {
    await basicTreeRef.value?.fetch();
    currentNode.value = basicTreeRef.value?.findTreeNode(
      (item) => item.id === data.id,
    );
    basicTreeRef.value?.handleSelect(data);
    doPreview();
  }
}
// 创建体系
function handleCreateSystem() {
  frameworkDesignerModalRef.value.setData({ type: 'system' }).open();
  setModalBaseProps();
}
function goBusinessModeling() {
  void router.push({ path: '/bpm/businessFlow' });
}
function goOverview() {
  void router.push({ path: '/bpm/flowOverview' });
}
// 模板下载
function handleDownloadTemplate() {
  downloadFrameWorkTemplate().then((res) => {
    downloadByUrl({
      url: URL.createObjectURL(res.data),
      fileName: '架构导入模板.xlsx',
    });
  });
}

function setModalBaseProps() {
  // setFrameworkDesignerModalProps({
  //   title: `创建体系`,
  //   bodyStyle: { padding: '0px', margin: '0px' },
  //   defaultFullscreen: true,
  //   maskClosable: false,
  //   centered: true,
  //   showOkBtn: false,
  //   showCancelBtn: false,
  //   draggable: false,
  //   canFullscreen: false,
  //   closable: false,
  //   destroyOnClose: true,
  // });
}

function validatePermission(node) {
  return (
    (hasAccessByCodes([PerPrefix + PerEnum.ADD]) && node.extra?.type === '1') ||
    hasAccessByCodes([PerPrefix + PerEnum.UPDATE]) ||
    hasAccessByCodes([PerPrefix + PerEnum.DELETE])
  );
}

function handleEditFramework(record: Recordable<any>) {
  if (!hasAccessByCodes([PerPrefix + PerEnum.UPDATE])) {
    message.warn('无操作权限，请联系管理员！');
    return;
  }
  const type = record.type === '1' ? 'system' : 'framework';
  // openFrameworkDesignerModal(true, { type, id: record.id });
  frameworkDesignerModalRef.value.setData({ type, id: record.id }).open();
  setModalBaseProps();
}

function handleUploadFramework(node) {
  // openFrameworkUploadModal(true, node);
  frameworkUploadModalRef.value.setData(node).open();
}

function handleCreateChild(record: Recordable<any>) {
  if (!hasAccessByCodes([PerPrefix + PerEnum.ADD])) {
    message.warn('无操作权限，请联系管理员！');
    return;
  }
  // openFrameworkDesignerModal(true, { type: 'framework', pid: record.id });
  frameworkDesignerModalRef.value
    .setData({ type: 'framework', pid: record.id })
    .open();

  setModalBaseProps();
}

function handleDeleteFramework(record: Recordable<any>) {
  if (!hasAccessByCodes([PerPrefix + PerEnum.DELETE])) {
    message.warn('无操作权限，请联系管理员！');
    return;
  }
  Modal.confirm({
    icon: createVNode(ExclamationCircleOutlined),
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    content: `确定要删除【${record.name}】流程吗？`,
    onOk: async () => {
      try {
        const { success, msg, data } = await deleteByIds([record.id]);
        if (success) {
          message.success(msg);
          await basicTreeRef.value?.handleDelete(record);
        } else {
          message.error(msg);
        }
      } catch (error) {
        console.error(error);
      }
    },
  });
}

function handleSelect(node) {
  if (selectedNode.value.id === node.id) {
    return;
  }
  currentNode.value = node;
  doPreview();
}

function validateDrag({ node, event }) {
  if (node.extra.type !== '2') {
    event.preventDefault?.();
  }
}
async function handleDrop({ node, dragNode, dropPosition }) {
  treeLoading.value = true;
  try {
    // 设置相关请求参数
    const id: string = dragNode.id;
    let pid: string;
    // s1: 拖到根节点，不管层级一律作为子级
    if (node.extra.type === '1') {
      pid = node.id;
    } else {
      // s2/s3: inside 取当前节点 id，否则共享父级节点
      pid = dropPosition === 'inside' ? node.id : node.parentId;
    }

    if (dragNode.parentId === pid) {
      return;
    }

    await moveFramework({ id, pid });
    await basicTreeRef.value.fetch();

    treeLoading.value = false;
  } catch {
    treeLoading.value = false;
  }
}

function doPreview() {
  previewLoading.value = true;
  getById({ id: currentNode.value?.id })
    .then((res) => {
      frameworkInfo.value = res;
      // loadShowHeader(res.frameworkId);
      nextTick(() => {
        loadSvgXml(res.diagramsInfoXml);
      });
      collapseBaseInfo.value = true;
    })
    .finally(() => {
      previewLoading.value = false;
    });
}

function loadSvgXml(xml: string) {
  let graphData = {};
  try {
    graphData = JSON.parse(xml || '{}');
  } catch (error) {
    console.error(error);
  }
  setTimeout(() => {
    try {
      // framePageRef.value?.provideInstance?.resetZoom();
      framePageRef.value?.importNewData(graphData);
      // framePageRef.value?.provideInstance?.translateCenter();
    } catch (error) {
      console.error(error);
    }
  }, 20);
}

async function reloadFrameworkTree() {
  // 可能存在重复导入，导致覆盖其他体系下架构问题，所以需要刷新整棵树
  // await basicTreeRef.value?.handleReload(node);
  // await basicTreeRef.value?.handleOpen(node);
  await basicTreeRef.value?.fetch();
}

function handleCollapseBaseInfo() {
  collapseBaseInfo.value = !unref(collapseBaseInfo);
}
</script>

<template>
  <ColPage
    :left-max-width="50"
    :left-min-width="10"
    :left-width="20"
    :split-handle="false"
    :split-line="false"
    :resizable="true"
    :left-collapsible="false"
    :auto-content-height="true"
    content-class="h-full"
  >
    <template #left>
      <BpmFrameWorkTree
        ref="basicTreeRef"
        draggable
        searchable
        :max-level="2"
        @select="handleSelect"
        @dragstart="validateDrag"
        @drop="handleDrop"
      >
        <template #header>
          <Tooltip title="业务全景">
            <Button size="small" type="text" @click="goOverview">
              <NodeIndexOutlined />
              <span class="ml-1">业务全景</span>
            </Button>
          </Tooltip>
          <Tooltip v-access:code="PerPrefix + PerEnum.ADD" title="新增公司架构">
            <Button type="primary" size="small" @click="handleCreateSystem">
              <PlusOutlined />
            </Button>
          </Tooltip>
          <Tooltip
            v-access:code="PerPrefix + PerEnum.ADD"
            title="下载架构导入模板"
          >
            <Button
              class="ml-2"
              type="primary"
              size="small"
              @click="handleDownloadTemplate"
            >
              <DownloadOutlined />
            </Button>
          </Tooltip>
        </template>

        <template #actions="{ node }">
          <Tooltip
            v-access:code="PerPrefix + PerEnum.ADD"
            :title="node.extra.type === '1' ? '新增架构' : '新增子架构'"
          >
            <PlusOutlined
              class="cursor-pointer text-[#536dfe]"
              @click.stop="handleCreateChild(node)"
            />
          </Tooltip>
          <Dropdown trigger="hover" v-if="validatePermission(node)">
            <Button type="link" size="small">
              <MoreOutlined class="icon-more" />
            </Button>
            <template #overlay>
              <Menu>
                <MenuItem
                  v-if="node.extra.type === '1'"
                  v-access:code="PerPrefix + PerEnum.ADD"
                >
                  <div @click.stop="handleUploadFramework(node)">
                    <PlusOutlined class="mr-2 cursor-pointer text-[#536dfe]" />
                    <span>批量导入</span>
                  </div>
                </MenuItem>
                <MenuItem v-access:code="PerPrefix + PerEnum.UPDATE">
                  <div @click.stop="handleEditFramework(node)">
                    <FormOutlined class="mr-2 cursor-pointer text-[#536dfe]" />
                    <span>编辑</span>
                  </div>
                </MenuItem>
                <MenuItem v-access:code="PerPrefix + PerEnum.DELETE">
                  <span @click="handleDeleteFramework(node)">
                    <DeleteOutlined
                      class="mr-2 cursor-pointer text-[#ed6f6f]"
                    />
                    <span>删除</span>
                  </span>
                </MenuItem>
              </Menu>
            </template>
          </Dropdown>
        </template>
      </BpmFrameWorkTree>
    </template>
    <div class="h-full">
      <div class="shrink-0 h-full" v-loading="previewLoading">
        <div
          v-if="!frameworkInfo.id"
          class="flex h-full flex-col items-center justify-center bg-card p-6 text-center"
        >
          <div
            class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-2xl text-primary"
          >
            <NodeIndexOutlined />
          </div>
          <div class="text-base font-semibold text-foreground">
            请选择左侧体系/架构进行预览
          </div>
          <div class="mt-1 max-w-[480px] text-xs text-muted-foreground">
            选择左侧体系或架构后，可查看架构图、流程图与基本信息；也可以直接新建体系或进入业务建模。
          </div>
          <Space :size="8" class="mt-4" wrap>
            <Button
              v-access:code="PerPrefix + PerEnum.ADD"
              type="primary"
              size="small"
              @click="handleCreateSystem"
            >
              <template #icon><PlusOutlined /></template>
              新建体系
            </Button>
            <Button size="small" @click="goBusinessModeling">
              进入业务建模
            </Button>
            <Button size="small" @click="goOverview">查看业务全景</Button>
          </Space>
        </div>
        <div v-if="frameworkInfo.id" class="flex h-full">
          <div class="relative h-full w-full overflow-hidden bg-card p-[10px]">
            <IntegralDesigner
              ref="framePageRef"
              translate-prefix="logicflow.base."
              :editable="false"
              :theme="isDark ? 'dark' : 'light'"
            />
            <div class="text-center leading-[200px]">
              <Spin tip="加载中..." />
            </div>
          </div>

          <div
            class="ml-2 w-[600px] shrink-0 overflow-y-auto bg-card p-2 pt-[10px] transition-[width] duration-[250ms]"
            :class="collapseBaseInfo ? '!w-[50px] text-center' : 'w-[600px]'"
          >
            <Tooltip
              :title="collapseBaseInfo ? '展开' : '收起'"
              @click="handleCollapseBaseInfo"
            >
              <span class="cursor-pointer text-md font-bold">
                <MenuFoldOutlined v-show="collapseBaseInfo" /><!-- 左箭头 -->
                <MenuUnfoldOutlined v-show="!collapseBaseInfo" /><!-- 右箭头 -->
                基本信息
              </span>
            </Tooltip>

            <Descriptions
              class="mt-2 p-4"
              v-if="!collapseBaseInfo"
              size="middle"
              :bordered="false"
              :column="1"
              :data="frameworkInfo"
              :schema="
                frameworkInfo.type === '1'
                  ? detailSystemViewSchema
                  : detailViewSchema
              "
            >
              <template
                v-for="item in frameworkInfo.type === '1'
                  ? detailSystemViewSchema
                  : detailViewSchema"
                :key="item.fieldName || item.label"
              >
                <DescriptionsItem :label="item.label">
                  {{ frameworkInfo[item.fieldName] }}
                </DescriptionsItem>
              </template>
            </Descriptions>
          </div>
        </div>
      </div>
    </div>

    <FrameworkDesignerModal
      ref="frameworkDesignerModalRef"
      @success="handleFrameworkDesignerModalSuccess"
    />
    <FrameworkUploadModal
      ref="frameworkUploadModalRef"
      @success="reloadFrameworkTree"
    />
  </ColPage>
</template>
