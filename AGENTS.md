# AGENTS.md

## Quick start
```bash
pnpm install         # bootstrap (corepack + pnpm required)
pnpm dev:antd        # dev server for the primary BPMS app (port 5666)
pnpm build:antd      # production build
pnpm check           # full check: circular deps → dep check → typecheck → cspell
pnpm test:unit       # vitest unit tests (happy-dom)
```

## Monorepo structure
- **pnpm workspace** + **Turborepo** (`pnpm@11.5.2`, `node ^22.18.0 || ^24.0.0`)
- **Entrypoint apps**: `apps/web-antd` (primary BPMS/飞流平台), `web-antdv-next`, `web-ele`, `web-naive`, `web-tdesign`, `backend-mock`, `playground`
- **Shared packages**: `packages/@core/*`, `packages/effects/*`, `packages/stores`, `packages/locales`, etc.
- **Internal config**: `internal/lint-configs/*`, `internal/vite-config`, `internal/tsconfig`

## Development
- **Run a specific app**: `pnpm dev:antd` (avoids turbo prompt), also `pnpm dev:ele`, `pnpm dev:naive`, `pnpm dev:tdesign`, `pnpm dev:play`
- **Generic turbo dev**: `pnpm dev` (turbo-run dev — prompts app selection)
- **Build single app**: `pnpm build:antd`, `pnpm build:ele`, etc.
- **Preview built app**: `pnpm preview`
- **Dev server port**: 5666 (`apps/web-antd/.env.development`)

## Lint, format, typecheck
- **Lint**: `pnpm lint` → runs `vsh lint` (oxlint primary, ESLint secondary, Stylelint)
- **Format**: `pnpm format` → runs `vsh lint --format` (oxfmt)
- **Typecheck**: `pnpm check:type` → `turbo run typecheck` (vue-tsc)
- **Pre-commit hooks** (lefthook): runs `pnpm lint` + `pnpm check:type` in parallel
- **Default formatter**: oxc vscode extension (`oxfmt`) for all file types
- **CI/lint configs** live in `internal/lint-configs/`

## Testing
- **Unit tests**: `pnpm test:unit` → `vitest run --dom` (happy-dom)
- **E2E tests**: `pnpm test:e2e` → `turbo run test:e2e` (playwright)

## Environment & config
- Per-app `.env.{development,production,analyze}` in each app directory
- **Proxy** for BPMS app: `/flow/` and `/dragon-api` → `http://47.117.146.206:8888` (hardcoded in `apps/web-antd/vite.config.ts`)
- **API URL**: `VITE_GLOB_API_URL` — `/dragon-api` (dev) / `/dragon-admin-api` (prod)
- **Router**: hash mode in production (`VITE_ROUTER_HISTORY=hash`)
- **Auth**: Bearer token, refresh token flow, 401 triggers modal or logout
- **API success code**: `'100'` (not standard 0/200)

## Conventions
- **Commits**: Angular conventional commits enforced by commitlint (`pnpm commit` opens czg)
- **Commit types**: `feat`, `fix`, `style`, `perf`, `refactor`, `test`, `docs`, `chore`, `ci`, `types`
- **Versioning**: Changesets (`pnpm changeset` → `pnpm version`)

## Key source layout (web-antd BPMS app)
- `src/main.ts` → init preferences → bootstrap → `app.vue`
- `src/router/` — core + dynamic routes from `modules/*.ts`
- `src/api/` — request client with interceptors, split by domain: `bpm/`, `flowoperation/`, `flowable/`, `privilege/`, `org/`, `base/`, `core/`, `form/`, `portal/`
- BPMN-related: uses `bpmn-js`, `dmn-js`, `diagram-js` (in `apps/web-antd/public/static/form-making/`)
- **Two UI libraries coexisting**: ant-design-vue (main) + element-plus (form-making)

## Cleanup
- `pnpm clean` — recursive delete of `node_modules`, `dist`, `.turbo`, `dist.zip`
- `pnpm reinstall` — clean + delete lockfile + reinstall

## Registry & package manager
- Registry: `https://registry.npmmirror.com` (`.npmrc`)
- Only pnpm allowed (`preinstall` script)
- Public hoist pattern for lint/formatter tools in `pnpm-workspace.yaml`
- Shared catalog versioning via `catalog:` protocol in `pnpm-workspace.yaml`

