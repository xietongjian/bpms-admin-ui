import { createVNode, render } from 'vue';

import { Spin } from 'ant-design-vue';

interface UseLoadingOptions {
  /** 加载提示文案 */
  tip?: string;
}

/**
 * 全屏加载遮罩，替代 vben2 的 `useLoading`
 *
 * ```ts
 * const [openFullLoading, closeFullLoading] = useLoading({ tip: '下载中...' });
 * openFullLoading();
 * // ...
 * closeFullLoading();
 * ```
 */
export function useLoading(options: UseLoadingOptions = {}) {
  let container: HTMLElement | null = null;

  function open() {
    if (container) {
      return;
    }
    container = document.createElement('div');
    container.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9999',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'background:rgba(0,0,0,0.35)',
    ].join(';');
    document.body.append(container);
    render(
      createVNode(Spin, {
        size: 'large',
        tip: options.tip ?? '加载中...',
      }),
      container,
    );
  }

  function close() {
    if (!container) {
      return;
    }
    render(null, container);
    container.remove();
    container = null;
  }

  return [open, close] as const;
}

export default useLoading;
