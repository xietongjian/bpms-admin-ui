# apps/web-antd 全功能系统性测试任务清单

> 日期：2026-12-26
> 范围：`apps/web-antd` 全部菜单页面、隐藏页面、核心鉴权/个人中心页面、公共弹窗/抽屉/组件及接口交互。
> 目标：逐页、逐功能、逐操作验证，不遗漏任何已实现功能；发现问题时记录「页面路径 + 操作步骤 + 请求地址 + 请求参数 + 响应/控制台报错」。

## 测试约定

- 勾选方式：`[ ]` 未测试 / 未通过，`[x]` 已测试通过；失败请另起子项记录现象、期望、接口与截图。
- 通用回归项（下文各页面默认都要覆盖，除非页面无该能力）：
  - [ ] U1 页面正常渲染：无白屏、无控制台报错、表格/树/图表高度正常、无横向溢出
  - [ ] U2 查询区：输入查询、下拉/树选择、日期范围、回车查询、重置、折叠/展开
  - [ ] U3 列表：分页、页码切换、每页条数、排序/列宽调整、空数据、加载态、接口异常提示
  - [ ] U4 新增/编辑：弹窗/抽屉打开、数据回显、必填与格式校验、保存成功刷新、取消/关闭/重复提交
  - [ ] U5 删除/批量操作：单条删除确认、批量删除、多选/全选、删除后刷新与提示
  - [ ] U6 详情/预览/导出：弹窗/抽屉/新窗口打开、数据正确、关闭后状态重置、文件下载成功
  - [ ] U7 权限：无权限隐藏按钮或 403，权限标识与菜单 state/sn 匹配
  - [ ] U8 接口：请求方法、URL、query/entity 参数结构、字段名与旧项目及后端一致，无 500/404
- 环境：节点 `>=22.18`，pnpm；开发服 `pnpm dev:antd`（端口 5666）；接口基址 `/dragon-api`（生产 `/dragon-admin-api`）；业务成功码 `'100'`。
- 数据准备：准备至少 1 个管理员、1 个普通角色、1 个无权限账号；准备公司/部门/岗位/人员/角色/表单/流程模型/流程实例/待办/已办/公告/新闻等基础数据。

---

## 1. 全局与核心页面（_core / 布局 / 鉴权）

### 1.1 登录与认证
- [ ] 账号密码登录：空值校验、错误密码提示、验证码（若开启）、回车登录、登录成功跳转首页
- [ ] 扫码登录：二维码加载/过期刷新/扫码成功登录/切换账号登录
- [ ] 注册：字段校验、提交成功提示、注册后登录
- [ ] 忘记密码：手机号/邮箱校验、验证码、重置密码流程
- [ ] 滑块验证组件：拖动验证、刷新、失败重试
- [ ] 登录态持久化、刷新页面保持登录、退出登录清理 token 并回到登录页
- [ ] Token 过期/刷新：刷新 token 成功重放、刷新失败弹窗或退出登录（401 拦截）
- [ ] 登录页记住我/租户/其它配置项（如页面存在）

### 1.2 个人中心（_core/profile 与 /privilege/account/setting）
- [ ] 个人中心首页：头像、基础信息、路由 tab 正常
- [ ] 基础设置：修改头像/昵称/手机号/邮箱等，校验与保存
- [ ] 密码设置：原密码/新密码/确认密码校验，修改成功与失败提示
- [ ] 安全设置：二次验证/绑定项（如 MFA、验证器、安全手机）开启、关闭、校验
- [ ] 通知设置：各类通知开关保存、刷新后回显
- [ ] 个人中心-账号设置页面（`/privilege/account/setting/index`）三个 tab 与保存逻辑

### 1.3 异常与兜底页
- [ ] 403 无权限页：内容显示、返回首页
- [ ] 404 页面不存在：路由兜底、返回首页
- [ ] 500 页面、离线 offline 页面、Coming Soon 页面按路由/配置可正常展示
- [ ] 关于页 `_core/about` 信息展示

### 1.4 布局与导航
- [ ] 左侧菜单：展开/收起、多级菜单、搜索菜单、隐藏菜单不显示、禁用/删除菜单不生成
- [ ] 顶部区域：面包屑、标签页（刷新当前/关闭其他/关闭全部）、全屏、搜索、通知、用户下拉
- [ ] 菜单权限：不同角色登录后菜单与旧项目 `tbl_privilege_module` 一致，`show_status`、`status`、`del_flag` 过滤正确
- [ ] 路由：hash 模式访问、刷新当前页、外链/内嵌 iframe 菜单
- [ ] 主题/国际化/布局配置（若启用）：切换主题、语言、暗色模式及刷新保持
- [ ] 统一请求错误提示、loading、模态框/抽屉层级与关闭

---

## 2. 工作台

### 2.1 工作台 `/dashboard/workbench/index`
- [ ] 页面整体渲染：顶部 WorkbenchHeader、轮播 BannerInfo/DynamicCarousel、快捷导航 QuickNav
- [ ] 待办中心 TodoCenter：列表加载、点击跳转办理、分页/加载更多
- [ ] 动态信息 DynamicInfo/DynamicList、公告 NoticeInfo 预览弹窗 NoticePreviewModal
- [ ] 新闻预览 NewsPreviewModal、消息通知
- [ ] 日历卡片 CalendarCard：日期切换、日程显示、点击跳转
- [ ] 流程统计 ProcessStatistics、成长卡片 GrowCard、常用系统 CommonSystem
- [ ] 我的系统设置弹窗 MySystemSettingModal：已添加应用增删改、保存与回显
- [ ] 工作台布局容器 WorkbenchLayoutContainer / 布局配置弹窗（若入口开放）：组件拖拽/显示隐藏/保存

