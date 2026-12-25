<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { ArrowsAltOutlined, ShrinkOutlined } from '@ant-design/icons-vue';
import { message, TypographyLink } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  getDocCateTreeData,
  saveOrUpdateDocManage,
} from '#/api/base/docManage';

import MarkdownEditor from './components/MarkdownEditor.vue';
import { docManageFormSchema } from './docManage.data';

const emit = defineEmits<{ success: [] }>();

const title = ref('新建文档');
const maximizedWindow = ref(false);

const [BasicDrawer, drawerApi] = useVbenDrawer({
  destroyOnClose: true,
  onCancel() {
    drawerApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const values = drawerApi.getData<Record<string, any>>();
    if (!values) return;
    const record = values.record || {};
    title.value = record.id ? `编辑文档 - ${record.title}` : '新建文档';
    maximizedWindow.value = false;
    drawerApi.setState({ title: title.value });
    await formApi.reset();
    const categoryTreeData = await getDocCateTreeData();
    await formApi.updateSchema([
      {
        fieldName: 'docCateId',
        componentProps: {
          treeData: categoryTreeData,
          fieldNames: { label: 'cateName', value: 'id' },
        },
      },
    ]);
    await formApi.setValues(record);
    drawerApi.setState({ loading: false, confirmLoading: false });
  },
  onConfirm() {
    void handleSubmit();
  },
});

const [BasicForm, formApi] = useVbenForm({
  showDefaultActions: false,
  layout: 'horizontal',
  schema: docManageFormSchema,
  wrapperClass: 'grid-cols-1',
});

function handleChangeWindow() {
  maximizedWindow.value = !maximizedWindow.value;
}

function handleContentChange(value: string) {
  void formApi.setFieldValue('content', value);
}

async function handleSubmit() {
  try {
    const { valid } = await formApi.validate();
    if (!valid) return;

    const values = await formApi.getValues();
    drawerApi.setState({ loading: true, confirmLoading: true });

    const { success, msg } = await saveOrUpdateDocManage(values);
    if (success) {
      emit('success');
      message.success(msg);
      drawerApi.close();
    } else {
      message.error(msg);
    }
  } finally {
    drawerApi.setState({ loading: false, confirmLoading: false });
  }
}

defineExpose(drawerApi);
</script>
<template>
  <BasicDrawer :class="maximizedWindow ? 'w-full' : 'w-[70%]'">
    <template #title>
      <div class="flex items-center">
        <div class="flex-1">{{ title }}</div>
        <div class="w-20 text-right">
          <div
            class="cursor-pointer px-2"
            :title="maximizedWindow ? '还原' : '最大化'"
            @click="handleChangeWindow"
          >
            <TypographyLink>
              <ShrinkOutlined v-if="maximizedWindow" />
              <ArrowsAltOutlined v-else />
            </TypographyLink>
          </div>
        </div>
      </div>
    </template>
    <BasicForm class="doc-manage-form-wrapper">
      <template #content="{ componentField }">
        <MarkdownEditor
          :model-value="componentField.modelValue || ''"
          :height="500"
          @update:model-value="handleContentChange"
        />
      </template>
    </BasicForm>
  </BasicDrawer>
</template>
<style lang="scss">
.doc-manage-form-wrapper {
  .vditor-img {
    z-index: 999;
  }
}
</style>
