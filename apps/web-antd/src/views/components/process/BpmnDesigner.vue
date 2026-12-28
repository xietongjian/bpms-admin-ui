<script lang="ts" setup>
import { computed, nextTick, onMounted, ref, unref, watch } from 'vue';

// import { useDarkModeTheme } from '@/hooks/setting/useDarkModeTheme';
import { usePreferences } from '@vben/preferences';
// import { useWindowSizeFn } from '@vben/hooks';
import { useAccessStore } from '@vben/stores';

import { message, Spin } from 'ant-design-vue';

// import { useDesign } from '@/hooks/web/useDesign';
// import { getToken } from '@/utils/auth';
import { getBpmnByModelId } from '#/api/flowable/bpmn/modelInfo';
import { getViewportOffset } from '#/utils/domUtils';

const props = defineProps({
  modelId: {
    type: String,
    default: '',
  },
  modelKey: {
    type: String,
    default: '',
  },
  modelName: {
    type: String,
    default: '',
  },
  onLoad: {
    type: Function,
    default: () => {},
  },
});
const emit = defineEmits(['onLoadSuccess']);
const { isDark } = usePreferences();
const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const bpmnModeler = ref<any>();
const issuesMap = ref({});

const frameSrc = '/static/bpmn/designer/index.html';

const loading = ref(false);
const topRef = ref(50);
const heightRef = ref(window.innerHeight);
const frameRef = ref<HTMLIFrameElement>();

// const { prefixCls } = useDesign('iframe-page');
// useWindowSizeFn(calcHeight, { immediate: true, wait: 150 });

// const getWrapStyle = computed((): CSSProperties => {
//   return {
//     height: `${unref(heightRef)}px`,
//   };
// });

function calcHeight() {
  const iframe = unref(frameRef);
  if (!iframe) {
    return;
  }
  let { top } = getViewportOffset(iframe);
  top += 2;
  topRef.value = top;
  heightRef.value = window.innerHeight - top;
  const clientHeight = document.documentElement.clientHeight - top;
  iframe.style.height = `${clientHeight}px`;
}

function fitHeight() {
  // loading.value = false;
  calcHeight();
}

function init() {
  nextTick(() => {
    const iframe = unref(frameRef);
    if (!iframe) return;

    const _frame = iframe as any;
    if (_frame.attachEvent) {
      _frame.attachEvent('onload', () => {
        try {
          emit('onLoadSuccess', _frame);
          handleLoadSuccess(_frame);
        } catch {
          console.warn('未定义加载成功回调函数 - 【onLoadSuccess】');
        }
        fitHeight();
      });
    } else {
      iframe.addEventListener('load', () => {
        try {
          emit('onLoadSuccess', _frame);
          handleLoadSuccess(iframe);
        } catch {
          console.warn('未定义加载成功回调函数 - 【onLoadSuccess】');
        }
        fitHeight();
      });
    }
  });
}

const initCallback = (modeler) => {
  modeler.on('linting.completed', ({ issues }) => {
    issuesMap.value = issues;
  });
};

// 将token发送给子iframe窗口
const handleLoadSuccess = (iframe) => {
  // 发送消息到子窗口
  const iframeContentWindow = iframe.contentWindow;
  bpmnModeler.value = iframeContentWindow.bpmnModeler;
  if (!iframeContentWindow.bpmnModeler) {
    message.error('设计器加载失败，原因：window下面bpmnModeler对象丢失！');
    return;
  }
  const accessStore = useAccessStore();

  const msg = {
    type: 'userInfo',
    message: {
      token: accessStore.accessToken,
    },
  };
  hideSaveBtn(iframe);
  changeDesignerTheme(iframe);
  initCallback(bpmnModeler.value);
  iframeContentWindow.postMessage(JSON.stringify(msg), '*');
  // 加载 xml
  loadModelXml(iframe);
};

// 加载xml
const loadModelXml = async () => {
  if (!props.modelKey) {
    message.error('modelKey为空，加载失败！');
    return;
  }
  loading.value = true;
  try {
    const res = await getBpmnByModelId({ modelId: props.modelId });

    if (bpmnModeler.value) {
      bpmnModeler.value
        .importXML(res.modelXml)
        .then(() => {
          bpmnModeler.value?.get('canvas').zoom('fit-viewport', {});
          loading.value = false;
        })
        .catch((error) => {
          message.error('加载设计器XML失败！', error);
          loading.value = false;
        });

      updateModelInfo();
    } else {
      loading.value = false;
    }
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
};

async function updateModelInfo() {
  await nextTick();
  const iframeContentWindow = frameRef.value?.contentWindow as any;
  if (!iframeContentWindow || !iframeContentWindow.updateModelInfo) {
    return;
  }
  // 新增内容，手动设置模板id和名称
  iframeContentWindow.updateModelInfo({
    id: props.modelKey,
    name: props.modelName,
  });
}

const getBpmnXml = () => {
  return bpmnModeler.value.saveXML({ format: true });
};

const hideSaveBtn = (iframe) => {
  const iframeWindow = iframe.contentWindow;
  if (iframeWindow) {
    const btns = iframeWindow.document.querySelector(
      '.bpmn-toolbar .arco-btn-group',
    );
    const firstBtn = btns?.children?.[0];
    if (firstBtn?.innerText === '保存') {
      firstBtn.style.display = 'none';
    }
  }
};

const changeDesignerTheme = (iframe) => {
  // 获取当前框架主题
  const iframeWindow = iframe.contentWindow;
  if (iframeWindow) {
    if (isDark.value) {
      iframeWindow.document.body.setAttribute('arco-theme', 'dark');
    } else {
      iframeWindow.document.body.removeAttribute('arco-theme');
    }
    iframeWindow.toggleLang('zh_CN');
  }
};

const getIssuesMap = () => {
  return issuesMap.value;
};

onMounted(() => {
  loading.value = true;
  init();
});

watch(
  () => props.modelKey,
  () => updateModelInfo(),
  { immediate: true },
);

defineExpose({
  getBpmnXml,
  getIssuesMap,
});
</script>

<template>
  <div class="h-full h-full">
    <Spin
      wrapper-class-name="h-full w-full custom-spin-container [&_.ant-spin-container]:h-full [&_.ant-spin-container]:w-full"
      :spinning="loading"
      size="large"
    >
      <iframe
        class="!w-full !h-full border-0"
        :src="frameSrc"
        ref="frameRef"
      ></iframe>
    </Spin>
  </div>
</template>
