<script lang="ts" setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue';

const props = defineProps({
  redTitle: {
    type: String,
    default: '',
  },
});
const loading = ref(false);

onMounted(() => {
  nextTick(() => {
    adjustTextLength();
  });
});
onUnmounted(() => {
  loading.value = true;
});

function adjustTextLength() {
  loading.value = true;
  try {
    const textElement = document.querySelector('#noticeReadTitle');
    const maxWidth = 700;

    const actualLength = textElement.getComputedTextLength();

    if (actualLength > maxWidth) {
      textElement.setAttribute('textLength', maxWidth);
      textElement.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    } else {
      textElement.removeAttribute('textLength');
      textElement.removeAttribute('lengthAdjust');
    }
  } catch (error) {
    console.error(error);
  } finally {
    setTimeout(() => {
      loading.value = false;
    }, 10);
  }
}
</script>
<template>
  <div
    class="opacity-0 transition-opacity"
    :class="{ '!opacity-100': !loading }"
  >
    <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100">
      <text
        id="noticeReadTitle"
        x="50%"
        y="82"
        fill="red"
        font-weight="900"
        font-size="50"
        font-family="方正小标宋简体,serif,arial,SimHei"
        textLength="100%"
        text-anchor="middle"
        lengthAdjust="spacingAndGlyphs"
      >
        {{ redTitle }}
      </text>
    </svg>
  </div>
</template>
