import type { RouteRecordRaw } from 'vue-router';

/**
 * 公开流程图预览路由（对应旧项目 src/router/routes/mainOut.ts 的 /preview/bpmn，
 * meta.ignoreAuth: true）。
 *
 * vben5 免鉴权实现：加入 coreRoutes 后，name 会被 coreRouteNames 递归收集，
 * setupAccessGuard 直接放行；同时标记 ignoreAccess 作为双保险。
 * 独立整页，不套 BasicLayout，也不会出现在后台菜单中。
 */
export const publicPreviewRoutes: RouteRecordRaw[] = [
  {
    path: '/preview/bpmn',
    name: 'BpmnPreview',
    component: () => import('#/views/sys/public/preview/bpmnPreview.vue'),
    meta: {
      title: 'Bpmn流程图预览',
      ignoreAccess: true,
      hideInBreadcrumb: true,
      hideInMenu: true,
      hideInTab: true,
    },
  },
];
