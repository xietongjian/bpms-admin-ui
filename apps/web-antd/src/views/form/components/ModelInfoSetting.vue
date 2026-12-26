<script lang="ts" setup>
import {
  computed,
  defineComponent,
  nextTick,
  onMounted,
  ref,
  unref,
  watch,
} from 'vue';

import { useClipboard, useScroll } from '@vueuse/core';
import { Divider, Menu, message, Space, TypographyText } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getAll as getAllApps } from '#/api/base/app';
import {
  checkEntityExist,
  getByModelId,
  saveOrUpdate,
} from '#/api/flowable/bpmn/modelInfo';
import { getAll } from '#/api/form/authPoint';
import { getAppliedRange, getSkipSet } from '#/api/form/form';

import { modelInfoSettingFormSchema } from './modelInfo.data';
const props = defineProps({
  modelId: {
    type: String,
    default: '',
  },
  formType: {
    type: String,
    default: 'custom',
  },
  categoryCode: {
    type: String,
    default: '',
  },
});
defineComponent({
  name: 'ModelInfoSetting',
});
const { copy } = useClipboard({ legacy: true });

const showStatusList = [
  {
    label: 'PC',
    value: 'pc',
  },
  {
    label: 'Pad',
    value: 'ipad',
  },
  {
    label: '手机',
    value: 'mobile',
  },
];
const loadingRef = ref(false);
const selectedKeys = ref<string[]>(['basicTitleId']);
const modelInfoSettingScrollRef = ref<any>(null);
const { y } = useScroll(modelInfoSettingScrollRef);

const items = ref([
  {
    label: '基础配置',
    key: 'basicTitleId',
  },
  {
    label: '权限配置',
    key: 'privilegeTitleId',
  },
]);

const currentFormType = computed(() => {
  return props.formType;
});

watch(
  () => props.modelId,
  (newVal, oldVal) => {
    loadFormData(newVal);
  },
);

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      // class: 'w-full',
    },
    labelWidth: 120,
  },
  showDefaultActions: false,
  scrollToFirstError: true,
  layout: 'horizontal',
  schema: modelInfoSettingFormSchema,
  wrapperClass: 'grid-cols-2',
});

function handleMenuClick(event) {
  nextTick(() => {
    if (event.key === 'basicTitleId') {
      scrollTo(0);
    }
    if (event.key === 'privilegeTitleId') {
      const container = document.querySelector('#modelInfoSettingScrollId');
      const divider =
        container &&
        [...container.querySelectorAll('.ant-divider')].find((el) =>
          el.textContent?.includes('权限配置'),
        );
      if (container && divider) {
        y.value =
          divider.getBoundingClientRect().top -
          container.getBoundingClientRect().top +
          container.scrollTop -
          8;
      } else {
        scrollTo(0);
      }
    }
  });
}

function scrollTo(top: number) {
  y.value = top;
}

async function initDefaultData() {
  getAppliedRange().then(async (res) => {
    formApi.updateSchema([
      {
        fieldName: 'appliedRange',
        componentProps: { options: res },
      },
    ]);
  });

  getSkipSet().then(async (res) => {
    formApi.updateSchema([
      {
        fieldName: 'skipSet',
        componentProps: { options: res },
      },
    ]);
  });

  // 加载系统
  getAllApps()
    .then(async (res) => {
      if (currentFormType.value !== 'custom') {
        res = res.filter((item) => item.sn !== 'flow');
      }
      formApi.updateSchema([
        {
          fieldName: 'appSn',
          dynamicDisabled: currentFormType.value === 'custom',
          defaultValue: currentFormType.value === 'custom' ? 'portal' : null,
          componentProps: { options: res },
        },
      ]);
    })
    .finally(() => {});

  getAll()
    .then(async (res) => {
      const defaultAuthPointList = res
        .filter((item) => item.ifDefault === 1)
        .map((item) => item.sn);
      formApi.updateSchema([
        {
          fieldName: 'authPointList',
          componentProps: { options: res },
        },
      ]);
      if (!props.modelId) {
        formApi.setValues({
          authPointList: defaultAuthPointList,
        });
      }
    })
    .finally(() => {});
  if (props.modelId) {
    loadFormData(props.modelId);
  } else {
    formApi.setValues({
      formType: unref(currentFormType) === 'bizNoForm' ? 2 : 1,
      showStatus: showStatusList.map((item) => item.value),
    });
  }
}