### 2.2 流程 BI `/dashboard/analysis/index`
- [ ] 顶部统计卡片 GrowCard 数据/趋势渲染
- [ ] 流程分析卡片 ProcessAnalysis、实例与任务分析 InstAndTaskAnalysis、Top 分析 ProcessTopAnalysis
- [ ] 图表 SalesProductPie、SiteAnalysis、TopTaskAnalysis、VisitAnalysis、VisitAnalysisBar、VisitRadar、VisitSource
- [ ] 图表切换/时间范围切换/无数据兜底/自适应 resize
- [ ] 接口数据异常时 loading 与错误提示

### 2.3 其他 Dashboard 路由（平台内置）
- [ ] `/dashboard/analytics` 数据分析页各图表卡片与访问统计
- [ ] `/dashboard/workspace` 工作区页面渲染

---

## 3. 流程频道 `/process`

### 3.1 发起流程 `/process/launch/index`
- [ ] 流程分类切换、流程列表/卡片加载、搜索
- [ ] 发起按钮权限、点击打开 LaunchModal、表单渲染与提交
- [ ] 流程申请表单必填/校验/附件上传/保存与提交成功
- [ ] 空分类/无模型/加载失败提示

### 3.2 我的待办 `/process/todo/index`
- [ ] 查询区：流程标题、发起人、时间范围等查询与重置
- [ ] 列表分页、排序、状态列、当前处理人展示
- [ ] 操作：办理/审批（同意、驳回、退回、加签、转办、自定义审批人、选人、指定节点等）
- [ ] 审批按钮组件 ActionButtons/ApproveActionButtons 按节点与权限显示
- [ ] 审批记录 ApprovalHistory/CurrentApprover 查看
- [ ] 表单预览、流程图查看、打印、批量操作（如有）
- [ ] 审批后列表刷新、状态变更

### 3.3 我的已办 `/process/haveDown/index`
- [ ] 查询、分页、列表字段展示
- [ ] 查看办理记录、查看表单/流程图/审批历史
- [ ] 撤回/重新办理等操作（若页面提供）

### 3.4 我发起的 `/process/launched/index`
- [ ] 查询、分页、流程状态/当前节点显示
- [ ] 查看流程详情、撤销/终止/催办等操作（按按钮实际提供）
- [ ] 导出表单 Excel 弹窗 ExportFormExcelModal：字段选择、导出下载
- [ ] 查看表单/审批记录/流程图、流程标题修改

### 3.5 站内信 `/siteMessage/list`
- [ ] 列表加载、分页、未读/已读状态、单条已读
- [ ] 标识已读/全部已读、删除、查看消息详情
- [ ] 点击消息跳转业务详情

### 3.6 公告中心 `/portal/front/notice/list`
- [ ] 公告分类/搜索/分页、列表与详情查看
- [ ] 附件预览与下载、已读状态
- [ ] 公告套头/红头展示 NoticeRedTitle

### 3.7 新闻中心 `/portal/front/news/list`
- [ ] 新闻分类/搜索/分页、列表与详情
- [ ] 图片/富文本展示、附件下载

### 3.8 数据台账 `/process/processFormData/index`
- [ ] 列表查询/分页/表单数据展示
- [ ] 查看表单详情、编辑表单数据 FormDataEditModal
- [ ] 修改流程标题 EditProcessTitleModal：回显与保存
- [ ] 流程预览 BpmnPreviewModal、流程状态/节点显示

### 3.9 流程分析 `/process/report/*`
- [ ] 流程效率 `/process/report/efficiency/index`：时间/公司等筛选、各图表（CompanyEfficiency、DeptEfficiency、DeptQuality、EnterpriseEfficiency、ProcessEfficiencyTop10、ProcessVolume）加载与联动
- [ ] 部门流程效率 `/process/report/deptEfficiency/index`：部门树/筛选、DeptEfficiencyNode、DeptProcessEfficiency、DeptQuality、EnterpriseEfficiency、ProcessEfficiencyTop10、ProcessVolume 渲染
- [ ] 图表空数据、加载失败、切换条件重新查询、窗口缩放自适应

---

## 4. 流程梳理 `/bpm`

### 4.1 业务流程主页 `/bpm/bpmHome/index`（隐藏）
- [ ] 页面卡片：BpmInfo、CalendarCard、DynamicInfo、ProjectCard、QuickNav、SaleRadar、WorkbenchHeader
- [ ] 各卡片数据加载、跳转、交互与空数据

### 4.2 流程架构 `/bpm/framework/index`
- [ ] 左侧流程架构树 BpmFrameWorkTree：加载、搜索、展开/收起、右键/工具栏操作
- [ ] 架构详情 FrameworkDetail：基本信息、关联流程、下载/导出
- [ ] 新增/编辑架构弹窗、业务流关联弹窗 BusinessflowModal、上传弹窗 FrameworkUploadModal
- [ ] 进入设计器 `/bpm/framework/designer/index`：拖拽建模、保存、发布/校验、画布缩放、流程设计组件 ProcessDesignerFrame/ProcessDesignerModal
- [ ] 层级展开、删除/移动节点、刷新后回显

### 4.3 业务建模 `/bpm/businessFlow/index`
- [ ] 左侧业务分类/流程树、搜索、分页列表
- [ ] 新增/编辑/删除业务流、状态/版本展示
- [ ] 业务流程详情 BusinessFlowDetail：详情 tab、表单/流程图/版本/关联信息
- [ ] 申请表单页 ApplyForm、申请弹窗 BusinessFlowApplyModal/BusinessFlowApplyFormModal
- [ ] 授权设置 AuthSettingModal：人员/部门/角色选择与保存
- [ ] 发起/预览/导出等操作按钮与权限

### 4.4 业务关联 `/bpm/businessFlowModelinfo/index`
- [ ] 列表查询、分页、关联关系展示
- [ ] 新增/编辑关联、选择业务流程/模型、删除与批量操作

