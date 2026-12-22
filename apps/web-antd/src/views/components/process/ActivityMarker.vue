<script lang="ts" setup>
import type { PropType } from 'vue';

defineProps({
  marker: {
    type: Object as PropType<{
      markerColor: string;
      markerName: string;
    }>,
    default: () => ({}),
  },
});
</script>
<template>
  <div
    v-if="marker && marker.markerName"
    class="absolute left-0 top-0 z-[1] rounded-bl rounded-tr bg-black/15 px-1.5 py-0.5 text-xs"
  >
    <span :style="{ color: marker.markerColor }">{{ marker.markerName }}</span>
  </div>
</template>
