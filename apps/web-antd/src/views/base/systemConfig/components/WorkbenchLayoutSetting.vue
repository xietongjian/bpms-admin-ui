<script lang="ts" setup>
import { ref } from 'vue';

import { Button } from 'ant-design-vue';

import WorkbenchLayoutModal from './WorkbenchLayoutModal.vue';

const props = defineProps({
  dataItem: {
    type: Array,
    default: () => [],
  },
});
const workbenchLayoutModalRef = ref();
function handleWorkbenchDesigner() {
  workbenchLayoutModalRef.value.setData();
  workbenchLayoutModalRef.value.open();
}
</script>
<template>
  <div class="">
    <Button type="primary" @click="handleWorkbenchDesigner">
{{
      dataItem.configName
    }}
</Button>
    <WorkbenchLayoutModal ref="workbenchLayoutModalRef" />
  </div>
</template>
<style lang="scss" scoped></style>
