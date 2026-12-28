<script lang="ts" setup>
// DMN模拟 - 参考：https://consulting.camunda.com/dmn-simulator/
// 高亮显示行 - 参考：https://forum.bpmn.io/t/dmn-js-how-to-highlight-selected-rules/4633/5
import { computed, nextTick, ref, unref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { usePreferences } from '@vben/preferences';

import {
  ArrowRightOutlined,
  CaretRightOutlined,
  CloseOutlined,
  ForwardOutlined,
} from '@ant-design/icons-vue';
import { Button, Col, Empty, message, Row, Tooltip } from 'ant-design-vue';
import MoveCanvasModule from 'diagram-js/lib/navigation/movecanvas';
import ZoomScrollModule from 'diagram-js/lib/navigation/zoomscroll';
import DmnViewer from 'dmn-js/lib/Viewer';

import { useVbenForm } from '#/adapter/form';
import {
  calcDmnSimulatorOutput,
  getByModelId,
  getDmnSimulatorInputParamsByModelKey,
} from '#/api/flowable/dmn/modelInfo';
import { CodeEditor, MODE } from '#/components/CodeEditor';
import { dmnSimulatorInputFormSchema } from '#/views/flowable/dmn/modelInfo/modelInfo.data';

// import customTranslate from './plugins/translate/customTranslate';
import customTranslate from './plugins/dmn-translate/ZhCnTranslate';

import 'dmn-js/dist/assets/diagram-js.css';
import 'dmn-js/dist/assets/dmn-js-drd.css';
import 'dmn-js/dist/assets/dmn-js-decision-table.css';
import 'dmn-js/dist/assets/dmn-js-decision-table-controls.css';
import 'dmn-js/dist/assets/dmn-js-literal-expression.css';
import 'dmn-js/dist/assets/dmn-js-shared.css';
import 'dmn-js/dist/assets/dmn-font/css/dmn.css';

const { isDark } = usePreferences();
const getTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const fieldNameReplaceStr = '_______';

let dmnViewer = null;
const customTranslateModule = {
  translate: ['value', customTranslate],
};

const dmnCanvasId = ref(`dmnCanvas${Date.now()}`);
const exportLoading = ref<boolean>(false);
const simulatorMode = ref<boolean>(false);
const controllerBtnVisibility = ref<boolean>(false);
const modelName = ref('');

const simulatorInputParams = ref([]);
const simulatorOutputParams = ref(null);
const modelKey = ref('');
const simulatorInputParamsLoading = ref(false);
const simulatorOutputParamsLoading = ref(false);
/*  const [
    registerSimulatorInputForm,
    { setFieldsValue, resetSchema, updateSchema, resetFields, validate },
  ] = useForm({
    labelWidth: 100,
    schemas: dmnSimulatorInputFormSchema,
    showActionButtonGroup: false,
    autoFocusFirstItem: true,
  });*/
/*
  const [registerModal, { setModalProps, closeModal, changeLoading }] = useModalInner(
    async (data) => {
      const { modelId } = data;
      modelKey.value = data.modelKey;
      await init(modelId);
      resetFields();
      simulatorMode.value = false;
      simulatorInputParams.value = [];
      simulatorOutputParams.value = null;
      simulatorOutputParamsLoading.value = false;
      setModalProps({ confirmLoading: false });
      changeLoading(true);
    },
  );*/

const [BasicModal, modalApi] = useVbenModal({
  draggable: true,
  // 对齐旧项目：预览弹窗仅提供关闭按钮
  showConfirmButton: false,
  cancelText: '关闭',
  onCancel() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      const values = modalApi.getData() as Record<string, any> | undefined;
      if (values) {
        // 对齐旧项目 useModalInner：重置模拟状态、记录模型信息并渲染 DMN 视图
        modelKey.value = values.modelKey || '';
        modelName.value = values.name || '';
        simulatorMode.value = false;
        simulatorInputParams.value = [];
        simulatorOutputParams.value = null;
        simulatorOutputParamsLoading.value = false;
        await formApi.reset();
        await formApi.setValues(values);
        modalApi.setState({ loading: false, confirmLoading: false });
        await nextTick();
        await init(values.modelId);
      }
    }
  },
});

const [BasicForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      // class: 'w-full',
    },
  },
  showDefaultActions: false,
  layout: 'horizontal',
  schema: dmnSimulatorInputFormSchema,
  wrapperClass: 'grid-cols-1',
});

function importXml(modelInfo) {
  const modelXmlTemp = modelInfo.modelXml;
  dmnViewer.importXML(modelXmlTemp, (err) => {
    if (err) {
      console.error(err);
    }
    const views = dmnViewer.getViews();

    const decisionTableViews = views.filter(
      ({ type }) => type === 'decisionTable',
    );

    if (decisionTableViews.length === 1) {
      dmnViewer.open(decisionTableViews[0]);
    }

    const canvas = dmnViewer.getActiveViewer().get('canvas');
    return new Promise((resolve, reject) => {
      canvas.resized();
      canvas.zoom('fit-viewport', { x: 0, y: 0 });
      return resolve();
    });
  });
}

