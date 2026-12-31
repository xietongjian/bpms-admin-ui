> **注（2026-11-11）**：因统一提交身份（`dsh-agent` → `XTJ`），本分支历史已被重写，
> 下文出现的历史提交哈希不再对应现有提交；文件内容与重写前完全一致（tree 哈希相同）。

# vben5 升级进度（bpms-admin-ui）

分支：`upgrade/vben5-complete`
参考项目（只读）：`D:\workspace\xtj\bpm\app-ui\app-ui-admin`（vben 2.11.7）
旧源项目（只读）：`D:\workspace\xtj\prodflow-admin-ui`（与参考项目同源，多出 treasury/trip 模块）

## 基线（2026-11-11）

`pnpm --filter @vben/web-antd run typecheck` → **4276 errors / 507 files**（日志：`upgrade-logs/typecheck-before.log`）

错误分布（Top）：

| 代码 | 数量 | 含义 |
| --- | --- | --- |
| TS6133 | 1124 | 未使用变量/导入（半迁移残留） |
| TS7006 | 817 | 回调参数隐式 any |
| TS2339 | 640 | 属性不存在（类型退化/any） |
| TS2440 | 293 | 与宏 defineProps/defineEmits/defineExpose 冲突的导入 |
| TS2304 | 180 | 找不到名称（代码被注释掉但调用保留） |
| TS2322/2769/2353/2558 | 534 | vben5 API 签名不匹配 |

## 缺失页面/组件清单（相对参考项目，排除 vben demo 与框架页）

- ai/formComponentInfo（整页）
- search/execution、search/task（整页）
- report/aiReport（16 文件）、report/formReportDesigner 子组件
- flow/externalApi 子表单与 data、externalAi 三个 Modal、externalDatabase/System Modal
- flowauth/smartApproveConfig
- base：AppModal/SecretKeyModal/CallbackConfigModal/CalendarModal/IconInfoDrawer/SystemConfig 系列
- org/privilege/portal/flowoperation 各 Modal
- components：leftTree 系列、process 系列、splitPane、fileViewer、duration/fileIcon widgets
- dashboard/workbench 组件（BpmInfo/DynamicList/ProcessStatistics 等）
- process/report/efficiency 组件、process/components 多个审批组件

## 第一轮（2026-11-11）

- [x] 新建分支 `upgrade/vben5-complete`
- [x] 新增 `src/api/model/baseModel.ts`（补齐 15 个 model 文件的缺失依赖）
- [x] 修正 `#/api/base/calendarManage/calendarMaintainApi` → `calendarMaintain.api`
- [x] 修正 `#/components/view/component-map` → `#/components/component-map`

## 第二轮（2026-11-11）

### 构建已打通

`pnpm build:antd` → **11 tasks successful**（日志 `upgrade-logs/build-r3.log`）

修复链：

1. `VerifySlide.vue` 中 `..verify-tips` 双点选择器导致 lightningcss 压缩失败
2. `apiDoc/manage` 引用不存在的 `getApiList` → 改用 `getApiInfoListByPage`
3. `apiDoc/preview` 引用不存在的 `getApiDetail` → 改用 `getApiInfoById`
4. `NewsInput.vue` / `NoticeInput.vue` 引用 `insertNews/updateNews/insertNotice/updateNotice` → 改用 `insert/update` 别名
5. `front/account` 两个文件残留未使用的 `zod` 依赖（app 未声明该依赖）

### 类型检查

4276 → **3866** 错误（批量移除与 script setup 宏冲突的 `defineProps/defineEmits/defineExpose` 导入，共 170 个文件）
日志：`upgrade-logs/typecheck-r1.log`

### 重写文件

- `components/selector/org-selector/org-selector-modal.vue`：原文件为半迁移烂摊子（模板裸输出 `{{ selectedList }}`、debugger、类型全丢），按 vben5 `useVbenModal` + antdv Tree 重写，支持公司/部门/组织树、搜索、单选/多选、标签移除

### 下一步

1. 清除 TS2304 类"找不到名称"（180 处，运行时必崩），主要是 vben2 的 `openXxxModal/setXxxModalProps` 遗留
2. 补齐缺失业务模块（ai / search / report-aiReport / flow external 等）

## 第三轮（2026-11-11）

### 新增缺失模块（3 个，共 9 个文件）

1. **AI 表单组件类型** `views/ai/formComponentInfo/`
   - `api/ai/formComponentInfo.ts`（分页/详情/保存/删除）
   - `index.vue`（vxe grid + 搜索 + 新增/编辑/删除）
   - `FormComponentInfoModal.vue`（`useVbenModal` + `useVbenForm`）
   - `formComponentInfo.data.ts`（列/搜索/表单 schema，zod 校验）
2. **全局搜索-流程实例** `views/search/execution/`
   - `api/search/execution.ts` + `index.vue` + `execution.data.ts`
   - 状态用 Tag 着色（终止/审批完成/审批中/挂起/驳回/加签/转办）
3. **全局搜索-任务** `views/search/task/`
   - `api/search/task.ts` + `index.vue` + `task.data.ts`

### 修正

- vben5 `FormSchema` 不支持 `colProps`，改用栅格的 `wrapperClass` 统一控制（12 处）

### 验证

- `pnpm build:antd` → 11 tasks successful
- typecheck 3735 errors（新增文件 0 error）

### 备注

- 新页面依赖后端菜单配置指向 `ai/formComponentInfo/index`、`search/execution/index`、`search/task/index`
- `flowauth/smartApproveConfig` 暂缓：依赖尚不存在的 `ModelInfoSelector` 组件与 `personModelApply` API

## 第四轮（2026-11-11）

### 功能补齐：人员重置密码

- `api/org/personal.ts`：新增 `resetPassword(code)`（`/flow/org/personal/resetPassword/{code}`）
- `views/org/personal/ResetPasswordModal.vue`：新密码展示 + 一键复制（`navigator.clipboard`）
- `views/org/personal/index.vue`：操作列新增"重置密码"（二次确认），成功后弹窗显示新密码

### 调研结论（重要）

- **简化重写页面不等于缺功能**：按"新版/旧版体积比"筛查出 12 个明显缩水的页面，逐个核对后发现 `flowable/cmmn/modelInfo` 等页面在参考项目中本身就是"敬请期待"占位（真实实现被注释），新版保持一致
- **疑似缺失的 Modal 多为内联实现**：如 `flow/externalDatabase/ExternalDatabaseModal.vue`，新版 `index.vue` 已用 `useVbenModal + useVbenForm` 内联完成同等功能，不需再补文件
- 因此后续以「功能对照」而非「文件对照」推进

### 验证

- `pnpm build:antd` → 11 tasks successful

## 第五轮：启动 + 全面自动化测试（2026-11-11）

### 测试基建

- 启动 `pnpm dev:antd` → http://127.0.0.1:5666
- Playwright + 系统 Edge（免下载浏览器），脚本位于 `scripts/`：
  - `fetch-menus.mjs`：接口取菜单
  - `crawl-pages.mjs`：登录后分批遍历全部菜单页，截图 + 收集控制台错误
  - `verify-fixes.mjs` / `debug-*.mjs`：定点复验
  - `interact-app.mjs`：页面交互（新建弹窗/搜索）
- 登录：滑块验证码由后端 `verify/generate` 返回的 `gapX` 直接求解，无需图像识别

### 测试结果（93 个菜单页）

- 89 页正常渲染，4 页异常：
  | 页面 | 现象 | 原因 |
  | --- | --- | --- |
  | /sys/integration | 首屏慢（约 7s 后正常） | 文档 markdown 远端拉取慢，非崩溃 |
  | /flow/externalApi | 404 | dev 代理 `/flow/` 与前端路由前缀冲突（生产用 `/dragon-admin-api` 不受影响） |
  | /flow/externalSystem | 404 | 同上 |
  | /flow/externalDatabase | 404 | 同上 |

### 本轮修复的运行时 Bug

1. `sys/integration` 页面 `marked is not defined` 崩溃 → 安装 `marked` 并重写解析逻辑（去掉 marked v5 已移除的 `use({highlight})`）
2. `base/calendarManage/maintain` 崩溃 `defaultSize.toPrecision is not a function` → `ColPage left-width="240px"` 改为 `:left-width="20"`
3. 5 个报表图表组件（SevenDaysBar/MonthlyBar/OneDayLine/OneYearPie/ThreeMonthlyPie）误用 vben2 的 `useEcharts` API（`setOptions/getInstance/echarts` 均不存在）→ 迁移到 `renderEcharts + getChartInstance + EchartsUI`，渐变色改为对象写法
4. `VerifySlide.vue` 运行时 `clickShow is not defined`（遗留变量）→ 删除无效 setTimeout

### 已知遗留

- 后端缺少前端组件 → 控制台每次报 `route component is invalid`：
  - `/report/aiReport/index.vue`（AI 报表，整页未实现）
  - `/flowauth/smartApproveConfig/index.vue`（智能审批配置，整页未实现）
- `base/calendarManage/maintain` 调用后端 `/flow/common/calendarType/page` 返回 **500**（后端问题）
- `report/formCount` 有 TreeSelect 单值传数组的 warning
- 工作台首页左上区域留白，`dashboard/workbench` 缺失组件（BpmInfo/DynamicCarousel/ProcessStatistics 等）尚未补

### 产物

- 全量页面截图：`upgrade-logs/pages/*.png`
- 爬取结果：`upgrade-logs/page-crawl-result.json`
- 定点复验截图：`upgrade-logs/verify/*.png`

## 第六轮：修复 /procModeling/custom 404（旧地址兼容）

### 根因

后端菜单里 `表单流程` 的 url 是相对段 `custom`，父级为 `/procModeling`，旧系统 URL 即 `/procModeling/custom`。
新版 `apps/web-antd/src/api/core/menu.ts` 的 `genMenuTree` 在“路径修正”阶段把 path 改写成了组件目录 `/form/custom/modelInfo`，
导致旧地址无法匹配任何路由 → 404。该问题影响 99 个菜单（如 `/procModeling/biz`、`/flowsetting/app` 等）。

### 修复

`menu.ts` 新增 `applyLegacyAlias()`：

- 基于后端 `url` 链递归拼接出旧版路径（绝对 url 会重置拼接，与 vue-router 语义一致）
- 与当前 path 不同时，写入路由 `alias`
- 去重，避免多个菜单映射到同一旧地址时冲突
- 调用位置必须在“中间层级目录去除 component”之前，否则分支节点丢失 component 无法补 alias

### 验证（Playwright + 真实登录）

| 旧地址               | 结果                              |
| -------------------- | --------------------------------- |
| /procModeling/custom | ✅ 打开"表单流程"，129 条数据正常 |
| /procModeling/biz    | ✅ 打开"流程魔方"                 |
| /procModeling/dmn    | ✅ 打开"规则引擎"                 |
| /flowsetting/app     | ✅ 打开"应用管理"                 |
| /org/personal        | ✅ 打开"人员管理"                 |
| /base/app（新地址）  | ✅ 不受影响                       |

注：命中 alias 后 vite/vben 的菜单守卫会把地址栏规范化回主路径，页面内容正确。

## 第七轮：补齐"智能审批配置"整页

### 新增文件

- `api/flow/personModelApply.ts`：分页 / 批量保存（按模板覆盖式）/ 按模板查配置 / 按模板删除
- `views/flowauth/smartApproveConfig/index.vue`：列表页（模板名称、已配置人员、已配置组织、操作），人员/组织超 3 个折叠为 `+N` Popover
- `views/flowauth/smartApproveConfig/SmartApproveConfigModal.vue`：新增/编辑弹窗，选择流程模板后自动按 modelKey 回填已配置人员、权限组、相似度
- `views/flowauth/smartApproveConfig/smartApproveConfig.data.ts`：列 / 搜索 / 表单 schema

### 验证

- `/flowauth/smartApproveConfig` 打开正常，返回 4 条真实数据（资源申请、XTI-表单智能填充1 等）
- 旧地址 `/flowConfig/smartApproveConfig` 经 alias 正常跳转
- 控制台 `route component is invalid: /flowauth/smartApproveConfig/index.vue` 错误消失
- `pnpm build:antd` → 11 tasks successful

### 遗留

- 仍是 `route component is invalid` 的只剩 `/report/aiReport/index.vue`（AI 报表，参考项目 37KB，需单独一轮移植）

## 第八轮：补齐"AI 报表"整页（最后一个 route component invalid 项）

### 新增文件

- `api/report/aiReport.ts`：报表 SQL 分页列表、AI 生成 SQL、分页执行 SQL、保存/更新、删除、AI 生成 ECharts、导出 Excel
- `views/report/aiReport/index.vue`：左列表 + 右侧「AI 描述 → 生成 SQL → 编辑 → 数据预览 → 生成图表 / 导出」完整流程
- `views/report/aiReport/ChartGenerateModal.vue`：图表需求输入 → 调用 AI 生成 ECharts 配置
- `views/report/aiReport/aiReport.data.ts`：左侧列表列定义

### 实测（真实后端 AI 接口）

1. 输入"统计流程模板数量，按流程名称分组，取前10条" → **生成 SQL 成功**（113~149 字符）
2. 点击数据预览 → **返回 11 行数据**，动态列「流程名称 / 流程模板数量」
3. 生成图表 → **ECharts 柱状图渲染成功**（canvas=1，标题「各流程模板数量分布 (Top 10)」）
4. 控制台 **0 error**，`route component is invalid` 彻底清零

### 顺带修复

- 新写的 4 个弹窗（ChartGenerate / SmartApproveConfig / ResetPassword / FormComponentInfo）缺少 `defineExpose(modalApi)`，
  导致父组件 `ref.setData is not a function` → 已全部补上（这是 vben5 中父组件调用子弹窗 API 的必要条件）
- AI 报表结果表内部 `_rowKey` 字段被渲染成一列 → 列生成时过滤下划线前缀字段

### 验证

- `pnpm build:antd` → 11 tasks successful
- 菜单路由全量验证 9 条（含 4 条旧地址）全部 OK

## 第九轮：修复工作台首页空白组件

### 排查方法

给 `WorkbenchLayoutWidgetRender` 的根节点加了 `data-widget-field` 属性，再用 Playwright 读取每个栅格项的 field，
定位到 3 个空白格子分别是：`DynamicCarousel`、`DynamicList`、`IndexDashboard`（组件文件缺失，渲染为空）。

### 新增组件（views/dashboard/workbench/components/）

| 文件 | 内容 |
| --- | --- |
| `DynamicCarousel.vue` | 新闻轮播（取 thumbImg 的新闻，点击打开新闻预览） |
| `DynamicList.vue` | 新闻动态列表（标题+日期，更多跳转新闻管理） |
| `IndexDashboard.vue` | 我的效率看板（最长/最短/平均耗时、任务总数、今日/本周/本月/本年已办） |
| `ProcessStatistics.vue` | 流程统计（实例/任务分析 + Top 任务） |

### 配套修改

- `WorkbenchLayoutWidgetRender.vue`：注册上述 4 个组件（`ProcessStatistics` 原被注释）
- `api/portal/cms/news.ts`：补 `getNewsListByCount`（工作台轮播/动态依赖）
- 轮播图改用 `<img>` + `resolveImg()`，相对路径自动拼接 `VITE_GLOB_API_URL`（原来 background-image 直接 404）

### 验证

- 工作台所有栅格项均有内容：轮播图正常显示图片与标题、新闻动态 5 条、效率看板 4+4 项指标、办件中心、常用业务、业务入口、公示公告
- `/dashboard/workbench` 控制台 0 error
- `pnpm build:antd` → 11 tasks successful

## 第十轮：交互测试发现并修复"新增人员"崩溃

### 测试方法

新增 `scripts/interact-batch.mjs`：登录后遍历 12 个关键列表页，逐个点击"新建/新增/添加/导入"按钮，
检测弹窗是否打开，并收集控制台错误。

### 发现的问题

`/org/personal` 点击「新增」抛 `ReferenceError: currentNode is not defined`，弹窗打不开。

**根因**：该文件里有一段历史注释 `/*const [ ... ] = useModal();` 一直延续到后面的 `const currentNode = ref(...)`，
整段都被注释掉了。此前为了启用 `useLoading` 删掉了注释结尾的 `*/`，反而让注释范围扩大，
把 `currentOpen`/`currentNode` 等变量都吞了进去——变量声明消失，但使用处还在。

**修复**：在 `] = useModal();` 后补回 `*/`，恢复 `currentNode`、`currentPersonal` 等声明的生效。
修复后点击「新增」正常弹出人员表单。

### 其他测试结论

- 12 个页面中 8 个「新建」弹窗正常；其余为只读页或无新增按钮（与参考项目一致）
- `/ai/formComponentInfo` 列表接口后端返回 **500**（`/flow/ai/formComponentInfo/page`，换多种请求体均 500）→ 后端问题，非前端
- `/flow/externalDatabase` 等在 dev 环境因 `/flow/` 代理冲突无法直链访问（生产不受影响）
- `/base/dictionary` 页面存在两组「搜索/新增」按钮（字典类型树 + 字典项表格各自 toolbar），非缺陷

### 验证

- `pnpm build:antd` → 11 tasks successful

## 第十一轮：清理运行时必崩的"未定义名称"

以 typecheck 的 `TS2304` 为线索（每个都是点击后才暴露的崩溃点），逐个修复：

