<script lang="ts" setup>
import type { ExternalApiType } from './externalApi.data';

import { nextTick, reactive, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import {
  Flex,
  Input,
  message,
  RadioButton,
  RadioGroup,
  Select,
} from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  deleteParamById,
  getApiById,
  getBusinessTokenByType,
  getSystemAndCategoryListData,
  saveAndTestExternalApi,
  saveOrUpdateExternalApi,
} from '#/api/flow/externalApi';
import { listToTree } from '#/utils/helper/treeHelper';

import ApiInputStructures from './components/ApiInputStructures.vue';
import ApiStructureForm from './components/ApiStructureForm.vue';
import {
  apiBasicFormSchema,
  EXTERNAL_API_TYPES,
  WITHOUT_RESPONSE_TYPES,
  WITHOUT_TOKEN_TYPES,
} from './externalApi.data';

const emit = defineEmits<{ success: [] }>();

const isUpdate = ref(false);
const modalApiType = ref<ExternalApiType | undefined>();
const modalForm = reactive<Record<string, any>>({});
const basicModel = reactive<Record<string, any>>({});
const tokenList = ref<{ label: string; value: string }[]>([]);
const apiTestResult = ref('');
const systemCategoryTreeData = ref<any[]>([]);
const maximizedWindow = ref(false);

const structureFormRef = ref<InstanceType<typeof ApiStructureForm>>();
const apiIOStructuresRef = ref<InstanceType<typeof ApiInputStructures>>();

const [BasicForm, formApi] = useVbenForm({
  showDefaultActions: false,
  layout: 'horizontal',
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 120 },
  wrapperClass: 'grid-cols-2 gap-x-4',
  schema: apiBasicFormSchema,
});

const [BasicDrawer, drawerApi] = useVbenDrawer({
  destroyOnClose: true,
  confirmText: '保存',
  onCancel() {
    drawerApi.close();
  },
  onConfirm() {
    void handleSubmit();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    apiTestResult.value = '';
    maximizedWindow.value = false;
    drawerApi.setState({ loading: true, confirmLoading: true });
    try {
      for (const key of Object.keys(modalForm)) {
        Reflect.deleteProperty(modalForm, key);
      }
      for (const key of Object.keys(basicModel)) {
        Reflect.deleteProperty(basicModel, key);
      }
      await formApi.reset();
      await formApi.updateSchema([
        {
          fieldName: 'categoryId',
          componentProps: {
            treeData: [],
            onChange: (value: any) =>
              void onBasicFieldChange('categoryId', value),
          },
        },
        {
          fieldName: 'type',
          componentProps: {
            options: EXTERNAL_API_TYPES,
            onChange: (value: any) => void onBasicFieldChange('type', value),
          },
        },
      ]);

      const list = (await getSystemAndCategoryListData()) || [];
      const tree = listToTree(list);
      tree.forEach((item: any) => {
        item.disabled = true;
      });
      systemCategoryTreeData.value = tree;
      await formApi.updateSchema([
        {
          fieldName: 'categoryId',
          componentProps: {
            treeData: tree,
            fieldNames: { label: 'name', value: 'id' },
            onChange: (value: any) =>
              void onBasicFieldChange('categoryId', value),
          },
        },
      ]);

      const data = drawerApi.getData() as
        | undefined
        | { isUpdate?: boolean; record?: Record<string, any> };
      isUpdate.value = !!data?.isUpdate;

      if (isUpdate.value && data?.record?.id) {
        const res = await getApiById(data.record.id);
        const details = res?.data || data.record;
        const type = details.type as ExternalApiType;
        modalApiType.value = type;

        Object.assign(modalForm, {
          id: details.id,
          headerStructureArray: details.headerItems?.length
            ? details.headerItems.map(formatParamFields)
            : safeParse(details.headerStructure, '[]'),
          outStructureArray: details.outputItems?.length
            ? details.outputItems.map(formatParamFields)
            : safeParse(details.outStructure, '[]'),
        });
        modalForm.outStructurePrefix = modalForm.outStructureArray?.[0]?.prefix;

        const inputStructureArray: any[] = details.inputItems?.length
          ? details.inputItems.map(formatParamFields)
          : safeParse(details.inputStructure, '[]');
        modalForm.queryStructureArray = inputStructureArray.filter(
          (item) => item.type === 'QUERY',
        );
        modalForm.pathStructureArray = inputStructureArray.filter(
          (item) => item.type === 'PATH',
        );
        modalForm.inputStructureArray = inputStructureArray.filter(
          (item) => item.type === 'INPUT',
        );

        const apiStructureObject = safeParse(details.apiStructure, '{}');
        await handleApiTypeChange(type, apiStructureObject, false);
        await setBasicValues({
          id: details.id,
          categoryId: details.categoryId,
          systemId: details.systemId,
          name: details.name,
          description: details.description,
          ignoreException: details.ignoreException,
          isToken: details.isToken,
          saveResponseParameters: details.saveResponseParameters,
          tokenId: details.tokenId,
          variableName: details.variableName,
          type,
        });
        drawerApi.setState({ title: '编辑接口' });
      } else {
        modalApiType.value = undefined;
        Object.assign(modalForm, {
          ignoreException: true,
          saveResponseParameters: false,
          isToken: false,
          ...data?.record,
        });
        await setBasicValues({
          ignoreException: true,
          saveResponseParameters: false,
          isToken: false,
          ...data?.record,
        });
        drawerApi.setState({ title: '创建接口' });
      }
    } finally {
      drawerApi.setState({ loading: false, confirmLoading: false });
    }
  },
});

