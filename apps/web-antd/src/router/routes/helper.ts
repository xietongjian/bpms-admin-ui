import type { RouteRecordRaw } from 'vue-router';

const HelperLayout = () => import('#/layouts/helper.vue');

/** 帮助中心顶部菜单，供独立布局的 Header 渲染 */
export const helperMenuItems = [
  { key: '/helper/home', label: '主页' },
  { key: '/helper/docs', label: '文档中心' },
  { key: '/helper/api', label: '开放接口' },
];

/**
 * 帮助中心路由。
 *
 * vben5 的免鉴权实现方式：路由加入 coreRoutes 后，其 name 会被
 * `coreRouteNames` 递归收集，setupAccessGuard 对这些路由直接 return true，
 * 既不做 accessToken 检查，也不会触发 fetchUserInfo / generateAccess。
 * 同时标记 ignoreAccess 作为双保险（与旧项目 meta.ignoreAuth 对齐）。
 *
 * 该路由不套 BasicLayout，使用独立整页布局，也不会出现在后台菜单中。
 */
export const helperRoutes: RouteRecordRaw[] = [
  {
    path: '/helper',
    name: 'Helper',
    component: HelperLayout,
    redirect: '/helper/home',
    meta: {
      title: '帮助中心',
      ignoreAccess: true,
      hideInBreadcrumb: true,
      hideInMenu: true,
      hideInTab: true,
    },
    children: [
      {
        path: 'home',
        name: 'HelperHome',
        component: () => import('#/views/sys/helper/index.vue'),
        meta: {
          title: '主页',
          ignoreAccess: true,
          hideInBreadcrumb: true,
          hideInMenu: true,
          hideInTab: true,
        },
      },
      {
        path: 'docs',
        name: 'HelperDoc',
        component: () => import('#/views/sys/helper/docs.vue'),
        meta: {
          title: '文档中心',
          ignoreAccess: true,
          hideInBreadcrumb: true,
          hideInMenu: true,
          hideInTab: true,
        },
      },
      {
        path: 'api',
        name: 'HelperApi',
        component: () => import('#/views/sys/helper/openApi.vue'),
        meta: {
          title: '开放接口',
          ignoreAccess: true,
          hideInBreadcrumb: true,
          hideInMenu: true,
          hideInTab: true,
        },
      },
    ],
  },
];
