<script lang="ts" setup>
import { onMounted, ref, unref } from 'vue';

import { CrownOutlined } from '@ant-design/icons-vue';
import { List, Radio } from 'ant-design-vue';

import { countLatestNumDaysFastSlowTaskAssignee } from '#/api/report/flowCount';
import { formatSecToStr } from '#/utils/dateUtil';

import { basicProps } from './props';

const props = defineProps({
  ...basicProps,
  orderBy: {
    type: String,
    default: 'ASC',
  },
});
const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;
const ListItem = List.Item;

const dateRangeNum = ref(30);
const topFastDurationTaskLoading = ref(false);
const topFastDurationTaskPersonal = ref([]);

onMounted(() => {
  fetchData();
});

function handleChangeDateRange() {
  fetchData();
}

function fetchData() {
  topFastDurationTaskLoading.value = true;
  countLatestNumDaysFastSlowTaskAssignee({
    orderBy: props.orderBy,
    dayNum: unref(dateRangeNum),
    num: 8,
  })
    .then((res) => {
      topFastDurationTaskPersonal.value = res;
      topFastDurationTaskLoading.value = false;
    })
    .catch((error) => {
      console.error(error);
      topFastDurationTaskLoading.value = false;
    });
}
</script>
<template>
  <div class="top-task-analysis ml-[20px] h-full">
    <div
      class="p-2 w-full !bg-gradient-to-r !from-blue-700/90 !to-blue-500/20 !color-white"
    >
      <RadioGroup
        class="analysis-date-range border-none bg-transparent !color-white [&_.ant-radio-button-wrapper-checked]:!rounded-none [&_.ant-radio-button-wrapper-checked]:!border-0 [&_.ant-radio-button-wrapper-checked]:!border-b-2 [&_.ant-radio-button-wrapper-checked]:!border-b-white [&_.ant-radio-button-wrapper-checked]:!bg-transparent [&_.ant-radio-button-wrapper-checked]:!font-bold [&_.ant-radio-button-wrapper-checked]:!text-white"
        size="small"
        v-model:value="dateRangeNum"
        @change="handleChangeDateRange"
        button-style="solid"
      >
        <RadioButton
          class="!border-0 !bg-transparent !color-teal-100 overflow-hidden"
          :value="7"
        >
          近七天
        </RadioButton>
        <RadioButton
          class="!border-0 !bg-transparent !color-teal-100 overflow-hidden"
          :value="30"
        >
          近一个月
        </RadioButton>
        <RadioButton
          class="!border-0 !bg-transparent !color-teal-100 overflow-hidden"
          :value="90"
        >
          近三个月
        </RadioButton>
      </RadioGroup>
    </div>
    <div>
      <List
        :loading="topFastDurationTaskLoading"
        size="small"
        item-layout="horizontal"
        :data-source="topFastDurationTaskPersonal"
      >
        <template #renderItem="{ item, index }">
          <ListItem class="display: block;">
            <div class="w-1/2">
              {{ index + 1 }}
              <CrownOutlined :style="`color: ${index <= 2 ? '#CD7F32' : ''}`" />
              {{ item.statName }}
            </div>
            <div class="w-1/2 text-right">
              {{ formatSecToStr((item.total || 0) / 1000) }}
            </div>
          </ListItem>
        </template>
      </List>
    </div>
  </div>
</template>
