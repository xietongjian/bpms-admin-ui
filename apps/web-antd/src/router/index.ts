import {
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';

import { resetStaticRoutes } from '@vben/utils';

import { createRouterGuard } from './guard';
import { routes } from './routes';

// 兼容旧项目 hash 形式的公开预览链接（/#/preview/bpmn?modelKey=xxx）：
// 新项目默认 history 模式，进入路由前归一为 history 路径，避免被根路由重定向到登录页。
if (import.meta.env.VITE_ROUTER_HISTORY !== 'hash') {
  const match = /^#(\/preview\/bpmn(?:\?.*)?)$/.exec(window.location.hash);
  if (match) {
    window.history.replaceState(null, '', match[1]);
  }
}

/**
 *  @zh_CN 创建vue-router实例
 */
const router = createRouter({
  history:
    import.meta.env.VITE_ROUTER_HISTORY === 'hash'
      ? createWebHashHistory(import.meta.env.VITE_BASE)
      : createWebHistory(import.meta.env.VITE_BASE),
  // 应该添加到路由的初始路由列表。
  routes,
  scrollBehavior: (to, _from, savedPosition) => {
    if (savedPosition) {
      return savedPosition;
    }
    return to.hash ? { behavior: 'smooth', el: to.hash } : { left: 0, top: 0 };
  },
  // 是否应该禁止尾部斜杠。
  // strict: true,
});

const resetRoutes = () => resetStaticRoutes(router, routes);

// 创建路由守卫
createRouterGuard(router);

export { resetRoutes, router };