### 4.5 制度管理 `/institution/*` 与旧入口 `/bpm/institution*`（菜单存在时）
- [ ] 制度分类 `/institution/institutionClassification/index`：分类树、新增/编辑/删除 ClassificationModal、搜索
- [ ] 制度管理 `/institution/institutionManagement/index`：列表查询、分页、新增/编辑 InstitutionModal、附件上传/预览/下载、发布/停用/删除
- [ ] 左侧制度分类树 institutionCategoryTree 联动筛选
- [ ] 旧菜单 `/bpm/institutionManagement/index`、`/bpm/institutionClassification/index` 若出现需验证是否正常或按配置隐藏

### 4.6 流程梳理附加页面（菜单未列但源码存在）
- [ ] `/bpm/flowprocess`（流程制度/流程体系，根据实际菜单）：列表、增删改 FlowProcessModal

---

## 5. 流程建模 `/procModeling`

### 5.1 表单流程 `/form/custom/modelInfo/index`
- [ ] 左侧分类树/模型列表、查询、分页、状态与版本展示
- [ ] 新增/编辑模型弹窗（BpmnDesignerModal、ModelInfoSetting、BpmnBaseInfo）
- [ ] 表单设计器 TaskFormDesignerModal：拖拽组件、属性配置、保存、预览、校验
- [ ] 流程设计器 BizBpmnDesignerModal / BizNoFormBpmnDesignerModal：节点配置、连线、条件、监听、变量、保存/发布/校验
- [ ] 流程变量设置 FlowVariableSetting、变量文件上传 FlowVariableFileModal
- [ ] 复制模型 CopyModelInfoModal：目标分类/名称、复制后列表刷新
- [ ] 模型部署/版本切换/导入导出/删除（按页面按钮）
- [ ] 各弹窗关闭、再次打开数据重置、接口失败提示

### 5.2 流程魔方 `/form/biz/modelInfo/index`
- [ ] 与表单流程类似的分类树、查询、分页、状态、操作按钮
- [ ] 新增/编辑业务模型、设计器打开与回显、保存/发布
- [ ] 业务对象/数据集/表单绑定配置（按实际弹窗）
- [ ] 删除/复制/版本操作

### 5.3 规则引擎 `/flowable/dmn/modelInfo/index`
- [ ] 左侧分类树/列表、查询、分页、状态展示
- [ ] 新建决策/编辑决策 DmnDesignerModal：DMN 表格/DRD 编辑、保存、发布、停止、校验、XML 查看
- [ ] 决策模拟 DmnSimulatorModal：输入参数、执行、输出结果、错误提示
- [ ] 查看 XML 预览 CodePreviewModal、版本/状态刷新
- [ ] 删除、批量删除、分类筛选联动

### 5.4 流程配置-流程分类 `/base/category/index`
- [ ] 分类树/列表、搜索、展开
- [ ] 新增/编辑/删除分类 CategoryModal、上级分类、排序、编码校验
- [ ] 删除存在子节点/被引用时的提示

### 5.5 流程配置-扩展功能配置 `/flowsetting/extend/index`
- [ ] 扩展配置列表/表单加载、新增/编辑/删除
- [ ] 不同扩展类型配置项、开关、保存后回显
- [ ] 权限与接口异常提示

### 5.6 流程配置-审批功能点 `/flowauth/authPoint/index`
- [ ] 列表查询、分页、功能点展示
- [ ] 新增/编辑 AuthPointModal：编码、名称、类型、排序、状态等
- [ ] 删除/批量删除、唯一性校验

### 5.7 流程配置-流程监听 `/base/flowListener/index`
- [ ] 监听列表查询、分页、事件类型/状态展示
- [ ] 新增/编辑 ListenerModal、监听属性配置 ListenerPropertiesModal
- [ ] 测试/启用停用/删除操作及参数校验

### 5.8 流程配置-代理配置 `/flowauth/authFlowInfo/index`
- [ ] 代理列表查询、分页、生效时间/状态展示
- [ ] 新增/编辑 AuthFlowInfoModal：代理人、被代理人、流程范围、时间范围
- [ ] 删除、状态切换、冲突校验

### 5.9 流程配置-智能审批配置 `/flowauth/smartApproveConfig/index`
- [ ] 列表查询、分页、配置展示
- [ ] 新增/编辑 SmartApproveConfigModal：模型/节点/提示词/开关等
- [ ] 启用停用、删除、保存回显

### 5.10 表单模板 `/form/template/index`
- [ ] 模板分类树/列表、查询、分页
- [ ] 新增/编辑 FormTemplateModal、分类管理 FormCategoryModal
- [ ] 模板预览、复制、删除、启用停用

### 5.11 表单字段类型 `/base/formFieldType/index`
- [ ] 列表查询、分页、字段类型展示
- [ ] 新增/编辑 FormFieldTypeModal：类型编码/名称/控件/校验等
- [ ] 删除、唯一性校验、启用停用

---

## 6. 流程治理 `/flowgovern`

### 6.1 流程运维-实例管理 `/flowoperation/processInst/index`
- [ ] 查询区（流程标题、流程定义、状态、发起人、时间等）、分页、排序
- [ ] 列表字段、状态标签、当前节点、耗时展示
- [ ] 查看流程详情、审批历史 ApproveHistoryModal、流程属性 FlowPropertiesModal
- [ ] 流程变量 ProcessVariablesModal：变量展示/编辑
- [ ] 修改流程名称 ProcessNameEditModal、切换版本 ProcessVersionSelectionModal
- [ ] 挂起/激活、终止/删除、催办、跳转节点等操作（按实际按钮）
- [ ] 表单查看/流程图预览、导出

### 6.2 流程运维-任务管理 `/flowoperation/processTask/index`
- [ ] 查询、分页、待办/已办/任务状态字段展示
- [ ] 待办人变更/指派：选人弹窗、参数组装、保存刷新
- [ ] 确认执行、强制完成、终止流程等操作及二次确认
- [ ] 流程节点选择 ProcessNodeSelectionModal：节点加载与选择
- [ ] 查看任务详情/表单/流程图/审批历史

### 6.3 流程运维-流程引擎（BPMN 模型管理）`/flowable/bpmn/modelInfo/index`（隐藏）
- [ ] 分类树/列表、查询、分页、状态
- [ ] 新增/编辑 ModelInfoModal
- [ ] BPMN 设计器打开、XML 导入导出、保存/发布/停止、校验
- [ ] 版本管理、复制、删除