## Docker
- `pnpm build:docker` → `scripts/deploy/build-local-docker-image.sh` (tags as `vben-admin-local`)
- Dockerfile at `scripts/deploy/Dockerfile`

## Known missing backend endpoints
- `/flow/auth/authPoint/checkEntityExist` (not yet implemented per `apps/web-antd/README.md`)

## 菜单 / 组件 / 路由层级（来源：`tbl_privilege_module`）

> 数据由 `D:\workspace\xtj\bpm\app-ui\tmp\数据库脚本\tbl_privilege_module.sql` 整理。
> 数据库字段映射：`name`=菜单名，`url`=路由路径，`sn`=权限标识，`component`=前端组件，
> `redirect`=目录菜单默认跳转，`pid`=父级 id，`order_no`=同级排序。
> - `component = LAYOUT`：目录节点（前端路由 layout 容器），不是页面组件。
> - 普通页面 `component` 为相对 `apps/web-antd/src/views/` 的组件路径（如 `/flowoperation/copyModel/index`
>   对应 `src/views/flowoperation/copyModel/index.vue`）。
> - 标记含义：`[隐藏]`=show_status=0；`[禁用]`=status=0；`[已删]`=del_flag=0；
>   `[自定义菜单]`=menu_type=2；`[内置]`=menu_type=1；`[内嵌]`=menu_type=3；`[外链]`=menu_type=4。
> - 无特殊标记时 show_status=1、status=1、menu_type=1、del_flag=1。
> - `state` 权限值：`15`=常规增删改查审计；`143`=表单相关；`31`=系统变量；`79`/`207`/`271`/`511`/`63`/`103`/`255`/`11`/`27`=细分权限集合。

### 1. 工作台（根，order 10）
- 工作台 (`Workbench`) `/dashboard/workbench/index` → `/dashboard/workbench/index`（state 63）

### 2. 流程频道 `/process`（根，LAYOUT，redirect `/process/launch`，order 80）
- 发起流程 (`Launch`) `/process/launch/index` → `/process/launch/index`（order 65）
- 我的待办 (`Todo`) `/process/todo/index` → `/process/todo/index`（order 70）
- 我的已办 (`HaveDown`) `/process/haveDown/index` → `/process/haveDown/index`（order 71）
- 我发起的 (`Launched`) `/process/launched/index` → `/process/launched/index`（order 73）
- 站内信 (`SiteMessage`) `/siteMessage/list` → `/siteMessage/list`（order 88，state 31）
- 公告中心 (`NoticeCenter`) `/portal/front/notice/list` → `/portal/front/notice/list`（order 100）
- 新闻中心 (`NewsCenter`) `/portal/front/news/list` → `/portal/front/news/list`（order 100）
- 数据台账 (`ProcessFormData`) `/process/processFormData/index` → `/process/processFormData/index`（order 100）
- 个人中心 (`AccountSetting`) `/privilege/account/setting/index` → `/privilege/account/setting/index`（order 104）
- 流程分析 (`ProcessReport`) `/processReport` → LAYOUT（redirect `''`，order 900）
  - 流程效率 (`Efficiency`) `/process/report/efficiency/index` → `/process/report/efficiency/index`（order 910）
  - 部门流程效率 (`DeptEfficiency`) `/process/report/deptEfficiency/index` → `/process/report/deptEfficiency/index`（order 920）

### 3. 流程梳理 `/bpm`（根，LAYOUT，redirect `/bpm/framework`，order 101）
- 业务流程主页 (`BpmHome`) `/bpm/bpmHome/index` → `/bpm/bpmHome/index`（order 80，[隐藏]）
- 制度管理 (`institutionManagement`) `/bpm/institutionManagement/index` → `/bpm/institutionManagement/index`（order 100，[禁用]）
- 制度分类管理 (`institutionClassification`) `/bpm/institutionClassification/index` → `/bpm/institutionClassification/index.vue`（order 100，[禁用]）
- 体系架构 (`ProcessFramework`) `/bpm/framework/index` → `/bpm/framework/index`（order 100）
  - 业务流程架构详情 (`FrameworkDetail`) `/bpm/framework/FrameworkDetail` → `/bpm/framework/FrameworkDetail`（order 2000，[隐藏]）
  - 编辑流程架构 (`FrameworkDesigner`) `/bpm/framework/designer/index` → `/bpm/framework/designer/index`（order 4000，[隐藏]）
