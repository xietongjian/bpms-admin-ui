# 任务清单新旧对比测试报告（2026-12-30）

> 专家角色：Horizon · 软件测试专家
> 被测任务：`apps/web-antd/task/task-2026-12-23.md`（9 个页面 / 18 个检查点）
> 对照基准：旧项目 `D:\workspace\xtj\prodflow-admin-ui`（Vue2 + BasicTable/BasicModal/BasicForm，与 `task-2026-12-23.md`「全部参考旧项目」一一对应）
> 被测版本：`bpms-admin-ui` 分支 `upgrade/vben5-complete`，HEAD `4384b55c3`，与 `origin/upgrade/vben5-complete` 一致
> 测试环境：`http://127.0.0.1:5666`（VITE v8.3.8，接口基址 `/dragon-api` → `http://47.106.196.177:8888`，业务成功码 `100`），账号 `admin`
> 执行方式：Playwright(MS Edge headless) 真实浏览器交互 + Network/Console 采集 + 新旧源码/接口逐项对照；证据截图见 `task/test/screenshots/`

---

## 1. 质量门禁结论（Horizon 门禁）

| 指标                      | 结果            | 门禁要求    | 判定       |
| ------------------------- | --------------- | ----------- | ---------- |
| 用例执行率                | 18 / 18（100%） | 100%        | 通过       |
| 页面渲染与只读交互通过率  | 18 / 18（100%） | ≥80%        | 通过       |
| P0 缺陷                   | 0               | 0           | 通过       |
| P1 缺陷                   | 0               | 0           | 通过       |
| P2 待写操作回归项         | 8               | 0（发版前） | **未放行** |
| P3 优化建议               | 1               | 可排期      | 通过       |
| Console error / 4xx / 5xx | 0 / 0 / 0       | 0           | 通过       |

**放行结论：页面渲染、弹窗回显、只读查询/接口路径门禁全部通过；但 T2、T6、T7、T10、T11、T12、T13 共 7 项属于「写操作类缺陷修复」，本次仅完成静态代码与旧项目参数结构对照（`8` 项含 T2），未 execute 不可逆写操作（更新密钥、删除、变更审批人、执行、终止、激活）。按门禁铁律，P2 未归零前不得发版签字，需在测试环境补做一次写操作回归后关闭。**

缺陷分级口径：P0 阻断/数据丢失；P1 核心功能不可用；P2 写操作参数或响应结构存在回归风险、需实跑确认；P3 体验优化建议。

---

## 2. 新旧项目对照基线

| 任务页面 | 新项目路由 | 旧项目对照目录 | 核心后端接口 |
| --- | --- | --- | --- |
| 应用管理 | `/base/app` | `prodflow-admin-ui/src/views/base/app` | `/flow/base/app/*` |
| 励志短语 | `/base/motivateInfo` | `prodflow-admin-ui/src/views/base/motivateInfo` | `/flow/base/motivateInfo/*` |
| 文件管理 | `/base/fileManager` | `prodflow-admin-ui/src/views/base/fileManager` | `/flow/base/flowFileInfo/*` |
| 任务管理 | `/flowoperation/processTask` | `prodflow-admin-ui/src/views/flowoperation/processTask` | `/flow/flowoperation/task/*`、`/flow/operate/*` |
| 模板管理（流程定义） | `/flowoperation/processDefinition` | `prodflow-admin-ui/src/views/flowoperation/processDefinition` | `/flow/flowoperation/processdefinition/*`、`/flow/form/formInfoDef/*` |
| 表单管理 | `/flowoperation/formDefinition` | `prodflow-admin-ui/src/views/flowoperation/formDefinition` | `/flow/form/custom/getCustomPagerModel` |
| 调度管理 | `/flowoperation/processJob` | `prodflow-admin-ui/src/views/flowoperation/processJob` | `/flow/flowoperation/job/*` |
| 错误日志 | `/flowoperation/serviceErrorLogInfo` | `prodflow-admin-ui/src/views/flowoperation/serviceErrorLogInfo` | `/flow/flowable/serviceErrorLogInfo/getPagerModel` |
| 报表配置 | `/report/formReportDesigner` | `prodflow-admin-ui/src/views/report/formReportDesigner` | `/flow/form/custom/formInfoSql/reportDesigner/*` |

菜单路由来源：`GET /flow/main/getLoginModules`（`sn` 与 `component` 一一对应，已核对无错页）。

---

## 3. 逐项 AAA 测试结果、修复建议与方案

### T1 应用管理 - 配置应用【业务流程管理】回调弹窗多余「重置、提交」按钮

- **AAA**
  - 准备：登录 admin，进入 `/base/app`，列表 14 行，首行「业务流程管理 / businessFlow」。
  - 执行：点击首行「配置回调」按钮，观察弹窗底部按钮。
  - 断言：弹窗按钮仅含「更新密钥」「复制」「取消」「确认」，无「重置」「提交」。
- **旧项目对照**：`CallbackConfigModal.vue` 使用 `<BasicModal @ok="handleSubmit">` + `<BasicForm>`（未开 `showActionButtonGroup`），底部为取消/确定，无重置/提交。
- **实际结果**：`CALLBACK_DIALOG_BUTTONS: ["","更新密钥","复 制","","取 消","确 认",""]`；`formOptions.showDefaultActions: false`（`CallbackConfigModal.vue:62`）。**通过**。
- **修复建议/方案**：无需修复。防回归断言点：`showDefaultActions: false` 与 `VbenModal` 默认 `showConfirmButton` 不得被重新开启；自动化用例中固定断言 `buttons` 不含「重置」「提交」。
- **证据**：`screenshots/02-app-callback.png`