### 6.4 流程运维-模板管理 `/flowoperation/processDefinition/index`
- [ ] 查询、分页、流程定义列表、版本/状态展示
- [ ] 展开子表/流程节点、挂起与激活（重点核对激活接口参数组装）
- [ ] 编辑表单字段权限 EditActivityFormPermissionModal：节点切换、字段权限勾选、接口 `/flow/flowoperation/processdefinition/getActivityFormItemDefsByProcDefIdAndActivityId` 正常返回
- [ ] 查看流程图/表单、删除、导出

### 6.5 流程运维-表单管理 `/flowoperation/formDefinition/index`
- [ ] 页面高度正常、查询、分页、列表渲染
- [ ] 表单定义设计器 FormInfoDefDesignerModal：字段增删改、布局、校验、保存
- [ ] 表单预览、复制、删除、启用停用

### 6.6 流程运维-流程迁移 `/flowoperation/copyModel/index`（隐藏/禁用）
- [ ] 源模型/目标模型选择、迁移参数配置
- [ ] 执行迁移、进度/结果提示、错误处理
- [ ] 若菜单禁用则确认直接访问受控

### 6.7 流程运维-调度管理 `/flowoperation/processJob/index`
- [ ] 调度任务列表、查询、分页、状态
- [ ] 新增/编辑 TimerJobEditModal：流程、节点、cron/执行时间、参数
- [ ] 执行时间列修改时正确回显流程名称与节点名称
- [ ] 立即执行、暂停/恢复、删除、日志查看

### 6.8 流程运维-数据修复 `/flowoperation/dataClean/index`
- [ ] 修复项列表/查询、执行修复
- [ ] 参数校验、确认弹窗、执行结果与错误信息
- [ ] 高风险操作二次确认与权限控制

### 6.9 流程运维-数据同步 `/flowoperation/mongoManagement/index`
- [ ] 同步配置列表、查询、分页、状态
- [ ] 新增/编辑/触发同步 SyncModal：同步类型/范围/时间
- [ ] 同步日志/结果查看、失败重试、删除

### 6.10 流程运维-错误日志 `/flowoperation/serviceErrorLogInfo/index`
- [ ] 列表查询（时间、错误类型、关键字）、分页
- [ ] 查看错误详情 ErrorInfoModal：堆栈、请求信息、时间
- [ ] 批量删除/清空、刷新、异常长文本展示

### 6.11 流程分析-流程报表统计 `/report/processInstanceCount/index`
- [ ] 时间范围/维度筛选与查询
- [ ] 图表 MonthlyBar、OneDayLine、OneYearPie、SevenDaysBar、ThreeMonthlyPie 数据渲染与空数据
- [ ] 图表联动、图例、tooltip、窗口 resize

### 6.12 流程运营-报表配置 `/report/formReportDesigner/index`
- [ ] 左侧报表分类树/报表列表、搜索、分页
- [ ] 新增/编辑报表弹窗 FormReportDesignerModal：全屏、header 预览/保存/关闭、基础信息（name、categoryCode、orderNo、mainTableName、joinTables）
- [ ] 连表配置 JoinConfig、列配置 ColumnConfig、条件 WhereConfig/StaticWhereConfig、排序 OrderConfig：增删行、字段联动、表别名、校验
- [ ] 预览数据 ReportDataPreviewContainer：未保存配置可预览、分页/字段展示、SQL 执行错误提示
- [ ] 保存新增/更新（id 回填）、复制、删除、发布/停用状态
- [ ] 报表预览 FormReportPreviewModal / FormReportPreviewDrawer：参数输入、执行、导出、关闭
- [ ] 作者/分类/排序等字段回显与旧项目一致

### 6.13 流程运营-AI 报表 `/report/aiReport/index`
- [ ] 报表列表查询、分页、状态
- [ ] 自然语言生成 SQL、SQL 编辑、执行查询、结果表格
- [ ] 图表生成 ChartGenerateModal：图表类型选择、配置、预览
- [ ] 保存/更新/删除报表、导出 Excel、重新生成、失败提示

### 6.14 流程运营-模板统计 `/report/modelCount/index`
- [ ] 时间/筛选条件查询、统计列表/图表、分页
- [ ] 导出、空数据、参数组装（query/entity）

### 6.15 流程运营-特定实例统计 `/report/nodeCount/index`
- [ ] 流程图/节点筛选、用户选择（userNo 转换）、时间范围查询
- [ ] 列表/图表展示、分页、导出接口 `download` 参数与 blob 下载
- [ ] 空数据与接口异常

### 6.16 流程运营-全量实例统计 `/report/flowCount/index`
- [ ] 时间维度/统计维度筛选、图表与列表加载
- [ ] 导出待办/已办/发起数据（downloadTaskProcessDetail、downloadMyProcessDetail 等）、导出参数与文件名
- [ ] 分页、刷新、空数据、接口异常

### 6.17 流程运营-表单统计 `/report/formCount/index`
- [ ] 左侧分类+表单树：加载、展开、搜索、分类不可选/提示、选择表单节点
- [ ] 选择节点后动态加载列（getCustomColumnsByFormId）、列顺序/操作列固定、表格 reload
- [ ] 查询参数：formId、title、发起人公司/部门、uidSelector、时间范围组装正确，无嵌套错误、无 500
- [ ] 分页、排序、空表单未选时不发请求
- [ ] 操作列：编辑表单（FormDataEditModal）、修改流程标题（EditProcessTitleModal）、查看表单（ProcessFormPreviewDrawer）、流程图预览（BpmnPreviewModal）
- [ ] 导出 Excel（exportExcelByCode）：导出当前查询条件、下载文件名正确、loading 关闭
- [ ] 表单数据详情/流程图/流程表单渲染与旧项目一致