async function setBasicField(field: string, value: any) {
  basicModel[field] = value;
  await formApi.setFieldValue(field, value);
}

async function setBasicValues(values: Record<string, any>) {
  Object.assign(basicModel, values);
  await formApi.setValues(values);
}

function safeParse(value: any, fallback: string) {
  try {
    return JSON.parse(value || fallback);
  } catch {
    return JSON.parse(fallback);
  }
}

function formatParamFields(item: any) {
  return {
    id: item.id,
    apiId: item.apiId,
    fieldLabel: item.fieldLabel,
    fieldName: item.fieldName,
    fieldValue: item.fieldValue,
    fieldType: item.fieldType,
    empty: item.empty,
    prefix: item.prefix,
    type: item.type,
  };
}

function findSystemId(categoryId: any) {
  const map = new Map<string, any>();
  for (const item of systemCategoryTreeData.value) {
    map.set(item.id, item);
    for (const child of item.children || []) {
      map.set(child.id, { ...child, systemId: item.id });
    }
  }
  return map.get(categoryId)?.systemId || map.get(categoryId)?.id;
}

async function handleApiTypeChange(
  type?: ExternalApiType,
  apiStructureObject: Record<string, any> = {},
  resetParams = true,
) {
  modalApiType.value = type;
  if (resetParams) {
    modalForm.headerStructureArray = [];
    modalForm.pathStructureArray = [];
    modalForm.queryStructureArray = [];
    modalForm.inputStructureArray = [];
    modalForm.outStructureArray = [];
    modalForm.outStructurePrefix = '';
  }

  await formApi.updateSchema([
    {
      fieldName: 'saveResponseParameters',
      hide: !!type && WITHOUT_RESPONSE_TYPES.includes(type),
    },
    {
      fieldName: 'isToken',
      hide: !!type && WITHOUT_TOKEN_TYPES.includes(type),
    },
  ]);

  if (type === 'REST') {
    tokenList.value = (
      (await getBusinessTokenByType('rest').catch(() => [])) || []
    ).map((item: any) => ({ label: item.name, value: item.id }));
  } else if (type === 'SC' || type === 'SQL') {
    tokenList.value = (
      (await getBusinessTokenByType('sc').catch(() => [])) || []
    ).map((item: any) => ({ label: item.name, value: item.id }));
  } else {
    tokenList.value = [];
  }

  await nextTick();
  await structureFormRef.value?.reset();
  await structureFormRef.value?.setValues(apiStructureObject);
}