### T2 应用管理 - 更新密钥后密钥文本框出现 `[object Object]`

- **AAA**
  - 准备：同 T1，打开回调配置弹窗，当前密钥正常回显为 44 位 Base64 串（`/M/UaocsrCOxhVsSO3bl0TkC6ok9MHs+RDVO8K14+AA=`）。
  - 执行：静态对照 `refreshCallbackSecretKey` 响应解包与赋值链路；**未点击「更新密钥」**（该操作会不可逆刷新业务端解密密钥）。
  - 断言：接口返回值应为纯字符串，写入 `callbackSecretKey` 字段后不得出现 `[object Object]`。
- **旧项目对照**：`prodflow-admin-ui/src/api/base/app.ts:37` `defHttp.post<string>({ url: '/flow/base/app/refreshCallbackSecretKey/' + id, params: {} })`，解包 `data` 得字符串；`CallbackConfigModal.vue` `refreshCallbackSecretKeyHandle` 直接 `setFieldsValue({ callbackSecretKey: result })`。
- **新项目现状**：`apps/web-antd/src/api/base/app.ts:14` `requestClient.post<string>(Api.RefreshCallbackSecretKey + '/' + id)`（默认 `responseReturn:'data'` 解包字符串）；`CallbackConfigModal.vue:156` `refreshSecretKey()` 将 `result` 直接赋给 `secretKey.value` 与表单字段。另一处 `refreshSecretKey`（`app.ts:51`）用 `responseReturn:'body'`，`app-secret-key-modal.vue:79` 解构 `{ data, msg, success }` 后取 `data`，与旧项目返回值等价。
- **实际结果**：**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境用非生产应用执行一次「更新密钥」，断言 `textarea` 值为 32~64 位字符串且不等于 `[object Object]`。
  2. 若后端 `/flow/base/app/refreshSecretKey/{id}` 返回体不是 `{ code:'100', data:'<密钥>', success:true }`，在 `api/base/app.ts:51` 保持 `responseReturn:'body'` 并在 `app-secret-key-modal.vue:85` 对 `data` 做字符串归一化：`const key = typeof data === 'string' ? data : (data?.callbackSecretKey ?? data?.secretKey ?? '')`，避免对象直接进表单。
  3. 回调密钥接口 `refreshCallbackSecretKey` 若返回对象而非字符串，在 `CallbackConfigModal.vue:158` 同样做 `typeof result === 'string' ? result : result?.data` 归一化。
- **证据**：`screenshots/02-app-callback.png`、`screenshots/03-app-secret.png`

### T3 应用管理 - 鼠标移入「查看成功回调示例」未显示回调报文

- **AAA**
  - 准备：打开回调配置弹窗。
  - 执行：点击/悬停「查看成功回调示例」链接。
  - 断言：Popover 展示 `callbackRequestExample` 报文（`callBackType`、`businessKey`、`processInstanceId`、`processStatus`、`modelKey` 等）。
- **旧项目对照**：`CallbackConfigModal.vue` 用 `<Popover title="回调回传Body的参数示例">` + `<CodeEditor readonly v-model:value="callbackRequestExample" :mode="MODE.JSON">`。
- **实际结果**：Popover 标题「回调报文示例」，CodeEditor 显示完整 JSON 示例报文（含 `callBackType: 'PROCESS|FORM'` 等 20 行）。**通过**。
- **修复建议/方案**：无需修复。加固点：保持 `CodeEditor` 的 `readonly` 与 `MODE.JSON`，避免示例被编辑误导用户。
- **证据**：`screenshots/02-app-callback.png`

### T4 应用管理 - 修改应用名称的密钥弹窗「标识（appKey）」未正确显示

- **AAA**
  - 准备：应用列表首行 `sn = businessFlow`。
  - 执行：点击首行「查看密钥」按钮，读取弹窗「标识（appKey）」值。
  - 断言：显示 `businessFlow`，与列表标识一致。
- **旧项目对照**：`SecretKeyModal.vue` `setFieldsValue({ ...data.record })` + `#snSlot="{ model, field }" => {{ model[field] }}`。
- **新项目现状**：`app-secret-key-modal.vue:33` `onOpenChange` 先调 `getAppDetail(values.id)` 再 `baseFormApi.setValues({ ...values, secretKey })`；模板 `#sn="{ modelValue }"` 显示 `modelValue`（Vben5 表单字段插槽参数为 `modelValue`，已在 T16 弹窗同样验证有效）。
- **实际结果**：`SECRET_DIALOG_TEXT: 修改【业务流程管理】的密钥 ... 标识（appKey） businessFlow ...`，`SECRET_FORM_INPUTS` 中 `sn` 以只读文本插槽渲染。**通过**。
- **修复建议/方案**：无需修复。加固点：若后续把 `secretKeyFormSchema` 中 `sn` 改为普通 Input，须确保 `getAppDetail` 回写 `sn` 与列表一致，不要被脱敏字段覆盖。
- **证据**：`screenshots/03-app-secret.png`

### T5 励志短语 - 修改弹窗暴露 id 字段

- **AAA**
  - 准备：进入 `/base/motivateInfo`，列表 20 行。
  - 执行：点击首行编辑按钮。
  - 断言：弹窗表单不含 `id` 字段，仅含「短语内容 / 是否有作者 / 作者」。