async function init(modelId) {
  if (!modelId) {
    return;
  }
  // changeLoading(true);

  dmnViewer && dmnViewer.destroy();
  dmnViewer = new DmnViewer({
    container: document.querySelector(`#${dmnCanvasId.value}`),
    decisionTable: {
      additionalModules: [customTranslateModule],
    },
    drd: {
      additionalModules: [MoveCanvasModule, ZoomScrollModule],
    },
  });

  getByModelId({ modelId }).then((res) => {
    if (!res) {
      return;
    }
    controllerBtnVisibility.value = Number(res.status) === 3;
    importXml(res);
    // changeLoading(false);
  });
}

// 根据所需类型进行转码并返回下载地址
function setEncoded(type, filename = 'diagram', data) {
  const encodedData = encodeURIComponent(data);
  return {
    filename: `${filename}.${type}`,
    href: `data:application/${type === 'svg' ? 'text/xml' : 'bpmn20-xml'};charset=UTF-8,${encodedData}`,
    data,
  };
}

// 下载流程图到本地
async function downloadProcess(type, name) {
  try {
    // 按需要类型创建文件并下载
    if (type === 'xml' || type === 'bpmn') {
      const { err, xml } = await dmnViewer.saveXML();
      // 读取异常时抛出异常
      if (err) {
        console.error(`[Process Designer Warn ]: ${err.message || err}`);
      }
      const { href, filename } = setEncoded(type.toUpperCase(), name, xml);
      downloadFunc(href, filename);
    } else {
      const { err, svg } = await dmnViewer.saveSVG();
      // 读取异常时抛出异常
      if (err) {
        return console.error(err);
      }
      const { href, filename } = setEncoded('SVG', name, svg);
      downloadFunc(href, filename);
    }
  } catch (error) {
    console.error(`[Process Designer Warn ]: ${error.message || error}`);
  }

  // 文件下载方法
  function downloadFunc(href, filename) {
    if (href && filename) {
      const a = document.createElement('a');
      a.download = filename; // 指定下载的文件名
      a.href = href; //  URL对象
      a.click(); // 模拟点击
      URL.revokeObjectURL(a.href); // 释放URL 对象
    }
  }
}

function handleExportDiagram() {
  // 导出流程图
  exportLoading.value = true;
  downloadProcess('svg', modelName.value).finally(() => {
    exportLoading.value = false;
  });
}

async function handleSimulator() {
  simulatorMode.value = !simulatorMode.value;
  if (simulatorMode.value) {
    if (simulatorInputParams.value.length > 0) {
      return;
    }
    try {
      simulatorInputParamsLoading.value = true;
      simulatorInputParams.value = await getDmnSimulatorInputParamsByModelKey({
        modelKey: modelKey.value,
      });
      if (
        unref(simulatorInputParams) &&
        unref(simulatorInputParams).length > 0
      ) {
        const schemaItems = unref(simulatorInputParams).map((item) => {
          return {
            field: item.fieldName.replaceAll('.', fieldNameReplaceStr),
            component: 'Input',
            label: item.fieldLabel,
            required: true,
            colProps: { span: 24 },
            componentProps: {
              autocomplete: 'off',
            },
          };
        });
        // await resetSchema(schemaItems);
      }
      simulatorInputParamsLoading.value = false;
    } finally {
      // changeLoading(false);
      simulatorInputParamsLoading.value = false;
    }
  }
}

async function handleSubmit() {
  try {
    simulatorOutputParamsLoading.value = true;
    // setModalProps({ confirmLoading: true });
    const values = await formApi.validate();
    const datas = { decisionKey: unref(modelKey) };

    const inputDataVos = [];
    for (const value in values) {
      const variable = value.replaceAll(
        new RegExp(fieldNameReplaceStr, 'ig'),
        '.',
      );
      inputDataVos.push({
        variable,
        value: values[value],
        label: 'xx',
      });
    }

    if (inputDataVos.length <= 0) {
      simulatorOutputParamsLoading.value = false;
      // setModalProps({ confirmLoading: false });
      message.warn('输入参数不能为空！');
      return;
    }

    datas.inputDataVos = inputDataVos;
    const res = await calcDmnSimulatorOutput(datas);
    simulatorOutputParams.value = res;
    simulatorOutputParamsLoading.value = false;
  } finally {
    // changeLoading(false);
    // setModalProps({ confirmLoading: false });
    simulatorOutputParamsLoading.value = false;
  }
}

