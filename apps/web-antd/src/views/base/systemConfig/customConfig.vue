<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { SettingOutlined } from '@ant-design/icons-vue';
import { Collapse, Empty, Input, Spin, Switch } from 'ant-design-vue';

import { getSystemConfigListByPage } from '#/api/base/systemConfig';

import CodeEditorModal from './CodeEditorModal.vue';
import WorkbenchLayoutModal from './components/WorkbenchLayoutModal.vue';

const CollapsePanel = Collapse.Panel;
const InputSearch = Input.Search;

const ImageSuffixSn = '_IMG';
const SwitchSuffixSn = '_SWITCH';

// 与旧项目一致：仅工作台布局与表单公共样式两项支持扩展配置
const extendConfigSnList: Record<string, (item: Recordable<any>) => void> = {
  SYS_COM_WORKBENCH_LAYOUT: handleHomeDesigner,
  SYS_COM_FM_styleSheets: handleCodeEditor,
};

const keyword = ref('');
const loading = ref(false);
const configList = ref<Recordable<any>[]>([]);
const workbenchLayoutModalRef = ref();
const codeEditorModalRef = ref();

onMounted(loadSystemConfig);

async function loadSystemConfig() {
  try {
    loading.value = true;
    const res = await getSystemConfigListByPage({
      query: { pageNum: 1, pageSize: 10_000 },
      entity: { keyword: keyword.value },
    });
    configList.value = res?.rows || res?.data?.rows || [];
  } finally {
    loading.value = false;
  }
}

function isValidColor(color: any) {
  if (typeof color !== 'string') return false;
  const style = new Option().style;
  style.color = color;
  return style.color !== '';
}

function handleHomeDesigner() {
  workbenchLayoutModalRef.value.setData();
  workbenchLayoutModalRef.value.open();
}

function handleCodeEditor(item: Recordable<any>) {
  codeEditorModalRef.value.setData({ record: item });
  codeEditorModalRef.value.setState({ title: '自定义表单公共样式配置' });
  codeEditorModalRef.value.open();
}
</script>

<template>
  <Page auto-content-height title="系统配置">
    <template #description>
      <div class="w-full flex items-center justify-center">
        <InputSearch
          v-model:value="keyword"
          class="w-full 2xl:!w-1/3"
          placeholder="请输入关键字"
          enter-button
          :loading="loading"
          @search="loadSystemConfig"
        />
      </div>
    </template>
    <div class="w-full max-w-[1200px] mx-auto">
      <Spin :spinning="loading">
        <Empty v-if="configList.length <= 0" />
        <Collapse v-else :bordered="false" expand-icon-position="right">
          <CollapsePanel
            v-for="item in configList"
            :key="item.id"
            class="rounded mb-2 !border-0 !overflow-hidden bg-gray/10 hover:bg-gray/20"
          >
            <template #header>
              <span class="font-bold">{{ item.configName }}</span>
            </template>
            <template #extra>
              <SettingOutlined
                v-if="extendConfigSnList[item.configSn]"
                class="cursor-pointer"
                @click.stop="extendConfigSnList[item.configSn]?.(item)"
              />
            </template>
            <div>
              <div v-if="item.configSn.lastIndexOf(ImageSuffixSn) !== -1">
                <img
                  :src="item.configValue"
                  class="w-[400px] h-[200px] object-scale-down shadow-md"
                  :alt="item.configName"
                />
              </div>
              <div v-else-if="item.configSn.lastIndexOf(SwitchSuffixSn) !== -1">
                <Switch
                  v-model:checked="item.configValue"
                  checked-children="开"
                  un-checked-children="关"
                />
              </div>
              <div
                v-else-if="isValidColor(item.configValue)"
                class="w-20 h-8 text-center flex justify-center items-center"
                :style="{ backgroundColor: item.configValue }"
              >
                {{ item.configValue }}
              </div>
              <div v-else>{{ item.configValue }}</div>
              <p class="text-gray-500/50">备注：{{ item.remark }}</p>
            </div>
          </CollapsePanel>
        </Collapse>
      </Spin>
    </div>
    <WorkbenchLayoutModal ref="workbenchLayoutModalRef" />
    <CodeEditorModal ref="codeEditorModalRef" @success="loadSystemConfig" />
  </Page>
</template>