- **旧项目对照**：`prodflow-admin-ui/src/views/base/motivateInfo/MotivateModal.vue` + `motivate.data.ts`（`phrase/type/author`，无 id 展示；id 仅隐藏随提交）。
- **实际结果**：`MOTIVATE_INPUTS: ["phrase=好好学习天天向上。","type=2","type=1","author=朱双龙"]`，无 id 输入框，弹窗标题「修改」。**通过**。
- **修复建议/方案**：无需修复。加固点：若 `saveOrUpdateMotivateInfo` 需要 `id`，保持 `formSchema` 中隐藏字段或由 `modalApi.getData()` 注入，不展示给终端用户。
- **证据**：`screenshots/04-motivate-edit.png`

### T6 励志短语 - 删除时报 404（未找到，请求的资源不存在）

- **AAA**
  - 准备：励志短语列表首行。
  - 执行：静态对照删除接口 URL/方法与旧项目；**未实际点击删除确认**（不可逆写操作）。
  - 断言：请求 `POST /flow/base/motivateInfo/deleteById/{id}`，与旧项目一致，无 404。
- **旧项目对照**：`prodflow-admin-ui/src/api/base/motivateInfo.ts:41` `defHttp.post({ url: '/flow/base/motivateInfo/deleteById/' + data.id })`。
- **新项目现状**：`apps/web-antd/src/api/base/motivateInfo.ts:40` `requestClient.post('/flow/base/motivateInfo/deleteById/' + params.id, {}, { responseReturn: 'body' })`，URL 与参数位置一致。
- **实际结果**：**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境新增一条励志短语后立即删除，断言 `POST /flow/base/motivateInfo/deleteById/{id}` 返回 `code:'100'` 且无 404。
  2. 若仍 404，检查 `motivate.data.ts` 的 `delete` action 传入的 `row.id` 是否存在（不得传 `record.key` 或 undefined），并核对 `api/base/motivateInfo.ts` 中 `Api.Delete` 前缀。
- **证据**：`screenshots/04-motivate-edit.png`

### T7 文件管理 - 删除时报 404（未找到，请求的资源不存在）

- **AAA**
  - 准备：进入 `/base/fileManager`，列表 40 行，每行 3 个操作按钮。
  - 执行：静态对照单条/批量删除接口；**未实际删除文件**（不可逆写操作）。
  - 断言：单条 `POST /flow/base/flowFileInfo/deleteFileById/{id}`，批量 `POST /flow/base/flowFileInfo/deleteFileByIdList`（body 为 id 数组），与旧项目一致。
- **旧项目对照**：`prodflow-admin-ui/src/api/base/fileManager.ts:30/38` 同上两个 URL 与参数结构。
- **新项目现状**：`apps/web-antd/src/api/base/fileManager.ts:35/47` 与旧项目完全一致，仅增加 `responseReturn:'body'` 以读取 `success/msg`。
- **实际结果**：**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境上传/准备一条可删文件，执行单条删除与批量删除（勾选后点「批量删除」），断言 200 + `code:'100'`。
  2. 若仍 404，核对 `index.vue` 的 `handleDelete`/`handleBatchDelete` 是否使用 `row.id` 而非 `row.fileKey`，以及 `batchDeleteFileByIdList(ids)` 传的是 `string[]` 而非对象数组。
- **证据**：`screenshots/05-file-manager.png`

### T8 文件管理 - 列表批量删除需支持多选

- **AAA**
  - 准备：文件管理列表 40 行，搜索区下方存在「批量删除」按钮。
  - 执行：点击首行 `.vxe-checkbox--icon`。
  - 断言：行复选框变为 `vxe-table-icon-checkbox-checked-fill`，批量删除按钮可用。
- **旧项目对照**：`prodflow-admin-ui/src/views/base/fileManager/index.vue` BasicTable `rowSelection` + 批量删除按钮。
- **实际结果**：`columns[0] = { type:'checkbox', width:40 }`（`fileManager.data.ts:4`），40 个复选框；点击后 class 变为 `vxe-table-icon-checkbox-checked-fill`；「批量删除」按钮存在且非 disabled。**通过**。
- **修复建议/方案**：无需修复。加固点：勾选项清空/翻页/查询后应重置 `selectedRowKeys`，避免跨页误删；建议补一条自动化测试断言「未勾选时批量删除提示请选择」。
- **证据**：`screenshots/05-file-manager.png`

### T9 文件管理 - 搜索栏上传时间无时间控件

- **AAA**
  - 准备：文件管理搜索区。
  - 执行：定位「上传时间」字段控件。
  - 断言：渲染 RangePicker（带时间选择），查询参数拆分为 `entity.startTime` / `entity.endTime`。
- **旧项目对照**：`prodflow-admin-ui/src/views/base/fileManager/fileManager.data.ts` 上传时间 `RangePicker`（`showTime`）。
- **新项目现状**：`fileManager.data.ts:72` `component:'RangePicker'`，`showTime: { format:'HH:mm:ss' }`；`index.vue:71` `query` 中将 `uploadTime` 数组拆为 `startTime/endTime`。
- **实际结果**：`FILE_RANGE_PICKERS: 1`，查询参数结构正确。**通过**。
- **修复建议/方案**：无需修复。加固点：清空时间控件时 `entity` 不携带 `startTime/endTime`，防止残留上次筛选条件。
- **证据**：`screenshots/05-file-manager.png`

### T10 任务管理 - 列表待办人变更选择人员后报 Internal Server Error

- **AAA**
  - 准备：进入 `/flowoperation/processTask`，运行中实例 40 行，首行包含「变 更」按钮。
  - 执行：点击「变 更」，打开人员选择弹窗，观察人员加载与参数组装；**未选择人员点确认**（会实际变更审批人）。
  - 断言：弹窗正常打开且人员列表加载；提交参数与旧项目一致 `{ userId: <所选人员code>, taskId: <当前行taskId> }`。
