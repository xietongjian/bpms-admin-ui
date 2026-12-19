# BPMS 项目迁移记忆

## 项目信息
- **新项目**: `d:\workspace\xtj\bpms-admin-ui` (vben5, apps/web-antd)
- **老项目**: `D:\workspace\xtj\prodflow-admin-ui` (vben2)
- **迁移策略**: 从老项目拷贝缺失模块，按 vben5 模式重写

## vben5 实现模式

### 单列表页面 (参考 `views/base/app/index.vue`)
- 使用 `useVbenVxeGrid` 替代 `useTable`
- 使用 `VbenTableAction` / `TableAction` 处理操作列
- 使用 `Page` / `ColPage` 包裹
- Modal 使用 `ref()` 模式: `modalRef.setData()`, `modalRef.open()`, `modalRef.setState()`
- API 返回 `{success, msg}` 格式
- 权限使用 `v-access:code="PerPrefix + PerEnum.XXX"`
- 搜索表单通过 `formOptions.schema` 配置

### 左右布局页面 (参考 `views/flowable/bpmn/modelInfo/index.vue`)
- 使用 `ColPage` 组件
- 左侧树组件 + 右侧表格
- FlowCategoryTree: `#/views/components/leftTree/FlowCategoryTree.vue`
- OrgTree: `#/views/components/leftTree/OrgTree.vue`

### Modal 组件模式
- `useVbenModal` 返回 `[BasicModal, modalApi]`
- `defineExpose(modalApi)` 暴露 API
- 数据类型泛型传在 `useVbenModal<TData>()` 上，**不能**传给 `getData()`:
  - ✅ `useVbenModal<Record<string, any>>({...})` + `modalApi.getData()`
  - ❌ `modalApi.getData<Record<string, any>>()` → 报 `Expected 0 type arguments, but got 1`
  - 原因: `getData(): TData | undefined` 不接受类型参数 (`modal-api.ts:109`)
- `modalApi.getData() || {}` — 必须加 `|| {}` fallback，未 `setData()` 时返回 undefined
- 父组件通过 `ref.setData()`, `ref.open()`, `ref.setState()` 控制

### Modal 常用状态配置 (ModalApiOptions)
- `fullscreen: true` — 打开即全屏（⚠️ 无 `defaultFullscreen` 这个 key）
- `closable: false` — 隐藏右上角默认关闭按钮
- `fullscreenButton: false` — 隐藏右上角全屏切换按钮
- `destroyOnClose: true` — 关闭时销毁内容
- `#title` 插槽可替换 Modal 默认标题栏

### requestClient 响应返回方式（⚠️ vben2 → vben5 重大变更）
- vben5 只有 `responseReturn?: 'body' | 'data' | 'raw'`（`packages/effects/request/src/request-client/types.ts:28`）
- **vben2 的 `isReturnNativeResponse` / `isTransformResponse` 在 vben5 中已不存在**，见到就要替换：
  - `isReturnNativeResponse: true`（返回原始 AxiosResponse）→ 通常应改为 `responseReturn: 'body'`
  - 判据：看调用方解构什么。若 `const {success, msg} = await api()` → 用 `'body'`
  - 若用 `'raw'`，调用方拿到的是 AxiosResponse，需再取 `.data`，通常不符合预期
- 本项目全局默认 `responseReturn: 'data'`，`successCode: '100'`，`codeField: 'code'`（`api/request.ts:115`）
- 后端返回 `{success, msg}` 而非 `{code, data}` 结构的接口，必须用 `'body'` 跳过 code 校验
- **⚠️ 不能一刀切替换，必须逐个查调用方**：
  - `const res = await x(); res.data.success` → `'raw'`
  - `const {success, msg} = await x()` → `'body'`
  - 无调用 → 跟随同文件已迁移函数的风格
- **blob 下载必须 `'raw'`**：`{ responseType: 'blob', responseReturn: 'raw' }`。改 `'body'` 会对 Blob 取 `codeField` 直接报错
- **同名函数可能分属两个模块且风格相反**（迁移时极易搞混）：
  - `#/api/process/process` = RAW 派，被 `views/process/components/` 调用
  - `#/api/flowoperation/processTask` = BODY 派，被 `views/components/preview/processFormPreview/` 调用
  - 改之前先确认调用方 import 自哪个模块
- 同一文件内也可能风格分裂（如 `process/process.ts` 的 `revokeProcess` 是 BODY，其余同批是 RAW），
  所以 `replace_all` 之前要先把例外项单独改掉
- 状态：截至 2026-08-29，`src/api` 目录 `isReturnNativeResponse` 已全部清零