### 6.18 流程运营-表单数据 `/report/formData/index`（隐藏/旧页面）
- [ ] 左侧树选择、列表查询、分页、动态列
- [ ] 查看表单、流程图预览、编辑数据、导出 Excel
- [ ] 与表单统计功能重复项一致性

---

## 7. 系统管理 `/dashboard` 与 `/base`

### 7.1 权限管理-账号管理 `/privilege/account/index`
- [ ] 左侧组织/岗位树筛选，账号列表查询、分页、状态展示
- [ ] 新增/编辑账号 account-modal：基础信息、岗位/角色、公司部门、状态、校验
- [ ] 重置密码 PasswordModal、设置用户组 SetGroupModal
- [ ] 接口授权/AI 审批配置 AiApproveConfigModal：增删改与保存
- [ ] 启用/停用、删除、批量删除、导出/导入（如有）
- [ ] 查看账号权限/角色/数据权限回显

### 7.2 权限管理-用户组管理 `/privilege/group/index`
- [ ] 用户组列表查询、分页
- [ ] 新增/编辑 group-modal、成员管理 GroupAccountListModal/SetAccountModal
- [ ] 应用权限 SetAppModal/AppSelector、功能权限 SetAclModal/AclCheckboxGroup、数据权限 SetDataAclModal/DataReportSelector
- [ ] 公司/部门/人员选择器 CompanySelector/DeptSelector/PersonalSelector 数据回显与保存
- [ ] 删除、批量删除、权限保存后重新打开回显

### 7.3 权限管理-菜单管理 `/privilege/module/index`
- [ ] 菜单树/列表加载、查询、展开
- [ ] 新增/编辑菜单 ModuleModal / module-drawer：菜单类型（目录/菜单/自定义/内嵌/外链）、路由、组件、权限标识、状态、排序、图标
- [ ] 权限值设置 ModulePValueModal/PValueSettingModal：勾选、保存、回显
- [ ] 自定义菜单 `/privilege/customModule/index`：列表/树、新增/编辑、权限值设置、删除
- [ ] 删除有子节点提示、菜单变更后侧边栏刷新与缓存清理

### 7.4 权限管理-权限值管理 `/privilege/appPrivilegeValue/index`
- [ ] 列表查询、分页、应用筛选
- [ ] 新增/编辑 app-privilege-value-modal：编码/名称/应用/排序
- [ ] 删除、唯一性校验

### 7.5 权限管理-登录日志 `/privilege/loginLog/index`
- [ ] 查询（账号、IP、时间、结果）、分页
- [ ] 查看详情 LoginLogDetailModal/LoginLogModal：登录信息、失败原因
- [ ] 删除/清空、导出（如有）

### 7.6 权限管理-操作日志 `/privilege/sysOperRecord/index`
- [ ] 查询、分页、列展示（重点核对选择列不显示 IP 等错列）
- [ ] 查看详情 SysOperRecordModal：请求参数/响应/耗时/异常
- [ ] 删除/清空、长文本展示

### 7.7 组织管理-公司管理 `/org/company/index`
- [ ] 公司列表/树、查询、分页、状态
- [ ] 新增/编辑 company-modal：名称、编码、上级、负责人、地址、状态、排序
- [ ] 公司分类 `/org/companyType/index`：列表、新增/编辑 company-type-modal、删除、唯一性
- [ ] 公司详情/关联部门、启用停用、删除、批量删除

### 7.8 组织管理-定义角色 `/org/role/index`（通用角色）
- [ ] 列表查询、分页、角色类型/状态展示
- [ ] 新增/编辑 RoleModal：角色信息、数据范围、关联菜单/应用权限
- [ ] 角色人员、权限配置、删除、批量删除、启停

### 7.9 组织管理-矩阵角色 `/org/matrixRole/index`
- [ ] 列表查询、分页、矩阵维度展示
- [ ] 新增/编辑 RoleModal：矩阵角色配置、维度组合、权限
- [ ] 删除、启停、与旧项目字段/参数一致

### 7.10 角色配置-通用角色人员 `/flowsetting/rolePersonal/index`
- [ ] 左侧角色/组织树、人员列表查询、分页
- [ ] 新增/编辑 RoleModal、人员选择、移除
- [ ] 导出/导入（如有）、批量操作

### 7.11 角色配置-公司矩阵人员 `/flowsetting/companyMatrixRolePersonal/index`
- [ ] 公司/角色维度筛选、列表查询、分页
- [ ] 人员分配/移除、回显、保存
- [ ] 导出矩阵角色 Excel ExportMatrixRoleExcelModal：范围选择、导出下载

### 7.12 角色配置-部门矩阵人员 `/flowsetting/deptMatrixRolePersonal/index`
- [ ] 部门/角色维度筛选、列表查询、分页
- [ ] 人员分配/移除、回显、保存
- [ ] 导出矩阵角色 Excel

### 7.13 组织管理-部门管理 `/org/dept/index`
- [ ] 左侧公司/部门树、列表查询、分页
- [ ] 新增/编辑 DeptModal：上级部门、编码、负责人、排序、状态
- [ ] 部门人员查看、删除、启停、树刷新联动

### 7.14 组织管理-岗位管理 `/org/positionInfo/index` 与岗位序列 `/org/positionSeq/index`
- [ ] 岗位序列列表、新增/编辑 PositionSeqModal、删除、唯一性
- [ ] 岗位列表查询/分页、新增/编辑 PositionInfoModal：序列、等级、名称、编码、状态
- [ ] 删除、批量删除、启停、关联人员展示

### 7.15 组织管理-职级管理 `/org/jobGrade/index` 与职级分类 `/org/jobGradeType/index`
- [ ] 左侧职级分类树 JobGradeTypeTree、筛选联动
- [ ] 职级分类列表/新增/编辑 JobGradeTypeModal/删除
- [ ] 职级列表查询/分页、新增/编辑 JobGradeModal：分类、职级编码、名称、排序、状态
- [ ] 删除、启停、分类统计/回显