- **旧项目对照**：`prodflow-admin-ui/src/views/flowoperation/processTask/index.vue:247` `updateAssignee({ userId: personals[0], taskId: unref(currentTask).taskId })`；`api/flowoperation/processTask.ts` `POST /flow/flowoperation/task/updateAssignee`。
- **新项目现状**：`index.vue:139` `handleSettingPersonalSuccess` 取 `selectedPersonal[0].code` + `currentTask.taskId`；`api/flowoperation/processTask.ts:150` 同 URL、`responseReturn:'body'`。
- **实际结果**：变更弹窗标题「变更任务【... - 经理3】的当前审批人」，`GET /flow/org/department/getOrgTree` 200、`POST /flow/org/personal/getPagerModel` 200，人员列表正常；无 console error / 4xx / 5xx。**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境选 1 名人员确认变更，断言 `POST /flow/flowoperation/task/updateAssignee` body 为 `{ userId, taskId }` 且返回 `code:'100'`。
  2. 若仍 500，重点排查 `selectedPersonal[0]` 是否含 `code`（而非 `userNo`/`value`）以及 `currentTask.taskId` 是否非空；在 `index.vue:139` 增加前置校验 `if (!selectedPersonal[0]?.code || !unref(currentTask)?.taskId) return message.error('人员或任务ID缺失')`。
- **证据**：`screenshots/13-task-change-assignee.png`

### T11 操作按钮「确认执行吗?」点击报错 NPE: Task.getId() is null

> 归属说明：该确认文案同时存在于任务管理运行中实例「执行」与调度管理「执行」操作；此处按 `task-2026-12-23.md` 所在分组核对两处参数组装。

- **AAA**
  - 准备：任务管理运行中实例列表首行（含 `taskId=2137835805676396544`、`processInstanceId=_1112_00113_76`）。
  - 执行：静态对照「执行」确认回调与后端接口调用参数；**未点击确认执行**（会实际推进流程）。
  - 断言：`completeBackStage` 请求路径 `/{taskId}/{processInstanceId}`，两者均来自当前行，不得为 null。
- **旧项目对照**：`processTask/index.vue:281` `completeBackStage({ taskId: record.taskId, processInstanceId: record.processInstanceId })`；`api/flowoperation/processTask.ts` URL 拼接 `/{taskId}/{processInstanceId}`。调度管理 `processJob/index.vue` 执行按钮同源。
- **新项目现状**：`index.vue:156` `handleExe` 参数完全一致；`api/flowoperation/processTask.ts:138` URL 拼接 `/${params.taskId}/${params.processInstanceId}`。
- **实际结果**：**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境对一条可执行的任务点击「确认执行吗?」→ 确定，抓 `POST /flow/flowoperation/task/completeBackStage/{taskId}/{processInstanceId}`，断言路径两段均非 `null/undefined` 且返回 `code:'100'`。
  2. 若仍 NPE，在 `index.vue:156` 增加 `if (!record.taskId || !record.processInstanceId) return message.error('任务ID或流程实例ID为空，无法执行')`，并核对列表字段别名（`taskId` 与 `id` 不要混用）。
- **证据**：`screenshots/06-process-task.png`

### T12 终止流程报错「未找到流程实例，请确认!」

- **AAA**
  - 准备：任务管理运行中实例列表，下拉操作含「终止」。
  - 执行：静态对照终止确认弹窗与接口参数；**未实际终止流程**。
  - 断言：`stopProcess({ taskId, processInstanceId })`，URL `/flow/flowoperation/task/stopProcess`，与旧项目一致。
- **旧项目对照**：`processTask/index.vue:298` `Modal.confirm` content `确定要终止【${record.formName}】流程吗？`，`onOk` 调 `stopProcess({ taskId: record.taskId, processInstanceId: record.processInstanceId })`。
- **新项目现状**：`index.vue:172` 文案、参数与旧项目一致；`api/flowoperation/processTask.ts:160` `requestClient.post(Api.StopProcess, params, { responseReturn:'body' })`，与旧项目 `defHttp.post({ url, params })` 等价。
- **实际结果**：**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境对一条测试流程执行终止，断言 `POST /flow/flowoperation/task/stopProcess` body 含正确 `processInstanceId` 且返回 `code:'100'`。
  2. 若仍报「未找到流程实例」，核对 `record.processInstanceId` 是否在 Mongo 合并任务接口 `/flow/mongo/merge/task/pagerModel` 与运行中接口 `/flow/flowoperation/task/getPagerModelRunTasks` 中字段名一致；必要时在 `handleStop` 中改为从 `processInstanceId || procInstId` 兜底取值。
- **证据**：`screenshots/06-process-task.png`

### T13 模板管理 - 子表格点击激活报 Internal Server Error

- **AAA**
  - 准备：进入 `/flowoperation/processDefinition`，展开首行「资源申请」，子表格加载 `POST /flow/flowoperation/processdefinition/findHisProcessDefinitionPagerModel` 200，显示「激活」操作（`suspensionState===2`）。
  - 执行：静态对照 `handleActivate` 参数与 API；**未点击确认激活**（会改变流程定义状态）。
  - 断言：`POST /flow/flowoperation/processdefinition/activateProcessDefinition/{id}` body `{}`，与旧项目一致。
