import type { RouteRecordStringComponent } from '@vben/types';

import { requestClient } from '#/api/request';
import { findPathAll, forEach, listToTree } from '#/utils/helper/treeHelper';

/**
 * 获取用户所有菜单
 */
export async function getAllMenusApi() {
  return requestClient
    .get<RouteRecordStringComponent[]>('/flow/main/getLoginModules', {
      responseReturn: 'body',
    })
    .then((res) => {
      console.log('[Menu API] 原始响应:', res);
      const menus = res?.data || res;
      console.log(
        '[Menu API] 解析后菜单数据量:',
        Array.isArray(menus) ? menus.length : typeof menus,
      );
      const menuTree = genMenuTree(menus);
      return menuTree;
    });
}

// 后端组件路径 → 前端实际文件路径映射（处理后端路径与项目文件结构不一致的情况）
const COMPONENT_PATH_MAP: Record<string, string> = {
  '/bpm/institutionClassification/index.vue':
    '/institution/institutionClassification/index.vue',
  '/bpm/institutionManagement/index.vue':
    '/institution/institutionManagement/index.vue',
};

function genMenuTree(menus: any[]) {
  if (!Array.isArray(menus)) return [];

  // 过滤掉不需要的菜单
  const validMenus = menus.filter((item) => item && item.path !== '/analysis');

  // 记录需要隐藏的菜单ID
  const hideMenuIds: string[] = [];
  let hasWorkbenchFlag = false;

  // 统计「同一组件目录 + 同一父节点」下的不同 url。
  // 只有同父、同组件、不同 url 的菜单才需要保留 url 相对路径来区分内容
  // （如集成文档 wechat/dingtalk/feishu 都用 /sys/integration/index），
  // 否则统一用组件目录作为 path 会导致这些菜单路由冲突、全部指向同一页面。
  // 其它复用场景（父节点不同）保持原有行为，不改变历史路由。
  const sharedComponentGroups = new Map<string, Set<string>>();
  for (const item of validMenus) {
    const comp = item?.component;
    if (typeof comp === 'string' && comp.startsWith('/') && comp !== 'LAYOUT') {
      const dir = comp.replace(/\/index(\.vue)?$/, '');
      const key = `${dir}::${item.pid ?? ''}`;
      if (!sharedComponentGroups.has(key)) {
        sharedComponentGroups.set(key, new Set());
      }
      sharedComponentGroups.get(key)!.add(String(item.url ?? ''));
    }
  }

  validMenus.forEach((item) => {
    const sn = item.sn;

    // 路径处理
    const rawUrl = item.url;
    item.path =
      !item.pid && item.url && !item.url.startsWith('/')
        ? `/${item.url}`
        : item.url || item.path;

    // 组件映射：LAYOUT → BasicLayout
    item.component =
      item.component === 'LAYOUT' ? 'BasicLayout' : item.component;

    // 路径修正：当 url 是相对路径(如 "workbench")，而 component 是绝对路径且包含目录时，
    // 使用 component 目录作为路由 path (如 "/dashboard/workbench/index" → "/dashboard/workbench")
    if (
      rawUrl &&
      !rawUrl.startsWith('/') &&
      item.component &&
      typeof item.component === 'string' &&
      item.component.startsWith('/') &&
      item.component !== 'BasicLayout'
    ) {
      const compDir = item.component.replace(/\/index(\.vue)?$/, '');
      const groupKey = `${compDir}::${item.pid ?? ''}`;
      const isSharedComponent =
        (sharedComponentGroups.get(groupKey)?.size ?? 0) > 1;
      if (!isSharedComponent && compDir !== item.path) {
        item.path = compDir;
      }
    }

    // 组件路径映射：处理后端路径与实际文件路径不一致的情况
    // 后端返回的 component 可能带或不带 .vue 后缀，两种都兼容
    if (item.component && typeof item.component === 'string') {
      const comp = item.component;
      const mapped = COMPONENT_PATH_MAP[comp] || COMPONENT_PATH_MAP[`${comp}.vue`];
      if (mapped) {
        item.component = mapped;
      }
    }

    // 菜单元数据
    item.meta = {
      title: item.name,
      icon: item.image,
      order: item.orderNo,
      hideInMenu: item.showStatus === 0,
    };

    item.name = sn;

    if (item.showStatus === 0) {
      hideMenuIds.push(item.id);
    }

    if (item.name === 'Workbench') {
      hasWorkbenchFlag = true;
    }
  });

  // 如果没有首页菜单，默认添加一个
  if (hasWorkbenchFlag) {
    const wb = validMenus.find((m) => m.name === 'Workbench');
    console.log('[Menu] 后端返回的 Workbench:', JSON.stringify(wb));
  } else {
    console.log('[Menu] 后端未返回 Workbench，插入默认首页');
    validMenus.unshift({
      id: 'default-workbench',
      name: 'Workbench',
      meta: {
        title: '首页',
        icon: 'ant-design:home-outlined',
        order: 0,
        hideInMenu: false,
      },
      url: '/dashboard/workbench',
      path: '/dashboard/workbench',
      sn: 'Workbench',
      orderNo: 0,
      pid: null,
      component: '/dashboard/workbench/index',
    } as any);
  }

  // flat list → tree
  const menuTree = listToTree(validMenus, {
    id: 'id',
    children: 'children',
    pid: 'pid',
  });

  // 处理隐藏菜单的 activeMenu，保证选中正确的父菜单
  forEach(menuTree, (item) => {
    if (hideMenuIds.includes(item.id)) {
      const allPath = findPathAll(menuTree, (it: any) => it.id === item.id)[0];
      if (allPath && allPath.length > 0) {
        allPath.pop();
        if (allPath.length > 0) {
          item.meta.currentActiveMenu = allPath
            .map((it: any) => it.path)
            .join('/');
        }
      }
    }
  });

  // 兼容旧版地址：后端菜单 url 拼出的路径（如 /procModeling/custom）与
  // 新版按组件目录生成的路径（如 /form/custom/modelInfo）不一致时，
  // 用 alias 保留旧地址，避免历史书签/外部链接 404
  // 需在“中间层级去除 component”之前执行，否则分支节点会丢失 component 而无法补 alias
  applyLegacyAlias(menuTree);

  // 中间层级目录去除 component 属性（有可见子菜单时）
  forEach(menuTree, (node) => {
    if (node.children && node.children.length > 0 && !!node.pid) {
      const noHideMenuIdx = node.children.findIndex(
        (itm: any) => !itm.meta?.hideInMenu,
      );
      if (noHideMenuIdx !== -1) {
        delete node.component;
      }
    }
  });

  return menuTree;
}