### 7.16 组织管理-人员管理 `/org/personal/index`
- [ ] 左侧组织/部门树筛选、列表查询、分页、人员状态
- [ ] 新增/编辑人员 PersonalDrawer：基本信息、公司部门岗位、角色、联系方式、状态
- [ ] 重置密码 ResetPasswordModal、分配角色、查看详情
- [ ] 启用/停用、删除、批量删除、导入导出（如有）
- [ ] 人员关联岗位/角色/公司回显正确

### 7.17 系统管理-系统配置 `/base/systemConfig/index`（系统变量）
- [ ] 配置列表查询、分页
- [ ] 新增/编辑 SystemConfigModal：编码、名称、值、类型、备注
- [ ] 代码/JSON 编辑 CodeEditorModal、保存与回显
- [ ] 删除、批量删除、唯一性校验

### 7.18 系统管理-平台配置 `/base/platformConfig/index`
- [ ] 列表查询、分页
- [ ] 新增/编辑 PlatformConfigModal：平台名称、Logo、配置项、上传图片
- [ ] 保存、删除、回显、图片上传/预览

### 7.19 系统管理-自定义配置 `/base/systemConfig/customConfig`
- [ ] 配置项分组/tab 渲染
- [ ] ImageSetting：图片上传/清理/预览
- [ ] TextSetting：文本配置保存
- [ ] SwitchSetting：开关切换保存
- [ ] WatermarkSetting：水印开关、内容、字体/颜色/透明度配置联动保存
- [ ] WorkbenchLayoutSetting/WorkbenchLayoutModal/Render：工作台布局配置、组件拖拽/显隐、保存与预览

### 7.20 系统管理-应用管理 `/base/app/index`
- [ ] 应用列表查询、分页、状态
- [ ] 新增/编辑 app-modal：应用名称、编码、类型、地址、图标、状态
- [ ] 密钥弹窗 app-secret-key-modal：展示 appKey/appSecret、更新密钥（不出现 `[object Object]`）、复制
- [ ] 回调地址配置 CallbackConfigModal：表单无多余重置/提交按钮、字段回显、保存
- [ ] 查看成功回调示例 tooltip/弹窗显示正常
- [ ] 删除、启停、回调测试、接口权限配置

### 7.21 系统管理-接口管理 `/base/apiInfo/index`
- [ ] 左侧接口分类树/列表、查询、分页
- [ ] 新增/编辑 api-category-modal、接口信息 api-info-drawer
- [ ] 接口详情预览 ApiInfoPreviewDrawer / ApiInfoVariables / BatchCategoryView / ApiDocContainer：参数、返回、示例渲染
- [ ] 接口调试/调用（如有）、删除、批量删除、状态切换

### 7.22 系统管理-开关配置 `/base/switchConfig/index`（菜单如存在）
- [ ] 核对菜单对应视图是否缺失或已迁移到平台/自定义配置；页面可访问、开关项保存与回显
- [ ] 保存后业务生效验证、删除/编辑（如支持）

### 7.23 系统管理-文档管理 `/base/docManage/index`
- [ ] 文档分类树、文档列表查询/分页、搜索
- [ ] 新增/编辑分类 DocCateModal、文档 DocManageDrawer、Markdown 编辑器 MarkdownEditor：编辑/预览/保存
- [ ] 文档预览、下载、删除、排序、发布状态

### 7.24 系统管理-日志相关
- [ ] 登录日志 `/privilege/loginLog/index`（同 7.5）
- [ ] 操作日志 `/privilege/sysOperRecord/index`（同 7.6）

### 7.25 基础管理-基础数据-图标管理 `/base/iconInfo/index`
- [ ] 图标分类列表/树、分类新增/编辑 IconCategoryModal、删除
- [ ] 图标列表查询、分页、新增/编辑 IconInfoModal、图标上传/预览
- [ ] 复制图标名、批量删除、分类筛选

### 7.26 基础管理-基础数据-常用系统管理 `/base/systemInfo/index`
- [ ] 列表查询、分页、排序/状态
- [ ] 新增/编辑 SystemInfoModal：系统名称、地址、图标、打开方式、排序
- [ ] 图标上传、启用停用、删除、工作台联动展示

### 7.27 基础管理-基础数据-文件管理 `/base/fileManager/index`
- [ ] 文件列表查询、分页、类型/大小/上传时间（时间控件正常显示）字段展示
- [ ] 文件上传（拖拽/点击、类型大小限制、进度）
- [ ] 文件下载、预览、删除（重点核对删除接口无 404）、批量删除（列表支持勾选）
- [ ] 搜索栏时间范围查询参数正确

### 7.28 基础管理-基础数据-励志短语 `/base/motivateInfo/index`
- [ ] 列表查询、分页、内容展示
- [ ] 新增/编辑 MotivateModal：隐藏 id 字段（根据旧项目）、内容校验、排序/状态
- [ ] 删除（重点核对接口无 404）、批量删除、保存后刷新

### 7.29 基础管理-基础数据-日历管理
- [ ] 类型管理 `/base/calendarManage/type/index`：列表、新增/编辑 CalendarTypeModal（type 编码、sort 排序）、备注 CalendarTypeRemarkModal、删除、批量删除
- [ ] 日历维护 `/base/calendarManage/maintain/index`：日历列表/新建日历按钮、新建与编辑接口区分、表单字段、工作日/节假日设置、保存刷新
- [ ] 日历分配 `/base/calendarManage/assign/index`：分配列表、分配弹窗 AssignCalendarModal：公司/部门/人员选择、回显、保存
- [ ] 层级菜单跳转、日历配置生效验证

### 7.30 基础管理-基础数据-区域数据 `/base/area/index`
- [ ] 地区树/列表查询、展开
- [ ] 新增/编辑 AreaModal：编码、名称、层级、上级、排序
- [ ] 删除、批量删除、导入（如有）

