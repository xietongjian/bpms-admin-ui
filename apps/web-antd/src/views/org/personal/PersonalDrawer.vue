<script lang="ts" setup>
import { h, nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { LoadingOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { message, Tabs, Upload } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getDictMapWithCodes } from '#/api/base/dictionary';
import { uploadFile } from '#/api/core/upload';
import {
  generateCodeByType,
  getPersonalDeptsByUserNo,
  saveOrUpdate,
} from '#/api/org/personal';

import {
  personalEducationFormSchema,
  personalEmergencyFormSchema,
  personalExtendFormSchema,
  personalFormSchema,
  personalIdentityFormSchema,
} from './personal.data';

const emit = defineEmits(['success']);

const activeInputTab = ref('1');
const imageUrl = ref('');
const uploadImageLoading = ref(false);
const isUpdate = ref(false);
const isSettingValues = ref(false);

const [BasicDrawer, drawerApi] = useVbenDrawer({
  onCancel() {
    drawerApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = drawerApi.getData<Record<string, any>>() || {};
    const record = (data.record || data) as Record<string, any>;
    isUpdate.value = !!record.id;
    activeInputTab.value = '1';
    imageUrl.value = record.headImg || '';

    await Promise.all([
      formApi.reset(),
      personalInfoFormApi.reset(),
      identityInfoFormApi.reset(),
      educationInfoFormApi.reset(),
      emergencyContactFormApi.reset(),
    ]);
    await getDictionaryAndUpdate();
    await formApi.updateSchema([
      {
        fieldName: 'code',
        suffix: isUpdate.value
          ? ''
          : () =>
              h(
                'a',
                {
                  title: '生成工号',
                  onClick: handleGenerateCode,
                },
                '生成',
              ),
      },
    ]);

    isSettingValues.value = true;
    try {
      if (isUpdate.value) {
        let deptArr: any[] = [];
        try {
          const depts = await getPersonalDeptsByUserNo({ userNo: record.code });
          deptArr = (depts || []).map((item: any) => ({
            id: item.deptId,
            code: item.deptId,
            key: item.deptId,
            label: item.deptName,
            value: item.deptId,
            name: item.deptName,
            shortName: item.deptName,
          }));
        } catch (error) {
          console.error(error);
        }
        await formApi.setValues({
          ...record,
          deptIdSelector: record.deptId,
          deptArr,
        });
        await personalInfoFormApi.setValues(record);
        await identityInfoFormApi.setValues(record);
        await educationInfoFormApi.setValues(record);
        await emergencyContactFormApi.setValues(record);
      } else if (record.companyId || record.deptId) {
        await formApi.setValues({
          companyId: record.companyId,
          deptIdSelector: record.deptId,
        });
      }
    } finally {
      isSettingValues.value = false;
    }

    drawerApi.setState({ loading: false, confirmLoading: false });
  },
  onConfirm() {
    handleSubmit();
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 90,
    componentProps: {
      class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: personalFormSchema,
  wrapperClass: 'grid grid-cols-5',
  handleValuesChange: (_values, fieldsChanged) => {
    if (!isSettingValues.value && fieldsChanged.includes('companyId')) {
      formApi.setFieldValue('deptIdSelector', '', false);
    }
  },
});

const [PersonalInfoForm, personalInfoFormApi] = useVbenForm({
  commonConfig: {
    labelWidth: 90,
    componentProps: {
      class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: personalExtendFormSchema,
  wrapperClass: 'grid grid-cols-5',
});

const [IdentityInfoForm, identityInfoFormApi] = useVbenForm({
  commonConfig: {
    labelWidth: 90,
    componentProps: {
      class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: personalIdentityFormSchema,
  wrapperClass: 'grid grid-cols-5',
});

const [EducationInfoForm, educationInfoFormApi] = useVbenForm({
  commonConfig: {
    labelWidth: 90,
    componentProps: {
      class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: personalEducationFormSchema,
  wrapperClass: 'grid grid-cols-5',
});

const [EmergencyContactForm, emergencyContactFormApi] = useVbenForm({
  commonConfig: {
    labelWidth: 110,
    componentProps: {
      class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: personalEmergencyFormSchema,
  wrapperClass: 'grid grid-cols-5',
});

function normalizeOptions(arr: any[]) {
  if (!arr) {
    return [];
  }
  return arr.map((item) => ({
    label: item.cname,
    value: item.code,
  }));
}

async function getDictionaryAndUpdate() {
  try {
    const data = await getDictMapWithCodes([
      'sex',
      'certificateType',
      'politicalStatus',
      'degreeEducation',
      'educationalLevel',
      'educationalSystem',
      'academicDegree',
    ]);
    await formApi.updateSchema([
      {
        fieldName: 'sex',
        componentProps: {
          options: normalizeOptions(data?.sex).map((item) => ({
            ...item,
            value: Number(item.value),
          })),
        },
      },
    ]);
    await identityInfoFormApi.updateSchema([
      {
        fieldName: 'certificateType',
        componentProps: { options: normalizeOptions(data?.certificateType) },
      },
      {
        fieldName: 'politicalStatus',
        componentProps: { options: normalizeOptions(data?.politicalStatus) },
      },
      {
        fieldName: 'degreeEducation',
        componentProps: { options: normalizeOptions(data?.degreeEducation) },
      },
    ]);
    await educationInfoFormApi.updateSchema([
      {
        fieldName: 'qualification',
        componentProps: { options: normalizeOptions(data?.educationalLevel) },
      },
      {
        fieldName: 'educationalSystem',
        componentProps: { options: normalizeOptions(data?.educationalSystem) },
      },
      {
        fieldName: 'degree',
        componentProps: { options: normalizeOptions(data?.academicDegree) },
      },
    ]);
  } catch (error) {
    console.error(error);
  }
}

function handleGenerateCode() {
  generateCodeByType('2')
    .then((res: any) => {
      if (res?.success) {
        formApi.setFieldValue('code', res.data?.code);
      } else {
        message.error(res?.msg || '生成工号失败');
      }
    })
    .catch((error) => {
      console.error(error);
      message.error('生成工号失败');
    });
}

const beforeUpload = (file: File) => {
  const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
  if (!isJpgOrPng) {
    message.error('只允许上传JPG/PNG图片！');
    return false;
  }
  const isLt2M = file.size / 1024 / 1024 < 2;
  if (!isLt2M) {
    message.error('图片不能大于2MB！');
    return false;
  }
  return true;
};

function customRequest(info: any) {
  uploadImageLoading.value = true;
  uploadFile({
    file: info.file as File,
    onSuccess: (data: any) => {
      const url = typeof data === 'string' ? data : (data?.data ?? data?.url);
      if (url) {
        imageUrl.value = url;
        message.success(`${info.file.name} 上传成功`);
      }
      info.onSuccess?.(data);
      uploadImageLoading.value = false;
    },
    onError: (error) => {
      message.error(`${info.file.name} 上传失败`);
      info.onError?.(error);
      uploadImageLoading.value = false;
    },
  });
}

async function handleSubmit() {
  try {
    drawerApi.setState({ loading: true, confirmLoading: true });
    const checks = [
      { key: '1', api: formApi },
      { key: '1', api: personalInfoFormApi },
      { key: '2', api: identityInfoFormApi },
      { key: '3', api: educationInfoFormApi },
      { key: '4', api: emergencyContactFormApi },
    ];
    for (const { key, api } of checks) {
      activeInputTab.value = key;
      await nextTick();
      const { valid } = await api.validate();
      if (!valid) {
        return;
      }
    }

    // 与旧项目 handleSubmit 的组装结果一致：只剔除 deptArr，
    // 保留 deptIdSelector，并补 deptIds / headImg / deptId
    const { deptArr, ...values } = await formApi.getValues();
    values.deptIds = (deptArr || []).map((item: any) => item.id);
    values.headImg = imageUrl.value;
    values.deptId = values.deptIdSelector || '';
    const payload = {
      ...values,
      ...(await personalInfoFormApi.getValues()),
      ...(await identityInfoFormApi.getValues()),
      ...(await educationInfoFormApi.getValues()),
      ...(await emergencyContactFormApi.getValues()),
    };
    const { success, msg } = await saveOrUpdate(payload);
    if (success) {
      message.success(msg);
      drawerApi.close();
      emit('success');
    } else {
      message.error(msg);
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
  <BasicDrawer class="w-[70%]" destroy-on-close>
    <BasicForm class="personalForm relative">
      <template #headImg>
        <Upload
          name="avatar"
          list-type="picture-card"
          class="avatar-uploader"
          :show-upload-list="false"
          :before-upload="beforeUpload"
          :custom-request="customRequest"
          :multiple="false"
        >
          <img
            v-if="imageUrl"
            :src="imageUrl"
            alt="avatar"
            class="h-full w-full object-contain"
          />
          <div v-else>
            <LoadingOutlined v-if="uploadImageLoading" />
            <PlusOutlined v-else />
            <div class="ant-upload-text">上传头像</div>
          </div>
        </Upload>
      </template>
    </BasicForm>

    <div class="personal-tabs mt-2 flex flex-nowrap">
      <Tabs
        v-model:active-key="activeInputTab"
        tab-position="left"
        :tab-bar-style="{ width: '120px' }"
      >
        <Tabs.TabPane key="1" tab="个人信息" />
        <Tabs.TabPane key="2" tab="身份信息" />
        <Tabs.TabPane key="3" tab="学历信息" />
        <Tabs.TabPane key="4" tab="紧急联系人" />
      </Tabs>
      <div class="w-full">
        <PersonalInfoForm v-show="activeInputTab === '1'" />
        <IdentityInfoForm v-show="activeInputTab === '2'" />
        <EducationInfoForm v-show="activeInputTab === '3'" />
        <EmergencyContactForm v-show="activeInputTab === '4'" />
      </div>
    </div>
  </BasicDrawer>
</template>

<style scoped lang="scss">
.personal-tabs {
  :deep(.ant-tabs-tab-active) {
    background-color: rgb(0 0 0 / 4%);
  }

  :deep(.ant-tabs .ant-tabs-content) {
    display: none;
  }
}
</style>
