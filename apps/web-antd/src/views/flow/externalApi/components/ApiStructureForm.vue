<script lang="ts" setup>
import type { ExternalApiType } from '../externalApi.data';

import { nextTick, reactive, ref, watch } from 'vue';

import { SendOutlined } from '@ant-design/icons-vue';
import { Button, Input, message, Select, Textarea } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { parseSqlToInputOutput } from '#/api/flow/externalApi';
import { getAllExternalDatabase } from '#/api/flow/externalDatabase';

import {
  EXTERNAL_API_METHODS,
  getAllStructureFormSchema,
  getStructureSchemaUpdates,
  STRUCTURE_FIELDS_BY_TYPE,
} from '../externalApi.data';

const props = defineProps<{
  apiType?: ExternalApiType;
  showSendButton?: boolean;
}>();

const emit = defineEmits<{ parsed: [data: any]; send: [] }>();

const model = reactive<Record<string, any>>({});
const dbOptions = ref<{ label: string; value: string }[]>([]);
const parseLoading = ref(false);

const [StructureForm, formApi] = useVbenForm({
  showDefaultActions: false,
  layout: 'horizontal',
  commonConfig: { componentProps: { class: 'w-full' } },
  wrapperClass: 'grid-cols-2 gap-x-4',
  schema: getAllStructureFormSchema(dbOptions.value),
});

watch(
  () => props.apiType,
  async (type) => {
    if (type === 'SQL' && dbOptions.value.length === 0) {
      const data = await getAllExternalDatabase().catch(() => []);
      dbOptions.value = (data || []).map((item: any) => ({
        label: item.name,
        value: item.id,
      }));
      await formApi.updateSchema([
        { fieldName: 'dbId', componentProps: { options: dbOptions.value } },
      ]);
    }
    for (const key of Object.keys(model)) {
      Reflect.deleteProperty(model, key);
    }
    await nextTick();
    await formApi.updateSchema(
      getStructureSchemaUpdates(type, dbOptions.value),
    );
  },
  { immediate: true },
);

function syncField(field: string, value: any) {
  model[field] = value;
  void formApi.setFieldValue(field, value);
}

async function setValues(values: Record<string, any> = {}) {
  Object.assign(model, values);
  await formApi.setValues(values);
}

function reset() {
  for (const key of Object.keys(model)) {
    Reflect.deleteProperty(model, key);
  }
  void formApi.reset();
}

async function validate() {
  const { valid } = await formApi.validate();
  if (!valid) {
    throw new Error('结构表单校验未通过');
  }
  const values = (await formApi.getValues()) as Record<string, any>;
  const error = checkStructure(props.apiType, values);
  if (error) {
    message.error(error);
    throw new Error(error);
  }
  const active =
    (props.apiType && STRUCTURE_FIELDS_BY_TYPE[props.apiType]) || [];
  const result = Object.fromEntries(
    Object.entries(values).filter(([key]) => active.includes(key)),
  );
  if (props.apiType === 'DUBBO' && values.method) {
    result.method = values.method;
  }
  return result;
}

function checkStructure(
  type?: ExternalApiType,
  values: Record<string, any> = {},
) {
  const urlReg = /^(https?):\/\/\S+/;
  switch (type) {
    case 'REST': {
      if (!values.requestMethod) return '请求方法不能为空！';
      if (!values.requestUrl) return '请求地址不能为空！';
      if (!urlReg.test(values.requestUrl)) return '请求地址格式不正确！';
      return '';
    }
    case 'SC': {
      if (!values.serviceId) return '服务 ID 不能为空！';
      if (!values.method) return '请求方法不能为空！';
      if (!values.url) return '请求地址不能为空！';
      return '';
    }
    case 'DUBBO': {
      if (!values.applicationName) return '应用名称不能为空！';
      if (!values.dubboType) return '参数类型不能为空！';
      if (!values.clazzName) return '类名不能为空！';
      if (!values.method) return '请求方法不能为空！';
      return '';
    }
    case 'MQ': {
      if (!values.queue) return '队列名称不能为空！';
      return '';
    }
    case 'WS': {
      if (!values.targetNamespace) return '命名空间不能为空！';
      if (!values.method) return '请求方法不能为空！';
      if (!values.url) return '请求地址不能为空！';
      return '';
    }
    case 'SQL': {
      if (!values.dbId) return '数据库不能为空！';
      if (!values.sql) return 'SQL语句不能为空！';
      return '';
    }
    default: {
      return '';
    }
  }
}