- 业务建模 (`BusinessFlow`) `/bpm/businessFlow/index` → `/bpm/businessFlow/index`（order 200，state 207）
  - 业务流程详情 (`BusinessFlowDetail`) `/bpm/businessFlow/BusinessFlowDetail` → `/bpm/businessFlow/BusinessFlowDetail`（order 1000，[隐藏]）
  - 业务流程申请表单 (`BusinessFlowForm`) `/bpm/businessFlow/ApplyForm` → `/bpm/businessFlow/ApplyForm`（order 3000，[隐藏]）
- 业务关联 (`BusinessFlowModelinfo`) `/bpm/businessFlowModelinfo/index` → `/bpm/businessFlowModelinfo/index`（order 300）
- 制度管理 (`institution`) `/institution` → LAYOUT（order 900）
  - 制度分类 (`InstitutionClassification`) `/institution/institutionClassification/index` → `/institution/institutionClassification/index`（order 100）
  - 制度管理 (`InstitutionManagement`) `/institution/institutionManagement/index` → `/institution/institutionManagement/index`（order 200）

### 4. 流程建模 `/procModeling`（根，LAYOUT，redirect `/procModeling/custom`，order 102）
- 表单流程 (`Custom`) `/form/custom/modelInfo/index` → `/form/custom/modelInfo/index`（order 100，state 143）
- 流程魔方 (`Biz`) `/form/biz/modelInfo/index` → `/form/biz/modelInfo/index`（order 101，state 143）
- 规则引擎 (`Dmn`) `/flowable/dmn/modelInfo/index` → `/flowable/dmn/modelInfo/index`（order 102）
- 流程配置 (`FlowConfig`) `/flowConfig` → LAYOUT（order 103）
  - 流程分类 (`Category`) `/base/category/index` → `/base/category/index`（order 80）
  - 扩展功能配置 (`FlowSettingExtend`) `/flowsetting/extend/index` → `/flowsetting/extend/index`（order 100）
  - 审批功能点 (`AuthPoint`) `/flowauth/authPoint/index` → `/flowauth/authPoint/index`（order 200）
  - 流程监听 (`FlowListener`) `/base/flowListener/index` → `/base/flowListener/index`（order 400）
  - 代理配置 (`AuthFlowInfo`) `/flowauth/authFlowInfo/index` → `/flowauth/authFlowInfo/index`（order 400）
  - 智能审批配置 (`SmartApproveConfig`) `/flowauth/smartApproveConfig/index` → `/flowauth/smartApproveConfig/index`（order 500）
- 表单模板 (`FormTemplate`) `/form/template/index` → `/form/template/index`（order 104）
- 表单字段类型 (`FormFieldType`) `/base/formFieldType/index` → `/base/formFieldType/index`（order 105）

### 5. 流程治理 `/flowgovern`（根，LAYOUT，redirect `/flowoperation/processInst`，order 103）
- 流程运维 (`FlowOperation`) `/flowoperation` → LAYOUT（redirect `/flowoperation/processInst`，order 100）
  - 实例管理 (`ProcessInst`) `/flowoperation/processInst/index` → `/flowoperation/processInst/index`（order 100）
  - 任务管理 (`ProcessTask`) `/flowoperation/processTask/index` → `/flowoperation/processTask/index`（order 300）
  - 流程引擎 (`Bpmn`) `/flowable/bpmn/modelInfo/index` → `/flowable/bpmn/modelInfo/index`（order 301，state 143，[隐藏]）
  - 模板管理 (`ProcessDefinition`) `/flowoperation/processDefinition/index` → `/flowoperation/processDefinition/index`（order 301）
  - 表单管理 (`FormDefinition`) `/flowoperation/formDefinition/index` → `/flowoperation/formDefinition/index`（order 310）
  - 流程迁移 (`CopyModel`) `copyModel` → `/flowoperation/copyModel/index`（order 400，[隐藏][禁用]）
  - 调度管理 (`ProcessJob`) `/flowoperation/processJob/index` → `/flowoperation/processJob/index`（order 490）
  - 数据修复 (`DataClean`) `/flowoperation/dataClean/index` → `/flowoperation/dataClean/index`（order 500）
  - 数据同步 (`MongoManagement`) `/flowoperation/mongoManagement/index` → `/flowoperation/mongoManagement/index`（order 600）
  - 错误日志 (`ServiceErrorLogInfo`) `/flowoperation/serviceErrorLogInfo/index` → `/flowoperation/serviceErrorLogInfo/index`（order 800）