### 7.31 基础管理-数据字典
- [ ] 字典分类 `/base/dicType/index`：分类树/列表、新增子分类、修改、删除、字典项入口
- [ ] 定义字典 `/base/dictionary/index`：左侧类型树 DictTypeTree、右侧字典列表查询/分页
- [ ] 新增/编辑字典 DictionaryModal、字典项维护 DictionaryItemModal/DictionaryItemTable/DictionaryTable
- [ ] 字典项删除、批量删除、编码唯一校验、缓存刷新后业务下拉生效

### 7.32 基础管理-AI 提示词模板-表单提示词工程 `/ai/formComponentInfo/index`
- [ ] 列表查询、分页、组件/提示词展示
- [ ] 新增/编辑 FormComponentInfoModal：组件类型、提示词模板、变量、模型参数
- [ ] 保存、删除、启停、提示词预览/测试（如有）

### 7.33 基础管理-外部集成
- [ ] 外部接口 `/flow/externalApi/index`：列表查询、分页、新增/编辑/删除、参数/鉴权配置、测试调用
- [ ] 认证管理 `/base/bizTokenConfig/index`：列表、BizTokenConfigDrawer 新增/编辑、request-url 配置、密钥/令牌展示与复制、删除
- [ ] 系统管理（外部系统）`/flow/externalSystem/index`：列表、新增/编辑/删除、认证方式、连通性测试
- [ ] DB 管理 `/flow/externalDatabase/index`：数据源列表、新增/编辑、连接测试、删除、密码脱敏

### 7.34 基础管理-系统集成
- [ ] SDK 文档 `/sys/integration/index`（SDK tab）：文档渲染、目录切换、代码复制
- [ ] Rest 接口文档 tab：文档与参数展示
- [ ] BPMN 预览 tab：模型加载、缩放、节点信息
- [ ] 开放接口 `/base/apiTesting/index`：接口列表、请求方法/参数编辑、发送测试、返回结果与历史
- [ ] 集成 IM-企业微信/钉钉/飞书：各 tab 配置表单、连通/保存、回调地址展示
- [ ] 端到端流程打通：配置与执行结果展示
- [ ] 帮助中心 `/helper/home`、`/helper/docs`、`/helper/api`（免鉴权独立布局）：顶部菜单切换、文档列表/详情/搜索、开放接口文档展示

### 7.35 基础管理-扩展页面（源码存在、菜单未列）
- [ ] `/base/bizLibrary` 业务对象库：列表查询/分页、新增/编辑 BizLibraryModal、删除
- [ ] `/base/apiDoc/manage`、`/base/apiDoc/preview` 接口文档管理与预览：目录、编辑、预览、保存（若可访问）

---

## 8. 内容管理 `/cms`

### 8.1 公文管理 `/portal/cms/notice/index`
- [ ] 查询区（标题、分类、状态、时间等）、分页、列表字段/状态展示
- [ ] 新增/编辑公文 NoticeInput/NoticeInputDrawer：标题、分类、发文主体、套头、正文富文本、附件 NoticeFileTable、发布范围
- [ ] 附件上传/删除/下载/预览，正文图片上传
- [ ] 预览 NoticePreviewDrawer/NoticePreviewModal、发布/撤回/作废、删除、批量删除
- [ ] 公文编号/红头/版记等旧项目特殊渲染
- [ ] 隐藏编辑页 `/portal/cms/notice/NoticeInput` 路由直接访问处理

### 8.2 轮播图管理 `/portal/cms/banner/index`
- [ ] 列表查询、分页、图片/链接/排序/状态展示
- [ ] 新增/编辑 BannerDrawer、图片上传 BannerImageUpload、裁剪/校验/预览
- [ ] 启用停用、删除、排序、刷新

### 8.3 发文主体 `/portal/cms/noticeSubject/index`
- [ ] 列表查询、分页
- [ ] 新增/编辑 NoticeSubjectModal：名称、编码、排序、状态
- [ ] 删除、批量删除、唯一性校验

### 8.4 新闻管理 `/portal/cms/news/index`
- [ ] 查询（标题、分类、状态、时间）、分页、列表展示
- [ ] 新增/编辑新闻 NewsInput/NewsInputDrawer：标题、分类、封面、正文富文本、附件、发布范围/置顶
- [ ] 预览 NewsPreviewDrawer、发布/下架/删除/批量删除
- [ ] 隐藏编辑页 `/portal/cms/news/NewsInput` 处理

### 8.5 新闻分类 `/portal/cms/newsCategory/index`
- [ ] 列表/树查询、分页
- [ ] 新增/编辑 NewsCategoryModal：名称、编码、排序、状态
- [ ] 删除、批量删除、唯一性校验

### 8.6 公文套头 `/portal/cms/noticeTitle/index`
- [ ] 列表查询、分页、套头样式预览
- [ ] 新增/编辑 NoticeTitleModal：名称、图片/HTML 模板、排序、状态
- [ ] 删除、启停、唯一性校验

### 8.7 公告分类 `/portal/cms/noticeCategory/index`
- [ ] 列表/树查询、分页
- [ ] 新增/编辑 NoticeCategoryModal：名称、编码、排序、状态
- [ ] 删除、批量删除、唯一性校验

### 8.8 表单数据（旧菜单，已删但源码存在）`/report/formData/index`
- [ ] 菜单不生成；直接访问时权限/404 行为
- [ ] 若保留入口，验证 3.8/6.18 同等查询、查看、导出功能

### 8.9 其他内容页面（源码存在）
- [ ] `/portal/cms/board` 版块管理：列表查询、新增/编辑 BoardModal、类型映射、状态切换、删除
- [ ] `/portal/front/news/list` 新闻中心前台：分类/搜索/分页/详情
- [ ] `/portal/front/notice/list` 公告中心前台：分类/搜索/分页/详情/附件

### 8.10 新闻公告-账号管理 `/front/account/index` / `/portal`（隐藏）
- [ ] 列表查询、分页、账号状态
- [ ] 新增/编辑 AccountModal、修改密码 PasswordModal
- [ ] 启用停用、删除、重置密码、唯一性校验
- [ ] 前台账号与后台账号权限隔离验证