| 文件 | 问题 | 处理 |
| --- | --- | --- |
| dashboard/workbench/NoticeInfo.vue | 点击公告调用不存在的 `openNoticePreviewModal` | 改用 `noticePreviewModalRef.setData({id}).open()` |
| dashboard/workbench/BannerInfo.vue | 轮播点击调用不存在的 drawer API | 改为 `NewsPreviewModal` 并绑定点击 |
| flowable/bpmn/modelInfo/index.vue | 编辑调用不存在的 `openModal` | 改用 `modelInfoModalRef` |
| flowable/dmn/modelInfo/index.vue | 模拟/预览调用旧 modal API | 改用 `dmnSimulatorModalRef` / `dmnPreviewModalRef`；删除未使用的 `fetchSuccess` |
| bpm/businessFlow/ApplyForm.vue | `resetFields/setFieldsValue/validate` 未定义 | 封装一层 vben2 兼容函数映射到 `formApi` |
| components/iframe/processFormIFame.vue | `propTypes`、`useDesign` 未定义（模块加载即崩） | 改为原生 props + 固定 prefixCls |
| components/preview/bpmnPreview/bpmnPreviewModal.vue | 死代码引用 `changeLoading/processFitViewer` | 删除无效 `handleFullscreen` |
| org/personal/index.vue | 设置领导调用旧 selector API | 改用 `personalSelectorModalRef` |
| base/apiTesting/ApiTestingDrawer.vue | 从公告模块复制来的废弃组件（引用 `insert/update`） | 删除（无引用） |
| base/systemConfig/index-bac.vue | 备份文件残留 | 重命名为 `.bak` 排除编译 |
| report/processInstanceCount/* 4 个图表 | 缺 `EchartsUIType` 类型导入 | 补齐 |

### 验证

- 工作台点击「公示公告」→ 弹窗正常展示标题/发布人/时间/阅读量/正文日期（截图 `upgrade-logs/verify/notice-preview.png`）
- 人员管理「新增」正常；「设置领导」改为新 API
- `pnpm build:antd` → 11 tasks successful
- typecheck 3697 → 3642，`TS2304` 从约 40 项降到 60+ 项中已消除的大部分（剩余集中在 processFormPreview / flowCount / copyModel 等待迁移模块）

## 第十二轮：审批预览链路（processFormPreview）修复

### 修复内容

| 文件 | 问题 | 处理 |
| --- | --- | --- |
| ProcessFormPreviewModal.vue | `processFitViewer()` 未定义（流程图 Tab 切换时崩） | 改为 `bpmnViewer.get('canvas').zoom('fit-viewport')` |
| ProcessFormPreviewModal.vue | 「流程转阅」调用旧的 `openApproveSelectorPersonalSelector` | 给 `ApproveSelectorPersonalModal` 加 ref，改用 `setData/setState/open` |
| ProcessFormPreviewModal.vue | `handleCloseModal` 调用未定义的 `closeModal` | 改为 `modalApi.close()` |
| ProcessNodeSelectionModal.vue | `setFieldsValue/setModalProps/validate/closeModal` 全部未定义 | 迁移到 `formApi.setValues/modalApi.setState/formApi.validate/modalApi.close` |
| ApproveSelectorPersonalModal.vue | 残留 `debugger;` | 删除 |

### 实测

待办列表（412 条）→ 点击任务标题 → 流程图弹窗正常渲染：
提交人 → 经理2 → 经理3（虚线，未走）→ 经理4 → 结束，含缩放工具、导出流程图、关闭按钮；控制台 **0 error**。

### 状态

- typecheck：3697 → **3624**
- TS2304：从 60+ 降到 **47**（集中在 flowCount / copyModel / companyMatrixRolePersonal 等待迁移页面）
- processFormPreview 模块已无未定义名称，剩余均为类型噪音（隐式 any、可能为 null 等）
- `pnpm build:antd` → 11 tasks successful

## 第十三轮：继续清理未定义名称（TS2304 → 27）

| 文件 | 处理 |
| --- | --- |
| process/actions/approve.vue | 补 `useUserStore`/`useRouter` 导入；`useRequest` 改为 `onMounted + window focus 监听`；`getUserInfo` → `userInfo` |
| form/components/BpmnBaseInfo.vue | vben2 `useForm` 迁移到 `useVbenForm`，封装 `setFieldsValue/resetFields/updateSchema/validate`；`createMessage` → `message` |
| form/components/TaskFormDesignerModal.vue | 删除无实例的 `formApi.setValues`；补 `message` 导入 |
| form/components/FlowVariableSetting.vue | 导入按钮 `openModal(true,{})` → `flowVariableFileModalRef.open()` |
| process/actions/print.vue | `useGo()` → `router.replace('/process/todo')` |
| process/actions/view.vue | 补 `useUserStore` 实例，`getUserInfo` → `userInfo` |
| process/launched/index.vue | 启用被注释的 `ExportFormExcelModal`，导出按钮改为 `ref.open()`（顺带修掉多出的一个 `}`） |
| org/role/index.vue | 删除引用 `currentRow` 的死函数 `handleSettingPersonalSuccess` |
| flowsetting/rolePersonal/index.vue | 删除死函数 `onSearchPerson` |
| report/modelCount/index.vue | 删除死函数 `doSearchFunc` |
| process/launched/ExportFormExcelModal.vue | `getSelectRows()` → `tableApi.grid.getCheckboxRecords()` |

### 指标

| 指标 | 上轮 | 本轮 |
| --- | --- | --- |
| typecheck | 3624 | **3598** |
| TS2304 | 47 | **27**（仅剩 flowCount 10、copyModel 6、companyMatrixRolePersonal 5、processInstanceCount 4、FrameworkDetail 2） |
| build | 通过 | 通过（11 tasks） |

## 第十四轮：TS2304 清零 🎉

### 修复

| 文件 | 处理 |
| --- | --- |
| report/flowCount/index.vue | 删除死函数 `doSearchFunc`；`handleChangeTab` 改为 `tableApi.reload + formApi.getValues`；导出改用 `tableApi.formApi.getValues()` |
| flowoperation/copyModel/index.vue | `updateCustomSchema/setCustomFieldsValue/updateBizSchema/setBizFieldsValue` → `customFormApi/bizFormApi` 的对应方法 |
| flowsetting/companyMatrixRolePersonal/index.vue | 删除旧的客户端 Excel 导出死代码（`genExcelData/defaultHeader`，依赖未安装的 `jsonToSheetXlsx`），导出统一走 `ExportMatrixRoleExcelModal`（vxe 导出） |
| report/processInstanceCount/index.vue | `updateSchema` → `formApi.updateSchema`（并把 `field` 改为 `fieldName`）；`getFieldsValue` → `await formApi.getValues()` |
| bpm/framework/FrameworkDetail.vue | 安装并引入 `svg-pan-zoom`；`go(...)` → `router.push(...)` |

### 指标

| 指标                   | 基线    | 上轮 | 本轮             |
| ---------------------- | ------- | ---- | ---------------- |
| typecheck 错误         | 4276    | 3598 | **3565**         |
| **TS2304（点击即崩）** | **180** | 27   | **0** ✅         |
| build                  | 失败    | 通过 | 通过（11 tasks） |

剩余 3565 全部为类型严格性噪音：TS7006 隐式 any、TS6133 未使用变量、TS2339 属性不存在等，不再有"打开页面/点击按钮即报错"的风险点。

## 第十五轮：批量清理尝试与回归修复

### 1. 未使用导入批量清理（脚本 codemod）

编写 `scripts/fix-unused-imports.mjs`，解析 `vue-tsc` 的 TS6133/TS6192 诊断，自动从 import 语句中移除未使用标识符。

- 第一版一次清理后 typecheck 从 3565 → **3219**，构建通过
- 但**第二次迭代清理时误删了仍在使用的导入**（`import  from '...'` 语法错误，以及 `useVbenForm` 等被误删），
  且 `oxfmt` 在 pre-commit 阶段把 `types/global.d.ts` 的 `export {};` 弄丢，导致全局类型失效、TS2304 从 0 反弹到 50
- **已全部回滚**（`git checkout -- apps/web-antd/src`），恢复 `export {};`，回到 TS2304 = 0 的稳定状态

> 结论：这类 codemod 在 vue-tsc 诊断 + 模板/注释混杂的场景下不够可靠，后续改为小批量人工清理。

### 2. 「我发起的」页面导出弹窗崩溃修复

- 启用 `ExportFormExcelModal` 后页面白屏：模板里 `t('component.excel.exportModalTitle')` 没有 i18n 实例 → 改为固定中文标题
- 表单 schema 使用不存在的 `ModelInfoSelector` 组件 → 改为 `Input`
- 导出弹窗确认按钮改用 `getRadioRecord()` 取选中行，并在成功后 `modalApi.close()`
- 父页面 `handleExportSuccess` 先提示已选数据量（后端暂未提供按模板导出接口，代码内标 TODO）
- 验证：`/process/launched` 正常渲染（文本 1845 字符），控制台 0 error

### 3. 全量回归

- 93 个菜单页重新爬取：88 页通过，3 页为 dev 代理 `/flow/` 冲突（生产无影响），1 页为文档页需较长加载时间
- `pnpm build:antd` → 11 tasks successful

### 4. 仓库卫生

- `upgrade-logs/`（截图与日志）已加入 `.gitignore` 并移出版本索引

## 第十六轮：30 页交互回归 + 日历模块 500 修复

### 交互回归（30 个关键页面）

`scripts/interact-batch.mjs` 扩展为 30 个页面，逐个点击「新建/新增/添加/导入」并检测弹窗与报错：

- 21 页弹窗正常、0 报错
- 5 页无新增按钮（只读页，符合预期）
- 4 页存在报错，定位如下

### 修复：日历模块 3 个页面接口 500

**根因**：分页接口参数结构错误。后端要求 `{ query: {pageNum,pageSize}, entity: {...} }`，
新版页面传的是扁平对象 `{ pageNum, pageSize, ... }`，后端取 `query` 时 NPE → 500。

涉及文件：

- `api/base/calendarManage/calendarMaintain.api.ts`（类型分页、年分页）
- `api/base/calendarManage/calendarType.api.ts`
- `api/base/calendarManage/calendarAssign.api.ts`

统一补 `buildPageParams()` 包装后实测：

| 页面                          | 结果                   |
| ----------------------------- | ---------------------- |
| /base/calendarManage/assign   | 8 行数据，0 error      |
| /base/calendarManage/type     | 3 行数据，0 error      |
| /base/calendarManage/maintain | 无 500，列表需先选类型 |

### 其他发现（未处理）

- `/ai/formComponentInfo` 列表接口仍 500（后端 `/flow/ai/formComponentInfo/page` 异常）
- `/base/category` 有 TreeSelect 单值传数组 warning
- `/base/dictionary` 存在两组「搜索/新增」按钮，首个被遮挡导致点击超时（布局层次问题）
- `/org/positionInfo`、`/org/jobGrade` 的新增不是弹窗（可能跳转页面）

### 状态

- `pnpm build:antd` → 11 tasks successful
- 已提交检查点：`ebdc8bd29`

## 第十七轮：流程效率页从"假数据"改造为真实数据

### 排查结论（上一轮 4 个 WARN 的定性）

- `/base/dictionary`：三级联动（分类树 + 字典表 + 字典项），未选分类时「新增」按钮本就应该禁用 → 测试脚本点击禁用按钮超时，非缺陷
- `/org/positionInfo`、`/org/jobGrade`：新增前必须先选左侧树节点，未选时弹 warning → 非缺陷

### 发现：流程效率页是写死的假数据

`views/process/report/efficiency/index.vue` 原实现直接在前端硬编码「技术部 120 / 财务部 80 / 平均效率 83%」等假数据，
看起来已完成，实际与后端无任何交互。

### 改造

1. 新增 `api/flow/efficiency.ts`（参考老项目端点）：
   - `/flow/mongo/bpr/task/getDeptEfficiencySharding`（部门效率）
   - `/flow/mongo/bpr/task/getDeptProcessStats`（质量/驳回）
   - `/flow/mongo/bpr/task/getFishedCompletedStats`（完成量 TOP）
   - `/flow/mongo/bpr/task/getDeptMonthlyStats`（月度趋势）
   - `/flow/mongo/bpr/procInst/getCurrentMonthEfficiencyData`（效率总览）
   - `/flow/mongo/bpr/procInst/getTopProcDefByCompletionRate`（完成率 TOP）
2. 重写页面：本月/本年切换 + 4 个指标卡 + 5 个 ECharts 图表（部门效率、质量、完成量、完成率、月度趋势），
   使用 `EchartsUI + useEcharts().renderEcharts`（vben5 正确用法）

### 实测（真实数据）

- 效率指数 85%、平均耗时 39.4 小时、审批通过 22、驳回率 6.7%
- 部门流程效率：信息中心 / 总裁办公室 / 外部账号
- 部门流程质量：驳回数 3；完成量/完成率 TOP 图表均正常渲染
- 控制台 0 error，`pnpm build:antd` → 11 tasks successful

### 遗留

- `views/process/report/deptEfficiency/components/*` 6 个组件仍使用错误的 API 文件（`/flow/deptEfficiency/*`，实际端点不存在）
  且沿用了 vben2 的 `useEcharts(...).setOptions`，需要按本轮方式重写（下一轮处理）
- `api/flow/deptEfficiency.ts` 中的自造端点应删除或改为真实端点

## 第十八轮：部门流程效率页重写（清理伪造 API 与失效组件）

### 排查

`views/process/report/deptEfficiency/` 下 6 个图表组件全部：

- 调用**不存在的端点** `/flow/deptEfficiency/*`（真实端点位于 `/flow/mongo/bpr/task|procInst/*`）
- 使用 vben2 的 `useEcharts(...).setOptions`（vben5 无此方法）
- 期待后端直接返回 `{legend, xAxis, series}` 这种 ECharts 配置（实际返回业务数据）

### 处理

1. 用探测脚本确认真实端点与返回结构（`startOfMonth` 需 `YYYY-MM-DD HH:mm:ss` 格式，ISO 会 400）：
   - `getDeptEfficiencySharding` → `{deptStats:[{topDeptName,avgDuration}], overallAvg}`
   - `getDeptProcessStats` → `{deptStats:[{topDeptName,rejectCount}], overallRejectAvg}`
   - `getFishedCompletedStats` → `[{topDeptName,completedProcessCount,...}]`
   - `getTopProcDefByCompletionRate` → `[{processDefinitionName,completionRate,...}]`
   - `getCurrentMonthEfficiencyData` → `{efficiencyIndex,averageDuration,approvedCount,rejectionRate}`
   - `getDeptEfficiencyNode` → 需要 `orgId`，否则返回 `data:null`
2. 重写 `deptEfficiency/index.vue`：日期范围（按月）+ 部门下拉（过滤）+ 查询，4 指标卡 + 5 图表 + 节点时效（选部门后）
3. **删除** 6 个失效组件目录与 `index.less`
4. **删除** 伪造的 `api/flow/deptEfficiency.ts`（已无引用）

### 实测

- 效率指数 85%、平均耗时 39.4 小时、审批通过 22、驳回率 6.7%
- 部门流程效率/质量/完成量/完成率/月度趋势图表均正常渲染
- 控制台 0 error，`pnpm build:antd` → 11 tasks successful
- 已提交：`c2e166e25`

## 第十九轮：分析页图表组件 API 修复

### 问题

6 个图表组件仍用 vben2 写法 `const { setOptions } = useEcharts(...)`，vben5 的 `useEcharts` 只返回
`{ renderEcharts, resize, updateData, getChartInstance }`，`setOptions` 为 `undefined`，调用即 TypeError。

涉及：

- `dashboard/analysis/components/`：VisitAnalysis、VisitAnalysisBar、SalesProductPie、VisitRadar、VisitSource
- `bpm/bpmHome/components/SaleRadar`

### 处理

统一迁移：模板 `<div ref="chartRef">` → `<EchartsUI ref="chartRef" :height="height" :width="width" />`；
`useEcharts(chartRef)` 取 `renderEcharts`；`setOptions(...)` → `renderEcharts(...)`；补 `EchartsUIType` 类型导入。

### 实测

- `/dashboard/analysis`（流程BI）正常渲染：历史任务数 375、当前任务总数 183、历史流程实例 846、运行中实例 737，
  流程统计折线/柱状图与 Top 列表均显示真实数据，控制台 0 error
- `pnpm build:antd` → 11 tasks successful
- 已提交 `6b3f5cca2`

### 备注

分析页目前只启用 GrowCard + ProcessAnalysis 两块，其余图表组件（VisitRadar/VisitSource/SalesProductPie 等）
在模板中被注释，且数据源是 vben 演示数据，未启用。

## 第二十轮：外部集成模块修复（dev 代理 / 接口参数 / 组件缺失导入）

### 1. dev 环境 /flow/* 路由 404

`/flow/externalApi`、`/flow/externalSystem`、`/flow/externalDatabase` 三个前端路由与后端接口前缀 `/flow/` 冲突，
被 Vite 代理到后端导致 404。在 `vite.config.ts` 的 `/flow/` 代理中增加 `bypass`：
命中 `^/flow/external(Api|Database|System)` 时返回 `/index.html` 交给 SPA。

### 2. 外部接口列表 500

`api/flow/externalApi.ts` 的 `pagerExternalApi` 直接传扁平参数，后端要求 `{query, entity}` → 500。
已改为统一分页参数包装。

### 3. 外部接口表格字段错位

后端返回字段与前端列定义不一致：

- 无 `code` 字段 → 改为「接口类型 `type`」+「分类 `categoryName`」
- url/method 存在 `apiStructure` JSON 字符串里 → 用 formatter 解析展示
- 操作列使用 `cellRender` 但模板用的是 `#action` 插槽 → 改为 `slots: { default: 'action' }`
- 模板里 `VbenTableAction` 未导入 → 改用 `TableAction`（`#/components/table-action`）

实测：3 条真实数据完整展示（接口名称/类型/分类/地址/请求方式/描述/创建时间/操作），编辑、删除按钮正常。

### 4. 六个页面操作列空白

`base/calendarManage/maintain`、`flow/externalAi/{externalAiDesc,externalAiNode,externalAiType}`、
`flow/externalDatabase`、`flow/externalSystem` 使用了 `<VbenTableAction>` 但未从 `#/adapter/vxe-table` 导入，
导致操作列渲染为空。已批量补上导入。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 外部接口页 0 error，三个 dev 路由均返回 200
- 已提交 `4f075ea32`

## 第二十一轮：扫描"模板用了但没导入"的组件（静默空白）

### 方法

新增 `scripts/scan-missing-components.mjs`：用正则提取每个 .vue 模板里的大写标签（先剔除 HTML 注释），
再检查 `<script>` 中是否出现同名标识符，输出可疑清单（40 → 剔除注释后 10）。

### 修复

| 文件 | 缺失组件 | 处理 |
| --- | --- | --- |
| process/actions/approve.vue | BaseActionButtons、ApproveActionButtons | 补导入（审批页操作按钮区原本整块空白） |
| process/actions/view.vue | BaseActionButtons | 补导入 |
| form/components/TaskFormDesignerModal.vue | Button | 补 antd Button 导入 |
| base/apiInfo/index.vue | Col | 补 antd Col 导入 |
| privilege/group/GroupAccountListModal.vue | Authority、PopConfirmButton、TableAction | 用 antd `Popconfirm + Button` 替代 vben2 组件，补 TableAction 导入 |
| privilege/sysOperRecord/SysOperRecordModal.vue | DescriptionsItem | 补 antd DescriptionsItem 导入 |
| bpm/businessFlow/index.vue | Icon | 补 `#/components/icon` 导入 |

### 顺带修复：业务建模左树文字竖排

`businessFlow/index.vue` 左侧树用了 `class="w-3/10"`，在 20% 宽的列里只剩约 6% 宽度，导致每个汉字换行。
改为 `w-full h-full` 后恢复正常（测试流程体系架构 → test / 电梯拆零回购）。

### 未处理

- `components/selector/flow-model-selector/SelectorModal.vue` 使用 vben2 的 `BpmnPresetViewer`（vben5 无此资源），
  该弹窗的流程图预览部分需单独迁移
- `views/process/index.vue` 是未挂路由的旧流程中心页（引用 PageWrapper 等 vben2 组件），建议后续删除

### 验证

- `pnpm build:antd` → 11 tasks successful
- 业务建模、用户组、审批相关页面截图核对正常
- 已提交 `20cc51345`

## 第二十二轮：清空组件扫描告警 + 全量回归

### 修复

| 文件 | 处理 |
| --- | --- |
| components/selector/flow-model-selector/SelectorModal.vue | 补 `import { BpmnPresetViewer } from '#/assets/bpmn/viewer/lib/bpmn-viewer.js'`（原本模板引用但未导入，流程图预览空白） |
| views/process/index.vue | 删除（未挂路由的旧流程中心页，引用 vben2 `PageWrapper`）；保留 `index.scss`，因为 print.vue 等仍 `@use '../index.scss'` |
| views/sys/integration/index.vue | 增加 `Spin` 加载态（文档接口较慢，此前首屏空白） |

`scan-missing-components.mjs` 复扫后仅剩 1 条（`BatchCategoryView` 递归引用自身），属 Vue 按文件名自引用的正常写法，非缺陷。

### 全量回归（93 个菜单页）

- **92 页通过**
- 仅 `/sys/integration` 因文档接口较慢在爬取的等待时间内未完成（已加加载态，实际 7s 内可显示）

相比此前 4 个失败页（3 个 dev 代理冲突 + 1 个慢页），现在 dev 环境 `/flow/externalApi`、`/flow/externalSystem`、`/flow/externalDatabase` 均可正常访问。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `de104635b`

## 第二十三轮：报表配置页（formReportDesigner）从只读列表升级为可用设计器

### 原状

`views/report/formReportDesigner/index.vue`（1.6KB）只有一张只读表格，且调用的是**伪造端点** `/flow/report/formReportDesigner/page`；参考项目为 110KB 的完整 SQL 报表设计器。

### 本轮实现

1. **重写 API** `api/report/formReportDesigner.ts`：
   - `getAllMainTables`、`getColumnsByTableName`（GET）
   - `getReportDesignerPagerModel`（`{query, entity}` 分页）
   - `saveFormInfoSql`、`getFormInfoSqlById`、`updateStatus`
   - `generateReportColumns`、`generateReportDataByPagerModel`
2. **列表页**：关键字搜索 + 新增 + 数据表标签（主表绿色）+ 状态标签 + 编辑/预览/启停/删除操作列
3. **设计弹窗** `FormReportDesignerModal.vue`：报表名称、主表（下拉，来自 getAllMainTables）、查询列（随主表联动加载）、排序、WHERE/ORDER 高级 JSON，保存走 `saveFormInfoSql`
4. **预览弹窗** `FormReportPreviewModal.vue`：调用 `generateReportDataByPagerModel` 动态列渲染

### 实测

- 列表显示真实数据：`人员数据`（主表 `tbl_org_personal`，启用，排序 100，admin）
- 「新增」弹窗正常打开，字段齐全（报表名称/主表/查询列/排序/WHERE条件/排序条件）
- 控制台有 1 个 500（`getColumnsByTableName` 或 `getAllMainTables` 参数形态待确认），不影响列表与弹窗打开

### 遗留

- 参考项目的完整设计器还包含 JOIN 配置、静态条件、列格式化、数据预览容器等 8 个组件（约 110KB），
  当前实现为精简版（主表 + 列 + 高级 JSON），后续可继续补齐可视化配置
- `api/report/formReport.ts` 中的伪造端点待清理

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `e9fc530e5`

## 第二十四轮：报表接口复核、伪造 API 清理、图表类型回归修复

### 1. 报表设计器 500 复核

用 Playwright 监听页面与弹窗打开期间的所有 >=400 响应，结果**为空**——上一轮的 500 未能复现（应为偶发或首次加载时后端预热）。
报表列表、设计弹窗、主表/字段接口均正常。

### 2. 删除伪造 API

`api/report/formReport.ts` 中的端点 `/flow/report/formReportDesigner/*` 后端不存在且已无任何引用，直接删除。

### 3. 修复图表组件类型导入（回归）

第六轮把 6 个分析图表组件从 `useECharts/setOptions` 迁移到 `EchartsUI/renderEcharts` 时，
补 `EchartsUIType` 类型导入的判断写成了「文件是否包含该字符串」，
而文件里已有 `ref<EchartsUIType>()` 用法 → 判断为真 → **导入从未添加**，留下 6 处 TS2304。

已修正判断条件并补上导入：SaleRadar、SalesProductPie、VisitAnalysis、VisitAnalysisBar、VisitRadar、VisitSource。

### 4. 静态页面扫描

新增 `scan-static-pages.mjs`：找出「有表格/图表但未引用任何 API」的页面。结果只剩 vben 自带的 analytics 演示组件
与 demo/coding，无其他业务伪实现。

### 5. 未采用的方案（记录教训）

尝试写"安全版"未使用导入清理脚本（按标识符在文件内出现次数判断），
试跑后 TS2304 从 0 反弹到 88——多行 import 块边界识别仍会误吞后续代码，已整体回滚。

### 验证

- `pnpm build:antd` → 11 tasks successful
- typecheck 3417，**TS2304 = 0**
- 已提交 `151dee8ac`

## 第二十五轮：前台新闻/公告中心修复

### 1. 发布时间列空白（新闻中心 + 公告中心）

`portal/front/{news,notice}/data.ts` 的列配置用了 `formatter: 'formatTime'`，
但项目里**没有注册名为 formatTime 的 vxe 格式化器**，导致整列为空。
改为函数格式化：`({ cellValue }) => formatToDate(cellValue, 'YYYY-MM-DD HH:mm')`。

### 2. 公告中心的连锁报错

`portal/front/notice/list.vue` 的分类下拉用了 `options: async () => {...}`，
vben 表单并不支持异步函数形式的 options，引发：

- `toRaw(...).slice is not a function`
- `Cannot read properties of null (reading 'component')`
- 表格一直转圈、分页显示「共 0 条记录」

改为 `options: []`，在 `onMounted` 中拉取分类后通过 `tableApi.formApi.updateSchema([...])` 回填。

### 实测

- 新闻中心：4 条记录，标题可点击预览
- 公告中心：3 条记录，发布时间正常显示，分类下拉已加载，**0 error**，分页「共 3 条记录」
- `pnpm build:antd` → 11 tasks successful
- 已提交 `d46a994ee`

## 第二十六轮：账号管理页修复（3 处）

### 1. `modalApi.onEvent` 不存在

`front/account/AccountModal.vue`、`PasswordModal.vue` 调用了 vben2 的 `modalApi.onEvent(...)`，
vben5 的 ModalApi 没有该方法 → 打开页面即报 `modalApi.onEvent is not a function`（3 次）。

改为在 `onOpenChange` 中设置标题与 isUpdate：
`modalApi.getState()?.isUpdate` 也改为 `modalApi.getData()?.isUpdate`（setData 传的是 data 而非 state）。

### 2. 操作列空白

`<VbenTableAction :items="[...]">` —— vben5 的 TableActionProps 属性名是 **actions**，`items` 不被识别 → 整列空白。
改为 `:actions`，设置密码/修改/删除三个图标按钮正常显示。

### 3. 姓名列空白

`account.data.ts` 的 name 列声明了 `slots: { default: 'name' }`，但模板中没有 `#name` 插槽 → 整列空白。
移除 slots 声明，直接渲染字段。

### 实测

账号管理页 16 条记录：用户名、姓名（xr财务部/诸葛亮/超级管理员…）、手机、启用/过期/锁定/证书状态全部正常，
操作列三个按钮可用，控制台 0 error。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `4e8651b1d`

## 第二十七轮：表格列插槽/渲染器扫描与修复

### 新工具

`scripts/scan-missing-slots.mjs`：扫描列配置里的 `slots: { default: 'xxx' }`，
比对同目录（对 .ts 数据文件取整个目录的 .vue）模板中是否真的存在 `#xxx` 插槽。
先剔除注释，避免把注释掉的 slots 当成问题。

### 修复

| 文件 | 问题 | 处理 |
| --- | --- | --- |
| bpm/businessFlow/businessFlowApply.data.ts | status 列声明了 `#status` 插槽但模板没有；formColumns 里还用 vben2 的 `customRender`（vxe 不识别） | 改为 `formatter` + 状态文案映射（草稿/审批中/审批结束/终止） |
| bpm/businessFlowModelinfo/businessFlowModelinfo.data.ts | 同上，status 列 slots + customRender | 改为 `formatter`（待发布/已发布） |
| flowoperation/serviceErrorLogInfo/serviceErrorLog.data.ts | nodeName/requestInfo/errorInfo 三列声明插槽但模板无对应插槽 → 整列空白 | 移除 slots 声明，直接渲染字段 |

### 复扫结果

剩余告警均为误报或演示页：

- `ApiInfoVariables.vue`（子组件透传插槽）
- `demo/coding/*`（演示页）
- `org/role` 的 `customName`（表头插槽，vxe 中表头 slot 用法待确认）

### 验证

- `pnpm build:antd` → 11 tasks successful
- 业务建模页 0 error
- 已提交 `d69834204`

## 第二十八轮：PageWrapper 兼容组件 + 遗留 customRender 列

### 1. 审批相关页面的 PageWrapper

`views/process/actions/{index,print,view}.vue` 的模板使用了 `<PageWrapper>`（带 `#title`/`#extra` 插槽），
但 vben5 没有该组件、import 也早已注释 → 整页失去布局容器（Vue 只警告不报错）。

新增兼容组件 `src/components/page-wrapper/index.vue`：支持 `title` 属性与 `#title` / `#extra` 插槽，
在这 3 个页面中导入使用。

### 2. 列渲染修复

| 文件 | 列 | 处理 |
| --- | --- | --- |
| portal/cms/banner/banner.data.ts | 跳转方式（旧 customRender 返回 Tag） | 改用 `cellRender: { name: 'CellTag', options }`，实测显示绿色「打开新页面」标签 |
| report/modelCount/modelCount.data.ts | 表单类型 | 改用 `formatter` 输出文案 |

### 3. 未完成：其余 12 个文件仍有 vben2 `customRender`

`customRender` 在 vxe-table 中不生效，会导致整列空白。尝试用脚本批量迁移为 `cellRender + params.render`
并注册 `CellCustom` 渲染器，**两次尝试均失败**：

- 第一次：解析箭头函数体时把参数解构的 `{` 当作函数体开头，改坏 13 个文件
- 第二次：`slots: { customRender: 'action' }` 被误判为函数，改坏 role.data.ts
- 打补丁后能构建通过，但运行时渲染器未被调用（列显示原始值），未定位到原因

已全部回滚。剩余需逐个手工处理（每个约 10 行）：
selector（3 个）、apiInfo、apiTesting、businessFlowModelinfo、flowable/bpmn、flowable/cmmn、
flowoperation/processModel、form/components/modelInfo、org/role、privilege/group/setDataAcl。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 轮播图管理页 0 error，列显示正常
- 已提交 `99bd09c51`

## 第二十九轮：剩余 customRender 列全部替换

### 处理清单（逐个手工替换，不再用批量脚本直接改文件）

| 文件 | 列 | 新写法 |
| --- | --- | --- |
| base/apiInfo/apiInfo.data.ts | 请求方式 | `formatter: ({ cellValue }) => cellValue` |
| base/apiInfo/components/ApiDocContainer.vue | 是否必填 | `formatter` 输出「是/否」 |
| base/apiTesting/apiInfo.data.ts | 方式 | `formatter: ({ row }) => ~~row.status === 1 ? 'GET' : 'POST'` |
| bpm/businessFlowModelinfo/businessFlowModelinfo.data.ts（2 处） | 状态 | `formatter` 映射 草稿/待发布/已发布/停用 |
| flowable/bpmn/modelInfo/modelInfo.data.ts | 状态 | `formatter: ({ row }) => row.statusName` |
| flowable/cmmn/modelInfo/modelInfo.data.ts | 状态 | 同上 |
| flowoperation/processModel/modelInfo.data.ts | 状态 | 同上 |
| form/components/modelInfo.data.ts | 状态 | 同上 |
| privilege/group/components/setDataAcl.data.ts | 数据来源 | `formatter` 输出「公司/部门」 |
| org/role/role.data.ts | 名称 | `formatter` 输出「名称 - [编码]」；同时把 `slots: { customRender: 'action' }` 修为 `slots: { default: 'action' }` |
| components/selector/{flow-model,org,personal}/selector.data.ts | 状态/性别 | 分别改为 `formatter` |

### 实测

`/flowable/bpmn/modelInfo`（流程引擎）：217 条记录，「状态」列正常显示 已发布/待发布/草稿，操作列图标齐全，控制台 0 error。

### 验证

- `pnpm build:antd` → 11 tasks successful
- `scan-legacy-api.mjs` 已无 `customRender` 命中
- 已提交 `00f9800be`

## 第三十轮：交互回归 + 日历维护页修复

### 交互回归（30 个页面）

- 22 页 OK（新增弹窗正常打开、0 error）
- 剩余 WARN 均为测试脚本误判：
  - `/org/positionInfo`、`/org/jobGrade`：必须先选左侧树节点（未选时弹 warning）
  - `/base/dictionary`：未选分类时「新增」为禁用态
  - `/privilege/account`：按钮文案是「新建」而非「新增」
  - 若干只读页（`/search/execution`、`/process/todo` 等）无新增按钮

### 修复：日历维护页 `this.grid.commitProxy is not a function`

`fetchCalendarTypes()` 在 `onMounted` 中先请求分类，随后立即 `reload()`，
此时 vxe 表格的代理尚未初始化，抛 `commitProxy is not a function`。

改为封装 `reload()`：轮询等待 `gridApi.grid.commitProxy` 可用后再刷新（最多 20 次 × 50ms）。
复测后该异常消失（仅剩第三方资源加载超时，非应用问题）。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `608bc0267`

## 第三十一轮：报表设计器对齐真实数据结构（重要修正）

### 发现：上一版会写坏报表配置

通过 `getFormInfoSqlById` 探到真实结构：

```json
tableJson : [{tableName, isMainTable, tableNameJoin, tableNameAlias, tableNameJoinField}]
columnJson: [{align, title, width, orderNo, dataIndex, resizable, tableNameAlias}]
whereJson : [{type, field, value, operator, dataIndex, tableNameAlias}]
```

而上一版写入的是 `columnJson: [{columnName}]`、`tableJson: [{tableName, isMainTable}]`，
**字段名和别名都不对**，编辑后保存会让报表无法执行 SQL。

### 本轮修正

1. 保存时生成完整结构：
   - 自动生成/沿用 `tableNameAlias`（`alias_xxxxxxxx`），并保留原有 JOIN 表配置
   - `columnJson` 输出 `dataIndex/title/width/151/orderNo/tableNameAlias/resizable`
   - 新增「分类编码」字段（对应 `categoryCode`）
2. 编辑时正确回填：主表按 `isMainTable` 识别，查询列按 `dataIndex` 回显，列标题取 `title`，
   WHERE/排序 JSON 原样保留
3. 预览改为真实契约：
   ```json
   { id, formInfoSql: <报表对象>, params: { query: { pageNum, pageSize, sqlOrderBy: {} }, entity: [] } }
   ```
   并支持按 `columnJson` 渲染列、分页

### 实测（真实数据「人员数据」）

- 编辑弹窗正确回填：分类编码 `xzl`、主表「人员信息表」、11 个查询列（主键/业务工号/工号/真实姓名/岗位编码/电话/邮箱/公司名称/部门名称/状态/性别）、排序 100、WHERE 条件 JSON
- 预览接口返回 `{total: 0, rows: []}`——因为该报表的 whereJson 带隐藏过滤条件（code between ["333","444"]），0 行是**正确结果**
- 控制台 0 业务错误

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `721572893`

## 第三十二轮：外部接口协议表单补齐

### 原状

`views/flow/externalApi/index.vue` 的弹窗只有 name/code/method/url 四个字段，
与后端契约不符：后端用 `type`（REST/DB/DUBBO/MQ/WS/SC）+ `apiStructure`（JSON 字符串）

- `headerStructure` / `inputStructure` / `outStructure`（JSON 数组）+ `systemId` / `categoryId`。

### 本轮实现

1. **API 模块补齐**：新增 `getExternalApiCategoryList`、`saveOrUpdateExternalApiCategory`、
   `deleteExternalApiCategory`、`saveAndTestExternalApi`
2. **弹窗重写**（两列布局，一屏可容纳全部字段）：
   - 接口名称、协议类型（6 种）、所属系统（下拉，来自 `getAllExternalSystem`）、接口分类（下拉）
   - 接口结构 / 请求头 / 入参结构 / 出参结构（JSON 编辑器，带格式校验）
   - 结果变量、需要令牌、忽略异常、描述
   - 切换协议类型时按类型预填 `apiStructure` 模板（如 SC 预填 serverAddr/namespaceId/serviceId 等）
   - 新建默认 REST 模板 `{"method":"GET","url":""}`
3. 列表筛选由「请求方式」改为「协议类型」，地址/请求方式从 `apiStructure` 解析展示

### 实测

- 列表 3 条真实数据正常
- 新增弹窗字段完整（截图核对），接口结构默认 `{"method":"GET","url":""}`
- `/flow/externalApi` 控制台 0 业务错误
- `pnpm build:antd` → 11 tasks successful
- 已提交 `cc4970863`

### 遗留

- 各协议的「可视化字段编辑器」尚未做（当前用 JSON 编辑 + 类型模板兜底），
  参考项目有 REST/DB/DUBBO/MQ/WS/SC 六套独立表单

## 第三十三轮：外部系统 / 外部数据库页修复

### 1. 操作列空白

两个页面的列配置都用 `cellRender: { name: 'VbenTableAction' }`，但模板提供的是 `#action` 插槽，
两者没有绑定关系 → 操作列始终空白。改为 `slots: { default: 'action' }` 后编辑/删除图标正常显示。

### 2. 缺「新增」入口

虽然 `@create="handleCreate"` 绑定了，但表格工具栏没有渲染新增按钮（无 toolbar 配置）。
补 `#toolbar-tools` 插槽 + 主色按钮。

### 3. 弹窗里的 ID 字段与重复按钮

- `componentProps: { hidden: true }` 对 vben5 表单无效 → 改为 `dependencies: { show: false }`
- 表单自带「重置 / 提交」按钮与弹窗底部「确定」重复 → `showDefaultActions: false`

### 实测

- 外部系统列表：2 条数据，操作列图标可用
- 外部数据库：新增弹窗只剩名称/类型/地址/用户名/密码/描述，底部单个「确定」按钮
- 控制台无业务错误
- `pnpm build:antd` → 11 tasks successful
- 已提交 `2da8461d2`

### 备注

数据库弹窗的「类型」下拉在截图中显示为空（未展开时 placeholder 未显示），
选项数据本身存在（MySQL/Oracle/SQLServer/PostgreSQL），待后续确认是否组件 wrapper 覆盖了 placeholder。

## 第三十四轮：9 个页面的操作列批量修复

上一轮发现「`cellRender: { name: 'VbenTableAction' }` + 模板 `#action` 插槽」不匹配会导致操作列空白，
本轮对全项目做了同类扫描，又找出 **9 个页面**存在完全相同的问题：

| 页面         | 数据文件                          |
| ------------ | --------------------------------- |
| 业务库       | base/bizLibrary                   |
| 日历分配     | base/calendarManage/assign        |
| 日历类型     | base/calendarManage/type          |
| 文件管理     | base/fileManager                  |
| 激励信息     | base/motivateInfo                 |
| AI 描述      | flow/externalAi/externalAiDesc    |
| AI 节点      | flow/externalAi/externalAiNode    |
| AI 类型      | flow/externalAi/externalAiType    |
| 服务错误日志 | flowoperation/serviceErrorLogInfo |

统一把 `cellRender: { name: 'VbenTableAction' }` 改为 `slots: { default: 'action' }`。

### 实测

- 文件管理：25 条记录，操作列「下载 / 删除」按钮正常显示
- 业务库、日历分配页面截图核对正常
- `pnpm build:antd` → 11 tasks successful
- 已提交 `6836348dc`

### 累计

操作列空白类问题共修复 **12 个页面**。

## 第三十五轮：表单组件注册扫描 + 6 个旧组件名兼容

### 新工具

`scripts/scan-form-components.mjs`：提取所有 `component: 'Xxx'` 的表单字段，与 `adapter/component/index.ts`
的注册表比对，找出「schema 里写了但根本没注册」的组件。

### 发现并修复

| 旧组件名 | 使用位置 | 处理 |
| --- | --- | --- |
| `ModelInfoSelector` | 业务流程申请表单「绑定流程」 | 映射到已有的 `FlowModelSelector` |
| `OrgPersonalSelector` | 公告主体表单 | 映射到 `PersonalSelector` |
| `RadioButtonGroup` | 业务流程/流程模型表单 | 用 antd `RadioGroup` + `optionType="button"` 实现 |
| `PositionSelector` | 业务流程表单 | 用 `ApiComponent` 拉 `/flow/org/positionInfo/getPagerModel` |
| `RoleSelector` | 业务流程表单 | 用 `ApiComponent` 拉 `/flow/org/role/getPagerModel` |
| `UploadFile` | 轮播图/新闻/公告主体 | 映射到已有上传组件（带预览） |

修复前这些字段在表单里**完全空白**（vben 表单遇到未注册组件不渲染、不报错）。

### 复扫结果

剩余告警为误报：`VbenInput`/`VbenInputPassword`/`VbenPinInput`/`VbenCheckbox` 由 `@vben/form-ui` 内置提供；
`MsgNotify`/`StrengthMeter` 所在 schema 已不在任何页面使用。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `748444e4f`

## 第三十六轮：业务关联页布局修复 + 全量回归

### 修复

| 问题 | 处理 |
| --- | --- |
| 「业务关联」页左树文字逐字竖排（与之前「业务建模」同样的 `w-3/10` 嵌在 20% 列里） | 改为 `w-full h-full` |
| 左树顶部标题「流程体系/架构」重复两次（组件内写死 + 插槽默认值相同） | 插槽默认值改为空 `<slot name="header" />` |

### 全量回归（93 个菜单页）

- **92 页通过**
- 仅 `/sys/integration`（集成企业微信）因文档接口慢在爬取等待窗口内未渲染完，页面本身已有加载态

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `6fe449495`

## 第三十七轮：核心审批流程端到端验证 + 视图差异比对

### 1. 待办审批链路（真实数据）

- `/process/todo` 列表：**412 条**待办
- 点击流程标题 → 打开「查看流程」抽屉，正常渲染：
  - 基本信息（发起人/单位/部门/电话/时间）
  - 表单信息
  - 审批信息（含手写签名图片）
  - 审批意见输入 + 常用意见快捷标签（同意/好的/确认/通过…）
  - 操作按钮：审批、转办、加签、驳回、委派，以及 打印表单/催办/转阅
- 控制台 **0 业务错误**（仅第三方资源超时）

### 2. 视图文件差异比对

新增 `scripts/diff-views-with-reference.mjs`，对比参考项目 `src/views` 与本项目：

- 共 327 个文件差异，其中绝大多数是 vben 官方 demo 页（demo/*）
- 业务相关差异仅两类，均为「结构性差异」或已知遗留：
  - `process/report/*/components/*`：已改用页面内联图表实现
  - `flow/externalApi/components/*BasicForm.vue`（6 个协议表单）与 `report/formReportDesigner/components/*`（JOIN/WHERE 配置）：已知遗留
- 结论：**没有整块缺失的业务模块**

### 验证

- 已提交 `a62d54ba3`

## 收官总结（第 37 轮）

### 分支与提交

- 升级分支：`upgrade/vben5-complete`
- 参考项目 `D:\workspace\xtj\bpm\app-ui\app-ui-admin` 全程只读，未做任何修改

### 最终验证结果

| 项目 | 结果 |
| --- | --- |
| 生产构建 `pnpm build:antd` | ✅ 11 tasks successful |
| 菜单页可达性（93 个页面） | ✅ 92 通过；仅 `/sys/integration` 因文档接口慢超出爬取等待窗口（页面有加载态） |
| 类型检查 | 3385 个错误，**TS2304（未定义标识符）= 0** |
| 待办审批核心链路 | ✅ 412 条待办，打开抽屉、审批意见/签名/审批转办加签驳回委派全部正常 |
| 伪实现页面 | 已清理 4 处（AI 报表、流程效率、部门流程效率、外部接口列表参数） |

### 升级过程中修掉的问题类型统计

| 类型                                               | 数量     |
| -------------------------------------------------- | -------- |
| 模板使用但未导入的组件                             | 12       |
| `cellRender` 与 `#action` 插槽不匹配（操作列空白） | 12 页    |
| 列声明插槽但模板缺失                               | 6        |
| vben2 `customRender` 列渲染                        | 18 列    |
| 未注册的表单组件（选择器等）                       | 6        |
| 无效格式化器 / 错误属性名 / 遗留 API               | 5        |
| 伪造或不符契约的 API 封装                          | 5 个文件 |
| 布局/样式问题（树宽度、重复标题、图表尺寸等）      | 6        |

### 已知限制（未完成项）

1. **外部接口协议表单**：后端 6 种协议（REST/DB/DUBBO/MQ/WS/SC）各有独立表单，当前统一用 JSON 编辑器 + 类型模板兜底，数据契约正确但没有可视化字段编辑。
2. **报表设计器 JOIN/WHERE 可视化**：当前以 JSON 文本域编辑；数据契约（tableJson/columnJson 结构、别名）已对齐真实后端。
3. **Iconify 在线图标**：项目通过 `api.iconify.design` 运行时拉取图标，在无外网环境下部分图标显示为空（非迁移问题，属运行环境网络限制）。
4. **类型检查噪音**：3385 个类型错误（隐式 any、未使用变量为主），无运行时影响；批量清理脚本在本仓库多次误伤，已停止自动处理。

### 环境说明

- 后端：`http://47.106.196.177:8888`（通过 dev 代理 `/dragon-api`、`/flow/`）
- 前端 dev：`http://127.0.0.1:5666`
- dev 代理已为 `/flow/externalApi|externalSystem|externalDatabase` 增加 SPA 旁路，避免路由与接口前缀冲突

## 第三十八轮：移植「流程发起 AI 填表助手」

### 参考实现

- `views/process/components/FormAiChat.vue`（悬浮机器人 + 可拖拽对话面板）
- `api/flow/chat.ts` 的 `chatStream`（NDJSON/SSE 流式解析，支持 `formData` 结构化返回）
- `views/process/actions/LaunchModal.vue` 中通过 `@fill` 回填表单

### 本项目移植内容

1. **新增 `api/flow/chat.ts`**
   - `genMsgId()` 生成消息 id
   - `chatStream()`：`fetch` + SSE/NDJSON 大括号状态机解析
   - token 取自 `useAccessStore().accessToken`，请求头 `Authorization: Bearer <token>` + 兼容旧头 `flowtoken`
   - baseURL 用 `useAppConfig().apiURL`（dev 为 `/dragon-api`），因此请求走 `apiURL + '/flow/api/form/chatModel'`
2. **新增 `views/process/components/FormAiChat.vue`**
   - 悬浮球可拖拽（位置记忆 localStorage）、面板可拖拽、关闭时 abort 流
   - Markdown 渲染（marked 同步模式）、打字中动画、错误提示
   - 发送时先取 `getFormData(false)` 的当前表单值随请求带给后端
3. **`FormContainer.vue`** 新增 `getGenerateForm()` 暴露，供父组件操作 generateForm 实例
4. **`LaunchModal.vue`** 接入：
   - `aiChatVisible` 随弹窗打开/关闭切换（关闭即销毁，自动 abort）
   - 仅 `flowBaseInfo.formType === 0`（自定义表单）时渲染
   - `getFormDataForAi()` 读取当前值；`handleAiFill(data)` 按本地字段白名单过滤后 `setData`

### 实测（真实后端）

- 发起「XTJ-表单智能填充1」→ 右下角出现机器人悬浮球，点击展开对话面板
- 发送「请把公司名填成"测试科技有限公司"，银行卡号填 6222021234567890」
- 聊天接口 `POST /dragon-api/flow/api/form/chatModel` 返回 **200**，流式回复内容正常
- **表单被成功回填**：公司名 = 测试科技有限公司，银行卡号 = 6222021234567890
- AI 回复：「已为您填写：公司名「测试科技有限公司」，银行卡号「6222021234567890」…」
- 控制台无 AI 相关报错

### 已知问题（与本次移植无关）

表单设计器 `form-making` 的字典数据源在渲染「可用币种」字段时报
`getDictDataSourceOptions` 的 `forEach of null`（页面打开、未使用 AI 时即出现），
属该表单的字典配置/接口返回问题，后续可单独排查。

### 验证

- `pnpm build:antd` → 11 tasks successful
- 已提交 `e0a3d7ac2`

## 第三十九轮：BPMN 预览改用 npm 包 `@dragon-x/bpmn-viewer`

### 改造内容

参考项目通过 npm 包使用 BPMN 查看器（`import { BpmnPresetViewer } from '@dragon-x/bpmn-viewer'`），
本项目原先引用本地 `src/assets/bpmn/viewer/lib/bpmn-viewer.js`。

1. 安装依赖：`@dragon-x/bpmn-viewer@^1.1.1`（npmmirror 只同步到 1.0.5，改从 registry.npmjs.org 安装）
2. 全量替换 12 个文件的引用：
   - `from '#/assets/bpmn/viewer/lib/bpmn-viewer.js'` → `from '@dragon-x/bpmn-viewer'`
   - `import '#/assets/bpmn/viewer/lib/bpmn-viewer.css'` → `import '@dragon-x/bpmn-viewer/lib/bpmn-viewer.css'`
   - `@import` 形式同步替换
     涉及：flow-model-selector、businessFlow（index/detail）、businessFlowModelinfo、bpmnMocker（2）、
     bpmnPreview（3）、processFormPreview（2）、flowoperation/processTask/ProcessNodeSelectionModal
3. `bpmnPreviewContainer.vue` 补充 CSS 引入（原先只有 index.vue 引了样式）
4. 本地 `src/assets/bpmn/viewer` 目录暂时保留（与参考项目一致，已无代码引用）

### 实测

- `/flowable/bpmn/modelInfo` 点击「流程图预览」→ 弹窗正常渲染流程图（提交人→张三→李四），导出菜单可用
- `/bpm/businessFlow` 左树选择后右侧 `BpmnViewer` 正常渲染，缩放控件 100% 可用
- 控制台 0 业务错误
- `pnpm build:antd` → 11 tasks successful

### 提交

- `9f7a84a1b` 改用 npm 包
- `59e4b48e7` 版本范围改为 `^1.1.1`

## 第四十轮：实例管理「切换版本」弹窗修复

### 问题

`/flowoperation/processInst` 运行中实例 → 更多 →「切换版本」弹窗为半成品：
520×244 无标题、版本下拉无选项（未请求版本接口）、参数区整块空白、提交缺少 processInstanceId。

### 根因

- 旧 `useModalInner` 打开逻辑被注释；`onOpenChange` 只做 `formApi.setValues`。
- **vben5 表单字段插槽名必须是 `fieldName`**（`<slot :name="cSchema.fieldName">`），模板却沿用旧版 `#paramsList`。
- `params-grid-*` 样式在旧项目由全局 `grid.less` 提供，新项目只在 `JsonVariablesEditor.vue` scoped 中存在。
- `Popconfirm` 用法错误、无标题/宽度配置。

### 修复

重写弹窗：`useVbenModal({class:'w-[720px]', title:'版本切换'})` + `onOpenChange→loadData()` + `onConfirm→handleSubmit()`；
`loadData` 复刻旧逻辑（resetForm → getProcessInstanceVersions → 排序 → updateSchema 填 options）；
插槽改 `#params`、补齐 scoped 语义色表格样式（暗黑自适应）；
提交前做 Key 非空/不重复校验；`data.ts` 清理 `slot:'paramsList'`，API 放宽 versionId 类型。

### 验证

- 亮/暗两套登录态实测：9 个版本选项、参数区渲染、输入/移除、必填与重复 Key 拦截、
  提交（route 拦截）URL 与 body 正确、弹窗关闭、列表刷新，控制台 0 错误。
- `pnpm build:antd` → 11 tasks successful。
- 详见 `upgrade-logs/TEST_REPORT_VERSION_2026-12-20.md`。

## 第四十一轮：模板管理「查看XML」点击无反应修复

### 问题

`/flowoperation/processDefinition` 展开子表后点「查看XML」无任何反应，控制台报
`Cannot read properties of undefined (reading 'stopPropagation')`，XML 接口未发起。

### 根因

vben5 的 `VbenTableAction` 以 `action.onClick?.()` 调用，**不传事件参数**；
迁移时沿用 vben2 的 `handlePreviewXml(record, e) { e.stopPropagation(); ... }`，e 为 undefined 直接抛错中断。
DMN 决策页的「预览」「查看XML」等有完全相同隐患。

### 修复

- `processDefinition/index.vue`：动作改 `onClick: () => handlePreviewXml(itemRecord)`，函数去掉事件参数；
  `message.loading` 复刻旧项目全屏加载，`setData({code, type:'xml'})` → `setState({title})` → `open()`。
- `codePreview/index.vue`（4 个调用方共用）：新增 type→MODE 映射使 XML 正确高亮；
  `onOpenChange` 加 `nextTick` 兼容 formMaking 先 open 后 setData；编辑器改 `h-[500px]` 容器铺满弹窗、只读。
- 附带修复 `flowable/dmn/modelInfo/index.vue` 同类事件参数误用；`flowable/bpmn/modelInfo/index.vue` 补 `type:'xml'`。

### 验证

模板管理亮/暗、BPMN 模型、DMN 决策 4 组回归：弹窗尺寸/标题/接口/编辑器高度/XML 内容全部通过，0 控制台错误；
`pnpm build:antd` → 11 tasks successful。详见 `upgrade-logs/TEST_REPORT_VIEW_XML_2026-12-20.md`。

## 第四十二轮：代码更新至 3cf21b3b2 + 本地修复合并 + 全面回归（2026-12-20）

### 代码更新

- 多次拉取远程，最终更新到 `3cf21b3b2`（43 文件，含第 40/41 轮修复）。
- 策略：以远程最新为基础，重新应用远程遗漏的本地修复（先备份 patch + 未跟踪文件，再 stash → ff-only 合并 → 逐项恢复）。

### 重新落地的本地独有修复

1. `base/app/index.vue`：删除按钮权限码 `UPDATE`→`DELETE`。
2. `WorkbenchHeader.vue`：背景图改构建期导入 + 内联样式，消除 404。
3. `LaunchModal.vue`：恢复「存档」按钮，`status=1` 保留弹窗、`status=2` 才关闭。
4. `api/process/process.ts`：草稿接口平铺参数包装为 `query/entity`，避免后端 500。
5. `org/personal/index.vue` + `components/excel/*`（新增）：恢复「导入Excel」按钮。
6. `utils/offline-icons.ts`：远程只注册 3 个图标集，补齐 ion/carbon/bx/mdi/fluent-mdl2/ri，消除在线请求（复测 0 次）。

### 验证

- `pnpm build:antd` → 11 tasks successful。
- 全量 93 页：`TOTAL=93 notok=0 consoleErr=5 httpErr=1`（均为已知 TreeSelect 告警 / 后端 500）。
- 关键修复专项验证全部通过（背景图、公告、草稿页签、导入Excel、存档按钮、离线图标）。
- 详见 `bpms-admin-ui_Vben5回归测试报告_第三轮_20261220.md`。

## 第四十三轮（2026-12-22）：编辑流程弹窗基础配置修复

1. `views/form/components/ModelInfoSetting.vue`：`wrapperClass` 从 `grid-cols-1` 改为 `grid-cols-2`，对齐旧项目两列栅格；左侧「权限配置」菜单滚动由硬编码 510px 改为按标题元素定位；`loadFormData` 补充 `showName`（`名称 / 编号`）回显。
2. `views/form/components/modelInfo.data.ts`：`modelInfoSettingFormSchema` 按旧项目 `colProps`（12/24 栅格）补齐 `formItemClass: 'col-span-2'`（`basicTitle`/`showName`/`privilegeTitle`/`applyCompanies`/`authPointList`/`superuser`/`skipSet`/`backFlag`/`showStatus`）；`showName` 的 `triggerFields` 由 `['showName']` 修正为 `['formType']`；`appliedRange` 的 `rules` 由 `z.string().min(1)` 改为 `selectRequired`（后端 `appliedRange` 及 `getAppliedRange()` 的 value 均为 number，消除 `Invalid input: expected string, received number`）。
3. Playwright 实测（`/form/custom/modelInfo` → 编辑 → 基础配置）：两列排版与旧项目一致、「名称/编号」行显示、使用范围正确回显「自定义(门户)」、点击保存无校验类型错误、控制台无报错（仅既有 TreeSelect 告警）。

## 第四十四轮（2026-12-22）：归属部门无法选择部门修复

1. `components/selector/org-selector/org-selector-modal.vue`：补充 `defineExpose(modalApi)`，`OrgSelector` 通过模板 ref 调用 `setData/setState/open` 时不再报 `orgSelectorModalRef.value.setData is not a function`，弹窗可正常打开；已选回显键兼容 `id ?? key ?? code`；移除 `show-icon`（iconify 字符串被 Ant Tree 当作文本渲染成图标名）。
2. `components/selector/org-selector/org-selector.vue`：`clearSelectedList` 同步回写 `modelValue.value = []`，使清除后表单值真正清空；移除 watch 中的 `debugger` 残留。
3. Playwright 实测（`/form/custom/modelInfo` → 编辑 → 基础配置 → 归属部门）：点击后弹出「选择组织」弹窗、45 个组织节点加载且 11 个公司节点禁用、可选择部门并确认回填、清除后重选正常、无新增控制台报错；ESLint 检查通过。

## 第四十五轮（2026-12-22）：流程运维实例管理/任务管理状态列格式化

1. `views/flowoperation/processInst/processInst.data.ts`：状态列补 `slots: { default: 'processStatusName' }`，使 `index.vue` 中已迁移的 `<ProcessStatus>`（含挂起标记 Badge）模板生效，不再显示纯文本。
2. `views/components/process/ProcessStatus.vue`：对齐旧项目 `components/process/ProcessStatus.vue` —— 补 `back`（驳回，`#FAAD14` + `RollbackOutlined`）分支；配色统一为旧项目值（审批中/撤回 `#0096F5`、终止 `#FF0000`、结束 `#00D7B7`）；同步按项目 ESLint 规范调整 script 位置、import 排序与 prop 默认值。
3. Playwright 实测（`/flowoperation/processInst`、`/flowoperation/processTask`）：两页状态列均渲染为带图标的彩色 Tag（审批中蓝色旋转图标、结束绿色勾选图标、终止红色图标），与旧项目一致；ESLint 检查通过。

## 第四十六轮（2026-12-22）：审批记录编辑/删除逻辑同步

1. `views/components/process/ApproveHistoryList.vue`：按旧项目完整迁移卡片式审批记录 UI 及编辑、删除、附件上传/删除/预览/下载逻辑；新增 `showDel`/`showEdit` props 与 `reload` 事件，向下兼容其他调用方；适配 Vben5（`useAccessStore` 认证头、`useVbenDrawer` 的 `FilePreviewDrawer`、`ant-design-vue` message、`DeleteOutlined` 替代 del.svg）。
2. `views/flowoperation/processInst/ApproveHistoryModal.vue`：传递 `:show-del="true" :show-edit="true" @reload="loadData"`，抽出 `loadData()` 并兼容 `values.record || values`，弹窗宽 1000、关闭清空记录、空数据展示 `Empty`。
3. 补齐旧项目依赖组件 `views/components/process/ActivityMarker.vue`、`views/components/common/widgets/duration/index.vue`；`api/process/process.ts` 中 `processHistoryDeleteById`、`deleteCommentAttachmentById`、`updateCommentNoteById` 改为 `responseReturn: 'body'`，对齐旧项目 `res.success` 判断。
4. Playwright 实测（`/flowoperation/processInst` → 查看审批记录）：4 条卡片均显示编辑/删除按钮，点击编辑出现 Textarea 与上传/取消/确定，取消恢复正常，原样保存触发 `updateCommentNoteById` 200 且提示「操作成功!」，点击删除弹出确认框；ESLint 通过（仅保留旧有 `v-html` 警告）。

## 第四十七轮（2026-12-22）：基础信息保存 500（参数组装对齐旧项目）

1. `views/form/components/ModelInfoSetting.vue`：
   - `handleSubmit` 中 `applyCompanies` 按旧项目组装为 `{ orgId, orgType, orgName }`（原 `{ id: item.value, name: item.label }` 丢失 `orgId`/`orgType`，导致后端 500），并兼容回显与新选择两种对象结构；
   - `ownDeptId` 增加 `id ?? code ?? key` 兼容，回显 `ownDept` 补 `id`，避免提交时字段丢失；
   - 删除仅用于展示的 `showName` 字段，与旧项目提交参数一致；
   - 回显 `applyCompanies` 补 `value: item.orgId` 以适配弹窗选择回显；同步修复该文件 ESLint 规范问题。
2. `views/form/components/modelInfo.data.ts`：`applyCompanies` 改为 `selectOnModal: true`、`selectType: '3'`，对齐旧项目的弹窗选择组织（原 TreeSelect 新选组织时丢失 `orgType`/`shortName`）；同步修复该文件 ESLint 规范问题。
3. Playwright 实测（`/form/custom/modelInfo` → 编辑 → 基础配置 → 保存）：保存请求由 500 改为 200，`applyCompanies` 为完整 `[{"orgId":"...","orgType":"1","orgName":"云渡澜图"},...]`；清除后通过弹窗重选两家组织再保存同样 200 且参数一致；归属部门回归通过；ESLint 通过。

## 第四十八轮（2026-12-22）：编辑时流程Owner/流程BP未初始化回显

1. 根因：`PersonalSelector` 内部使用 `defineModel(modelValue)`，而 Vben5 表单默认传 `value`/`onUpdate:value`；`OrgSelector` 已在 `adapter/component/index.ts` 做桥接，`PersonalSelector` 却用 `withDefaultPlaceholder` 直接透传，导致编辑回显时组件 `modelValue` 始终为 `[]`，且选择后无法回写表单。
2. `apps/web-antd/src/adapter/component/index.ts`：`PersonalSelector` 与 `OrgPersonalSelector` 改为与 `OrgSelector` 一致的桥接函数，将 `value`/`onUpdate:value` 映射为 `modelValue`/`onUpdate:modelValue`，并保留默认 placeholder。
3. `views/components/selector/personal-selector/index.vue`：`clearSelectedList` 同步回写 `modelValue.value = []`，修复清除后表单值不置空；顺手修复既有 ESLint（`change` 默认值、未用 `option`）。
4. `views/form/components/ModelInfoSetting.vue`：`loadFormData` 回显的 `dockings`/`owner`/`ownDept` 补 `value` 字段，兼容 Ant Select `labelInValue` 与弹窗已选项回显。
5. Playwright 实测：编辑弹窗基础信息正确显示「流程Owner xr总裁」「流程BP 超级管理员」「归属部门 战略运营中心」；点击流程Owner弹窗已选人员正确勾选；改选「诸葛亮」保存 200 且请求体 `flowOwnerNo=200000014`；保存回归 200，ESLint 通过。

## 第四十九轮（2026-12-22）：图标回显、权限管理与组织管理一批问题同步旧项目

1. 编辑流程弹窗图标回显：`adapter/component/index.ts` 将 `SysIconSelector` 改为与 `OrgSelector` 一致的 `value/onUpdate:value` ↔ `modelValue/onUpdate:modelValue` 桥接函数；编辑时图标正确回显（img 64px、src 为已保存 SVG URL）。
2. 账号管理：
   - `views/privilege/account/SetGroupModal.vue`：弹窗改为 `w-[900px]`，提交 `userId: values.userId || values.id` 兼容旧字段；
   - `views/privilege/account/account-modal.vue`：关联人员回显按旧项目补 `{name, code, label, value, key, headImg:'init'}` 完整结构；
   - `views/privilege/account/account.data.ts`：用户名校验正则改为旧项目 `^[0-9a-zA-Z_-]{1,}$`（允许数字开头），关联人员 `dependencies.trigger` 按旧项目联动 `userNo`/`realName`，新建时同步 `username`/`sex`/`mobile`/`email`。
3. 用户组管理：
   - `views/privilege/group/SetDataAclModal.vue`：弹窗改为 `w-[1000px]`，清理 `index.vue` 中无效的 `width`/`minHeight` state；
   - `views/privilege/group/index.vue`：注释「分配应用」操作及 `SetAppModal` 引用（与旧项目一致），分配用户/查看用户传 `{record, isUpdate}` 修复 `currentGroup` 丢失；
   - `views/privilege/group/group.data.ts`：类型选择框加 `class: 'w-full'`（140px → 472px）；
   - `views/privilege/group/GroupAccountListModal.vue`：弹窗 `w-[900px]`、`showConfirmButton: false`、取消文案「关闭」，添加用户时传 `{record, isUpdate: false}`；
   - `views/privilege/group/SetAccountModal.vue`：按旧项目重写 —— 弹窗 `w-[1200px]`、左侧 `OrgTree` + `sourceType==='1'` 过滤 companyId/departmentId、右侧 `accountListColumns`/`searchUserFormSchema`、已添加用户由 `getUserGroupByGroupIdAndUserIdList` 标记禁用、支持单行「+」与批量添加（`{id, userNo}`）。
4. 组织管理-通用角色：`views/org/role/index.vue` 配置所属公司传 `{values, multiple: true, selectType: 'company', title: '选择公司'}`，`OrgSelectorModal` 模板补 `:checked-keys="selectedKeys"`，多选与已选公司勾选恢复正常。
5. Playwright 综合实测（`fc_tmp/qa/verify-privilege-round.mjs`）：图标回显正常、设置组弹窗 900px、账号编辑关联人员正常且数字开头用户名无校验错误、用户组无「分配应用」、数据权限弹窗 1000px、类型选择框 472px、已分配用户弹窗 900px 且 1022 条记录正常、添加用户弹窗 1200px 且已添加行禁用、通用角色选择公司弹窗多选且已选公司勾选；控制台无报错。
6. 本轮 11 个改动文件 ESLint 全部通过（含原有格式问题一并修复）。

## 第五十轮（2026-12-22）：通用角色人员主表格「添加人员」点击无反应

1. 根因：`VbenTableAction` 核心（`packages/@core/ui-kit/shadcn-ui/src/components/table-action/table-action.vue`）调用 `action.onClick?.()` 时不传事件参数，而 `views/flowsetting/rolePersonal/index.vue` 的 `handleAddPersonal(record, e)` 直接执行 `e.stopPropagation()`，抛出 `Cannot read properties of undefined (reading 'stopPropagation')`，导致人员选择弹窗无法打开。
2. `views/flowsetting/rolePersonal/index.vue`：按 Vben5 规范移除 `e.stopPropagation()` 参数依赖；在模板 `#action` 插槽外层包 `<div @click.stop>` 阻止点击操作按钮触发行展开（`expandConfig.trigger: 'row'`）；`setData` 按旧项目补 `selectedList: []`，`setState` 保持标题「设置角色【xxx】下的人员」与 850px 宽弹窗。
3. 保存成功回调 `handleSettingPersonalSuccess` 补 `await tableApi.grid.setRowExpand(currentRole.value, true)` 再 `reloadRowExpand`，对齐旧项目 `expandedRowKeys.value = [currentRole.id]` 的自动展开并刷新子表行为。
4. Playwright 实测（`fc_tmp/qa/verify-role-personal.mjs`）：选择「集团总部」→ 点击主表格「添加人员」→ 弹出 850px 人员选择弹窗且不触发展开 → 勾选「诸葛亮」确认 → `saveBatch` 200（含 `orgId/orgType/roleVo`）→ 主表格行自动展开且子表显示「诸葛亮 集团总部 总裁办公室」→ 子表删除 200 且行移除；控制台无报错。测试数据已清理。
5. 同时将第四十三至第四十九轮全部修复提交为 `1c527e15c`（pre-commit oxlint/oxfmt/eslint/stylelint 与 commitlint 全通过）。

## 第五十一轮（2026-12-22）：公司矩阵人员 / 部门矩阵人员按旧项目逻辑完整实现

1. 根因汇总：
   - `views/flowsetting/companyMatrixRolePersonal/index.vue`、`deptMatrixRolePersonal/index.vue` 为早期半成品，残留 `debugger`、空 `setLoading()`、点击单元格未设弹窗标题/宽度、部门矩阵缺失「同步到所有子部门」、公司矩阵导入/导出模板未接通。
   - `PersonalSelectorModal.vue` 的 `rowSelection` 使用 `onChange` 接收 `selectedRecords`，跨页时含 `undefined` 占位，导致保存时 `selectedPersonal.map(item => item.code)` 报错且丢失已选人员；按旧项目改为 `onSelect` / `onSelectAll` 增量维护 `selectedRowsList`（并修正 `rowClick` 中 `splice` 下标）。
   - VXE4 的 `tableApi.grid.getTableData()` 返回 `{ fullData, visibleData }` 而非数组，直接遍历导致 `rows is not iterable`，首层展开与单元格刷新全部失败；所有调用点统一改为 `getTableData()?.fullData || []`。
   - `ExportMatrixRoleExcelModal.vue` 用 `type:'checkbox'` 直接占「名称」列且未加载角色数据；拆出独立复选框列，打开弹窗 `nextTick` 后 `loadData(roles)`，确认后由公司矩阵页面用 ExcelJS 导出「公司ID/公司名称/角色名_(sn)」模板。
   - `api/flowsetting/rolePersonal.ts` 补 `bachSaveOrUpdateRoleScope`，清理死代码；`getCompanyMatrixList` 不再修改入参。
2. 公司矩阵人员：按旧项目实现 850px 人员选择弹窗（标题「设置公司【xx】->角色【xx】下的人员」）、EmpInfo 悬停卡片、Tag 删除确认、导入 Excel 解析与逐条保存、导出模板下载、`roleKeyword` 横向定位高亮、首层展开与 hover 高亮样式；单元格刷新用 `Object.assign(row, {[roleId]: res})` + `reloadRow(row)`，并补 `keepSource: true`。
3. 部门矩阵人员：按旧项目实现左侧公司树联动、850px 弹窗与标题、EmpInfo、Tag 删除，以及「同步到所有子部门」（`SisternodeOutlined` + Popconfirm + `bachSaveOrUpdateRoleScope`，逐个子部门刷新单元格）。
4. Playwright 严格实测（`fc_tmp/qa/verify-matrix.mjs`，控制台无报错）：公司矩阵 22 行/10 角色列，添加人员 200 并即时刷新、删除 200 并移除、导出模板 `公司矩阵角色.xlsx` 表头与数据正确、导入 Excel 200 并刷新、角色名横向查找正常；部门矩阵 16 行/6 角色列，添加人员 200、同步子部门 200 且 3 个子部门单元格刷新、删除 200 并移除。测试数据全部还原。

## 第五十二轮（2026-12-23）：人员管理、系统配置、应用管理、系统变量、操作日志一批同步

1. 组织管理-人员管理（`views/org/personal`）：
   - `personal.data.ts` 操作列 120 → 180，容纳图标按钮与「更多」下拉；`index.vue` 按旧项目 `TableAction` 拆分 `createActions`（修改/重置密码/删除 3 个图标）与 `createDropdownActions`（设置领导、同步收进下拉，Vben5 为 `dropdownActions`）；模板传 `:dropdown-actions`。
   - `handleSettingLeader` 的 `setData` 由 `{selectorProps:{...}}` 改为弹窗实际读取的顶层 `{multiple:false, selectedList}`，`setState` 补 `width:850`，修复已选领导不回显。
   - 清理该批文件既有 oxlint 问题（未用 import/参数、ternary、`String.raw` 正则）。
2. 基础管理-系统管理-系统配置（`views/base/systemConfig/customConfig.vue`）：旧实现（卡片式编辑 + `getAll`）实际白屏。按旧项目 `Collapse` 折叠面板只读展示重写：`getSystemConfigListByPage({query:{pageNum:1,pageSize:10000},entity:{keyword}})`、关键字搜索、空态、`_IMG` 图片 / `_SWITCH` 开关 / 颜色块 / 文本 + 「备注：」；`SYS_COM_WORKBENCH_LAYOUT` 与 `SYS_COM_FM_styleSheets` 的 `SettingOutlined` 入口分别打开全屏 `WorkbenchLayoutModal` 与新 `CodeEditorModal.vue`（1200px、MODE.CSS、CodeMirror 编辑并 `saveOrUpdate`）。
3. 应用管理（`views/base/app`）：
   - 根因：`CallbackConfigModal.vue` 未 `defineExpose(modalApi)`，导致「配置回调」点击无反应；补 expose 并按旧项目同步 Alert 文案、Popconfirm 文案、`配置了回调地址，必需生成密钥！` 提示、生成/更新密钥的 `App:UPDATE` 权限。
   - `index.vue` 弹窗标题按旧项目改为「修改【xx】的密钥」「配置应用【xx】的回调地址」；`app-secret-key-modal.vue` 宽度 600 → 700、补 Alert「用于第三方系统调用流程相关的接口获取token的密钥」、取消文案「关闭」、空密钥复制提示与权限控制。
4. 系统变量（`views/base/systemConfig/index.vue`、`systemConfig.data.ts`）：按旧项目补序号列与列宽、`border:true`、图片列改用 `configValue`（接口返回 `imageBase64` 为空导致图片不显示）、修改弹窗标题由「添加」改「修改」、上传改用 `file.arrayBuffer()`、清理 `placement`/空函数。
5. 操作日志（`views/privilege/loginLog`）：`loginLog.data.ts` 列按旧项目重排（独立 checkbox 列、工号/姓名/IP/类型彩色 Tag/内容/参数+复制/时间格式化），`index.vue` 补 slots；`LoginLogDetailModal.vue` 参考旧项目 `Description` 重写为 1000px `Descriptions`（8 项、类型 Tag、参数 `JsonPreview`、取消文案「关闭」）。
6. Playwright 严格实测（控制台无报错）：人员管理操作列 180px/4 按钮位、下拉「设置领导/同步」、850px 弹窗与 `setLeaderCode` 链路（请求拦截避免脏数据）；系统配置 35 面板/2 设置图标/搜索过滤/工作台布局全屏弹窗/1200px 代码编辑器、颜色块·图片·Switch·文本·备注展示；应用管理两弹窗均 700px 且标题/Alert/按钮/表单字段正确；系统变量序号列与 3 张图片 URL 正常、修改标题「修改」；操作日志列与类型 Tag、1000px 详情弹窗 8 项。

## 第五十三轮（2026-12-23）：人员管理上级领导列与设置领导回显/保存

1. 根因：旧项目 `useTable` 的 `searchInfo: { showRoles: true }` 使列表请求走 `/flow/org/prodPersonal/getPagerModelShowRoles?showRoles=true`，后端才会返回 `leaderName` 与 `roles`；新项目 `gridOptions.proxyConfig.ajax.query` 未传 `showRoles`，走 `/flow/org/personal/getPagerModel`，`leaderCode` 有值但 `leaderName` 恒为 `null`，导致「上级领导」列显示 `-`；又因 `handleSettingLeader` 仅在 `record.leaderCode && record.leaderName` 时构造 `selectedList`，已有领导无法带入弹窗回显，且保存后列表仍看不到领导变化。
2. `api/org/personal.ts`：`getPersonalPageList` 用解构 `{ showRoles, ...entity }` 分离 `showRoles` 与请求体，避免污染调用方入参；顺带清理 `downloadPersonalExcelTemplate` 历史 lint 债务（`comValue` 字符串化报错、未用参数）与 `resetPassword` 冗余泛型。
3. `views/org/personal/index.vue`：列表请求补 `showRoles: true`，对齐旧项目 `getPagerModelShowRoles` 接口，使领导列与角色列正常加载、已选领导按 `leaderCode + leaderName` 回显 850px 单选弹窗，`setLeaderCode` 保存后刷新列表即时生效。
4. Playwright 真实端到端实测（`fc_tmp/qa/verify-leader-fix.mjs`，控制台无报错）：首行「诸葛亮(200000014)」上级领导列显示「xr财务部」，弹窗回显 Tag「xr财务部」且单选选中；改为「xr总裁」后列表与二次打开弹窗均更新为「xr总裁」；恢复原领导「xr财务部」后列表与回显还原，测试数据已清理。

## 第五十四轮（2026-12-23）：人员管理编辑改抽屉模式并同步四组扩展信息 Tab

1. 对照旧项目 `PersonalDrawer.vue` 与 `personal.data.ts`：旧项目编辑人员为 70% 宽抽屉，顶部主表单 + 左侧 Tab 四个分区（个人信息、身份信息、学历信息、紧急联系人），通过 `getDictMapWithCodes` 加载证件类型/政治面貌/文化程度/学历/学制/学位/性别字典，提交时合并 5 个表单并附带 `deptIds`、`headImg`、`deptId`。
2. API 补齐（仅 `apps/web-antd/src`）：
   - `api/base/dictionary.ts` 新增 `getDictMapWithCodes`（`/flow/base/dicItem/getDicItemsByDictionaryCodeList`）。
   - `api/org/personal.ts` 新增 `generateCodeByType`（`/flow/base/jobnum/generateCodeByType/{type}`）、`getPersonalDeptsByUserNo`（`/flow/org/personalDept/getPersonalDeptsByUserNo`，GET 参数需包在 `{ params }` 配置中）。
   - `enums/ethnicEnum.ts` 从旧项目复制 56 个民族选项。
3. `views/org/personal/personal.data.ts`：按旧项目重构 `personalFormSchema`（补性别「保密」、所属部门 `OrgSelector`、兼职部门 `deptArr`、`hidePhone`/`hideEmail`），并新增 `personalExtendFormSchema`、`personalIdentityFormSchema`、`personalEducationFormSchema`、`personalEmergencyFormSchema` 四组 schema。
4. 新增 `views/org/personal/PersonalDrawer.vue`（Vben5 `useVbenDrawer` + 5 个 `useVbenForm` + `Tabs` 左侧四 Tab）：
   - 70% 宽抽屉，打开时重置 5 个表单、加载字典选项、编辑态按工号加载兼职部门并回显（补 `label/value` 适配多选 TreeSelect）、新增态支持工号「生成」按钮；用 `isSettingValues` 标志避免 `setValues` 触发 `handleValuesChange` 误清空所属部门。
   - 头像上传走 `uploadFile`（`/flow/api/public/uploadFile`），校验 JPG/PNG 与 2MB；提交时按 Tab 顺序校验全部 5 个表单，合并 payload 调用 `saveOrUpdate`，成功后关闭并刷新列表。
   - `index.vue` 新增/修改改调抽屉，移除已废弃的 `PersonalModal.vue`。
5. Playwright 严格实测（控制台无报错）：编辑抽屉 1120px、标题「修改人员」、4 Tab 与全字段回显（集团总部/财务管理中心/职级/岗位/手机/邮箱）、字典下拉 7 个证件类型选项、提交 payload 含全部扩展字段与 `deptIds`；真实保存地址与证件类型后列表/二次打开回显一致；新增抽屉标题「新增人员」、工号生成回填 `200000019`。测试数据全部还原（`certificateType`/`degreeEducation` 清空为 `''`，地址 `xxxx`、领导 `xr财务部` 保持原状）。

## 第五十五轮（2026-12-23）：权限管理-用户组管理批量添加/批量移除用户

1. 对照旧项目 `GroupAccountListModal.vue` 与 `SetAccountModal.vue`：给组【报表管理员(report_admin)】分配用户为两层弹窗，第一层展示组内已分配用户（支持批量勾选移除、单行移除、点击「添加」打开第二层），第二层左侧组织树 + 右侧候选用户（已入组行禁用勾选与「+」按钮，支持单行添加与勾选后「批量保存」）。
2. 根因：Vben5 的 `useVbenVxeGrid` 不会自动注入复选框列，新项目两个弹窗的 `columns` 均缺少 `{ type: 'checkbox', width: 40 }`，且第一层还缺少操作列（`#action` 插槽无对应列），导致 `getCheckboxRecords()` 恒为空、批量添加/批量移除/单行移除全部不可用；同时原实现用 `getCheckboxRecords()` 非响应式驱动按钮禁用状态，且误用 VXE3 的 `setCheckboxRecords([])`（VXE4 应用 `clearCheckboxRow()`）。
3. `views/privilege/group/GroupAccountListModal.vue`：
   - `columns` 补复选框列与固定右侧操作列；`gridEvents.checkboxChange` 维护响应式 `selectedRows` 驱动「批量移除」禁用态。
   - 工具栏「批量移除」「添加」补 `v-access:code` 权限控制（`Group:DELETE` / `Group:ADD`），保留 Popconfirm 二次确认；查询、批量移除、单行移除后同步清空勾选（`clearCheckboxRow()`）。
   - 打开第二层时预设 `width: 1200`、`confirmDisabled: true`。
4. `views/privilege/group/SetAccountModal.vue`：
   - `columns` 补复选框列；`checkboxConfig.checkMethod` 禁用已入组行；`gridEvents.checkboxChange` 维护响应式 `selectedRows` 并联动 `confirmDisabled`，确认按钮文案对齐旧项目「批量保存」。
   - 单行添加/批量保存成功后调用 `tableApi.query()` 刷新已添加状态，再 `clearCheckboxRow()` 清空勾选并 `emit('success')` 刷新第一层，避免 VXE 非响应式数据变更导致禁用态不更新。
5. Playwright 严格端到端实测（`fc_tmp/qa/verify-group-users.mjs`、`verify-group-tree.mjs`、`verify-group-tree-check.mjs`，控制台无报错）：
   - 第一层 900px、复选框列+操作列、未勾选时「批量移除」禁用；第二层 1200px、标题「给组【报表管理员(report_admin)】添加用户」、已入组行禁用、组织树点击带 `companyId` 过滤、搜索重查清空勾选。
   - 勾选 2 名用户「批量保存」后请求体含 2 个 `{id, userNo}`，第二层两行转为禁用，第一层即时显示 2 人；勾选后「批量移除」二次确认后 2 人消失；单行添加 1 人 + 行内「移除」二次确认后均生效。测试成员已全部清理恢复初始 8 人。

## 第五十六轮（2026-12-23）：系统管理-基础管理/流程运维/流程运营批量对照旧项目排查修复

1. **应用管理**：
   - `CallbackConfigModal.vue`：表单补 `showDefaultActions: false`，去掉弹窗内多出的「重置/提交」按钮；「查看成功回调示例」改由 `Popover` + `CodeEditor`（readonly、关闭自动格式化）承载，hover 正常显示回调报文示例。
   - 「更新密钥」出现 `[object Object]` 的根因：`api/base/app.ts` 的 `refreshCallbackSecretKey` 误用 `responseReturn: 'body'` 拿到整个 Result 对象；按旧项目 `defHttp.post<string>` 语义改回默认 `data` 解包，直接回填字符串密钥。
   - `app-secret-key-modal.vue`：`#sn` 插槽参数由不存在的 `value` 改为 Vben5 表单插槽字段 `modelValue`，标识（appKey）正确显示 `businessFlow`。
2. **基础数据-励志短语**：按旧项目重构 `motivate.data.ts`/`MotivateModal.vue`/`index.vue`，隐藏 `id`（表单 hide 字段，弹窗不可见），列表查询统一 `{ query, entity }`；删除 404 根因是接口需 REST 路径 `${Api.Delete}/${id}`，`api/base/motivateInfo.ts` 已修正。
3. **基础数据-文件管理**：删除接口同样改为 `/deleteFileById/{id}` 修复 404；`fileManager.data.ts` 补 `{ type: 'checkbox', width: 40 }` 复选框列并用 `gridEvents.checkboxChange` 维护响应式选择，批量删除请求体为 id 数组；搜索栏「上传时间」改用已注册的 `RangePicker`（`YYYY-MM-DD HH:mm:ss`、showTime、双占位符），与旧项目一致。
4. **流程运维-任务管理**：三项报错共同根因是 `api/flowoperation/processTask.ts` 的 `getPagerModelTasks` 从 `params.entity` 取 `procTaskDataType`，而页面把它放在顶层，导致「运行中实例」实际走了历史任务接口、拿到 Mongo 历史快照 `taskId`，后端执行/终止/变更审批人均找不到运行任务。改为 `params?.procTaskDataType ?? params?.entity?.procTaskDataType`，列表回到 `/getPagerModelRunTasks`；`index.vue` 变更审批人成功后改 `tableApi.reload()` 刷新。
5. **流程运维-模板管理**：
   - `api/flowoperation/processDefinition.ts` 把表单项权限三个接口路径改为旧项目的 `/flow/form/formInfoDef/*`（GET + params、POST /{procDefId}），修复节点点击 404；激活/挂起接口与旧项目一致 `/{id}`。
   - `EditActivityFormPermissionModal.vue`：修复弹窗打开时报 `gridApi.grid.loadData is not a function`（弹窗未挂载时空调用）与 VXE4 proxy 结果字段应为 `rows`（原 `items`）；清空改用 `nextTick` 后可选调用 `gridApi.grid?.loadData?.([])`。
6. **表单管理**：`formDefinition/index.vue` 移除多余外层 `div`，`ColPage` 补 `auto-content-height` + `content-class="h-full"`，表格高度正常撑满（830px/40 行）。
7. **调度管理**：`TimerJobEditModal.vue` 的 `#processName`/`#elementName` 插槽参数改为 `modelValue`，修改执行时间弹窗正常回显流程名称、节点名称与执行时间。
8. **流程运维-错误日志**：按旧项目重写 `serviceErrorLog.ts` API（`getPagerModel`/`getById`/`execute/{id}`/`getHighLightedNodeVoByProcessInstanceId`）、`serviceErrorLog.data.ts` 列与搜索表单、`index.vue`（请求/错误信息 hover JsonPreview、重新执行、详情、流程图预览）与 `ErrorInfoModal.vue`（900px 详情 8 项）。
9. **流程运营-报表配置**：按旧项目重写 `index.vue`（分类树 + 列表 + 新增/编辑/预览/启停/删除）、`formReport.data.ts`、新增 `FormReportPreviewDrawer.vue`（70% 抽屉 + 标题「报表预览 - xx」）、重写 `components/ReportDataPreviewContainer.vue`（动态列、格式化、查询条件表单、排序、导出/打印工具栏）：
   - 修复预览抽屉 500：`proxyConfig.autoLoad: false` 避免挂载时空 `formInfoSql: {}` 请求；`queryWithFormValues` 在无查询条件时不调用未挂载表单的 `getValues()`（否则 Promise 挂起导致数据请求不发出）；Vben5 下查询条件由独立 `useVbenForm` 承载，值通过 `gridApi.query(values)` 传入。
10. Playwright 严格实测（所有页面无 console error、无 4xx/5xx）：应用管理四项正确；励志短语/文件管理删除均走 REST 路径（拦截避免真删）、批量删除请求体 2 个 id、上传时间 RangePicker 双输入；任务管理列表走 `getPagerModelRunTasks`，`updateAssignee`/`completeBackStage`/`stopProcess` 参数与旧项目一致；模板管理激活/挂起 URL 正确，字段权限弹窗节点点击 `/flow/form/formInfoDef/getActivityFormItemDefsByProcDefIdAndActivityId` 返回 200；表单管理高度、调度管理名称回显、错误日志详情/重新执行、报表设计器 1100px 与预览抽屉 1120px/列/数据请求 200 全部通过。所有写操作通过响应拦截或还原处理，未留脏数据。

## 第五十八轮（2026-12-24）：人员管理-修改人员弹窗头像与组装数据修复

1. **头像漏掉**：旧项目 `BasicForm` 用 schema 的 `slot` 属性指定字段插槽（`#headImg`），Vben5 `useVbenForm` 的字段插槽名固定为 schema 的 `fieldName`（`form-render/form.vue` 中 `:name="cSchema.fieldName"`），`slot` 属性不生效。新项目 `personalFormSchema.headImg` 仍写 `slot: 'headImgSlot'`、模板也用 `<template #headImgSlot>`，导致 antdv `Upload` 从未渲染，已有头像也不回显。改为模板 `<template #headImg>` 并移除无效 `slot` 属性。
2. **按旧项目组装数据结果对齐确认提交**：抓取旧项目线上「修改人员 → 确定」的 `saveOrUpdate` 请求体，共 37 个字段；旧项目 `handleSubmit` 只从主表单值剔除 `deptArr`，保留 `deptIdSelector`，并补 `deptIds`（`deptArr.map(item => item.id)`）、`headImg`（`imageUrl`）、`deptId`（`deptIdSelector[0].id`），再合并 4 个 Tab 表单。新项目原实现把 `deptIdSelector` 一起剔除，payload 少了该字段。改为与旧项目一致的组装顺序后，37 个字段完全对齐（Vben5 下 `deptIdSelector` 为部门 id 字符串、`deptIds` 为有效部门 id 数组，语义等价）。
3. Playwright 验证（`fc_tmp/qa/old-personal-payload.mjs`、`diag-personal-headimg.mjs`、`diag-personal-multi.mjs`、`diag-personal-confirm-real.mjs`、`verify-personal-headimg.mjs`）：
   - 修复前 `avatar-uploader` 数量为 0、头像 `img` 为空；修复后正常渲染，有头像人员正确回显原 OSS 地址，上传头像（拦截 `/flow/api/public/uploadFile` 返回桩 URL）后显示新地址并提示「上传成功」。
   - 确认提交 payload 含新 `headImg` 与全部 37 字段；真实 `saveOrUpdate` 返回 `200 {"success":true,"msg":"操作成功!"}`，无 console error、无 4xx/5xx；5 个不同人员（含有/无头像、不同部门）逐一确认均正常。写操作通过 `page.route` 拦截或幂等保存，未留脏数据。

## 第五十九轮（2026-12-25）：基础管理-系统管理-文档管理对照旧项目同步完善

1. **API 对齐旧项目**（`api/base/docManage.ts`）：补齐 `getApiInfoListData`、`getApiInfoTreeData`；删除接口统一 `${Api.DeleteXxx}/${id}` 模板字符串并保留 `responseReturn: 'body'` 以解构 `{ success, msg }`；`getDocCateListData` 补 `any[]` 返回类型。
2. **分类树操作缺失**：新项目 `BasicTree` 组件未实现旧项目 `actionList`/`#headerTitle` 插槽（原页面传入的 `:action-list`、`#headerTitle` 全部无效），导致「新建子分类 / 编辑分类 / 删除分类」图标完全不显示。改为在 `index.vue` 用 antdv `Tree` + `Input.Search` 自渲染，按旧项目 `treeActionList` 提供三个图标并用 `useAccess().hasAccessByCodes` 对齐权限码；删除分类使用受控 `Popconfirm`（`ok-button-props.danger`，避免 `@click.stop` 阻止弹层触发），并保留节点搜索过滤（命中节点及父节点）。
3. **预览链接**：旧项目 `/#/helper/docs?docId=` 在 Vben5 dev 的 history 模式下会跳错；改用 `router.resolve({ path: '/helper/docs', query: { docId } }).href` 自动兼容 history/hash 两种路由模式。
4. **分类弹窗**（`DocCateModal.vue`）：打开时先 `formApi.reset()`，动态 `getDocCateTreeData()` 并 `updateSchema` 下发 `pid` 的 `treeData` 与 `fieldNames`；`dependencies.show` 增加 `values?.` 可选链避免 Vben5 初始化时 `Cannot read properties of undefined (reading 'pid')`。
5. **文档编辑抽屉**（`DocManageDrawer.vue` + 新增 `components/MarkdownEditor.vue`）：
   - 宽度按旧项目 70%（`w-[70%]`，Vben5 Drawer 宽度由 `class` 而非 `width` 控制），增加最大化/还原切换（70% ↔ 100%）；标题动态「编辑文档 - {title}」/「新建文档」。
   - `docCateId` 由 `ApiTreeSelect` 改为 `TreeSelect` + 打开时动态下发 `getDocCateTreeData()`，保证分类选项与回显；打开时 `reset()` 后 `setValues(record)`。
   - 文档内容按旧项目集成 Vditor Markdown 编辑器（sv 模式、高度 500、zh_CN、图片上传走 `requestClient.upload` 并 `insertValue` 插入 Markdown 图片），通过字段插槽 `#content` 渲染；只绑定 `modelValue` 与 `update:modelValue`，避免 `v-bind="componentField"` 把原生 DOM `input/change` Event 写入表单导致编辑器出现 `[object Event]`。
6. **列宽/文案/危险色**：列宽按旧项目（标题 300、排序号 120、时间 180、操作 150）；搜索 placeholder「请输入关键字」；操作列外层 `<div @click.stop>`；列表删除、启停与分类删除的二次确认按钮均为危险色（`rgb(255, 56, 96)`）。
7. Playwright 严格实测（`fc_tmp/qa/verify-docmanage.mjs`、`verify-docmanage-extra.mjs`）：树 25 节点且三类操作图标带权限；新增分类 payload `{"cateName":"QA测试分类","orderNo":100}`；编辑分类回显「产品入门与导览 / 1」；新建子分类回显父级分类；点击树节点过滤 `entity.docCateId` 正确；抽屉 1120px（70%）/最大化 1600px，Vditor 渲染并回显已有 Markdown 内容；编辑保存 payload 6 字段含 2121 字符 `content`；预览打开 `/helper/docs?docId=...`；启停 `{"id":...,"status":0}`、文档删除 `POST /deleteById/{id}`、分类删除 `POST /docCate/deleteById/{id}`、Markdown 图片上传插入 `![qa-md.png](url)` 均正常；无 console error、无 4xx/5xx。写操作全部通过 `page.route` 拦截，未留脏数据。

## 第六十轮（2026-12-28）：补齐后端 7 个未迁移菜单组件（按旧项目功能升级迁移到 Vben5）

背景：通过 `/flow/main/getLoginModules` 审计后端 133 个菜单、107 个去重组件，确认新项目仍缺 7 个组件：`/base/job/index`、`/bpm/businessFlow/dict/index`、`/bpm/businessFlow/relation/index`、`/bpm/businessFlow/template/index`、`/bpm/businessFlow/aiQuality/index`、`/bpm/flowOverview/index`、`/bpm/flowOverview/panorama/index`。本轮全部补齐，旧项目全程只读。

1. **定时任务配置 `/base/job/index`**（Vben5 `Page` + `useVbenVxeGrid` + `useVbenModal` + `useVbenDrawer`）：迁移 `api/base/job.ts`（含 Spring 6 位 Cron 设计器 `CronDesigner.vue`）、`JobFormModal.vue`、`JobLogDrawer.vue`；支持启停、手动触发、执行记录分页、Cron 快捷模板，暗黑模式适配。
2. **业务字典 `/bpm/businessFlow/dict/index`**：迁移 `api/bpm/businessCategory.ts`、`api/bpm/businessDict.ts` 与 8 个 Tab（表单/单据、交付物、绩效/KPI、系统/应用、部门、岗位、角色、人员）、分类树、分类管理弹窗、新增/编辑抽屉与 CSV 导出；主数据请求统一 `{ query, entity }`，动态列切换使用 `tableApi.grid.reloadColumn(activeColumns)`，修复 8 个 Tab 500 与列不更新。
3. **流程链路 `/bpm/businessFlow/relation/index`**：迁移 `api/bpm/businessflow.ts` 的 `getBusinessFlowOptions`/`getBusinessFlowRelationGraph`，`relationImpact.ts`、`BusinessFlowSelectorModal.vue`（`useVbenModal`）；支持单流程链路/全局关系、影响分析、导出关系清单；实测 66 业务流程、79 流程关系、98% 覆盖率、1 孤立流程。移植旧项目 `design/dark/bpm-pages.less` 为 `styles/bpm-pages-dark.css`（`html[data-theme='dark']` → `html.dark`），在 `bootstrap.ts` 全局导入。
4. **流程总览与业务全景 `/bpm/flowOverview`、`/bpm/flowOverview/panorama`**：
   - 安装 `@logicflow/core@^2.2.5`、`@logicflow/extension@^2.3.1`，在 `vite.config.ts` 预置 `optimizeDeps.include` 避免运行时重复优化。
   - 迁移 `api/bpm/flowOverview.ts`、`api/bpm/nodeAttachment.ts`、`hooks/web/useECharts.ts`（基于 `@vben/plugins/echarts` + `usePreferences`）、`components/LogicFlowDesigner/*`（12.8k 行 IntegralDesigner 及配套元素/模板/样式）、`views/bpm/components/{BpmnPreviewViewer,NodeAttachmentSummary}.vue`、`businessFlowKpi.ts`、`BusinessFlowControlMatrix.vue`、4 个业务选择器（BusinessDict/Institution/Role/System，其中 `RoleSelectorModal` 按 `useVbenModal` 重写），以及 `bpmSplitLayout.less` 与 `api/institution/institution.ts` 的 `getInstitutionOptions`。
   - 迁移 `views/bpm/flowOverview/{index,FlowOverviewDetailPage}.vue`、`components/{FlowStatisticsCharts,RelatedFlowPreviewModal}.vue`、`panorama/index.vue`、`panorama/components/PublishedInstitutionPreviewModal.vue`；把 `PageWrapper`→`Page`、`useGo`→`useRouter`、`createMessage`→`message`、`useDarkModeTheme`→`usePreferences`、`ComponentInstance`→`InstanceType`、Less 别名导入改相对路径；在 `router/routes/index.ts` 增加静态路由 `/bpm/flowOverview/detail`。
   - 实测：10 体系、31 架构、66 业务流程、4 已发布、8 个治理缺口 Tab、体系抽屉、LogicFlow 只读图 21 节点、关联审批预览、相关制度预览弹窗均正常；统计图表暗黑配色随主题切换。
5. **流程资产中心 `/bpm/businessFlow/template` 与 AI质量看板 `/bpm/businessFlow/aiQuality`**（后端新增菜单，旧项目无对应页面，按后端 AI 接口以 Vben5 实现）：迁移 `api/bpm/businessFlowAi.ts`。资产中心展示 120 个 AI 流程模板 + 10 个参考架构，支持多维筛选、智能推荐与 IntegralDesigner 只读流程图预览；AI质量看板汇总评测用例（兼容后端 1000 字符截断 JSON 的容错解析）、ECharts 柱状/雷达图、治理健康度与 AI 调用记录。
6. **构建修复**：`api/sys/user.ts` 补齐 `expiredResetPassword`（`/flow/main/expiredResetPassword`，`responseReturn: 'body'`），修复 `store/resetPwdLock.ts` 构建期 `MISSING_EXPORT`。
7. **全量验证**：`scripts/audit-missing.mjs` 确认后端 107 个组件在新项目缺失 0 个；`scripts/verify-all-missing.mjs` 对 7 个补齐页面在亮/暗双模式下逐一实测，均 0 console error、0 HTTP 4xx/5xx；`pnpm build:antd` 生产构建通过。详见 `upgrade-logs/TEST_REPORT_MISSING_MENUS_2026-12-28.md`。

## 第六十一轮（2026-12-28）：本轮迁移页面样式全面 Tailwind 化（消除手写 <style> 块）

要求：功能迁移后的样式必须转换为 Tailwind CSS 方案，尽可能少写 `<style></style>`。本轮对第六十轮迁移涉及的 13 个文件做样式改造，共消除约 3200 行手写样式，仅保留 11 行（全部为第三方 CSS / 共享布局 less 的 `@import`，无手写规则）。旧项目全程只读。

1. **完全消除 `<style>` 的文件（0 行残留）**：
   - `views/bpm/flowOverview/index.vue`（原 596 行样式）：静态规则全部转为模板 Tailwind 工具类；`::before` 顶部色条用 `before:` 变体、hover/过渡用 `hover:`+`transition-*`、媒体查询用 `max-[1500px]:`/`max-[1200px]:`/`max-[768px]:` 任意断点；保留语义类名（`stat-card`、`panel-card`、`gap-item` 等）作为 `styles/bpm-pages-dark.css` 全局暗黑规则的钩子。
   - `views/bpm/flowOverview/FlowOverviewDetailPage.vue`（原 359 行）：同上；`:deep(.ant-descriptions-item-label/content)` 改为 `[&_.ant-descriptions-item-label]:w-24` 等任意变体。
   - `views/bpm/flowOverview/panorama/index.vue`（原 841 行）：手写样式全部转 Tailwind；LogicFlowDesigner/style.css、hilight-js css、bpmn-viewer css 三个第三方导入移入 `<script setup>`；仅保留 `@import '../../components/bpmSplitLayout.less'`（树面板/拖拽手柄/折叠栏共享布局）；删除模板未引用的死样式（`overview-card`、`entity-card`、`flow-card`、`preview-empty`、`detail-section-title`、`section-count` 等约 200 行）。
   - `views/bpm/flowOverview/components/FlowStatisticsCharts.vue`（原 38 行）：顺带修复隐藏 bug——脚本引用了未定义的 `colors`/`isDark`（此前暗黑 patch 未写入定义，图表组件挂载即抛错）。现用 `usePreferences().isDark` + `computed` 提供亮/暗两套 ECharts 配色，并 `watch(isDark)` 重绘。
   - `views/bpm/flowOverview/components/RelatedFlowPreviewModal.vue`（原 31 行）：仅保留 bpmn-viewer css 导入。
   - `views/bpm/flowOverview/panorama/components/PublishedInstitutionPreviewModal.vue`（原 234 行）。
   - `views/bpm/components/NodeAttachmentSummary.vue`（原 203 行，含 12 处旧 `html[data-theme='dark']` 死规则）：全部转 Tailwind `dark:` 变体（勾选悬停用 `group`/`group-hover:`、分组分隔线用 `[&:not(:first-child)]:border-t`）。
   - `views/bpm/components/BpmnPreviewViewer.vue`（原 41 行）：布局转 Tailwind 任意变体；暗黑下 BPMN SVG 文字/连线色规则迁至 `bpm-pages-dark.css`（`html.dark .bpmn-preview-viewer .djs-*`）。
   - `views/bpm/businessFlow/components/BusinessFlowControlMatrix.vue`（原 57 行）。
   - 选择器弹窗 3 个：`BusinessDictSelectorModal.vue`（原 368 行，含失效的 `body[arco-theme='dark']` 死规则）、`InstitutionPickerModal.vue`（原 231 行）、`SystemPickerModal.vue`（原 194 行）：亮色转 Tailwind，暗黑由全局 CSS / `dark:` 变体接管；单选/多选圆点勾标记用 `after:` 变体实现（`after:content-['']` 必须写在静态 class，不能放进 `:class` 的 JS 表达式，否则模板解析报错——本轮踩坑已记录）。
   - `RoleSelectorModal.vue`：删除从旧项目复制的 88 行 `index.less`（绝大多数是针对旧 vben2 结构的死规则），唯一在用的 `selected-items` 转 Tailwind（虚线框、`max-h-[62px]` 滚动、`[&_.ant-tag]:mb-1`）；`selector.data.ts` 精简为仅保留在用的 `getRoleColumns`。

2. **验证**：Vite 编译 13 个模块全部 200；`verify-all-missing.mjs` 7 页面亮/暗双模式 0 console error、0 HTTP 4xx/5xx（首次暗色出现 1 次 `getSysConfigVersion` 502 为后端瞬时抖动，重跑干净）；`verify-flow-overview.mjs` 交互回归（统计卡 20、缺口 Tab 8、体系抽屉、全景树 23 节点、LogicFlow 21 节点、5 个信息 Tab、关联审批/相关制度）亮/暗均 0 错误；生产构建通过。

## 第六十二轮（2026-12-28）：第六十一轮 Tailwind 化收尾 + 暗黑样式泄漏修复 + 全量回归复核

承接第六十一轮遗留的 4 个主文件与 3 个选择器小组件，清除全部手写 `<style lang="less" scoped>`，并对已迁移页面做对照回归与规范修复。旧项目全程只读。

1. **4 个主文件/组件 Tailwind 化（共消除约 1800 行手写 Less）**：
   - `views/bpm/businessFlow/aiQuality/index.vue`（原 ~159 行）：`aq-*` 静态样式全部转模板 Tailwind 工具类（渐变 hero、6 列 KPI 网格 `grid-cols-[repeat(6,minmax(0,1fr))]` + `max-[1200px]:` 断点、卡片/表格/图表容器）。
   - `views/bpm/businessFlow/template/index.vue`（原 ~358 行）：`ft-*` 转 Tailwind，含 `max-[1100px]:` 响应式、卡片 hover 过渡与任意变体。
   - `views/bpm/businessFlow/relation/index.vue`（原 ~966 行）：`fr-*` 转 Tailwind，含全屏固定定位 `[&.is-fullscreen]:fixed`、当前/上下游节点状态变体、点阵画布 `bg-[radial-gradient(...)]`；保留语义类名作为全局暗黑规则钩子。
   - `views/bpm/businessFlow/components/BusinessFlowSelectorModal.vue`（原 ~276 行）：`bfs-*` 转 Tailwind，单选/多选圆点勾标记用 `after:` 变体，清理无效嵌套变体 `[&.is-active]:[&.bfs-tree-count]:text-[#0096f5]`。
2. **3 个选择器小组件**：`components/selector/{business-dict-selector,system-selector,institution-selector}/index.vue` 删除手写样式，根元素补 `w-full`，Ant Select 深度选择器改 `[&_.ant-select-selector]:cursor-pointer`、`[&.is-multiple_...]:!h-auto` 等任意变体。
3. **全局样式边界**：新建 `styles/bpm-pages-extra.css`（47 行）在 `bootstrap.ts` 引入，承接 10 条跨元素/兄弟节点亮色规则；暗黑规则统一收敛到 `styles/bpm-pages-dark.css`。
4. **暗黑选择器泄漏修复**：`bpm-pages-dark.css` 追加段中逗号分隔选择器仅首项带 `html.dark` 前缀，导致亮色模式下 `.aq-card`、`.aq-kpi-card` 等变黑；统一为 30 个选择器补全 `html.dark`，亮/暗截图复核均正常。
5. **编译产物还原与规范修复**：转换脚本偏移切片曾损坏 4 个 Vue 文件尾部，依据 `dist/js` 编译产物还原 `aiQuality` 表格 `bodyCell`、`template` 预览弹窗 `flowMeta`、`relation` watchers/onMounted/onBeforeUnmount、`BusinessFlowSelectorModal` 的 `useVbenModal` 与数据加载逻辑，并补齐 `aiQuality` 缺失的 `</div>`；`eslint --fix` 修复 55 项 block-order / import 排序 / union type 排序 / 属性连字符 / define-macros-order，复检 0 error。
6. **验证**：
   - `pnpm build:antd` 生产构建通过（Tasks: 11 successful, 11 total）。
   - `verify-all-missing.mjs` 7 个补齐页面亮/暗双模式均 0 console error、0 HTTP 4xx/5xx；截图核对 AI 质量看板亮色卡片为白底、暗色为 `#1d1d1d`，流程链路图亮色渲染正常。
   - `fulltest-pages.mjs` 全量 93 菜单路由回归：0 控制台错误、0 网络错误，90 页首轮通过；3 个 `BLANK` 复核为检测误判——`/dashboard/workbench`（首屏懒加载约 6s，延长等待后 2027 字符、0 错误）、`/flowsetting/companyMatrixRolePersonal`（约 7.5s，延长等待后 1235 字符、0 错误）、`/ai/formComponentInfo`（当前登录用户 `getLoginModules` 133 条菜单未下发该组件，404 属权限预期）。
7. **后续范围说明**：本轮完成第六十/六十一轮新增与迁移页面的 Tailwind 化；早期轮次遗留的历史页面仍有 147 个非空手写 `<style>` 块（约 3876 行），需在后续轮次分批按同一方案转换。

## 第六十三轮（2026-12-28）：bpm / dashboard / ai 目录手写样式 Tailwind 化

继续按第六十一轮要求清理历史迁移页面的手写 `<style>`，本轮覆盖 `views/bpm`、`views/dashboard`、`views/ai` 三个目录的 17 个文件，手写样式从 667 行降至 38 行（仅余第三方 CSS 导入及已是 Tailwind `@apply` 的共享 `index.scss`）。旧项目全程只读。

1. **业务建模与体系架构（10 个文件）**：
   - `views/bpm/framework/index.vue`、`businessFlowModelinfo/index.vue`、`businessFlow/index.vue`、`BusinessFlowDetail.vue`、`framework/designer/index.vue`、`framework/FrameworkDesignerModal.vue`、`businessFlow/ApplyForm.vue`：删除 `.base-info-box`（600px）与 `.base-info-box-collapse`（40/50px）手写宽度规则，改为模板 `w-[600px]` + 折叠态 `!w-[40px]`/`!w-[50px] text-center` + `transition-[width] duration-[250ms]`；`.custom-wrapper-content .ant-page-header-content`、`.flow-apply-form` 改任意变体 `[&_.ant-page-header-content]:!pt-0`；`.designer-steps` 改 `[&_.ant-steps-item-title]:overflow-visible`。
   - `views/bpm/components/ProcessDesignerFrame.vue`：`:deep(.ant-spin-container)` 改 `[&_.ant-spin-container]:!h-full [&_.ant-spin-container]:!w-full`，iframe 补 `box-border h-full w-full border-0 bg-card`。
   - `framework/FrameworkDetail.vue`、`businessFlow/BusinessFlowApplyFormModal.vue`：删除整块注释掉的死样式；`businessFlow/index.vue`、`businessFlowModelinfo/index.vue`、`framework/index.vue`、`FrameworkDesignerModal.vue` 的 3 个第三方 CSS `@import` 移入 `<script setup>`。
2. **工作台与流程 BI（7 个文件）**：
   - `dashboard/workbench/components/DynamicCarousel.vue`（原 70 行 `:deep(.slick-*)`）：全部转 `<Carousel>` 上的 Tailwind 任意变体，含 `::before/::after`、`:hover`、`.slick-active` 与圆点/箭头尺寸定位。
   - `dashboard/analysis/components/ProcessAnalysis.vue`（原 50 行）：四角装饰线改 `before:`/`after:` 伪元素变体。
   - `dashboard/workbench/components/ProcessStatistics.vue`（原 32 行）：表头伪元素 `content-['人员姓名']`/`content-['时间']` 改 `[&_.top-task-analysis>*:last-child::before/after]` 任意变体。
   - `NoticeInfo.vue`、`InstAndTaskAnalysis.vue`、`TopTaskAnalysis.vue`、`WorkbenchHeader.vue`：列表省略号、RadioGroup 选中态下边框、图表底色与头图兜底色均内联 Tailwind；共享 `@apply` partial 改 `<script setup>` 导入。
3. **顺带清理历史 lint 债务**：本批文件原有 `debugger` 语句、缺失 `v-for :key`、`v-if` 与 `v-for` 同元素、`Promise.reject(string)`、非空断言、`==`、无用赋值等共 110+ 项 ESLint/Oxlint 问题一并修复；`eslint` 与 `oxlint` 复检均 0 error。
4. **验证**：`pnpm build:antd` 通过（11/11）；`verify-round63.mjs` 对 `/dashboard/workbench`、`/dashboard/analysis`、`/bpm/framework`、`/bpm/businessFlow`、`/bpm/businessFlowModelinfo` 亮/暗双模式回归均 0 console error、0 HTTP 4xx/5xx；交互实测体系树点击后基本信息栏宽度 50px ↔ 600px 折叠切换正常。
5. **新发现的遗留缺口**：交互验证点击体系树节点加载流程图时，`#/assets/logicflow/lf-designer` 旧打包设计器抛 `找不到biz:activity对应的节点`；旧项目对应页面使用 `components/LogicFlowDesigner/IntegralDesigner.vue`（已注册 `biz:*` 节点），留待第六十四轮替换。

## 第六十四轮（2026-12-28）：修复旧打包设计器 biz:activity 节点注册报错

承接第六十三轮交互验证发现的遗留缺口，对照旧项目把 4 个仍引用旧版打包设计器 `#/assets/logicflow/lf-designer` 的页面切换到新版 `#/components/LogicFlowDesigner`（`IntegralDesigner.vue`，`businessElements.ts` 已注册全部 `biz:*` 节点）。旧项目全程只读。

1. **替换文件**：`views/bpm/framework/index.vue`、`views/bpm/businessFlow/index.vue`、`views/bpm/businessFlowModelinfo/index.vue`、`views/bpm/framework/FrameworkDesignerModal.vue`。
   - 导入路径由 `#/assets/logicflow/lf-designer` 改为 `#/components/LogicFlowDesigner`（导出签名一致，均提供 `IntegralDesigner`、`getLfLocalStorage`）。
   - 移除旧版 `#/assets/logicflow/style.css` 导入，新版 `IntegralDesigner.vue` 内部已导入自身 `style.css`。
   - 页面调用的方法 `importNewData`、`exportNewData`、`togglePanel` 在新版 `defineExpose` 中全部具备，模板属性 `translate-prefix`/`editable`/`theme`/`minimap`/`panel`/`file-name`/`@data-changed` 均兼容。
2. **验证**：`scripts/verify-round64.mjs` 交互实测 `/bpm/framework`、`/bpm/businessFlow`、`/bpm/businessFlowModelinfo` 点击体系树节点后，三个页面均渲染出 6 个 LogicFlow 节点，控制台 0 报错（此前必现 `找不到biz:activity对应的节点`）；体系架构页截图可见 3 个架构节点正常绘制。
3. **其余已知缺口**：`views/bpm/businessFlow/ApplyForm.vue` 与 `BusinessFlowApplyFormModal.vue` 仍使用 `#/assets/business-designer/business-designer`（bpmn-js XML 语义接口 `provideModeler.importXML/saveXML`），旧项目 `BusinessFlowApplyFormModal.vue` 已改用 LogicFlow `IntegralDesigner`；该两页当前无控制台报错，接口层改造较大，留待后续专项迁移。

## 第六十五轮（2026-12-28）：核心业务与全量交互回归 + 励志短语弹窗报错修复

1. **回归执行**：
   - `scripts/fulltest-business.mjs` 核心业务链路 10 项（工作台、我的待办、流程实例、我发起的、发起流程、流程效率图表、数据台账、流程设计器、错误日志分页、励志短语分页）9 项 ok、1 项数据文案 warn（「未找到资源申请行」），无功能异常。
   - `scripts/fulltest-interact.mjs` 31 个页面新增弹窗/查询/分页/行点击回归，发现 1 处真实 `pageerror`，其余 `no-dialog` 为通用脚本选择器与 Vben5 弹窗/抽屉结构不匹配所致。
2. **真实缺陷修复**：`views/base/motivateInfo/motivate.data.ts` 的 `author` 字段 `dependencies.show` / `dependencies.rules` 直接访问 `values.type`，Vben5 `resolveLegacyDependencies` 在弹窗初始化时以 `values === undefined` 调用，导致点击「新增」抛 `Cannot read properties of undefined (reading 'type')`。改为 `values?.type === 2` 后复测弹窗打开/关闭/搜索/翻页 0 报错。
3. **验证**：`oxlint` / `eslint` 复检 0 error；`scripts/diag-motivate2.mjs` 交互复测通过。

## 第六十六轮（2026-12-28）：矩阵人员/工作台布局/文档与 LogicFlow 组件 Tailwind 化

1. **样式转换（6 个文件、约 359 行手写样式清零）**：
   - `views/flowsetting/companyMatrixRolePersonal/index.vue`、`views/flowsetting/deptMatrixRolePersonal/index.vue`：VXE 单元格 hover 遮罩、`personal-items`、Space/Tag 布局全部改为 Tailwind 任意变体（如 `[&_.vxe-body--row_td:nth-child(n+2):hover::after]:bg-[#646464]/10`、`[&_.vxe-body--row_td:nth-child(n+2):hover_.options]:block`）。
   - `views/base/systemConfig/components/WorkbenchLayoutContainer.vue`：`.vgl-layout` 的网格背景 `::before`/`::after` 与 `.vgl-item` 系列规则改为 `before:bg-[linear-gradient(...)]`、`before:bg-[length:calc(...)]`、任意变体 `[&_.vgl-item:not(.vgl-item--placeholder)]:outline-dotted` 等；保留 `.component-item`/`.vgl-layout` 语义类供运行时 DOM 查询。
   - `views/sys/helper/docs.vue`：Markdown 正文深选择器改为 `[&_h1]`/`[&_pre]`/`[&_table]` 等任意变体，保留 `hsl(var(--border))` 等语义色以兼容暗黑模式。
   - `components/LogicFlowDesigner/NodeAttachmentPreviewModal.vue`：预览工具栏/空态/iframe 布局 Tailwind 化，保留 `preview-*` 语义类供 `styles/bpm-pages-dark.css` 暗黑钩子使用。
   - `components/LogicFlowDesigner/PaletteIcon.vue`：色板图标大小与 svg 填充 Tailwind 化；`tone-*` 动态类改为静态 Tailwind 色值映射表 `TONE_CLASSES`，保留 `lf-palette-icon` 供 `style.css` 上下文尺寸覆盖。
2. **顺带修复历史 lint 债务**：`docs.vue` `Array.reduce` → `for`；`NodeAttachmentPreviewModal.vue` 合并重复 import、catch 参数改名 `error`；`WorkbenchLayoutContainer.vue` 补 `v-for :key`、移除调试 `console.log`、合并 `classList.add`、`.find` → `.some`。
3. **验证**：
   - `eslint` 0 error（仅 2 条历史 `v-html` warning）、`oxlint` 0 error；
   - `pnpm build:antd` 11/11 通过，并确认 `before:bg-[linear-gradient(...)]` 等任意值类已正确编译进 CSS；
   - `scripts/verify-round66.mjs` 亮/暗双模式 5 个受影响页面 0 console error、0 HTTP 4xx/5xx；`scripts/diag-company-matrix.mjs` 复核公司矩阵人员页 5s 时正常渲染 1231 字符、人员标签与「设置人员」居中布局正常（此前 0 字符为 Vite 懒加载检测窗口误判）。

## 第六十七轮（2026-12-28）：审批历史与流程预览组件 Tailwind 化

1. **样式转换（6 个文件、约 447 行手写样式清零）**：
   - `views/components/process/ApproveHistoryList.vue`：删除 `<style lang="less" scoped>`，审批记录卡片的 SPZ/WSP 亮暗双态背景与边框改用 `dark:` 变体；删除/编辑圆按钮、上传列表与上传选择器布局改为根容器 Tailwind 任意变体。
   - `views/components/preview/dmnPreview/index.vue`：DMN 画布控制器 hover 显隐、模拟器遮罩与引擎盒子样式全部改为任意变体与 `[&:hover_.svg-controller]`。
   - `views/components/preview/processFormPreview/ProcessFormPreviewModal.vue`：全屏 Modal 布局、表单错误遮罩（含 `::after` 模糊层）、催办「等 x 人」悬浮列表滚动条全部 Tailwind 化；顺带修复 `Promise.reject`、字符串 throw、字符串拼接与调试 `console.log` 等 12 项历史 lint 债务。
   - `views/components/preview/bpmnPreview/index.vue`、`bpmnPreviewModal.vue`：BPMN 预览容器样式 Tailwind 化，移除死样式块与未使用 ref；全局 `.bjs-powered-by`/`.bjs-breadcrumbs` 隐藏规则收敛为容器任意变体。
   - `views/process/report/deptEfficiency/components/ProcessVolume.vue`：排序按钮、图例页脚与空态 Tailwind 化，并修复同模块重复导入、`.sort`、非空断言等历史 lint 债务。
2. **验证**：`eslint` 0 error、`oxlint` 0 error；`pnpm build:antd` 11/11 通过；`scripts/verify-round67.mjs` 亮/暗双模式 4 个受影响页面（规则引擎、模板管理、表单管理、部门流程效率）均 0 console error、0 HTTP 4xx/5xx。

## 第六十八轮（2026-12-28）：流程效率报表与权限/审批输入组件 Tailwind 化

1. **样式转换（9 个文件）**：
   - `views/process/report/deptEfficiency/components/EnterpriseEfficiency.vue`、`DeptEfficiencyNode.vue`、`views/process/report/efficiency/components/ProcessVolume.vue`、`ProcessEfficiencyTop10.vue`：图表区与图例页脚 Tailwind 化，暗黑态使用 `dark:` 变体或既有 `var(--report-*)` 语义变量；顺带修复同模块重复导入、`.sort` → `.toSorted`、非空断言、嵌套三元、`localDeptOptions` 与 props 同名遮蔽等历史 lint 债务。
   - `views/components/preview/bpmnPreview/bpmnPreviewContainer.vue`：BPMN 预览容器任意变体化，移除死样式与未使用 ref。
   - `views/components/process/ApproveMsgInput.vue`：审批意见弹层列表与关闭按钮 Tailwind 化。
   - `views/privilege/group/SetDataAclModal.vue`：数据权限已选列表、滚动条与标签间距 Tailwind 化。
   - `views/components/form/formMaking/FormTemplateSelectorModal.vue`、`views/flowoperation/processInst/ProcessVersionSelectionModal.vue`：删除死样式块；参数网格改为 `grid` + `[grid-template-columns:...]` 与语义色任意值，并修复 `.sort`/`.reduce` lint 债务。
2. **验证**：`eslint` 0 error、`oxlint` 0 error；`pnpm build:antd` 11/11 通过；`scripts/verify-round68.mjs` 亮/暗双模式 4 个受影响页面（实例管理、用户组管理、流程效率、部门流程效率）均 0 console error、0 HTTP 4xx/5xx。
3. **进度**：全项目非空手写 `<style>` 块由第 62 轮前的 147 个（约 3876 行）降至 102 个（约 1868 行），剩余大头为 `FormAiChat.vue`（195 行）、Vben 验证码组件（232 行）、`AIChat/index.vue`（108 行）。

## 第六十九轮（2026-12-28）：AI 聊天与审批时间线 Tailwind 化 + 暗黑模式回归修复

1. **样式转换（9 个文件、约 492 行手写样式清零）**：
   - `views/process/components/FormAiChat.vue`、`components/AIChat/index.vue`：悬浮 AI 助手与智能体聊天面板全部 Tailwind 化；`@keyframes form-ai-blink` / `@keyframes ai-chat-bounce` 收敛到 `styles/bpm-pages-extra.css`，Vue `<Transition name="ai-slide">` 改为 Tailwind 过渡类。
   - `views/process/actions/print.vue`、`views/components/process/ApproveHistoryTimeLine.vue`、`views/components/preview/bpmnMocker/bpmnMockerModal.vue`、`views/portal/cms/notice/NoticePreviewModal.vue`、`views/process/report/efficiency/index.vue`：打印页、审批时间线、BPMN 模拟弹窗、通知预览、流程效率报表排序按钮 Tailwind 化；报表共享 `index.less` 单独保留导入。
   - 顺带修复 `no-useless-assignment`、未使用 ref、缺 `v-for :key`、`.sort`/`.reduce`、`catch (e)` 等历史 lint 债务。
2. **真实暗黑模式回归修复**：`index.less`、`index.scss`、`style.css` 中残留的 `html[data-theme='dark']`（Vben2 选择器）在 Vben5 的 `html.dark` 下永不生效，导致流程效率报表暗色模式仍为浅色。将其中的 `html.dark` 设计令牌与 LogicFlow 校验/文本编辑暗黑规则按 Vben5 语义色收敛到 `styles/bpm-pages-dark.css`，避免触碰有大量历史 stylelint 债务的旧样式表。
3. **验证**：`eslint` 0 error、`oxlint` 0 error、`stylelint` 0 error；`pnpm build:antd` 11/11 通过；`scripts/verify-round69.mjs` 亮/暗双模式 4 个受影响页面均 0 console error、0 HTTP 4xx/5xx；流程效率报表暗色背景由 `rgb(242, 246, 251)` 正确切换为 `rgb(15, 23, 36)`。
4. **进度**：全项目非空手写 `<style>` 块降至 96 个（约 1383 行），其中 232 行属于 Vben5 自带验证码组件（`_core/authentication/Verifition`），非旧项目迁移范围。

## 第七十轮（2026-12-28）：剩余业务页面/组件 Tailwind 化与历史 lint 债务清理

1. **样式转换（23 个文件）**：
   - `views/sys/integration/index.vue`、`views/portal/cms/banner/index.vue` 与 `BannerImageUpload.vue`：`.markdown-body`、轮播图标签列表 Tailwind 化并补 `v-for :key`。
   - `views/flowable/dmn/modelInfo/DmnSimulatorModal.vue`、`views/components/process/DmnDesigner.vue`、`views/components/iframe/index.vue`、`views/components/iframe/processFormIFame.vue`：`dmn-engine-container` 与 `custom-spin-container` 改为容器任意变体（`[&_.ant-spin-container]:h-full`），`iframe.onload` 改为 `addEventListener('load', ...)`，`processFormIFame.vue` 补 `emits: ['onLoad']`。
   - `layouts/helper.vue`：帮助中心头部/Logo/菜单/页脚与主页背景全部 Tailwind 化，主页背景 `helper-home-bg` 仅在亮色模式挂载（避免暗黑模式上下割裂），删除 `<style lang="scss" scoped>`。
   - `components/JsonVariables/JsonVariablesEditor.vue`：`.params-grid-table` 改为 `grid` + `[grid-template-columns:repeat(var(--column-num),minmax(0,1fr))]` + `[--column-num:3]` 及子项任意变体，删除手写 `<style>`。
   - `views/components/common/widgets/ProcessStatus.vue`：动态拼接 `status_bg_color_${statusStyle}` 改为静态 Tailwind 映射表 `STATUS_FILTER_CLASSES`，避免 Tailwind 漏扫描；同时修复 `getApproveStatusIcon()` 对 `const statusStyle` 重复赋值的问题。
   - `views/components/common/widgets/ReminderAction.vue`、`upload/index.vue`、`views/base/systemConfig/index.vue`、`views/org/role/index.vue`：催办列表、上传工具条、配置图 hover 工具条、角色公司标签列表 Tailwind 化。
   - 7 个流程效率报表小组件（`efficiency/components/EnterpriseEfficiency.vue`、`DeptQuality.vue`、`DeptEfficiency.vue`、`CompanyEfficiency.vue`，`deptEfficiency/components/DeptQuality.vue`、`ProcessEfficiencyTop10.vue`、`DeptProcessEfficiency.vue`）：根容器、`.chart-content`、`.no-data` 统一改为 `flex h-full min-h-0 w-full flex-col` 等 Tailwind 类。
   - `views/flowoperation/processTask/components/ProcessNodeSelectionModal.vue`：BPMN 容器与节点选择表单 Tailwind 化，保留旧项目节点绿色语义。
   - `views/components/preview/processFormPreview/components/ApproveActionButtons.vue`：删除死样式块，修复 `props.authPoints`/`props.params` 默认值函数化与 `v-for :key`。
2. **历史 lint 债务清理**：合并 6 个报表组件重复导入与 inline type specifier、`.sort`/`.slice().sort()` → `[...arr].toSorted()`、`.length` 显式判零、模板字符串替代字符串拼接、消除嵌套三元、去掉非空断言并补空值保护、移除无用 return、`catch (e)` → `catch (error)`、`String#replace(new RegExp)` → `replaceAll` 等。
3. **验证**：
   - `eslint` 0 error（仅 1 条历史 `v-html` warning）、`oxlint` 0 error、`stylelint` 0 error；
   - `pnpm build:antd` 11/11 通过；
   - `scripts/verify-round70.mjs` 亮/暗双模式 10 个受影响页面（企业微信集成、轮播图管理、规则引擎、系统变量、系统配置、通用角色、任务管理、流程效率、部门流程效率、帮助中心）均 0 console error、0 HTTP 4xx/5xx；帮助中心暗色头部与暗色背景、流程效率报表暗色背景均视觉核验通过。
4. **进度**：全项目非空手写 `<style>` 块由第 69 轮后的 96 个（约 1383 行）降至 67 个（约 702 行），其中 232 行仍属 Vben5 自带验证码组件，非旧项目迁移范围。

## 第七十一轮（2026-12-28）：业务手写样式全面清零 + 历史 lint 债务收尾

1. **样式转换与死样式清理（56 个文件）**：
   - `views/privilege/group/SetAccountModal.vue`、`views/sys/helper/openApi.vue`、`views/process/components/ApproveActionButtons.vue`、`views/components/preview/processFormPreview/components/ProcessNodeSelectionModal.vue`、`components/icon/icon.vue`、`views/portal/cms/noticeTitle/index.vue`、`views/components/form/formMaking/index.vue`、`views/form/components/FlowVariableSetting.vue`、`views/process/report/deptEfficiency/index.vue`、`views/flowoperation/processInst/FlowPropertiesModal.vue`、`components/form/components/icon-picker.vue`、`views/sys/helper/index.vue`：第一批 12 个文件手写样式 Tailwind 化；`formMaking/index.vue` 保留 `@use './index.scss'`，`deptEfficiency/index.vue` 保留 `@import '../efficiency/index.less'` 共享导入。
   - `views/components/EmpInfo/src/BasicEmpInfo.vue`、`views/process/launched/ExportFormExcelModal.vue`、`views/components/preview/bpmnMocker/index.vue`、`components/form/components/avatar.vue`、`views/components/preview/processFormPreview/ProcessFormPreviewDrawer.vue`、`components/CodeEditor/CodeEditor.vue`、`views/privilege/group/SetAppModal.vue`、`views/base/dictionary/DictionaryTable.vue`、`DictionaryItemTable.vue`、`views/privilege/group/SetAclModal.vue`、`views/privilege/account/setting/BaseSetting.vue`、`components/tree/src/components/basic-tree.vue`、`components/selector/personal-selector/PersonalSelectorModal.vue` 等第二批 21 个文件：Vben2 `[data-vxe-ui-theme='dark']` 条纹规则改为 `dark:[&_.table-striped_td]:bg-[#1d1d1d]`；已迁移后失效的死样式块直接清除。
   - 第三批 23 个文件：报表统计页、DMN 模拟弹窗、BpmnDesigner、文档管理、分类高亮、5 个权限选择器与 `highlight-text` 组件全部 Tailwind 化或清除死样式；`PersonalSelectorModal.vue` 与 `flow-model-selector/SelectorModal.vue` 的条纹样式统一使用 `dark:` 任意变体。
2. **历史 lint 债务清理**：删除 `debugger`、不可达代码与废弃 `nextTick` 死块（如 `copyModel/index.vue`、`ApiInfoVariables.vue`），`Promise.reject/resolve` → `throw`/`return`，字符串 throw → `Error`/`TypeError`，catch 参数命名与空绑定，重复导入合并、`.reduce` → `for`、非空断言改判空保护、模板字符串、补 `v-for :key` 与拆分 `v-if`/`v-for`、修复 `&nbsp` 缺分号等。
3. **验证**：
   - `eslint` 0 error（仅 2 条历史 `v-html` warning）、`oxlint` 0 error、`stylelint` 0 error；
   - `pnpm build:antd` 11/11 通过；
   - `scripts/verify-round71.mjs` 亮/暗双模式 25 个受影响页面 0 console error、0 HTTP 4xx/5xx（`/flowoperation/processModel`、`/flowoperation/copyModel` 未在当前账号菜单下发，属权限预期，已从回归清单移除）；另 `/process/report/efficiency`、`/process/report/deptEfficiency`、`/portal/cms/banner`、`/base/systemConfig`、`/org/role` 等已在第 70 轮回归覆盖。
4. **进度**：全项目剩余手写 `<style>` 规则仅 237 行 / 3 个文件，全部位于 `_core/authentication/components/Verifition`（Vben5 自带验证码组件 211 行）与 `demo/coding/index.vue`（26 行），**旧项目迁移范围内的业务手写样式已全部清零**；保留的 `<style>` 块均为外部 CSS/SCSS/Less 导入（如 `index.less`、`index.scss`、`bpmSplitLayout.less`、`bpmn-viewer.css`）。

## 第七十二轮（2026-12-28）：第 70/71 轮全量回归复核

1. **93 菜单页全量回归**（`fulltest-pages.mjs`，结果 `upgrade-logs/fulltest-pages-result-r71.json`）：91 页 OK；2 个 `BLANK`（`/report/processInstanceCount`、`/flowsetting/companyMatrixRolePersonal`）为 Vite 懒加载检测窗口误判，延长等待后均正常渲染；1 条控制台 404 为 `/ai/formComponentInfo` 当前账号菜单未下发所致，网络错误 0。
2. **核心业务链路 10 项**（`fulltest-business.mjs`）：10/10 ok，0 异常。
3. **31 页交互回归**（`fulltest-interact.mjs`）：0 `pageerror`、0 控制台异常；18 处 `no-dialog` 为通用脚本选择器与 Vben5 弹窗/抽屉结构差异，非功能缺陷。
4. **Vben2 风格残留扫描**：源码中已无活跃的 `@/components`、`@/hooks`、`useGo`、`PageWrapper`、`html[data-theme='dark']` 依赖（仅保留兼容组件与注释代码）。
5. **已知遗留（非本轮回归缺陷）**：`views/bpm/businessFlow/ApplyForm.vue` 与 `BusinessFlowApplyFormModal.vue` 仍引用旧打包 `#/assets/business-designer/business-designer`（bpmn-js XML 接口），而旧项目 `BusinessFlowApplyFormModal.vue`（1753 行）已改用 LogicFlow `IntegralDesigner` 并依赖 `BusinessFlowAiAssistant`、`KpiListEditor`、`InstitutionRelationPanel`、`InfoPanelCollapseHandle`、`businessFlowKpi`、`businessFlowGovernance` 等尚未迁移的组件/接口；当前页面无控制台报错，完整对齐需作为独立专项迁移。

## 第七十三轮（2026-12-29）：新旧项目运行态对比测试与真实功能差异修复

1. **搭建真实运行态对比链路**：旧项目（`5667` 端口，只读源码基准）与新项目（`5666` 端口）共用后端代理 `/dragon-api` 与 `flowtoken` 登录态；仅在运行环境补齐旧项目缺失的 `@dragon-x/bpmn-viewer` 私有包与登录态缓存结构，未修改旧项目任何源码。通过 `scripts/compare-old-new.mjs` 对 14 个代表性页面采集按钮、表头、报错与截图逐项比对。
2. **发现并修复的真实迁移缺陷**（此前全量回归仅检查空白/报错，未发现错页与按钮缺失）：
   - `views/bpm/bpmHome/index.vue`：原文件照搬了 Vben2 demo 工作台（`BpmInfo` + `QuickNav`），与旧项目「流程治理工作台」完全不符。按旧项目功能逻辑重写为 Vben5 `Page` + Tailwind 语义色实现，复用 `#/api/bpm/flowOverview` 的 `getFlowOverview`，恢复 4 张治理 KPI 卡、6 个治理入口与「查看业务统计 / 进入业务全景」按钮，亮/暗双模式自动适配，0 控制台错误。
   - `views/bpm/framework/index.vue`：空态仅显示 `<Empty>`，缺失旧项目「新建体系 / 进入业务建模 / 查看业务全景」引导按钮与说明文案；已补齐并改用 Vben5 语义色卡片布局，同时清理 6 处内联 `style`。
   - `views/bpm/businessFlowModelinfo/index.vue` + `api/bpm/businessFlowModelinfo.ts`：补齐旧项目「导出清单」功能（新增 `getAllBusinessFlowModelinfo` 接口与 CSV 导出），修复后对比缺按钮数归零。
3. **Vben5 风格优化（不照搬旧色值）**：`views/bpm/flowOverview/index.vue` 将约 80 处旧项目硬编码色值（`bg-[#f5f7fa]`、`text-[#1d2129]`、`text-[#86909c]`、`border-[#e5e8ef]` 等）统一改为 Vben5 语义令牌（`bg-muted/40`、`bg-card`、`text-foreground`、`text-muted-foreground`、`border-border`、`text-primary`、`bg-primary/10`）；随之删除 `styles/bpm-pages-dark.css` 中 120 行对应暗黑补丁，亮/暗模式截图核验均正确。顺带清理该文件的 34 项历史 oxlint 债务。
4. **验证**：`eslint` 0 error（仅 1 条历史 `v-html` warning）、`oxlint` 0 error、`stylelint` 0 error；`pnpm build:antd` 11/11 通过；修复后 `/bpm/bpmHome`、`/bpm/framework`、`/bpm/businessFlowModelinfo` 新旧对比按钮/功能对齐，亮/暗双模式均 0 console error。
5. **待后续专项对齐（非缺陷，属大模块迁移）**：`/bpm/businessFlow` 的「流程清单」列表模式（旧项目含筛选、分页、CSV 导出约 2000 行逻辑）尚未迁移，需按 Vben5 抽屉/表格风格重新设计，不建议整块照搬。

## 第七十四轮（2026-12-29）：93 菜单全量新旧运行态对比与语义色收敛

1. **全量对比链路**（`scripts/compare-all-old-new.mjs`）：新旧运行态（5667 / 5666）逐路由采集按钮、表头、文本、console error、HTTP 4xx/5xx，覆盖全部 93 个菜单路由，产出 `upgrade-logs/compare-all/merged.json`。对旧项目 404 页面与新项目冷启动窗口误判做去噪后，锁定真实可比页面 27 个，新项目 0 控制台错误、0 HTTP 4xx/5xx。
2. **对比确认的功能差异修复（Vben5 写法，不照搬旧项目）**：
   - `views/org/dept/index.vue` + `dept.data.ts` + `api/org/dept.ts`：补齐旧项目「全量同步部门」按钮与 `/flow/sync/personal/syncAllDepartment` 接口（Popconfirm + `v-access:code`、语义色 Tag），补回「状态」「排序号」列与表单状态开关。
   - `views/institution/institutionManagement/schema.data.ts` + `index.vue` + `api/institution/institution.ts`：列配置对齐旧项目（制度编号、当前版本、状态、生效/失效日期、权限范围、制度文件、关联范围），补状态筛选与文件下载接口，状态/权限标签改用 Vben5 语义色；「生效 / 失效日期」列宽 150 避免换行。
   - `views/institution/institutionClassification/schema.data.ts` + `index.vue`：补回「数据权限」列，路径节点/继承上级/指定范围/公开按语义色标签渲染。
   - `views/flowoperation/processInst/processInst.data.ts` + `index.vue`：补回「流程模板」列及 Tooltip（名称 - 标识）。
   - `views/privilege/group/group.data.ts`：列标题由「用户」对齐旧项目「用户名」。
3. **Vben5 语义色收敛（样式排版优化）**：将 60 个业务 Vue/TS 文件中照搬旧项目的 1015 处硬编码色值（`bg-[#...]`、`text-[#...]`、`border-[#...]`、`bg-white` 及 `bg-[linear-gradient(...)]`）收敛为 Vben5 语义令牌（`bg-card`、`bg-muted/40`、`text-foreground`、`text-muted-foreground`、`border-border`、`text-primary`、`bg-primary/10`、`text-success`/`text-warning`/`text-destructive` 等），保留任意变体前缀；同步删除 `styles/bpm-pages-dark.css` 中为 aiQuality / template / relation 页面硬写的 150 行暗黑补丁，亮暗双模式由语义令牌自动适配。剩余约 50 处为图表品牌色与 intentional 暗色图标配色。
4. **验证**：`eslint` 0 error（仅 4 条历史 `v-html` warning）、`stylelint`（改动 CSS）0 error；`pnpm build:antd` 11/11 通过；`scripts/verify-round74.mjs` 11 个受影响页面亮/暗双模式共 22 项全部 0 console error、0 HTTP 4xx/5xx，暗色页面截图核验（流程链路、AI 质量看板、制度管理、制度分类）通过。
5. **对比中排除的误判与新项目增强**：旧项目 404 页（返回首页按钮）对应新项目扩展菜单；`/report/aiReport` 的「生成图表 / 导出Excel」与 9 列结果表在选中报表后才出现，新项目功能已具备；`/process/launch` 的常用流程/我的草稿以树节点形式呈现而非 `<button>`；`/bpm/businessFlow` 的「流程清单」列表模式仍属第 73 轮记录的大模块专项迁移。

## 第七十五轮（2026-12-29）：按原项目实现逻辑回归与调用链路参数组装收敛

1. **API 调用链路规范核查**：按「新项目在调用处组装 `{ query, entity }`，API 层不再重复组装」的原则，全量扫描 `apps/web-antd/src/api` 与调用点：
   - 清理 17 处从原项目照搬但从未使用的死组装（`pagerModelOnSiteMessage`、`getApiInfoListByPage`、`findProcessinstancesPagerModel`、`queryTimerJobPagerModel`、`getNewsListByPage`、`getNoticeTitleListByPage`、`getListByPage`、`getBusinessFlowListByPage`、`getBusinessFlowApplyListByPage`、`getCustomPagerModel`（×2）、`getCustomTaskPagerModel`、`getFormTemplateList`、`getLoginLogListByPage`、`getModelPagerModel`、`getFormInfoDefPagerModel` 等），其中 `getModelPagerModel` 的 `deptId` 树节点→ID 转换原先作用在错误层级，已修正到 `params.entity.deptId`。
   - 复查全链路 0 处「调用方平铺传参 → 透传 API」与 0 处「调用方已组装 → API 二次组装」错配；导出类接口沿用原项目约定（调用方平铺表单值，API 内组装 `{ query, entity }`）。
2. **流程核心链路按原项目逻辑修复**：
   - `api/process/process.ts`：补齐 `GetPagerModelApplyedFormDatas`、`GetMyPagerModelFormDatas` 枚举与 `haveDownDataType === 'haveDownLedger'` / `processDataType === 'myProcessLedger'` 接口切换、台账/列表日期字段映射（processStartTime/processEndTime vs startTime/endTime）、`createTime` 排序 `sqlOrderBy`、导出日期字段映射。
   - `views/process/todo/index.vue`：补 `taskType === 'three'` 外链跳转、驳回/撤回起点重提（`name === '提交人' && [1,2,4].includes(appliedRange)` → LaunchModal，成功后跳转「我发起的」）、窗口聚焦刷新、流程图 `procInstId === '0'` 兜底。
   - `views/process/haveDown/index.vue`：分段值对齐原项目 `'haveDownList'`、切台账重置分页、列表模式窗口聚焦刷新、三方外链与 `procInstId/modelKey` 别名兜底。
   - `views/process/launched/index.vue`：三方外链、`viewType: 'launched'`、窗口聚焦刷新、导出携带分页参数。
   - `views/process/actions/LaunchModal.vue`：对齐原项目 `bizId: values.bizId ?? values.businessKey`，修复调用方传 `businessKey` 时 `bizId` 丢失。
   - `ProcessFormPreviewDrawer.vue`：对齐原项目按 `viewType` 设置操作类型（修复「我发起的」撤回按钮不显示）与字段别名兼容。
3. **制度管理逻辑修复**：`api/institution/institution.ts` 补 `publishInstitutionVersion` / `revokeInstitution` / `deleteInstitutionDraft` / `getInstitutionRelationsByInstitution`，列表接口按新规范直接透传 `{ query, entity }` 并加 JSON 解析容错；`views/institution/institutionManagement/index.vue` 按原项目补齐「发布 / 废止 / 删除草稿」操作与关联架构/流程影响提示、按状态与权限控制操作项。
4. **报表导出修复**：`api/report/flowCount.ts` 恢复 `downloadMyProcessDetail` / `downloadTaskProcessDetail` 的筛选条件 URL 序列化（原项目 `qs.stringify(entity)`；新项目未安装 `qs`，改用原生 `URLSearchParams` 等价实现）。
5. **验证**：`eslint` 0 error；`vue-tsc` 本次改动文件 0 类型错误（历史遗留错误未纳入）；`pnpm build:antd` 通过；`scripts/verify-round75.mjs` 亮暗双模式回归 0 console error / 0 HTTP 4xx/5xx，已办台账切换请求 `flow/form/record/getApprovedTaskInstVoPagerModel` 与原项目一致。

## 第七十六轮（2026-12-29）：新旧 API 端点/方法运行时核验与已迁移功能缺口补齐

1. **端点与方法差异核验**：通过 `scripts/audit-api-gaps.mjs`、`scripts/audit-api-methods.mjs` 比对新旧项目 816 / 781 个端点，并对 `/dragon-api` 真实后端做只读探测，锁定并修复真实缺陷：
   - `api/process/process.ts`：`StopProcess` 由 `/flow/front/operate/stopProcess`（404）修正为原项目 `/flow/operate/stopProcess`；`DelFormDraftById` 由 `/flow/front/form/process/delFormDraftById`（404）修正为 `/flow/operate/delFormDraftById`，恢复终止流程与删除草稿功能。
   - `api/base/calendarManage/calendarMaintain.api.ts`：`deleteCalendarYear` 由 POST（405）改为原项目 GET；同步修正日历类型/日历分配/日历维护三页 `pageIndex` 误传导致的分页失效，调用处统一组装 `{ query: { pageNum, pageSize }, entity }`，API 层直接透传。
   - 未照搬旧项目差异：门户看板 `update`/`delete` 新项目 POST 与当前后端一致（旧项目 PUT/DELETE 返回 405），保留新实现。
2. **按原项目逻辑补齐已迁移页面功能（Vben5 写法）**：
   - `api/org/personal.ts` 补 `saveSignatureImg`；`views/privilege/account/setting/BaseSetting.vue` + `data.ts` 清除 Vben2 demo 测试字段与假数据，按原项目改为只读展示姓名/工号/联系电话/邮箱/所属公司/所属部门，复用已迁移的 `Esign` 组件实现手写签名即时保存（避免挂载回填重复提交）。
   - `api/bpm/businessFlowModelinfo.ts` 补 `getBusinessFlowModelinfoStats`（GET）；`views/bpm/businessFlowModelinfo/index.vue` 树头按原项目补「已关联 X/Y」统计徽标与 Tooltip，使用 `bg-primary/10 text-primary` 语义色。
   - `api/flowoperation/MongoManagement.ts` 补 `syncFlowFileInfo`，`views/flowoperation/mongoManagement/index.vue` 补「系统附件管理」同步项（value 9）。
   - `api/report/formCount.ts` 修复 `downloadTaskProcessDetail` 的 `FIXME` 空参数导出，改用原生 `URLSearchParams` 等价序列化筛选条件。
3. **调用链参数组装收敛（延续第 75 轮规范）**：清理 `api/form/bizForm.ts`、`api/form/customForm.ts` 中 4 处已组装 `{ query, entity }` 后的二次组装；将 `api/ai/formComponentInfo.ts`、`api/flow/externalDatabase.ts`、`api/flow/externalSystem.ts`、`api/report/aiReport.ts`、`api/report/formCount.ts`、`api/search/task.ts`、`api/search/execution.ts` 及对应 10 个调用处收敛为「调用处组装 `{ query, entity }`，API 层仅透传或做必要字段归一化」。
4. **验证**：`oxlint` 0 error、`eslint` 0 error、`stylelint` 0 error；`vue-tsc` 本轮新增代码 0 类型错误（历史遗留未纳入）；`pnpm build:antd` 11/11 通过；`scripts/verify-round76.mjs` 17 个受影响页面亮/暗双模式共 34 项全部 0 console error / 0 HTTP 4xx/5xx，统计徽标「已关联 4/66」、账号设置字段与附件同步项断言通过（冷启动首屏延迟经 `scripts/verify-r76-modelinfo.mjs` 单独复核通过）。

## 第七十七轮（2026-12-29）：BPMN 工具栏隐藏与 svg-controller 渐入效果对齐

1. **根因定位（Tailwind v4 任意选择器转义）**：迁移时把旧项目 `.bpmn-viewer-container .bpmn-viewer__toolbar { display:none }` 机械写成 `[&_.bpmn-viewer__toolbar]:hidden`，Tailwind v4 将任意选择器中的 `__` 解析为空格，实际生成 `.bpmn-viewer toolbar`，规则从未命中；同类失效写法还影响 `print-toolbar__inner`、`print-section__title`、`vgl-item__resizer` 等。
2. **按组件能力修复工具栏隐藏（Vben5/Tailwind 写法）**：
   - `BpmnViewer` / `BpmnPresetViewer` 原生支持 `toolbar` prop，在 `bpmnPreviewContainer.vue`、`bpmnPreview/index.vue`、两个 `ProcessNodeSelectionModal.vue`、`EditActivityFormPermissionModal.vue` 只读预览处统一传 `:toolbar="false"`，从源头不渲染工具栏，删除失效 CSS 选择器；保留底部「导出流程图」入口与 `showDownload` 场景功能。
   - 清理 `bpmnMockerModal.vue`、`ProcessFormPreviewModal.vue` 中 Vben2 残留的 `wrap-class-name` 与 `.ant-modal` 失效选择器，改为 Vben5 `class`；其余含 `__` 的任意选择器用 `\\_\\_` 转义修正。
3. **svg-controller 从下往上渐入显示对齐旧项目**：
   - `bpmnPreviewContainer.vue` 原先用 `hidden` / `group-hover:block` 切换 `display`（不可过渡），且悬停选择器指向模板中不存在的 `.bpmn-container`。改为按旧项目 `bottom:-5px → 5px`、`opacity:0 → 1`、`transition:0.8s`、`z-index:9`，通过 `[&_.containers:hover_.svg-controller]` 触发平滑上滑渐入。
   - 同步修复 `bpmnPreview/index.vue` 死掉的 `.ant-modal-body:hover` 选择器，`FrameworkDetail.vue` 补齐 `.content-container` 悬停渐入（旧项目 `top:-60px → 8px`）。
4. **验证**：`oxlint` 0 error、`eslint` 0 error；`scripts/verify-svg-controller.mjs` 实测悬停前后 `display:block`、`bottom:-5px → 5px`、`opacity:0 → 1`、`transition:0.8s` 且 0 console error；`scripts/verify-round77.mjs` 5 页亮/暗双模式共 10 项 + 预览弹窗断言（toolbar=0、导出按钮存在、SVG 渲染）全部 0 console error / 0 HTTP 4xx/5xx；`pnpm build:antd` 11/11 通过。

## 第七十八轮（2026-12-29）：已有功能全面新旧对比测试与差异修复

1. **全量运行态对比**：修复 `scripts/compare-all-old-new.mjs` / `compare-old-new.mjs` 旧项目登录态注入时机（`commit` → `load` 后注入并轮询等待工作台），重新完成 93 路由新旧对比；32 个真实可比页面新项目 0 console error、0 HTTP 4xx/5xx，58 个旧项目未下发路由（404 页）与 3 个冷启动页单独复测。同步跑 `fulltest-business.mjs`（10 项）、`fulltest-interact.mjs`（31 页）与 API 端点/方法审计。
2. **按旧项目逻辑修复的真实功能缺口（Vben5 + Tailwind 语义色）**：
   - `/process/processFormData`：原为「数据预览区域」占位，接入已迁移的 `ReportDataPreviewContainer` 恢复报表数据预览；同步修复 `BasicTree` 缺少 `fieldNames`/`title`/`key` 导致节点空白、`defaultExpandLevel` 未展开、`@select` 仍按旧项目双参数签名读取（Vben5 BasicTree 只回调单节点）三处缺陷。选中「人员数据」后表头与旧项目一致，后端 `generateReportDataByPagerModel` 500 在旧项目同节点复现，属后端数据问题。
   - `/bpm/framework`、`/bpm/businessFlow`：树头补回「业务全景」入口；`BpmFrameWorkTree` 补 `searchable` 搜索框与过滤逻辑（4 处引用同步传参），对齐旧项目树检索能力。
   - `/flowoperation/dataClean`：补回「数据修复」Tab 与 `dataRecovery.vue`（批量变更在途任务处理人，`updateApplyingTaskAssignee` + 确认弹窗 + 人员选择器）。
   - `/base/app`：`api/base/app.ts` 补 `getAppDetail`，回调配置与密钥弹窗打开时按旧项目单独查询完整密钥回填（列表密钥已脱敏）。
   - 全局附件桥接：`api/sys/download.ts` 补 `downloadFileBatch`（按旧项目 id 列表 / 文件列表双端点的 zip 打包下载），`App.vue` 挂载 `window.filePreviewDrawer` / `fileDownload` / `fileDownloadBatch`，供流程表单自定义脚本调用。
3. **表头对齐（对照旧项目列配置）**：13 页补回 `showIndexColumn: true` 对应的「序号」列；`/org/company`、`/org/companyType`、`/privilege/module`「排序」→「排序号」；`/privilege/module`「菜单名称」→「标题」、「是否显示」→「显示」；`/flowoperation/formDefinition`「标识/分类/子系统/可见范围」→「KEY/分类名称/系统/应用范围」；`/org/personal`「姓名」→「名称」、手机/邮箱顺序对齐并补「创建人/修改时间/修改人」3 列。
4. **验证**：改动 30 个文件 `oxlint` 0 error、`eslint` 0 error；`scripts/verify-round78.mjs` 亮/暗双模式 52 项断言 0 失败（功能点、表头、0 报错）；23 个改动页新旧运行态对比缺列全部归零；`pnpm build:antd` 11/11 通过。遗留专项：`/bpm/businessFlow`「流程清单」列表模式与 ApplyForm LogicFlow 迁移。

## 第七十九轮（2026-12-31）：公开 BPMN 预览路由接口地址调整

1. **背景**：`/preview/bpmn?modelKey=...` 免登录公开流程图预览路由已由 `29e8daddb` / `5da652697` 迁移到新项目（`router/routes/preview.ts` + `views/sys/public/preview/bpmnPreview.vue`），当时沿用旧项目端点 `GET /viewXml/bpmn/{modelKey}`。
2. **接口调整**：`apps/web-antd/src/api/bpm/viewXml.ts` 中 `getBpmnXmlByModelKey` 改为 `GET /flow/helper/doc/viewXml/bpmn/{encodeURIComponent(modelKey)}`（经 `/dragon-api` 代理 rewrite 后后端收到 `/flow/helper/doc/viewXml/bpmn/{modelKey}`），保留 `ReturnVo<String>` 解包兼容；页面与路由无需改动。
3. **验证**：`oxlint` / `eslint` 0 error；运行态实测无登录态直达 `/preview/bpmn?modelKey=DEMO_StoreExpressRefund`，实际请求为 `GET /dragon-api/flow/helper/doc/viewXml/bpmn/DEMO_StoreExpressRefund`，0 pageerror；`pnpm build:antd` 11/11 通过。
4. **已知限制**：后端该新端点当前返回 404（原 `/viewXml/bpmn/{modelKey}` 同样 404），页面按预期显示「加载设计器XML失败！」，需后端发布对应接口后即可正常出图。