async function onBasicFieldChange(field: string, value: any) {
  await setBasicField(field, value);
  if (field === 'categoryId') {
    await setBasicField('systemId', findSystemId(value));
    return;
  }
  if (field === 'type') {
    await handleApiTypeChange(value as ExternalApiType, {}, true);
    if (value === 'MQ') {
      await setBasicValues({ saveResponseParameters: false, isToken: false });
    }
    await setBasicField('tokenId', undefined);
    return;
  }
  if (field === 'saveResponseParameters' && !value) {
    await setBasicField('variableName', undefined);
  }
  if (field === 'isToken' && !value) {
    await setBasicField('tokenId', undefined);
  }
}

function handleApiStructureParsed(data: any) {
  if (modalApiType.value !== 'SQL') return;
  const items = data?.items || [];
  modalForm.apiStructureObject = {
    ...modalForm.apiStructureObject,
    sqlType: data.sqlType,
  };
  if (data.sqlType === 'SELECT') {
    void setBasicField('saveResponseParameters', true);
  } else {
    void setBasicValues({ saveResponseParameters: false, variableName: null });
  }
  const query: any[] = [];
  const output: any[] = [];
  for (const item of items) {
    const param = formatParamFields(item);
    if (param.type === 'QUERY') query.push(param);
    else if (param.type === 'OUTPUT') output.push(param);
  }
  modalForm.headerStructureArray = [];
  modalForm.pathStructureArray = [];
  modalForm.queryStructureArray = query;
  modalForm.inputStructureArray = [];
  modalForm.outStructureArray = output;
  modalForm.outStructurePrefix = output[0]?.prefix;
}

async function assembleRequestData() {
  const { valid } = await formApi.validate();
  if (!valid) throw new Error('基础信息校验未通过');
  const basicValues = (await formApi.getValues()) as Record<string, any>;
  if (basicValues.saveResponseParameters && !basicValues.variableName) {
    message.error('结果变量名不能为空！');
    throw new Error('结果变量名不能为空');
  }
  if (basicValues.isToken && !basicValues.tokenId) {
    message.error('Token Id 不能为空！');
    throw new Error('Token Id 不能为空');
  }
  const apiStructureObject = await structureFormRef.value?.validate();
  await apiIOStructuresRef.value?.validate();

  const allInputStructureArray: any[] = [];
  modalForm.queryStructureArray?.forEach((item: any) => {
    allInputStructureArray.push({
      ...formatParamFields(item),
      type: 'QUERY',
      apiId: modalForm.id,
    });
  });
  modalForm.pathStructureArray?.forEach((item: any) => {
    allInputStructureArray.push({
      ...formatParamFields(item),
      type: 'PATH',
      apiId: modalForm.id,
    });
  });
  modalForm.inputStructureArray?.forEach((item: any) => {
    allInputStructureArray.push({
      ...formatParamFields(item),
      type: 'INPUT',
      apiId: modalForm.id,
    });
  });
  const headerStructureArray = modalForm.headerStructureArray?.map(
    (item: any) => ({
      ...formatParamFields(item),
      apiId: modalForm.id,
      type: 'HEADER',
    }),
  );
  const outStructureArrayWithPrefix = modalForm.outStructureArray?.map(
    (item: any) => ({
      ...formatParamFields(item),
      type: 'OUTPUT',
      apiId: modalForm.id,
      prefix: modalForm.outStructurePrefix,
    }),
  );

  return {
    id: modalForm.id,
    ...basicValues,
    apiStructure: JSON.stringify(apiStructureObject || {}),
    headerStructure: headerStructureArray?.length
      ? JSON.stringify(headerStructureArray)
      : null,
    inputStructure: allInputStructureArray?.length
      ? JSON.stringify(allInputStructureArray)
      : null,
    outStructure: outStructureArrayWithPrefix?.length
      ? JSON.stringify(outStructureArrayWithPrefix)
      : null,
  };
}

async function handleSubmit(closeModal = true) {
  try {
    const formData = await assembleRequestData();
    drawerApi.setState({ loading: true, confirmLoading: true });
    const { success, msg, data } = await saveOrUpdateExternalApi(formData);
    if (success) {
      if (data?.id || data?.apiId) {
        modalForm.id = data.id || data.apiId;
      }
      emit('success');
      if (closeModal) {
        message.success(msg || '保存成功');
        drawerApi.close();
      }
      return data;
    }
    message.error(msg || '保存失败');
    throw new Error(msg || '保存失败');
  } finally {
    if (closeModal) {
      drawerApi.setState({ loading: false, confirmLoading: false });
    }
  }
}