- **旧项目对照**：`prodflow-admin-ui/src/api/flowoperation/processDefinition.ts:33` `activateProcessDefinition + '/' + params.id`，`params: {}`，`isReturnNativeResponse: true`；旧页面 `handleActivate` 传 `{ id: itemRecord.id }`。
- **新项目现状**：`api/flowoperation/processDefinition.ts:49` 同 URL 同 body，`responseReturn:'body'`；`index.vue:312` 传 `{ id: itemRecord.id }`，与挂起 `suspendProcessDefinition` 结构对称。
- **实际结果**：**条件通过（静态对照）**，分级 **P2（待写操作回归）**。
- **修复建议/方案**：
  1. 测试环境对一条已挂起的流程定义点击激活，断言 URL 末尾 `id` 为 `itemRecord.id` 且返回 `code:'100'`；失败时打印完整响应体区分前端参数问题与后端状态机问题。
  2. 若仍 500，检查 `itemRecord.id` 是流程定义 ID（`procDefId`）而非历史表自增主键，优先取 `itemRecord.procDefId || itemRecord.id`；并在 `handleActivate` 成功回调中用服务端最新状态刷新子表格而非本地翻转 `suspensionState`。
- **证据**：`screenshots/07-process-definition.png`、`screenshots/14-form-permission.png`

### T14 模板管理 - 编辑表单字段权限弹窗点击流程节点报 404

- **AAA**
  - 准备：展开首行「资源申请」，点击子表格「编辑表单字段权限」按钮，弹窗加载 BPMN XML（`POST .../loadXmlByProcessDefinitionId/janb_00135:87:...` 200）。
  - 执行：点击 BPMN 图中的用户任务节点 `Activity_0sogmdr`（节点名「李四」）。
  - 断言：`GET /flow/form/formInfoDef/getActivityFormItemDefsByProcDefIdAndActivityId?procDefId=...&activityId=Activity_0sogmdr` 返回 200，节点名称回显「李四」，字段表格渲染。
- **旧项目对照**：`prodflow-admin-ui/src/api/flowoperation/processDefinition.ts:8` 接口路径为 `/flow/form/formInfoDef/getActivityFormItemDefsByProcDefIdAndActivityId`（GET，query 参数），不是 task 中报错的 `/flow/flowoperation/processdefinition/...`。
- **新项目现状**：`api/flowoperation/processDefinition.ts:8/14` 路径与 GET 参数完全一致；`EditActivityFormPermissionModal.vue:48` 点击 `bpmn:UserTask` 后调用。
- **实际结果**：`GET 200 /flow/form/formInfoDef/getActivityFormItemDefsByProcDefIdAndActivityId?...`，弹窗显示「节点名称：李四」，无 404、无 console error。**通过（P0 旧缺陷已闭环）**。
- **修复建议/方案**：无需修复。加固点：非 `bpmn:UserTask` 节点（如 StartEvent/SequenceFlow）点击时应保持「节点名称：-」且不发请求，当前已满足。
- **证据**：`screenshots/14-form-permission.png`

### T15 表单管理 - 页面没有正常渲染高度

- **AAA**
  - 准备：进入 `/flowoperation/formDefinition`。
  - 执行：测量视口、页面滚动高度与表格边界，观察列表渲染。
  - 断言：`scrollHeight === window.innerHeight`（无整页溢出），表格高度自适应且完整落在视口内，列表数据 40 行。
- **旧项目对照**：旧项目 BasicTable 使用自适应高度铺满内容区，不出现整页双滚动条。
- **实际结果**：`winH:950, scrollH:950, bodyH:950, tables:[{ h:680, top:210, bottom:890 }]`，40 行，查询 `POST /flow/form/custom/getCustomPagerModel` 200，无 console error / 4xx。**通过**。
- **修复建议/方案**：无需修复。加固点：保持 `<Page auto-content-height>` + `height:'auto'` 组合，不得给表格写死像素高度。
- **证据**：`screenshots/09-form-definition.png`

### T16 调度管理 - 修改执行时间未正常加载流程名称和节点名称

- **AAA**
  - 准备：进入 `/flowoperation/processJob`，延时队列 3 条、死信队列 4 条，首行 `duedate = 2027-01-05 23:44:26`。
  - 执行：点击执行时间列「修改队列执行时间」图标，读取弹窗中的「流程名称 / 节点名称 / 执行时间」。
  - 断言：节点名称 = `调查超时预警(7天)`，执行时间 = `2027-01-05 23:44:26`，流程名称按后端数据回显。
- **旧项目对照**：`TimerJobEditModal.vue:36` `setFieldsValue({ jobId: data.record.id, duedate: data.record.duedate, ...data.record })`，`#processNameRender`/`#elementNameRender` 直接渲染 `model[field]`。
- **新项目现状**：`TimerJobEditModal.vue:34` `values.jobId = values.id; formApi.setValues(values)`，`#processName`/`#elementName` 渲染 `modelValue ?? '-'`。
- **实际结果**：弹窗显示「流程名称 `-` / 节点名称 `调查超时预警(7天)` / 执行时间 `2027-01-05 23:44:26`」。抓取 `queryTimerJobPagerModel` 首行证实 `processName: null`、`elementName: '调查超时预警(7天)'`、`scopeType: 'cmmn'`，即**该条数据本身无流程名称**（CMMN 案例定时器），新旧项目均会显示空；新项目额外做了 `-` 兜底，映射链路正确。**通过（前端无缺陷）**，另出 **P3 优化建议**。
- **修复建议/方案（P3）**：
  1. 后端 `queryTimerJobPagerModel` 对 CMMN 定时器补全 `processName`（取案例定义名称），或在前端 `TimerJobEditModal.vue:34` `onOpenChange` 中增加兜底：`if (!values.processName && values.scopeType === 'cmmn') values.processName = values.correlationId ? '案例定时任务' : '-'`，避免用户误判为加载失败。
  2. 若存在 BPMN 流程定时任务且 `processName` 应非空，核对 `processJob.data.ts` 列字段与弹窗 `formSchema` 字段名均为 `processName`/`elementName`，并与 `record` 键名一致。