function initFormSchema() {
  if (props.formType !== 'custom') {
    const getBaseDynamicRules = (params: any) => {
      if (props.modelId) {
        return [];
      }
      return [
        {
          max: 60,
          message: '字符长度不能大于60！',
        },
        {
          // 英文或数字且以英文或下划线开头
          pattern: /^[a-zA-Z_]{1,}[0-9a-zA-Z_]{0,}$/,
          type: 'string',
          message: '请输入英文或数字且以英文或下划线开头！',
        },
        {
          trigger: ['change', 'blur'],
          validator: (_, value) => {
            if (!value) {
              return Promise.resolve();
            }
            return checkEntityExist({
              id: params.id,
              field: params.field,
              fieldValue: value,
              fieldName: params.fieldName,
            }).then((res) =>
              res
                ? Promise.resolve()
                : Promise.reject(
                    new Error(`${params.fieldName}已存在，请修改！`),
                  ),
            );
          },
        },
      ] as any[];
    };
    // 业务表单增加表单验证
    formApi.updateSchema([
      {
        fieldName: 'flowOwnerNo',
        componentProps: {
          onChange: (values) => {
            // 新建时，选择流程Owner的时候自动带出归属部门
            if (!props.modelId) {
              let ownDept = [];
              if (values) {
                ownDept = values.map((item) => {
                  return {
                    id: item.deptId,
                    code: item.deptId,
                    shortName: item.deptName,
                    name: item.deptName,
                    label: item.deptName,
                    key: item.deptId,
                  };
                });
              }
              formApi.setValues({
                ownDeptId: ownDept,
              });
            }
          },
        },
      },
    ]);
  }
}

onMounted(() => {
  initDefaultData();
  initFormSchema();
});

async function loadFormData(modelId) {
  if (!modelId) {
    loadingRef.value = false;
    return;
  }
  // debugger;
  loadingRef.value = true;
  // 获取数据回显
  getByModelId(modelId)
    .then(async (res) => {
      if (!res) {
        return;
      }
      const dockings = [] as any;
      const owner = [] as any;
      const ownDept = [] as any;
      if (res.processDockingNo) {
        dockings.push({
          label: res.processDockingName,
          value: res.processDockingNo,
          key: res.processDockingNo,
          name: res.processDockingName,
          code: res.processDockingNo,
        });
      }

      if (res.flowOwnerNo) {
        owner.push({
          label: res.flowOwnerName,
          value: res.flowOwnerNo,
          code: res.flowOwnerNo,
          name: res.flowOwnerName,
          key: res.flowOwnerNo,
        });
      }

      if (res.ownDeptId) {
        ownDept.push({
          id: res.ownDeptId,
          value: res.ownDeptId,
          code: res.ownDeptId,
          shortName: res.ownDeptName,
          name: res.ownDeptName,
          label: res.ownDeptName,
          key: res.ownDeptId,
        });
      }

      const applyCompanies = JSON.parse(res.applyCompanies || '[]') || [];
      applyCompanies &&
        applyCompanies.forEach((item) => {
          item.shortName = item.orgName;
          item.id = item.orgId;
          item.key = item.orgId;
          item.value = item.orgId;
          item.label = item.orgName;
          item.sourceType = item.orgType;
        });

      const superuser = res.superuser ? JSON.parse(res.superuser) : [];
      superuser &&
        superuser.forEach((item) => {
          item.label = item.name;
          item.key = item.code;
        });
      const authPointList = JSON.parse(res.authPointList);

      await formApi.updateSchema([
        {
          fieldName: 'processDockingNo',
          componentProps: {
            options: dockings,
          },
        },
        {
          fieldName: 'flowOwnerNo',
          componentProps: {
            options: owner,
          },
        } /*
            {
              field: 'ownDeptId',
              componentProps: {
                options: ownDept,
              },
            },*/,
        /* {
          field: 'applyCompanies',
          componentProps: {
            options: applyCompanies,
          },
        },*/
        {
          fieldName: 'superuser',
          componentProps: {
            options: superuser,
          },
        },
      ]);

      res.showStatus = res.showStatus ? res.showStatus.split(';') : [];

      formApi.setValues({
        showName: `${res.name || ''} / ${res.modelKey || ''}`,
        modelKey: res.modelKey,
        name: res.name,
        categoryCode: res.categoryCode,
        appliedRange: res.appliedRange,
        formType: res.formType,
        orderNo: res.orderNo,
        id: res.id,
        processDockingNo: dockings,
        flowOwnerNo: owner,
        ownDeptId: ownDept,
        applyCompanies,
        superuser,
        authPointList,
        skipSet: res.skipSet,
        backFlag: res.backFlag ? 1 : 0,
        showStatus: res.showStatus,
        modelIcon: res.modelIcon,
        appSn: res.appSn,
        version: res.version,
      });
      // formApi.clearValidate();
    })
    .finally(() => {
      loadingRef.value = false;
    });
}