### 样式约定：Tailwind CSS v4
- 版本：`tailwindcss: ^4.3.3` + `@tailwindcss/vite: ^4.3.3`（`pnpm-workspace.yaml` catalog）
- **v4 是 CSS-first 配置：项目里没有 `tailwind.config.js`**，不要去找/建它；主题通过 CSS 的 `@theme` 定义
- 业务代码优先用 Tailwind 工具类，**避免 `<style scoped>`**（新写/重构时把 scss 类改成工具类）
- Vue 属性顺序：`class` 等 OTHER_ATTR 要排在 `@click` 等 EVENTS **之前**（`vue/attributes-order` 规则）
- ⚠️ `truncate` 对 inline 元素（如 `<span>`）无效，需 block/inline-block 或 flex item，且父级链要有 `min-w-0`
- ⚠️ **vben5 form schema 禁用 vben2 写法**：不能用 `rules: [...]` 数组、`required: true`、`ifShow`、`colProps`
  - 必填/格式校验用 zod：`rules: z.string().min(1, '不能为空').max(500, '...')`，需 `import { z } from '#/adapter/form'`
  - 条件显隐用 `dependencies: { show: bool|fn, triggerFields: [] }`
  - 这类错误会导致 `useVbenForm` 初始化抛错 → 组件 setup 失败 → 表现为"点击按钮无反应"（非明显报错）
- ⚠️ **隐藏字段的正确写法是顶层 `hide: true`**（`FormSchemaBody.hide`，types.ts:602）
  - `dependencies.show: false` 只是 CSS 隐藏，字段仍会渲染（实测可见）
  - `dependencies.if: false` 实测也无效
  - 需要真正不渲染时用 `hide: true`

### 表单字段条件显隐（vben2 ifShow 的替代）
- vben5 表单 schema 无 `ifShow`，用 `dependencies: { show: bool | fn, triggerFields: [] }`
- ⚠️ `triggerFields` 为空时依赖只在 **schema 对象身份变化**时重新求值：
  切换外部状态后必须调 `formApi.updateSchema([{ fieldName, dependencies: {...} }])` 替换 dependencies 才生效
  （`form-ui/src/form-render/dependencies.ts` watch getDependencies）
- vben5 无 `useRequest`（@vben/hooks 没有），窗口聚焦刷新用 `useWindowFocus()` + `watch`

### 导入路径约定
- `#/adapter/vxe-table` - 表格相关
- `#/adapter/form` - 表单相关 (zod验证)
- `@vben/common-ui` - 通用 UI 组件
- `#/enums/perEnum` - 权限枚举
- `#/enums/commonEnum` - 通用枚举
- `#/api/` - API 层
- `#/components/` - 公共组件
- `#/views/components/` - 视图组件

## 已完成迁移模块 (2026-08-06)

### API 层
- `api/base/fileManager.ts` - 文件管理 API
- `api/base/motivateInfo.ts` - 激励信息 API
- `api/base/calendarManage/` - 日历管理 API (3个文件)
- `api/flowoperation/serviceErrorLog.ts` - 服务错误日志 API
- `api/portal/cms/notice.ts` - 公告 API (新增 getFrontNoticePagerList)
- `api/flow/deptEfficiency.ts` - 部门效率报表 API (6个图表接口)
- `api/front/account.ts` - 前端账号管理 API

### 视图层
- `views/base/bizLibrary/` - 业务库管理 (单列表)
- `views/base/fileManager/` - 文件管理 (单列表 + 批量删除)
- `views/base/motivateInfo/` - 激励信息管理 (单列表)
- `views/base/calendarManage/type/` - 日历类型管理 (单列表)
- `views/base/calendarManage/assign/` - 日历分配 (左右布局 + OrgTree)
- `views/flowoperation/serviceErrorLogInfo/` - 服务错误日志 (单列表)
- `views/portal/front/notice/` - 前端公告列表 (单列表 + 预览Modal)
- `views/portal/front/news/` - 前端新闻列表 (单列表 + 预览Modal)
- `views/dashboard/workbench/components/NewsPreviewModal.vue` - 新闻预览 Modal (vben5)
- `views/flow/externalSystem/` - 外部系统管理 (标准CRUD)
- `views/flow/externalDatabase/` - 外部数据库管理 (标准CRUD)
- `views/flow/externalAi/externalAiType/` - AI节点类型 (标准CRUD)
- `views/flow/externalAi/externalAiNode/` - AI节点管理 (标准CRUD)
- `views/flow/externalAi/externalAiDesc/` - AI节点描述 (左右布局+FlowNodeTree)
- `views/flow/externalApi/` - 外部接口管理 (标准CRUD)
- `views/base/calendarManage/maintain/` - 日历维护 (左右布局+ColPage)
- `views/flowsetting/extend/` - 扩展设置 (活动标记配置)
- `views/base/apiDoc/manage/` - 接口文档管理
- `views/base/apiDoc/preview/` - 接口文档预览
- `views/portal/cms/notice/NoticeInput.vue` - 公告编辑页
- `views/portal/cms/news/NewsInput.vue` - 新闻编辑页
- `views/flowoperation/formDefinition/` - 表单定义
- `views/process/report/efficiency/` - 流程效率报表
- `views/report/formReportDesigner/` - 表单报表设计
- `views/process/report/deptEfficiency/` - 部门效率报表 (ECharts仪表盘 + 6个图表组件)
- `views/process/report/shared/reportTheme.ts` - 图表主题适配(暗色/亮色)
- `views/front/account/` - 前端账号管理 (CRUD + 设置密码Modal)