---

## 9. 搜索与其他隐藏功能

### 9.1 任务查询 `/search/task`
- [ ] 查询条件（流程标题、状态、时间、发起人等）、分页
- [ ] 列表字段、processStatus 标签映射、点击跳转详情
- [ ] 空数据/接口异常
- [ ] 全局搜索入口（顶部搜索）输入关键字、回车、结果跳转

### 9.2 实例查询 `/search/execution`
- [ ] 查询条件、分页、实例状态展示
- [ ] 结果跳转到流程实例/待办详情
- [ ] 与旧项目搜索字段及接口参数一致

### 9.3 未列入菜单的页面巡检
- [ ] `/flowable/cmmn/modelInfo/index`（CMMN 模型/设计器）：页面可渲染、CRUD、设计器打开保存
- [ ] `/flow/externalAi/externalAiDesc|externalAiNode|externalAiType`：列表查询、分页、新增/编辑/删除、节点树 FlowNodeTree 联动、参数校验
- [ ] `/flowoperation/processModel` 流程模型：列表、查询、分页、操作按钮
- [ ] 所有自定义菜单（menu_type=2）、内嵌（3）、外链（4）按实际配置验证：跳转地址、iframe 加载、新窗口打开与返回
- [ ] 所有隐藏菜单（show_status=0）不显示但路由可访问权限正确；禁用（status=0）、已删（del_flag=0）菜单不生成

---

## 10. 公共组件/弹窗专项

### 10.1 流程与表单预览
- [ ] BpmnPreviewModal/BpmnPreviewContainer：模型 XML 加载、缩放、节点高亮（当前节点/历史节点）、自适应、关闭销毁
- [ ] ProcessFormPreviewDrawer/Modal：表单渲染、字段权限、审批记录、审批按钮 ApproveActionButtons、当前处理人、发起表单预览
- [ ] 审批相关弹窗：ApproveBackToStepModal、ApproveCustomApproveSettingModal、ApproveSelectorPersonalModal、ProcessNodeSelectionModal：选择/校验/保存/回传
- [ ] 流程设计器 BpmnDesigner/DmnDesigner：加载、缩放、拖拽、属性面板、保存、校验、发布、导出 XML/SVG、关闭前未保存提示
- [ ] BPMN 模拟 bpmnMocker：启动模拟、执行到节点、查看/编辑变量（如有）、重置
- [ ] 代码/XML 预览 CodePreviewModal：高亮、复制、长文本滚动、关闭
- [ ] 文件预览 fileViewer/FilePreviewDrawer/FilePreviewContainer：图片/PDF/Office/文本预览、下载失败兜底
- [ ] 电子签章 esign/SignModal、附件上传 upload、流程附件 processFileItem、快捷回复 quickReply：交互与回传值正确
- [ ] 流程状态 ProcessStatus、审批历史 ApproveHistoryList/ApproveHistoryTimeLine、当前处理人 CurrentApprover、动态组件各状态展示

### 10.2 树组件
- [ ] BasicTree：展开/收起、搜索高亮、toolbar 刷新/全屏/折叠、点击行展开配置、disabled 节点、选中与父节点联动
- [ ] CompanyTree/OrgTree/FlowCategoryTree/PositionSeqTree/JobGradeTypeTree/institutionCategoryTree：数据加载、搜索、选中回调、刷新后回显
- [ ] 树节点第二参数/事件签名与业务页面 `select` 处理匹配（避免取不到 node 或传错字段）

### 10.3 表单与选择器
- [ ] 所有 vben5 表单 schema：必填/长度/正则/范围校验、日期格式、默认值、隐藏字段（schema 级 `hide: true`）、只读/禁用
- [ ] 组织/人员/角色/岗位/公司/应用/数据范围选择器：远程搜索、分页加载、多选/单选、回显 label 与 value、清空
- [ ] ApiTreeSelect 类下拉：`labelField/valueField/childrenField` 正确、分类树选择与回显
- [ ] 上传组件：单文件/多文件、大小/类型限制、失败重试、删除、进度
- [ ] 富文本/Markdown 编辑器：内容回显、图片上传、全屏、预览、XSS 过滤
- [ ] 表格操作列 VbenTableAction：按钮 tooltip、权限控制、事件不依赖 `e.stopPropagation()`、删除二次确认
- [ ] 弹窗/抽屉：`setData/open/close/getData`、标题动态设置、重复打开数据重置、`success` 事件刷新列表

### 10.4 接口层通用检查
- [ ] 所有 `requestClient` 调用：GET/POST 方法、路径拼接无重复斜杠/遗漏斜杠、blob 下载 `responseReturn: 'body'` 与 `responseType: 'blob'`
- [ ] 分页接口统一 `{ query: { pageNum, pageSize }, entity: {...} }`，无二次嵌套
- [ ] 从旧项目迁移的接口参数名、字段转换（selector→id/code）、日期格式与旧项目一致
- [ ] 空参数/空主键时不发起无效请求（如 `getByModelId` 无参数直接返回）
- [ ] 401/403/404/500 统一错误提示与未找到资源提示准确
- [ ] 接口返回值读取层级正确（body vs data），避免 `undefined.map` / `[object Object]`

---

## 11. 回归与收尾

- [ ] 全量冒烟：管理员账号按左侧菜单顺序遍历全部菜单页面，确认无白屏/控制台 error/500
- [ ] 权限回归：普通角色与无权限账号逐项核对按钮隐藏、接口 403、菜单可见性
- [ ] 兼容性回归：Chrome/Edge 最新版、常用分辨率 1366×768 / 1920×1080、浏览器缩放 100%
- [ ] 性能体验：大列表分页、树节点较多、图表加载、富文本/附件上传无明显卡顿
- [ ] 缺陷清单汇总：按严重程度（阻断/严重/一般/体验）整理，附页面、复现步骤、期望结果、实际结果、接口报文、截图/录屏
- [ ] 修复后专项回归并更新本清单勾选状态