async function handleSubmit() {
  try {
    // formType 0:自定义；1：业务
    loadingRef.value = true;
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    // showName 仅为表单展示字段，不参与保存
    delete values.showName;
    // 适用单位（公司）
    if (values.applyCompanies && values.applyCompanies.length > 0) {
      const applyCompanies = values.applyCompanies.map((item) => {
        return {
          orgId: item.orgId ?? item.id ?? item.value,
          orgType: item.orgType ?? item.sourceType,
          orgName: item.orgName ?? item.shortName ?? item.label ?? item.name,
        };
      });
      values.applyCompanies = JSON.stringify(applyCompanies);
    } else {
      values.applyCompanies = '[]';
    }

    if (values.flowOwnerNo && values.flowOwnerNo.length > 0) {
      values.flowOwnerName = values.flowOwnerNo[0].name;
      values.flowOwnerNo = values.flowOwnerNo[0].code;
    } else {
      values.flowOwnerNo = '';
    }

    if (values.ownDeptId && values.ownDeptId.length > 0) {
      values.ownDeptName =
        values.ownDeptId[0].name ?? values.ownDeptId[0].shortName;
      values.ownDeptId =
        values.ownDeptId[0].id ??
        values.ownDeptId[0].code ??
        values.ownDeptId[0].key;
    } else {
      values.ownDeptId = '';
    }

    if (values.authPointList && values.authPointList.length > 0) {
      values.authPointList = JSON.stringify(values.authPointList);
    }

    if (values.superuser && values.superuser.length > 0) {
      let superuser = values.superuser.map((item) => {
        return { code: item.code, name: item.name };
      });
      values.superuser = JSON.stringify(superuser);
    } else {
      values.superuser = '[]';
    }

    if (values.processDockingNo && values.processDockingNo.length > 0) {
      let processDockingNameArr = [];
      let processDockingNoArr = [];
      values.processDockingNo.forEach((item) => {
        processDockingNameArr.push(item.name);
        processDockingNoArr.push(item.code);
      });
      values.processDockingNo = processDockingNoArr.join(',');
      values.processDockingName = processDockingNameArr.join(',');
    } else {
      values.processDockingNo = '';
    }
    values.backFlag = values.backFlag === 1;
    values.showStatus = values.showStatus?.length
      ? values.showStatus.join(';')
      : '';
    if (Array.isArray(values.modelIcon) && values.modelIcon.length > 0) {
      values.modelIcon = values.modelIcon[0];
    }

    const { data, success, msg } = await saveOrUpdate(values);
    if (success && data) {
      message.success({ content: msg, style: { marginTop: '40px' } });
      loadFormData(data.modelId);
      return data;
    } else {
      message.error(msg);
      throw new Error(msg);
    }
  } finally {
    loadingRef.value = false;
    // setModalProps({ confirmLoading: false });
    // return Promise.reject(false);
  }
}
function doCopyContent(content) {
  copy(content);
}

defineExpose({
  handleSubmit,
});
</script>
<template>
  <div class="border border-y-0 h-full m-auto flex max-w-[1200px] flex-row">
    <div class="h-full !w-[200px] border-r">
      <Menu
        id="modelInfoSettingMenu"
        v-model:selected-keys="selectedKeys"
        class="w-full !border-e-0 [&_li.ant-menu-item]:!rounded-none"
        mode="inline"
        :items="items"
        @click="handleMenuClick"
      />
    </div>
    <div
      id="modelInfoSettingScrollId"
      ref="modelInfoSettingScrollRef"
      class="p-4 w-full h-full overflow-y-auto overflow-x-hidden"
    >
      <BasicForm v-loading="loadingRef">
        <template #basicTitle>
          <!--          <BasicTitle style="font-size: 18px" :span="true" class="mt-4 mb-0"> 基础信息 </BasicTitle>-->
          <Divider
            orientation="left"
            orientation-margin="0px"
            class="!size-18 mb-0 mt-1 !font-bold"
          >
            基础信息
          </Divider>
        </template>
        <template #privilegeTitle>
          <!--          <BasicTitle style="font-size: 18px" :span="true" class="mt-4 mb-0"> 权限配置 </BasicTitle>-->
          <Divider
            orientation="left"
            orientation-margin="0px"
            class="!size-18 mb-0 mt-1 !font-bold"
          >
            权限配置
          </Divider>
        </template>

        <template #showName="{ modelValue }">
          <Space style="font-weight: bold">
            <TypographyText @click="doCopyContent(modelValue)">
              {{ modelValue || '-' }}
            </TypographyText>
          </Space>
        </template>
      </BasicForm>
      <div class="h-25"></div>
    </div>
  </div>
</template>