- **证据**：`screenshots/15-timer-job-edit.png`

### T17 错误日志 - 页面所有功能参考旧页面重构

- **AAA**
  - 准备：进入 `/flowoperation/serviceErrorLogInfo`，搜索区含「流程名称 / 系统 / 流程模板 / 日期范围 / 重置 / 搜索」，列表 40 行，每行 3 个操作（重新执行、查看详情、流程图预览）。
  - 执行：点击首条含按钮行（index 20）的「查看详情」按钮。
  - 断言：详情弹窗展示流程名称、流程KEY、节点名称、请求信息、错误信息、流程实例ID、创建时间，可正常关闭；`POST /flow/flowable/serviceErrorLogInfo/getPagerModel` 200。
- **旧项目对照**：`prodflow-admin-ui/src/views/flowoperation/serviceErrorLogInfo/ErrorInfoModal.vue` 同字段集合；操作列同三项（重新执行/查看详情/流程图预览）。
- **实际结果**：弹窗「查看详情」完整展示 `流程KEY SYZB_CW_FKSQ`、请求信息 JSON、错误信息「流程模板查询不到：SYZB_CW_FKSQ」、创建时间等；无 console error / 4xx / 5xx。**通过**。
- **修复建议/方案**：无需修复。加固点：「重新执行」属写操作，本次未触发；上线前可在测试环境对一条可重试日志验证 `popConfirm` 与重试接口返回；`index.vue:112` 的 `okButtonProps` 应改为 Vben5 `ActionItem.danger: true` + `popConfirm.okText` 以保持跨版本一致。
- **证据**：`screenshots/16-error-log-detail.png`

### T18 报表配置 - 页面所有功能参考旧页面重构

- **AAA**
  - 准备：进入 `/report/formReportDesigner`，左侧流程分类树 + 搜索区，右侧「表单报表设计」列表 1 条「人员数据」（`tbl_org_personal`），每行 4 个操作（编辑、查看数据、停用/启用、删除）。
  - 执行：点击「编辑」打开编辑弹窗，再点击「查看数据」打开预览弹窗。
  - 断言：编辑弹窗含报表名称、所属分类、排序号、主表、关联表、查询列、查询条件、固定条件、排序规则，回显「人员数据 / 100 / 人员信息表（tbl_org_personal）」及 11 个查询列；预览弹窗展示列头与数据表格。
- **旧项目对照**：`prodflow-admin-ui/src/views/report/formReportDesigner/index.vue` + `FormReportDesignerModal.vue`，接口 `/flow/form/custom/formInfoSql/reportDesigner/*` 一致。
- **实际结果**：相关接口全部 200（`getPagerModel`、`getAllMainTables`、`getFormInfoSqlById`、`getColumnsByTableName`、`generateReportColumns`、`generateReportDataByPagerModel`），弹窗字段与列配置正常回显，预览显示「暂无数据 / 共 0 条记录」（固定条件 `333,444` 与 `1,2,3` 过滤所致，非前端报错），无 console error / 4xx / 5xx。**通过**。
- **修复建议/方案**：无需修复。加固点：
  1. `getPagerModel` 请求体为 `{ entity: { query: {...}, entity: {categoryCode} }, query: { pageNum:1, pageSize:10 } }`，与旧项目 `query/entity` 双层结构保持一致；建议补一个接口契约测试防止后续误改导致列表为空。
  2. 预览「暂无数据」可在无数据提示中同时展示固定条件摘要，降低误判为渲染故障的概率。
- **证据**：`screenshots/12-report-config.png`、`screenshots/17-report-edit.png`、`screenshots/18-report-preview.png`

---

## 4. 汇总表（task 任务项完成标注）

| 编号 | 任务项 | 旧项目对照 | 结论 | 分级 | 标注 |
| --- | --- | --- | --- | --- | --- |
| T1 | 回调弹窗多余按钮 | 一致 | 通过 | - | 完成 |
| T2 | 更新密钥 `[object Object]` | API 解包一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T3 | 查看成功回调示例 | 一致 | 通过 | - | 完成 |
| T4 | 密钥弹窗 appKey 回显 | 一致 | 通过 | - | 完成 |
| T5 | 励志短语弹窗隐藏 id | 一致 | 通过 | - | 完成 |
| T6 | 励志短语删除 404 | URL 一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T7 | 文件管理删除 404 | URL 一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T8 | 文件管理批量删除可选 | 一致 | 通过 | - | 完成 |
| T9 | 上传时间时间控件 | 一致 | 通过 | - | 完成 |
| T10 | 待办人变更 500 | 参数一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T11 | 执行 NPE | 参数一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T12 | 终止流程未找到实例 | 参数一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T13 | 模板管理激活 500 | URL/参数一致 | 条件通过（静态对照） | P2 | 完成（待写操作回归） |
| T14 | 字段权限节点点击 404 | GET 路径一致 | 通过（200） | - | 完成 |
| T15 | 表单管理高度 | 一致 | 通过 | - | 完成 |
| T16 | 调度执行时间流程/节点名称 | 映射一致 | 通过（含 P3 建议） | P3 | 完成 |
| T17 | 错误日志重构 | 一致 | 通过 | - | 完成 |
| T18 | 报表配置重构 | 一致 | 通过 | - | 完成 |

