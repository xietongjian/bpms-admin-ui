<script lang="ts" setup>
import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { insert, update } from '#/api/portal/cms/banner';

import { bannerImgHelpMsgObj, formSchema } from './banner.data';
import BannerImageUpload from './BannerImageUpload.vue';

const emit = defineEmits(['success']);
const publishBoard = ref<string>('');
const currentHelpText = computed(
  () =>
    bannerImgHelpMsgObj[
      publishBoard.value as keyof typeof bannerImgHelpMsgObj
    ] || '',
);

const [BasicForm, formApi] = useVbenForm({
  showDefaultActions: false,
  layout: 'horizontal',
  schema: formSchema,
  wrapperClass: 'grid-cols-1',
  fieldMappingTime: [
    ['validTimeRange', ['startTime', 'endTime'], 'YYYY-MM-DD'],
  ],
  handleValuesChange(values) {
    publishBoard.value = values?.publishBoard ?? '';
  },
});

const [BasicDrawer, drawerApi] = useVbenDrawer({
  destroyOnClose: true,
  onCancel() {
    drawerApi.close();
  },
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = drawerApi.getData<Record<string, any>>();
      if (values) {
        publishBoard.value = values.publishBoard ?? '';
        const formData = { ...values };
        formData.publishRanges = formData.publishRanges
          ? formData.publishRanges.map((item: any) => ({
              ...item,
              id: item.rangeId,
              shortName: item.rangeName,
              code: item.rangeId,
              name: item.rangeName,
              label: item.rangeName,
            }))
          : [];
        formApi.setValues(formData);
        drawerApi.setState({ loading: false, confirmLoading: false });
      }
    }
  },
  onConfirm() {
    handleSubmit();
  },
});

async function handleSubmit() {
  try {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    drawerApi.setState({ loading: true, confirmLoading: true });

    if (values.posterUploader && values.posterUploader.length > 0) {
      values.posterPath = values.posterUploader[0].filePath;
      delete values.posterUploader;
    }

    if (values.validTimeRange) {
      values.startTime = values.validTimeRange[0];
      values.endTime = values.validTimeRange[1];
      delete values.validTimeRange;
    }
    values.publishRanges = values.publishRanges.map((item) => {
      return {
        rangeId: item.id,
        rangeName: item.shortName,
        // rangeType: Object.values(OrgDataType)[item.sourceType - 1],
      };
    });

    values.status = values.status ? 1 : 0;

    const formData = { ...values };

    const res = formData.id ? await update(formData) : await insert(formData);
    const { success, msg } = res;
    if (success) {
      message.success(msg);
      await drawerApi.close();
      emit('success');
    }
  } catch (error) {
    console.error(error);
  } finally {
    drawerApi.setState({ loading: false, confirmLoading: false });
  }
}

defineExpose(drawerApi);
</script>
<template>
  <BasicDrawer class="w-1/2">
    <BasicForm>
      <template #imgPath="slotProps">
        <BannerImageUpload
          class="banner-img-view"
          accept=".png,.jpg,.jpeg"
          list-type="picture-card"
          :max-size="1"
          :max-number="1"
          :value="slotProps.componentField.modelValue"
          :help-text="currentHelpText"
          @update:value="slotProps.componentField.onChange"
        />
      </template>
    </BasicForm>
  </BasicDrawer>
</template>
<style lang="less">
.banner-view {
  .ant-upload-list-picture-card {
    .ant-upload-list-item-container {
      height: 200px !important;
      width: 500px !important;
    }
  }
}
</style>