/**
 * 为路由补充旧版路径别名
 *
 * 两类旧地址都需要保留：
 * 1. 后端菜单 url 按层级拼出的路径（如 /org/positionInfoManager/positionInfo）；
 * 2. 早期版本直接用组件目录生成的路径（如 /org/positionInfo）。
 * 后者在「多个菜单复用同一组件」时已不再作为主 path（否则路由冲突），
 * 但仍需作为 alias 保留，避免历史书签 / 外部链接 404。
 */
function applyLegacyAlias(nodes: any[], parentLegacy = '') {
  const usedAlias = new Set<string>();

  const walk = (list: any[], parent: string) => {
    for (const node of list) {
      const url = typeof node.url === 'string' ? node.url : '';
      const legacy = url.startsWith('/')
        ? url
        : [parent, url].filter(Boolean).join('/');
      const legacyPath = `/${legacy}`
        .replaceAll(/\/{2,}/g, '/')
        .replace(/\/$/, '');

      const currentPath = String(node.path || '');
      const normalizedCurrent = currentPath.startsWith('/')
        ? currentPath
        : `/${currentPath}`;

      const aliases: string[] = [];
      const pushAlias = (candidate: string) => {
        if (
          node.component &&
          candidate &&
          candidate !== '/' &&
          candidate !== normalizedCurrent &&
          !usedAlias.has(candidate) &&
          !aliases.includes(candidate)
        ) {
          aliases.push(candidate);
          usedAlias.add(candidate);
        }
      };

      // 1) 后端 url 拼出的旧版路径
      pushAlias(legacyPath);

      // 2) 早期按组件目录生成的主路径（组件被复用时已不再作为主 path）
      if (typeof node.component === 'string' && node.component.startsWith('/')) {
        const compDir = node.component.replace(/\/index(\.vue)?$/, '');
        pushAlias(compDir.startsWith('/') ? compDir : `/${compDir}`);
      }

      if (aliases.length > 0) {
        node.alias = aliases.length === 1 ? aliases[0] : aliases;
      }

      if (Array.isArray(node.children) && node.children.length > 0) {
        walk(node.children, legacyPath);
      }
    }
  };

  walk(nodes, parentLegacy);
}