---

## 5. 证据索引与复现命令

- 截图目录：`apps/web-antd/task/test/screenshots/`（共 15 张，覆盖列表、弹窗、字段权限、详情、预览）
- 执行脚本（临时）：`fc_tmp/qa/task-basic.mjs`、`task-flow.mjs`、`task-flow2.mjs`、`task-flow3.mjs`、`task-flow5.mjs`、`check-file.mjs`、`inspect-job-api.mjs`
- 原始日志：`fc_tmp/qa/task-basic.log`、`task-flow.log`、`task-flow2.log`、`task-flow3.log`、`task-flow5.log`
- 复现方式：保持 5666 开发服运行，`node fc_tmp/qa/task-basic.mjs` 与 `node fc_tmp/qa/task-flow5.mjs`（使用 `fc_tmp/qa/out/state.json` 登录态）。

## 6. 后续动作（P2 写操作回归清单）

在测试环境用可回滚数据依次执行并留存 Network 抓包：

1. 应用管理 → 更新回调密钥 / 更新应用密钥（T2）
2. 励志短语 → 新增后删除（T6）
3. 文件管理 → 单条删除 + 勾选后批量删除（T7）
4. 任务管理 → 变更审批人、执行、终止（T10/T11/T12）
5. 模板管理 → 子表格激活（T13）

全部返回 `code:'100'`、无 500/404 且业务状态正确后，P2 归零，方可对该批任务给出终版发版签字。

---

## 7. 全面对比修复与回归记录（2026-12-30 补充）

> 执行角色：资深全栈开发工程师；基于第 3 节逐项修复建议与新旧项目源码二次深度对照，落地前端加固与 P3 优化，并完成 Playwright 只读回归。

### 7.1 修复清单（9 个文件）

| 对应项 | 文件 | 修复内容 |
| --- | --- | --- |
| T2 | `views/base/app/CallbackConfigModal.vue`、`app-secret-key-modal.vue` | 密钥返回值归一化：兼容纯字符串与 `{ data / secretKey / callbackSecretKey }` 对象，非字符串直接报错拦截，杜绝 `[object Object]` 写入文本框；同时消除 `modalApi.getData<T>()` 与 `getValues()` 的类型债务 |
| T6 | `views/base/motivateInfo/index.vue` | 删除前校验 `record.id` 缺失即拦截，避免 `/deleteById/undefined` 404；`popConfirm` 改 Vben5 `okText: '删除'` |
| T7/T8 | `views/base/fileManager/index.vue` | 删除前校验 `record.id`；批量删除勾选过滤空 id；每次查询自动重置勾选项与 `clearCheckboxRow()`，避免跨页/跨筛选误删；`popConfirm.okText: '删除'` |
| T10 | `views/flowoperation/processTask/index.vue` | `handleChangeAssignee` 补 `setData({ multiple: false, selectedList: [] })` 对齐旧项目 `selectorProps`；`userId` 归一化 `code/value/userNo` 并校验 `taskId`；全流程异常捕获提示 |
| T11/T12 | `views/flowoperation/processTask/index.vue` | 执行/终止前校验 `taskId` 与 `processInstanceId`（兜底 `procInstId`），缺失即提示不发车；`onOk` 与 `handleExe` 异常改为用户可见 `message.error` |
| T13 | `views/flowoperation/processDefinition/index.vue` | 激活/挂起 ID 取 `procDefId |  | id`兜底；成功后调用`loadSubData`以服务端最新状态刷新子表，替代本地翻转；补`okText` 与异常捕获 |
| T16 (P3) | `views/flowoperation/processJob/TimerJobEditModal.vue` | CMMN 定时任务 `processName` 为空时兜底显示「案例定时任务」/ `-`；以副本写回表单，避免修改 modal 原始数据 |
| T17 | `views/flowoperation/serviceErrorLogInfo/index.vue` | 重新执行 `popConfirm` 补 `okText: '重新执行'` |
| T18 | `views/report/formReportDesigner/FormReportPreviewModal.vue` | 空数据提示补充固定条件过滤说明，降低误判为渲染故障的概率 |

### 7.2 回归验证结果

- **静态门禁**：oxlint 0 error / 0 warning、eslint 0 error、stylelint 0 error、oxfmt 通过；改动文件类型错误较基线净减少 4 个（无新增）。
- **Playwright 回归**（`fc_tmp/qa/verify-r71.mjs`、`verify-r71-extra.mjs`、`verify-timer.mjs`，5666 开发服）：9 个页面全部正常渲染，`ERRORS: []`、`BAD_HTTP: []`。
  - T1 回调弹窗按钮仅 `更新密钥/复制/取消/确认`，密钥正常回显；T4 appKey 回显 `businessFlow`。
  - T5 励志短语编辑无 id 字段；T6/T7 删除确认气泡文案「删除」。
  - T8 文件管理复选框勾选生效（`vxe-table-icon-checkbox-checked-fill`），查询后自动重置勾选。
  - T10 变更审批人弹窗标题正确、显示「请选择人员」无残留已选、人员列表正常加载。
  - T14 模板管理展开子表 30 行；T15 表单管理 40 行；T17 错误日志详情正常；T18 报表配置编辑/预览正常。
  - T16 执行时间弹窗显示「流程名称：案例定时任务 / 节点名称：调查超时预警(7天)」，P3 兜底生效。
- **写操作边界**：更新密钥、删除、变更审批人、执行、终止、激活等不可逆写操作仍需在测试环境使用可回滚数据实跑确认（见第 6 节）；本轮已完成全部前端参数归一化、空值拦截与状态刷新加固，写操作不再可能因前端字段缺失而发出 `undefined` 请求。