defineExpose(modalApi);
</script>
<template>
  <BasicModal class="w-[800px]">
    <div
      class="dmn-container relative h-[400px] w-full px-[10px] [&_.containers]:relative [&_.containers]:z-[4] [&_.containers]:h-full [&_.containers]:w-full [&_.canvas]:h-full [&_.canvas]:w-full [&_.bjs-powered-by]:hidden [&_.svg-controller]:absolute [&_.svg-controller]:bottom-[-5px] [&_.svg-controller]:z-[9] [&_.svg-controller]:m-auto [&_.svg-controller]:w-full [&_.svg-controller]:text-center [&_.svg-controller]:opacity-0 [&_.svg-controller]:transition-all [&_.svg-controller]:duration-800 [&:hover_.svg-controller]:bottom-[5px] [&:hover_.svg-controller]:opacity-100 [&_.dmn-simulator-container]:absolute [&_.dmn-simulator-container]:inset-x-[10px] [&_.dmn-simulator-container]:top-0 [&_.dmn-simulator-container]:z-[1] [&_.dmn-simulator-container]:h-full [&_.dmn-simulator-container]:border-[3px] [&_.dmn-simulator-container]:border-[#00be00] [&_.dmn-simulator-container]:bg-[var(--component-background-color)] [&_.dmn-simulator-container]:p-[20px] [&_.dmn-simulator-container]:opacity-0 [&_.dmn-simulator-container]:transition-all [&_.dmn-simulator-container]:duration-800 [&_.dmn-simulator-container.simulator]:z-[5] [&_.dmn-simulator-container.simulator]:opacity-100 [&_.dmn-engine-container_.dmn-engine-result]:min-h-[200px] [&_.dmn-engine-container_.dmn-engine-result]:rounded-[8px] [&_.dmn-engine-container_.dmn-engine-result]:border [&_.dmn-engine-container_.dmn-engine-result]:border-[#eee] [&_.dmn-engine-container_.dmn-engine-result]:p-[20px] [&_.dmn-engine]:flex [&_.dmn-engine]:text-[#03471bb3] [&_.dmn-engine-arrow]:m-auto [&_.dmn-engine-arrow]:w-[40px] [&_.dmn-engine-arrow]:text-[30px] [&_.dmn-engine-arrow]:text-[#ccc] [&_.dmn-engine-box]:m-auto [&_.dmn-engine-box]:w-[80px] [&_.dmn-engine-box]:cursor-pointer [&_.dmn-engine-box]:rounded-[8px] [&_.dmn-engine-box]:border [&_.dmn-engine-box]:border-[#eee] [&_.dmn-engine-box]:p-[10px] [&_.dmn-engine-box:hover]:border-[#ccc] [&_.dmn-engine-box:hover]:text-[#03471be6]"
    >
      <div v-if="controllerBtnVisibility" class="svg-controller">
        <Tooltip :title="simulatorMode ? '退出模拟' : '模拟'">
          <Button
            title="模拟"
            shape="circle"
            size="small"
            @click="handleSimulator"
            :type="simulatorMode ? 'error' : 'success'"
          >
            <CloseOutlined v-if="simulatorMode" />
            <CaretRightOutlined v-else />
          </Button>
        </Tooltip>
      </div>
      <div class="containers">
        <div :id="dmnCanvasId" class="dmnCanvas canvas"></div>
      </div>
      <div
        class="dmn-simulator-container"
        :class="{ simulator: simulatorMode }"
      >
        <Row class="text-center">
          <Col span="10">
            <h1 class="mt-0">输入参数</h1>
          </Col>
          <Col span="4" />
          <Col span="10">
            <h1 class="mt-0">执行结果</h1>
          </Col>
        </Row>
        <Row class="dmn-engine-container" justify="space-around" align="middle">
          <Col span="10">
            <div class="dmn-engine-result">
              <div
                :style="{
                  display: simulatorInputParams.length > 0 ? 'block' : 'none',
                }"
                v-loading="simulatorInputParamsLoading"
              >
                <BasicForm />
              </div>
              <Empty
                v-if="simulatorInputParams.length <= 0"
                description="无输入参数"
              />
            </div>
          </Col>
          <Col span="4">
            <div class="dmn-engine text-center">
              <div class="dmn-engine-arrow">
                <ArrowRightOutlined />
              </div>
              <div class="dmn-engine-box" @click="handleSubmit">
                <ForwardOutlined style="font-size: 50px" />
              </div>
              <div class="dmn-engine-arrow">
                <ArrowRightOutlined />
              </div>
            </div>
          </Col>
          <Col span="10">
            <div
              class="dmn-engine-result"
              v-loading="simulatorOutputParamsLoading"
            >
              <div v-if="simulatorOutputParams">
                <CodeEditor
                  readonly
                  auto-format
                  v-model:value="simulatorOutputParams"
                  :mode="MODE.JSON"
                />
              </div>
              <Empty v-else description="暂无输出" />
            </div>
          </Col>
        </Row>
      </div>
    </div>
  </BasicModal>
</template>