- 流程分析 (`ProcessAnalysis`) `/processAnalysis` → LAYOUT（order 101）
  - 流程报表统计 (`ProcessInstanceCount`) `/report/processInstanceCount/index` → `/report/processInstanceCount/index`（order 10）
- 流程运营 (`Report`) `/report` → LAYOUT（redirect `/report/processInstanceCount`，order 103）
  - AI报表 (`AIReport`) `/report/aiReport/index` → `/report/aiReport/index`（order 100）
  - 报表配置 (`FormReport`) `/report/formReportDesigner/index` → `/report/formReportDesigner/index`（order 100）
  - 模板统计 (`ModelCount`) `/report/modelCount/index` → `/report/modelCount/index`（order 100）
  - 特定实例统计 (`NodeCount`) `/report/nodeCount/index` → `/report/nodeCount/index`（order 200）
  - 全量实例统计 (`FlowCount`) `/report/flowCount/index` → `/report/flowCount/index`（order 300）
  - 表单统计 (`FormCount`) `/report/formCount/index` → `/report/formCount/index`（order 400）

### 6. 系统管理 `/dashboard`（根，LAYOUT，redirect `/dashboard/analysis`，order 104，state 27）
- 流程BI (`Analysis`) `/dashboard/analysis/index` → `/dashboard/analysis/index`（order 20）
- 权限管理 (`privilege`) `/privilege` → LAYOUT（order 100）
  - 账号管理 (`Account`) `/privilege/account/index` → `/privilege/account/index`（order 100）
  - 用户组管理 (`Group`) `/privilege/group/index` → `/privilege/group/index`（order 101，state 79）
  - 菜单管理 (`Module`) `/privilege/module/index` → `/privilege/module/index`（order 102，state 207）
  - 权限值管理 (`AppPrivilegeValue`) `/privilege/appPrivilegeValue/index` → `/privilege/appPrivilegeValue/index`（order 103）
- 组织管理 (`org`) `/org` → LAYOUT（order 101）
  - 公司管理 (`CompanyManager`) `/org/company/index` → `/org/company/index`（order 100）
    - 公司分类 (`CompanyType`) `/org/companyType/index` → `/org/companyType/index`（order 100）
    - 定义公司 (`Company`) `/org/company/index` → `/org/company/index`（order 200）
  - 定义角色 (`RoleManager`) `/roleManager` → LAYOUT（order 100）
    - 通用角色 (`Role`) `/org/role/index` → `/org/role/index`（order 100，state 79）
    - 矩阵角色 (`MatrixRole`) `/org/matrixRole/index` → `/org/matrixRole/index`（order 200）
  - 角色配置 (`RoleSettingManager`) `/roleSettingManager` → LAYOUT（order 200）
    - 通用角色人员 (`RolePersonal`) `/flowsetting/rolePersonal/index` → `/flowsetting/rolePersonal/index`（order 100）
    - 公司矩阵人员 (`CompanyMatrixRolePersonal`) `/flowsetting/companyMatrixRolePersonal/index` → `/flowsetting/companyMatrixRolePersonal/index`（order 200）
    - 部门矩阵人员 (`DeptMatrixRolePersonal`) `/flowsetting/deptMatrixRolePersonal/index` → `/flowsetting/deptMatrixRolePersonal/index`（order 300）
  - 部门管理 (`Department`) `/org/dept/index` → `/org/dept/index`（order 200，state 271）
  - 岗位管理 (`PositionInfoManager`) `/org/positionInfo/index` → `/org/positionInfo/index`（order 300）
    - 岗位序列 (`PositionSeq`) `/org/positionSeq/index` → `/org/positionSeq/index`（order 100）
    - 定义岗位 (`PositionInfo`) `/org/positionInfo/index` → `/org/positionInfo/index`（order 200）
  - 职级管理 (`JobGradeManager`) `/org/jobGrade/index` → LAYOUT（order 400）
    - 职级分类 (`JobGradeType`) `/org/jobGradeType/index` → `/org/jobGradeType/index`（order 100）
    - 定义职级 (`JobGrade`) `/org/jobGrade/index` → `/org/jobGrade/index`（order 200）
  - 人员管理 (`Personal`) `/org/personal/index` → `/org/personal/index`（order 500，state 511）
