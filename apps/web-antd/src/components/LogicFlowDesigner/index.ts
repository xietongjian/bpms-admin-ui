import type { App } from 'vue';
import IntegralDesigner from './IntegralDesigner.vue';
import { getLfLocalStorage, setLfLocalStorage } from './utils';

/**
 * 兼容旧版 lf-designer 的 Icons 插件导出。
 * 新的 LogicFlow 2.x 设计器不再依赖旧的全局图标组件，保留空实现避免调用方报错。
 */
const Icons = {
  install(_app: App) {
    // no-op
  },
};

export { IntegralDesigner, Icons, getLfLocalStorage, setLfLocalStorage };
export default IntegralDesigner;