async function parseSql() {
  try {
    const values = await formApi.getValues();
    const { valid } = await formApi.validate();
    if (!valid) return;
    parseLoading.value = true;
    const { code, data, msg } = await parseSqlToInputOutput(values);
    if (code === '100') {
      if (data?.sqlType !== 'SELECT') {
        message.error('暂时只支持 SELECT 操作，请修改 SQL 语句后重新解析');
        return;
      }
      await formApi.setValues({
        sqlType: data.sqlType,
        tableName: data.tableName,
        fields: data.fields,
      });
      message.success(msg || '解析成功');
      emit('parsed', data);
    } else {
      message.error(msg || '解析失败');
    }
  } catch (error) {
    console.error(error);
  } finally {
    parseLoading.value = false;
  }
}

defineExpose({
  setValues,
  reset,
  validate,
  getValues: formApi.getValues,
  parseSql,
});
</script>

<template>
  <div class="api-structure-form">
    <StructureForm>
      <template #requestMethod="{ componentField }">
        <div class="flex items-center gap-2">
          <Select
            class="w-[110px]"
            :value="componentField.modelValue"
            :options="EXTERNAL_API_METHODS"
            placeholder="请选择请求方法"
            @update:value="syncField('requestMethod', $event)"
          />
          <Input
            class="flex-1"
            :value="model.requestUrl"
            placeholder="以 http 或者 https 开头的请求地址"
            @update:value="syncField('requestUrl', $event)"
          />
          <Button type="primary" @click="emit('send')">
            <SendOutlined />保存并发送
          </Button>
        </div>
      </template>

      <template #method="{ componentField }">
        <div v-if="apiType === 'SC'" class="flex items-center gap-2">
          <Select
            class="w-[110px]"
            :value="componentField.modelValue"
            :options="EXTERNAL_API_METHODS"
            placeholder="请选择请求方法"
            @update:value="syncField('method', $event)"
          />
          <Input
            class="flex-1"
            :value="model.url"
            placeholder="请输入请求地址"
            @update:value="syncField('url', $event)"
          />
          <Button type="primary" @click="emit('send')">
            <SendOutlined />保存并发送
          </Button>
        </div>
        <div v-else-if="apiType === 'WS'" class="flex items-center gap-2">
          <Input
            class="w-[30%]"
            :value="componentField.modelValue"
            placeholder="请输入请求方法"
            @update:value="syncField('method', $event)"
          />
          <Input
            class="flex-1"
            :value="model.url"
            placeholder="url"
            @update:value="syncField('url', $event)"
          />
          <Button type="primary" @click="emit('send')">
            <SendOutlined />保存并发送
          </Button>
        </div>
      </template>

      <template #clazzName="{ componentField }">
        <div class="flex items-center gap-2">
          <Input
            class="w-[30%]"
            :value="model.method"
            placeholder="请输入请求方法"
            @update:value="syncField('method', $event)"
          />
          <Input
            class="flex-1"
            :value="componentField.modelValue"
            placeholder="请输入类名"
            @update:value="syncField('clazzName', $event)"
          />
          <Button type="primary" @click="emit('send')">
            <SendOutlined />保存并发送
          </Button>
        </div>
      </template>

      <template #queue="{ componentField }">
        <div class="flex items-center gap-2">
          <Input
            class="flex-1"
            :value="componentField.modelValue"
            @update:value="syncField('queue', $event)"
          />
          <Button type="primary" @click="emit('send')">
            <SendOutlined />保存并发送
          </Button>
        </div>
      </template>

      <template #sql="{ componentField }">
        <div>
          <Textarea
            :value="componentField.modelValue"
            :auto-size="{ minRows: 2, maxRows: 8 }"
            placeholder="请输入 SELECT 语句"
            @update:value="syncField('sql', $event)"
          />
          <div class="mt-2 flex items-center justify-end gap-2">
            <Button type="primary" :loading="parseLoading" @click="parseSql">
              解析
            </Button>
            <Button v-if="showSendButton" type="primary" @click="emit('send')">
              <SendOutlined />保存并发送
            </Button>
          </div>
        </div>
      </template>
    </StructureForm>
  </div>
</template>