- 基础管理 (`base`) `/base` → LAYOUT（redirect `/privilege/account`，order 105，state 11）
  - 系统管理 (`SystemManager`) `/flowsetting` → LAYOUT（order 103）
    - 系统配置 (`CustomConfig`) `/base/systemConfig/customConfig` → `/base/systemConfig/customConfig`（order 100）
    - 平台配置管理 (`PlatformConfig`) `/base/platformConfig/index` → `/base/platformConfig/index`（order 100）
    - 应用管理 (`App`) `/base/app/index` → `/base/app/index`（order 100）
    - 接口管理 (`ApiInfo`) `/base/apiInfo/index` → `/base/apiInfo/index`（order 100）
    - 开关配置 (`SwitchConfig`) `/base/switchConfig/index` → `/base/switchConfig/index`（order 100，menu_type 为空）
    - 文档管理 (`DocManage`) `/base/docManage/index` → `/base/docManage/index`（order 100）
    - 系统变量 (`SystemConfig`) `/base/systemConfig/index` → `/base/systemConfig/index`（order 600，state 31）
    - 登录日志 (`LoginLog`) `/privilege/loginLog/index` → `/privilege/loginLog/index`（order 800）
    - 敏捷开发 (`FastDev`) `/fastDev` → LAYOUT（order 1000）
      - 代码生成 (`Coding`) `/demo/coding/index` → `/demo/coding/index`（order 900，state 103）
  - 基础数据 (`baseData`) `/baseData` → LAYOUT（order 104）
    - 图标管理 (`IconInfo`) `/base/iconInfo/index` → `/base/iconInfo/index`（order 100）
    - 常用系统管理 (`SystemInfo`) `/base/systemInfo/index` → `/base/systemInfo/index`（order 100）
    - 文件管理 (`FileManager`) `/base/fileManager/index` → `/base/fileManager/index`（order 500）
    - 励志短语 (`MotivateInfo`) `/base/motivateInfo/index` → `/base/motivateInfo/index`（order 800）
    - 日历管理 (`calendarManage`) `/calendarManage` → LAYOUT（redirect `LAYOUT`，order 900）
      - 类型管理 (`CalendarType`) `/base/calendarManage/type/index` → `/base/calendarManage/type/index`（order 901）
      - 日历维护 (`CalendarMaintain`) `/base/calendarManage/maintain/index` → `/base/calendarManage/maintain/index`（order 902）
      - 日历分配 (`CalendarAssign`) `/base/calendarManage/assign/index` → `/base/calendarManage/assign/index`（order 903）
    - 区域数据 (`Area`) `/base/area/index` → `/base/area/index`（order 1000）
  - 数据字典 (`dataDictManager`) `/baseData` → LAYOUT（order 400）
    - 字典分类 (`DicType`) `/base/dicType/index` → `/base/dicType/index`（order 100）
    - 定义字典 (`Dictionary`) `/base/dictionary/index` → `/base/dictionary/index`（order 200）
  - AI提示词模板 (`AI_Prompts`) `/ai` → LAYOUT（order 100）
    - 表单提示词工程 (`FormComponentInfo`) `/ai/formComponentInfo/index` → `/ai/formComponentInfo/index`（order 100）
  - 外部集成 (`ExternalManager`) `/externalmanager` → LAYOUT（order 107）
    - 外部接口 (`externalapi`) `/flow/externalApi/index` → `/flow/externalApi/index`（order 100）
    - 认证管理 (`BizTokenConfig`) `/base/bizTokenConfig/index` → `/base/bizTokenConfig/index`（order 101）
    - 系统管理 (`externalSystem`) `/flow/externalSystem/index` → `/flow/externalSystem/index`（order 102）
    - DB管理 (`externalDatabase`) `/flow/externalDatabase/index` → `/flow/externalDatabase/index`（order 104）
  - 系统集成 (`SystemIntegration`) `/systemIntegration` → LAYOUT（redirect `/systemIntegration/apiTesting`，order 106）
    - SDK文档 (`DragonSdk`) `/sys/integration/index` → `/sys/integration/index`（order 101）
    - Rest接口文档 (`Restful`) `/sys/integration/index` → `/sys/integration/index`（order 102）
    - Bpmn预览 (`BpmnViewer`) `/sys/integration/index` → `/sys/integration/index`（order 103）
    - Bpmn设计器 (`BpmnDesigner`) `/sys/integration/index` → `/sys/integration/index`（order 104，[隐藏][禁用][已删]）
    - 集成IM (`IntegrateThird`) `third` → LAYOUT（order 104）
      - 集成企业微信 (`WeChat`) `/sys/integration/index` → `/sys/integration/index`（order 100）
      - 集成钉钉 (`DingTalk`) `/sys/integration/index` → `/sys/integration/index`（order 102）
      - 集成飞书 (`FeiShu`) `/sys/integration/index` → `/sys/integration/index`（order 103）
    - 开放接口 (`ApiTesting`) `/base/apiTesting/index` → `/base/apiTesting/index`（order 105）
    - 端到端流程打通 (`ProcessIntegration`) `/sys/integration/index` → `/sys/integration/index`（order 500）
