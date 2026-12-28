import type { RouteRecordRaw } from 'vue-router';

import { mergeRouteModules, traverseTreeValues } from '@vben/utils';

import { coreRoutes, fallbackNotFoundRoute } from './core';

const dynamicRouteFiles = import.meta.glob('./modules/**/*.ts', {
  eager: true,
});

// 有需要可以自行打开注释，并创建文件夹
// const externalRouteFiles = import.meta.glob('./external/**/*.ts', { eager: true });
// const staticRouteFiles = import.meta.glob('./static/**/*.ts', { eager: true });

/** 动态路由 */
const dynamicRoutes: RouteRecordRaw[] = mergeRouteModules(dynamicRouteFiles);

/** 外部路由列表，访问这些页面可以不需要Layout，可能用于内嵌在别的系统(不会显示在菜单中) */
// const externalRoutes: RouteRecordRaw[] = mergeRouteModules(externalRouteFiles);
// const staticRoutes: RouteRecordRaw[] = mergeRouteModules(staticRouteFiles);
const BasicLayout = () => import('#/layouts/basic.vue');

/** 已发布流程只读详情页（流程全景/总览点击进入，不依赖左侧菜单动态路由） */
const staticRoutes: RouteRecordRaw[] = [
  {
    component: BasicLayout,
    meta: {
      title: '流程详情',
      hideInMenu: true,
      hideInTab: true,
    },
    name: 'FlowOverviewDetailPage',
    path: '/bpm/flowOverview/detail',
    children: [
      {
        component: () => import('#/views/bpm/flowOverview/FlowOverviewDetailPage.vue'),
        meta: {
          title: '流程详情',
          hideInMenu: true,
          hideInTab: true,
        },
        name: 'FlowOverviewDetailContent',
        path: '',
      },
    ],
  },
];
const externalRoutes: RouteRecordRaw[] = [];

/** 路由列表，由基本路由、外部路由和404兜底路由组成
 *  无需走权限验证（会一直显示在菜单中） */
const routes: RouteRecordRaw[] = [
  ...coreRoutes,
  ...externalRoutes,
  fallbackNotFoundRoute,
];

/** 基本路由列表，这些路由不需要进入权限拦截 */
const coreRouteNames = traverseTreeValues(coreRoutes, (route) => route.name);

/** 有权限校验的路由列表，包含动态路由和静态路由 */
const accessRoutes = [...dynamicRoutes, ...staticRoutes];
export { accessRoutes, coreRouteNames, routes };