async function apiSaveAndTest() {
  try {
    const formData = await assembleRequestData();
    drawerApi.setState({ loading: true, confirmLoading: true });
    const { code, msg, data } = await saveAndTestExternalApi(formData);
    if (data?.id || data?.apiId) {
      modalForm.id = data.id || data.apiId;
      await formApi.setFieldValue('id', modalForm.id);
    }
    if (code === '100') {
      const result = data?.object;
      if (result === undefined || result === null || result === '') {
        apiTestResult.value = '';
      } else if (typeof result === 'string') {
        try {
          apiTestResult.value = JSON.stringify(JSON.parse(result), null, 2);
        } catch {
          apiTestResult.value = result;
        }
      } else {
        apiTestResult.value = JSON.stringify(result, null, 2);
      }
      message.success(msg || '测试成功');
      emit('success');
    } else {
      message.error(msg || '测试失败');
      apiTestResult.value = '';
    }
  } catch (error) {
    console.error(error);
  } finally {
    drawerApi.setState({ loading: false, confirmLoading: false });
  }
}

async function removeApiParam(param: any) {
  try {
    if (param.id) {
      drawerApi.setState({ loading: true, confirmLoading: true });
      const { success, msg } = await deleteParamById(param.id);
      if (!success) {
        message.error(msg || '删除参数失败');
        return false;
      }
    }
    return true;
  } catch (error) {
    console.error(error);
    return false;
  } finally {
    drawerApi.setState({ loading: false, confirmLoading: false });
  }
}

defineExpose(drawerApi);
</script>

<template>
  <BasicDrawer :class="maximizedWindow ? 'w-full' : 'w-[1100px] max-w-[95vw]'">
    <BasicForm>
      <template #saveResponseParameters="{ componentField }">
        <Flex align="center">
          <RadioGroup
            button-style="solid"
            :value="componentField.modelValue"
            :disabled="modalApiType === 'SQL'"
            @update:value="onBasicFieldChange('saveResponseParameters', $event)"
          >
            <RadioButton :value="true">是</RadioButton>
            <RadioButton :value="false">否</RadioButton>
          </RadioGroup>
          <span v-if="componentField.modelValue" class="px-2">结果变量名</span>
          <Input
            v-if="componentField.modelValue"
            class="flex-1"
            :value="basicModel.variableName"
            placeholder="请输入结果变量名"
            @update:value="setBasicField('variableName', $event)"
          />
        </Flex>
      </template>

      <template #isToken="{ componentField }">
        <Flex align="center">
          <RadioGroup
            button-style="solid"
            :value="componentField.modelValue"
            @update:value="onBasicFieldChange('isToken', $event)"
          >
            <RadioButton :value="true">是</RadioButton>
            <RadioButton :value="false">否</RadioButton>
          </RadioGroup>
          <span v-if="componentField.modelValue" class="px-2">认证</span>
          <Select
            v-if="componentField.modelValue"
            class="flex-1"
            :options="tokenList"
            placeholder="请选择认证"
            :value="basicModel.tokenId"
            @update:value="setBasicField('tokenId', $event)"
          />
        </Flex>
      </template>
    </BasicForm>

    <ApiStructureForm
      v-if="modalApiType"
      ref="structureFormRef"
      :api-type="modalApiType"
      :show-send-button="
        modalApiType === 'SQL' &&
        !!(
          modalForm.queryStructureArray?.length ||
          modalForm.outStructureArray?.length
        )
      "
      @parsed="handleApiStructureParsed"
      @send="apiSaveAndTest"
    />

    <div v-if="apiTestResult" class="my-3">
      <div class="mb-1 font-semibold">响应</div>
      <pre
        class="max-h-[260px] overflow-auto rounded border bg-muted/40 p-2 text-xs"
        >{{ apiTestResult }}</pre>
    </div>

    <ApiInputStructures
      v-if="modalApiType"
      ref="apiIOStructuresRef"
      :data="modalForm"
      :api-type="modalApiType"
      :remove-effect="removeApiParam"
    />
  </BasicDrawer>
</template>