- 内容管理 (`cms`) `/cms` → LAYOUT（order 100）
  - 公文管理 (`Notice`) `/portal/cms/notice/index` → `/portal/cms/notice/index`（order 100，state 255）
    - 公文编辑 (`NoticeInput`) `/portal/cms/notice/NoticeInput` → `/portal/cms/notice/NoticeInput`（order 100，[隐藏]）
  - 轮播图管理 (`Banner`) `/portal/cms/banner/index` → `/portal/cms/banner/index`（order 100）
  - 发文主体 (`NoticeSubject`) `/portal/cms/noticeSubject/index` → `/portal/cms/noticeSubject/index`（order 100）
  - 新闻管理 (`News`) `/portal/cms/news/index` → `/portal/cms/news/index`（order 100）
    - 新闻编辑 (`NewsInput`) `/portal/cms/news/NewsInput` → `/portal/cms/news/NewsInput`（order 100，[隐藏][已删]）
  - 新闻分类 (`NewsCategory`) `/portal/cms/newsCategory/index` → `/portal/cms/newsCategory/index`（order 100）
  - 公文套头 (`NoticeTitle`) `/portal/cms/noticeTitle/index` → `/portal/cms/noticeTitle/index`（order 100）
  - 公告分类 (`NoticeCategory`) `/portal/cms/noticeCategory/index` → `/portal/cms/noticeCategory/index`（order 102）
  - 表单数据 (`FormDataList_kq_00404`) `/report/formData/index` → `/report/formData/index`（order 100，[已删]）
- 新闻公告 (`portal`) `/portal` → LAYOUT（redirect `/portal/cms/notice`，order 107）
  - 账号管理 (`FrontAccount`) `/front/account/index` → `/front/account/index`（order 99，[隐藏]）

### 7. 其他 / 自定义菜单
- MenuBookTest (`FormData_7Sb7Ny`) `/formData_7Sb7Ny` → LAYOUT（根，order 100100，[自定义菜单][隐藏][禁用]）
- 图表 (`ty_00435`) `/report/formData/index` → `/report/formData/index`（[自定义菜单][隐藏][禁用]；`pid=6347ceeb2c55c1405150e9a68df3940b`，父节点不在本脚本中）

### 备注
- 同名/同组件复用：系统集成下 `SDK文档`、`Rest接口文档`、`Bpmn预览`、`Bpmn设计器`、`端到端流程打通`
  以及 `集成IM` 下的 `集成企业微信`/`集成钉钉`/`集成飞书` 均指向同一个组件 `/sys/integration/index`，
  靠 `sn` 与 `state` 区分具体 tab/能力。
- `基础数据` 与 `数据字典` 的 `url` 同为 `/baseData`；`新闻公告` 下 `内容管理` 的 `url` 为 `/cms`。
- `流程迁移` 的 `url` 为 `copyModel`（无前导 `/`），组件为 `/flowoperation/copyModel/index`。
- 已删除数据（`del_flag=0`）仍存在于 SQL 导出中，前端生成菜单时应过滤。


### 经验