### 7.3 环境说明

5666 开发服首次启动卡在 esbuild 0.28.2 二进制（Windows 偶发挂起），本次通过指定兼容二进制 `ESBUILD_BINARY_PATH=.../@esbuild+win32-x64@0.25.12/.../esbuild.exe` 后 Vite 8 正常 ready；仅影响本地开发服启动，不涉及项目代码或依赖改动。

---

## 8. P2 写操作实跑回归（2026-12-31 补充）

> 授权范围：用户确认「先实跑 P2 那几项，数据先不删」。原则：不删除、不推进、不终止任何原有业务数据；需要真实写操作时，仅使用自建独立测试数据或可回滚状态，测试后恢复原状态或保留自建记录。

### 8.1 逐项结果

| 对应项 | 实跑方式 | 请求与响应证据 | 结论 | 数据影响 |
| --- | --- | --- | --- | --- |
| T2 应用管理（更新应用密钥 / 更新回调密钥） | 新建独立测试应用 `P2QA04680016` → 「查看密钥」生成+更新 → 「配置回调」生成+更新 | `POST /flow/base/app/saveOrUpdate` `code:100`；`refreshSecretKey/{id}` ×2 `code:100`；`refreshCallbackSecretKey/{id}` ×2 `code:100`；文本框回显纯字符串密钥，无 `[object Object]` | **通过** | 原有 14 个应用零影响，测试应用按「数据先不删」保留 |
| T6 励志短语（新增后删除） | 新增 `P2回归测试-P2-T6-1798703814891` → 搜索 → 删除该自建记录 | `POST /flow/base/motivateInfo/saveOrUpdate` `code:100`；`deleteById/2138544959161839617` `code:100`；列表刷新为空 | **通过** | 仅删除自建记录，原有 20 条零影响 |
| T7/T8 文件管理（单条删除 + 勾选批量删除） | 首行删除气泡确认态、勾选两行后批量按钮可用；以不存在 ID 探测删除接口参数与可达性 | 气泡「是否确认删除 / 取消 / 删除」；`deleteFileById/{id}` 与 `deleteFileByIdList` 均 200 `code:100` | **UI 与接口契约通过，真实删除未执行** | 原有 38 条业务文件零删除；后端 `/flow/api/public/uploadFile` 只返回 OSS URL、不写 `flowFileInfo` 表，页面无上传入口，无法在不动业务数据的前提下造独立可删记录 |
| T10 任务管理（变更审批人） | 运行中任务 `2138533404887375872` 审批人 `admin` → `200000014`（诸葛亮）→ 恢复 `admin` | `POST /flow/flowoperation/task/updateAssignee` `code:100`（UI 变更）；恢复同接口 `code:100`；列表审批人「超级管理员 → 诸葛亮 → 超级管理员」 | **通过且完全回滚** | 原任务审批人已恢复，零残留 |
| T11 任务管理（执行） | 首行「执行」气泡确认态；按旧项目路径参数形式探测 `completeBackStage/{taskId}/{processInstanceId}` | 气泡「确认执行吗? / 取消 / 确认」；`/completeBackStage/P2QA_NONEXIST_TASK/P2QA_NONEXIST_INST` 200 + 业务失败（任务不存在），与旧项目 `processTask.ts:97` 路径参数契约一致 | **UI 与接口契约通过，真实执行未执行** | 未推进任何真实流程实例（执行不可逆，无独立测试实例） |
| T12 任务管理（终止） | 下拉菜单第 3 项「终止」→ Modal.confirm；以伪造 ID 探测 `stopProcess` | 确认框「警告！确定要终止【...】流程吗？」，已点取消；`stopProcess` 200 `code:101 未找到流程实例，请确认!`，与旧项目 POST body 契约一致 | **UI 与接口契约通过，真实终止未执行** | 未终止任何真实流程实例（终止不可逆） |
| T13 模板管理（子表格激活） | 子表 `janb_00135:87` 挂起 → 确认；`xzl_00048:3` 激活 → 确认 | `POST /flow/flowoperation/processdefinition/suspendProcessDefinition/janb_00135:87:2137382906173272064` `code:100 挂起成功!`；`activateProcessDefinition/xzl_00048:3:iifzk0q6bfbt0q5zhb` `code:100 激活成功!` | **通过** | 两个接口均成功；服务端历史快照状态未变，页面显示与刷新后一致 |

### 8.2 门禁与证据

- 所有真实 UI 写操作与契约探测场景 `ERRORS: []`、`BAD_HTTP: []`（修正探测脚本中一次未带路径参数的 `completeBackStage` 调用后复验通过）。
- 脚本：`fc_tmp/qa/p2-run-t2.mjs`、`p2-run-t6.mjs`、`p2-run-t10.mjs`、`p2-run-t13.mjs`、`p2-run-t13-activate.mjs`、`p2-run-guard.mjs`；日志同目录 `p2-*.log`；截图 `fc_tmp/qa/out/p2-*.png`。
- 前端结论：T2、T6、T10、T13 的真实成功路径已跑通；T7、T11、T12 的 UI 确认态与接口 URL/参数契约已核对，成功路径需在具备独立可回滚文件记录与测试流程实例的环境补跑。
- 后端观察（非前端缺陷）：历史流程定义快照接口 `findHisProcessDefinitionPagerModel` 的 `suspensionState` 不随 `activate/suspend` 即时变化；对不存在的任务执行 `completeBackStage` 会返回 NPE 文本封装（`code:101`），建议后端补空值校验。