## 路径映射 (menu.ts COMPONENT_PATH_MAP)
- `/bpm/institutionClassification/index.vue` → `/institution/institutionClassification/index.vue`
- `/bpm/institutionManagement/index.vue` → `/institution/institutionManagement/index.vue`

### 视图层 (续)
- `views/demo/coding/` - 代码生成工具 (vxe-grid可编辑表格 + useVbenForm + 代码模板生成)
  - 代码生成器仍输出vben2风格模板（作为demo工具保留原样）

### 不需要迁移的模块
- `flowoperation/formDefinition/` - 已由 `form/custom/` 和 `form/biz/` 覆盖

## 合并记录 (2026-08-07)
- 从 vben-origin/main (vben5 最新源码) 合并到 main-bpms-admin-ui
- 合并 commit: `7c1d54212` (Merge main into main-bpms-admin-ui)
- 修复 commit: `56c6d3119` (补充 54 个 BPMS catalog 条目)
- 注意事项: 合并后 pnpm-workspace.yaml 需保留所有 BPMS 特有 catalog 条目 (bpmn-js, codemirror, diagram-js 等)，main 分支不包含这些

### Type-only import 报错
- 问题: `does not provide an export named 'XXX'` 当 `aclModel.ts` 使用 `export type`
- 原因: Vite 运行时 type-only export 被擦除，普通 `import {}` 无法找到
- 修复: 使用 `import type {}` 导入纯类型

### HTML title 显示模板变量
- 问题: `<%= VITE_APP_TITLE %>` 原样显示
- 原因: `viteHtmlPlugin` 只做 minify，不处理 EJS 模板替换
- 修复: `html.ts` 增加 `transformIndexHtml` pre-hook，用 `loadEnv` 替换 `<%= VAR %>`
- 改造: `html.ts` 拆为 `viteHtmlPlugin`(模板变量替换) + `viteMinifyPlugin`(构建压缩)

## 数据库菜单表 tbl_privilege_module（2026-12-17 分析）
- 来源：`apps/web-antd/public/docs/tbl_privilege_module.sql`，Navicat 从测试库导出（MySQL 5.7.35，host 47.106.196.177:3306，schema `bpms`，编码 utf8mb4）。注意与 dev 代理 `47.117.146.206:8888` 不是同一台。
- 用途：系统菜单/路由表。后端 `/flow/main/getLoginModules` 返回的就是此表数据 → 前端 `api/core/menu.ts` 的 `genMenuTree()` 转成 vben5 路由树。共 21 字段、约 146 条记录。
- 核心字段：
  - `id` / `name` / `url` / `sn` / `component` / `redirect`
  - `pid` 父菜单（`component='LAYOUT'` 为目录节点）；`app_id` 多为 NULL；唯一索引 `(sn, app_id)`
  - `show_status` 左侧显示(1/0)、`status` 启用(1/0)、`menu_type` 1系统/2自定义/3内嵌/4外链
  - `is_show` 显示(1/0)、`del_flag` 存在(1)/删除(0)、`is_bound_process` 是否绑定流程
  - `state` 该模块可用权限值（如 '15'/'31'/'143'，与 PerEnum 权限码对应）
  - `image` 图标 `ant-design:xxx`；`order_no` 排序；`create_time/creator/update_time/updator` 审计字段
- 路由映射关键点（对照 `menu.ts`）：
  - `component='LAYOUT'` → `BasicLayout`（目录）；`redirect` 用于目录默认跳转（如 `/process`→`/process/launch`、`/flowoperation`→`/flowoperation/processInst`、`/report`→`/report/processInstanceCount`）
  - path 由 url 或 component 目录推导；url 相对且 component 绝对时，用 component 去掉 `/index(.vue)` 作 path
  - 唯一带 `.vue` 后缀的记录：`/bpm/institutionClassification/index.vue`（已禁用）；其余约 145 条为无后缀 `/xxx/index` → 印证 `COMPONENT_PATH_MAP` 需兼容带/不带 `.vue`
  - 旧路径（status=0 禁用）`/bpm/institutionClassification/index.vue`、`/bpm/institutionManagement/index`；新路径（status=1 启用）`/institution/institutionClassification/index`、`/institution/institutionManagement/index`
- 潜在冲突（迁移需注意）：
  - `sn` 重复：`input`×3(NoticeInput/BusinessFlowForm/NewsInput)、`account`×2(FrontAccount/Account)、`company`×2、`detail`×2、`institutionClassification`×2、`institutionManagement`×2。vben 路由 name=sn，重复 name 后者覆盖前者
  - `menu_type=2` 自定义菜单两条：`MenuBookTest`(/formData_7Sb7Ny)、`ty_00435`(/report/formData/index)，均 show_status=0/status=0
  - `genMenuTree` 未过滤 `status=0`/`del_flag=0`（只过滤了 `path='/analysis'`），禁用/删除菜单仍会注册路由
- 数据样例：工作台 `workbench` sn=Workbench component=/dashboard/workbench/index（顶级无 pid）；流程频道 `/process` LAYOUT redirect=/process/launch
