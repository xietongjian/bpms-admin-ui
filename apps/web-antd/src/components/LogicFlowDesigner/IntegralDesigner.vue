<template>
  <div
    id="lf-designer__wrap"
    class="lf-designer_wrap"
    :class="{
      'is-readonly': !editable,
      'is-dark': isDark,
      'is-connect-mode': connectMode,
      'is-hand-tool': activeTool === 'hand',
      'is-space-pan': spacePressed,
      'is-panning': isPanning,
    }"
  >
    <div
      v-if="editable"
      class="lf-designer_palette"
      :class="{ 'is-resizing': paletteResizing }"
      :style="{ width: `${paletteWidth}px` }"
    >
      <div class="lf-designer_palette-toolbar">
        <span class="lf-designer_palette-toolbar-title">组件库</span>
        <div class="lf-designer_palette-toolbar-actions">
          <Tooltip
            :title="
              autoConnectOnAdd
                ? '点击组件时自动连接到当前选中节点：已开启'
                : '点击组件时自动连接到当前选中节点：已关闭'
            "
          >
            <Button
              size="small"
              type="text"
              class="lf-designer_palette-toggle-all"
              :class="{ 'is-active': autoConnectOnAdd }"
              :aria-pressed="autoConnectOnAdd"
              aria-label="点击组件时自动连接到当前选中节点"
              @click="toggleAutoConnectOnAdd"
            >
              <template #icon><LinkOutlined /></template>
            </Button>
          </Tooltip>
          <Tooltip :title="allPaletteCollapsed ? '全部展开' : '全部收起'">
            <Button
              size="small"
              type="text"
              class="lf-designer_palette-toggle-all"
              :aria-label="allPaletteCollapsed ? '全部展开组件分组' : '全部收起组件分组'"
              @click="toggleAllPaletteGroups"
            >
              <template #icon>
                <MenuUnfoldOutlined v-if="allPaletteCollapsed" />
                <MenuFoldOutlined v-else />
              </template>
            </Button>
          </Tooltip>
        </div>
      </div>
      <div class="lf-designer_palette-search">
        <Input
          v-model:value="paletteKeyword"
          size="small"
          allow-clear
          :placeholder="paletteSearchPlaceholder"
          aria-label="搜索组件"
        >
          <template #prefix><SearchOutlined /></template>
        </Input>
      </div>
      <div
        v-if="autoConnectOnAdd && selectedNode && !connectMode"
        class="lf-designer_palette-connect-hint"
        :title="`点击组件将自动连接到「${selectedConnectTargetLabel}」`"
      >
        <LinkOutlined />
        <span>点击组件连接到「{{ selectedConnectTargetLabel }}」</span>
      </div>
      <div class="lf-designer_palette-scroll">
        <div
          v-if="showQuickTemplates && (!paletteHasSearch || filteredQuickTemplates.length)"
          class="lf-designer_palette-group"
        >
          <button
            type="button"
            class="lf-designer_palette-title"
            :class="{ 'is-collapsed': isPaletteGroupCollapsed(QUICK_TEMPLATE_GROUP) }"
            :aria-expanded="!isPaletteGroupCollapsed(QUICK_TEMPLATE_GROUP)"
            :title="isPaletteGroupCollapsed(QUICK_TEMPLATE_GROUP) ? '展开快速模板' : '收起快速模板'"
            @click="togglePaletteGroup(QUICK_TEMPLATE_GROUP)"
          >
            <span class="lf-designer_palette-chevron"><RightOutlined /></span>
            <span class="lf-designer_palette-title-text">快速模板</span>
            <span class="lf-designer_palette-count">{{ filteredQuickTemplates.length }}</span>
          </button>
          <div
            v-show="!isPaletteGroupCollapsed(QUICK_TEMPLATE_GROUP)"
            class="lf-designer_palette-list"
          >
            <Button
              v-for="tpl in filteredQuickTemplates"
              :key="tpl.title"
              size="small"
              block
              class="lf-designer_palette-template-btn"
              :title="tpl.title"
              @click="tpl.action()"
            >
              <template #icon><PaletteIcon :name="tpl.icon" :tone="tpl.tone" /></template>
              <span class="lf-designer_palette-template-label">{{ tpl.title }}</span>
            </Button>
          </div>
        </div>
        <div
          v-for="group in filteredPaletteGroups"
          :key="group.title"
          class="lf-designer_palette-group"
        >
          <button
            type="button"
            class="lf-designer_palette-title"
            :class="{ 'is-collapsed': isPaletteGroupCollapsed(group.title) }"
            :aria-expanded="!isPaletteGroupCollapsed(group.title)"
            :title="
              isPaletteGroupCollapsed(group.title) ? `展开${group.title}` : `收起${group.title}`
            "
            @click="togglePaletteGroup(group.title)"
          >
            <span class="lf-designer_palette-chevron"><RightOutlined /></span>
            <span class="lf-designer_palette-title-text">{{ group.title }}</span>
            <span class="lf-designer_palette-count">{{ group.items.length }}</span>
          </button>
          <div v-show="!isPaletteGroupCollapsed(group.title)" class="lf-designer_palette-list">
            <div
              v-for="item in group.items"
              :key="`${group.title}-${item.label}`"
              class="lf-designer_palette-item"
              :title="
                item.tooltip
                  ? `${item.label}：${item.tooltip}（点击添加/拖拽到画布）`
                  : `${item.label}（点击添加/拖拽到画布）`
              "
              @pointerdown="startDragNode($event, item)"
              @click="addNode(item)"
            >
              <PaletteIcon
                :name="getPaletteIconMeta(item).name"
                :tone="getPaletteIconMeta(item).tone"
              />
              <span class="lf-designer_palette-label">{{ item.label }}</span>
            </div>
          </div>
        </div>
        <div
          v-if="paletteHasSearch && !filteredQuickTemplates.length && !filteredPaletteGroups.length"
          class="lf-designer_palette-empty"
        >
          未找到匹配的组件
        </div>
      </div>
    </div>
    <div
      v-if="editable"
      class="lf-designer_palette-resizer"
      title="拖拽调整组件库宽度，双击恢复默认"
      @pointerdown="startPaletteResize"
      @dblclick="resetPaletteWidth"
    ></div>

    <div class="lf-designer_main">
      <div v-if="editable || showReadonlyToolbar" class="lf-designer_toolbar">
        <Tooltip title="缩小">
          <Button size="small" type="text" @click="zoomOut"><ZoomOutOutlined /></Button>
        </Tooltip>
        <span class="lf-designer-zoom">{{ zoomPercent }}%</span>
        <Tooltip title="放大">
          <Button size="small" type="text" @click="zoomIn"><ZoomInOutlined /></Button>
        </Tooltip>
        <Tooltip title="重置缩放(100%)">
          <Button size="small" type="text" @click="resetZoom"><CompressOutlined /></Button>
        </Tooltip>
        <Tooltip title="适应画布">
          <Button size="small" type="text" class="lf-designer-fit-btn" @click="fitView">
            <AimOutlined />
            <span class="lf-designer-fit-btn-text">适应画布</span>
          </Button>
        </Tooltip>
        <template v-if="editable">
          <Divider type="vertical" />
          <Tooltip title="撤销 (Ctrl+Z)">
            <Button size="small" type="text" :disabled="!canUndo" @click="undo">
              <UndoOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="重做 (Ctrl+Y)">
            <Button size="small" type="text" :disabled="!canRedo" @click="redo">
              <RedoOutlined />
            </Button>
          </Tooltip>
          <Divider type="vertical" />
          <Tooltip title="删除选中 (Delete)">
            <Button size="small" type="text" :disabled="!hasSelection" @click="deleteSelected">
              <DeleteOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="清空画布">
            <Button size="small" type="text" @click="clearCanvas"><ClearOutlined /></Button>
          </Tooltip>
          <Divider type="vertical" />
          <div class="lf-designer-tool-group" role="group" aria-label="画布工具">
            <Tooltip title="选择工具 (V)：点击选择，空白处拖拽框选">
              <Button
                size="small"
                :type="activeTool === 'select' ? 'primary' : 'text'"
                class="lf-designer-tool-btn lf-designer-select-btn"
                :aria-pressed="activeTool === 'select'"
                aria-label="选择工具"
                @click="setActiveTool('select')"
              >
                <template #icon><SelectOutlined /></template>
              </Button>
            </Tooltip>
            <Tooltip title="手型工具 (H)：拖动画布平移（也可按住空格或中键拖动）">
              <Button
                size="small"
                :type="activeTool === 'hand' ? 'primary' : 'text'"
                class="lf-designer-tool-btn lf-designer-hand-btn"
                :aria-pressed="activeTool === 'hand'"
                aria-label="手型工具"
                @click="setActiveTool('hand')"
              >
                <template #icon><DragOutlined /></template>
              </Button>
            </Tooltip>
            <Tooltip
              :title="connectMode ? '退出连线模式（ESC）' : '连线工具 (C)：点击起点再点击终点'"
            >
              <Button
                size="small"
                :type="connectMode ? 'primary' : 'text'"
                class="lf-designer-tool-btn lf-designer-connect-btn"
                :aria-pressed="connectMode"
                aria-label="连线工具"
                @click="toggleConnectMode()"
              >
                <template #icon><LinkOutlined /></template>
              </Button>
            </Tooltip>
          </div>
          <Dropdown :trigger="['click']">
            <Tooltip title="自动布局">
              <Button size="small" type="text">
                <template #icon><ApartmentOutlined /></template>
              </Button>
            </Tooltip>
            <template #overlay>
              <DropdownMenu>
                <MenuItem key="horizontal" @click="confirmAutoLayout('horizontal')">
                  横向布局（从左到右）
                </MenuItem>
                <MenuItem key="vertical" @click="confirmAutoLayout('vertical')">
                  纵向布局（从上到下）
                </MenuItem>
              </DropdownMenu>
            </template>
          </Dropdown>
        </template>
        <Divider type="vertical" />
        <Tooltip
          :title="
            validationIssueCount > 0
              ? `${isArchitectureMode ? '架构检查' : '规范检查'}：发现 ${validationIssueCount} 项提示，点击查看`
              : `${isArchitectureMode ? '架构检查' : '规范检查'}：当前未发现明显问题`
          "
        >
          <Button
            size="small"
            type="text"
            class="lf-designer-validation-btn"
            :class="{
              'has-issues': validationIssueCount > 0,
              'is-pass': validationIssueCount === 0,
            }"
            @click="runValidation"
          >
            <template #icon><AuditOutlined /></template>
            <span>{{
              validationIssueCount > 0
                ? `${isArchitectureMode ? '检查' : '规范'} ${validationIssueCount}`
                : isArchitectureMode
                  ? '检查通过'
                  : '规范通过'
            }}</span>
          </Button>
        </Tooltip>
        <Tooltip title="查找节点 (Ctrl/Cmd + F)">
          <Button size="small" type="text" aria-label="查找节点" @click="openNodeSearch">
            <SearchOutlined />
          </Button>
        </Tooltip>
        <Tooltip title="导出图片">
          <Button size="small" type="text" @click="exportImage">
            <DownloadOutlined />
          </Button>
        </Tooltip>
        <Tooltip title="导出 JSON">
          <Button size="small" type="text" @click="exportJson">
            <FileTextOutlined />
          </Button>
        </Tooltip>
        <Tooltip title="操作指南与快捷键">
          <Button
            size="small"
            type="text"
            aria-label="查看操作指南与快捷键"
            @click="shortcutGuideOpen = true"
          >
            <QuestionCircleOutlined />
          </Button>
        </Tooltip>
        <Tooltip :title="minimapVisible ? '收起小地图' : '展开小地图'">
          <Button size="small" type="text" @click="toggleMinimap()">
            <ExpandOutlined />
          </Button>
        </Tooltip>
        <slot name="toolbar-extra"></slot>
      </div>
      <div
        class="lf-designer_canvas-wrap"
        @pointerdown.capture="handleCanvasPanPointerDown"
        @click.capture="handleCanvasClickCapture"
      >
        <div ref="canvasRef" class="lf-designer_canvas"></div>
        <div
          v-if="nodeSearchOpen"
          class="lf-designer-node-search"
          @pointerdown.stop
          @click.stop
          @keydown.stop
        >
          <Input
            ref="nodeSearchInputRef"
            v-model:value="nodeSearchKeyword"
            size="small"
            allow-clear
            placeholder="搜索节点名称、类型或阶段"
            @keydown.esc.stop.prevent="closeNodeSearch"
            @keydown.enter.prevent="locateFirstNodeSearchResult"
          >
            <template #prefix><SearchOutlined /></template>
          </Input>
          <div class="lf-designer-node-search-results">
            <button
              v-for="item in nodeSearchResults"
              :key="item.id"
              type="button"
              class="lf-designer-node-search-item"
              @click="locateNodeSearchResult(item)"
            >
              <span class="lf-designer-node-search-name" :title="item.name">{{ item.name }}</span>
              <span class="lf-designer-node-search-meta">
                {{ item.typeLabel }}{{ item.stageName ? ` · ${item.stageName}` : '' }}
              </span>
            </button>
            <div v-if="!nodeSearchResults.length" class="lf-designer-node-search-empty">
              未找到匹配节点
            </div>
          </div>
        </div>
        <div v-if="loading" class="lf-designer-loading" role="status" aria-live="polite">
          <span class="lf-designer-loading-spinner" aria-hidden="true"></span>
          <span class="lf-designer-loading-text">
            {{ isArchitectureMode ? '正在加载架构图...' : '正在加载流程图...' }}
          </span>
        </div>
        <div v-else-if="editable && canvasEmpty && !hideEmptyGuide" class="lf-designer-empty-guide">
          <div class="lf-designer-empty-title">
            {{ isArchitectureMode ? '开始绘制架构图' : '开始绘制业务流程' }}
          </div>
          <div class="lf-designer-empty-desc">
            {{
              isArchitectureMode
                ? '从左侧拖入架构模块、分组或基础图形，连接模块表达架构关系'
                : '从左侧拖入组件，或选中节点后点击「+」快速搭建流程'
            }}
          </div>
          <div class="lf-designer-empty-actions">
            <Button
              v-if="isArchitectureMode"
              size="small"
              type="primary"
              @click="addArchitectureModuleFromEmpty"
            >
              添加架构模块
            </Button>
            <Button v-else size="small" type="primary" @click="applyStarterTemplateFromEmpty">
              使用通用模板
            </Button>
            <Button size="small" @click="shortcutGuideOpen = true">查看操作指南</Button>
          </div>
        </div>
        <div
          v-if="laneDividerHint"
          class="lf-lane-divider-hint"
          :class="{
            'is-dragging': laneDividerHint.dragging,
            'is-horizontal': laneDividerHint.axis === 'y',
          }"
          aria-hidden="true"
        >
          <div class="lf-lane-divider-line" :style="laneDividerHint.lineStyle"></div>
          <div class="lf-lane-divider-tooltip" :style="laneDividerHint.tooltipStyle">
            {{ laneDividerHint.tooltip }}
          </div>
        </div>
        <div v-if="poolResizeHandles.length" class="lf-pool-resize-handles" aria-hidden="true">
          <div
            v-for="handle in poolResizeHandles"
            :key="handle.key"
            class="lf-pool-resize-handle"
            :class="`is-${handle.handle}`"
            :style="{ left: `${handle.left}px`, top: `${handle.top}px` }"
            :title="handle.title"
            @pointerdown.stop.prevent="startPoolResize($event, handle.handle)"
          ></div>
        </div>
        <div
          v-if="poolResizeTooltip"
          class="lf-pool-resize-tooltip"
          :style="{ left: `${poolResizeTooltip.left}px`, top: `${poolResizeTooltip.top}px` }"
        >
          {{ poolResizeTooltip.text }}
        </div>
        <div
          v-if="minimapVisible && editable"
          ref="minimapRef"
          class="lf-minimap"
          title="点击或拖动定位画布"
          @pointerdown="handleMinimapPointerDown"
        >
          <svg
            class="lf-minimap-svg"
            :class="{ 'is-dark': isDark }"
            :viewBox="`0 0 ${MINIMAP_WIDTH} ${MINIMAP_HEIGHT}`"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              v-for="edge in minimapSnapshot.edges"
              :key="edge.id"
              class="lf-minimap-edge"
              :points="edge.points"
              fill="none"
            />
            <template v-for="node in minimapSnapshot.nodes" :key="node.id">
              <line
                v-if="node.isArrow"
                class="lf-minimap-arrow"
                :x1="node.x1"
                :y1="node.y1"
                :x2="node.x2"
                :y2="node.y2"
              />
              <rect
                v-else
                class="lf-minimap-node"
                :class="[`is-${node.tone}`, { 'is-container': node.container }]"
                :x="node.x"
                :y="node.y"
                :width="node.width"
                :height="node.height"
                :rx="node.rx"
                :ry="node.ry"
              />
            </template>
            <rect
              v-if="minimapSnapshot.nodes.length && minimapSnapshot.viewport.width > 0"
              class="lf-minimap-viewport-rect"
              :x="minimapSnapshot.viewport.x"
              :y="minimapSnapshot.viewport.y"
              :width="minimapSnapshot.viewport.width"
              :height="minimapSnapshot.viewport.height"
              rx="2"
              ry="2"
            />
          </svg>
          <span v-if="!minimapSnapshot.nodes.length" class="lf-minimap-empty">暂无内容</span>
        </div>
        <div class="lf-attachment-badges">
          <button
            v-for="badge in attachmentBadges"
            :key="badge.id"
            type="button"
            class="lf-attachment-badge"
            :style="{ left: `${badge.left}px`, top: `${badge.top}px` }"
            :title="badge.title"
            @click.stop="selectNodeById(badge.id)"
          >
            <PaperClipOutlined />
            <span>{{ badge.count }}</span>
          </button>
        </div>
        <div
          v-if="nodeToolsVisible"
          ref="quickAddRef"
          class="lf-designer-quick-add"
          :class="{ 'is-menu-left': quickAddMenuLeft }"
          :style="quickAddStyle"
          @pointerdown.stop
          @click.stop
          @keydown.stop
        >
          <div class="lf-designer-quick-actions">
            <Tooltip v-if="quickAddVisible" :title="quickAddActionTooltip">
              <button
                type="button"
                class="lf-designer-quick-next-btn"
                :class="{ 'is-open': quickAddMenuOpen }"
                :aria-label="quickAddActionLabel"
                :title="quickAddActionLabel"
                @click="toggleQuickAddMenu"
              >
                <PlusOutlined />
              </button>
            </Tooltip>
            <button
              type="button"
              class="lf-designer-quick-more-btn"
              :class="{ 'is-open': nodeMoreMenuOpen }"
              aria-label="更多节点操作"
              title="更多节点操作"
              @click="toggleNodeMoreMenu"
            >
              <EllipsisOutlined />
            </button>
          </div>
          <div
            v-if="nodeMoreMenuOpen"
            class="lf-designer-quick-add-menu lf-designer-node-more-menu"
          >
            <button
              type="button"
              class="lf-designer-node-more-action"
              @click="handleDuplicateNodeFromMenu"
            >
              <CopyOutlined />
              <span>复制</span>
            </button>
            <button
              v-if="canConvertSelectedNode"
              type="button"
              class="lf-designer-node-more-action"
              @click="openConvertMenuFromMore"
            >
              <ToolOutlined />
              <span>切换</span>
            </button>
            <button
              type="button"
              class="lf-designer-node-more-action"
              @click="editSelectedNodeText"
            >
              <EditOutlined />
              <span>编辑</span>
            </button>
            <div class="lf-designer-node-more-divider"></div>
            <button
              v-if="canDeleteSelectedNode"
              type="button"
              class="lf-designer-node-more-action is-danger"
              @click="handleQuickDelete"
            >
              <DeleteOutlined />
              <span>删除</span>
            </button>
          </div>
          <div
            v-if="quickAddMenuOpen && quickAddVisible"
            class="lf-designer-quick-add-menu lf-designer-next-menu"
          >
            <div class="lf-designer-quick-add-menu-title">{{ quickAddActionLabel }}</div>
            <div class="lf-designer-quick-add-search">
              <Input
                ref="quickAddSearchRef"
                v-model:value="quickAddKeyword"
                size="small"
                allow-clear
                placeholder="搜索组件"
                @press-enter="addFirstQuickNextOption"
                @keydown.esc.stop.prevent="closeQuickAddMenu"
              >
                <template #prefix><SearchOutlined /></template>
              </Input>
            </div>
            <div class="lf-designer-quick-add-menu-list">
              <button
                v-for="option in filteredQuickAddOptions"
                :key="option.type"
                type="button"
                class="lf-designer-quick-add-option"
                @click="addQuickNextNode(option)"
              >
                <PaletteIcon
                  :name="getPaletteIconMeta(option).name"
                  :tone="getPaletteIconMeta(option).tone"
                />
                <span>{{ option.label }}</span>
              </button>
              <div v-if="!filteredQuickAddOptions.length" class="lf-designer-quick-add-empty">
                未找到匹配组件
              </div>
            </div>
          </div>
          <div v-if="convertMenuOpen" class="lf-designer-quick-add-menu lf-designer-convert-menu">
            <div class="lf-designer-quick-add-menu-title">切换组件类型</div>
            <div
              v-for="group in convertOptionGroups"
              :key="group.title"
              class="lf-designer-convert-group"
            >
              <div class="lf-designer-convert-group-title">{{ group.title }}</div>
              <button
                v-for="option in group.items"
                :key="option.type"
                type="button"
                class="lf-designer-quick-add-option"
                @click="convertSelectedNode(option)"
              >
                <PaletteIcon
                  :name="getPaletteIconMeta(option).name"
                  :tone="getPaletteIconMeta(option).tone"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
          </div>
        </div>
        <div
          v-if="edgeToolsVisible"
          ref="edgeToolsRef"
          class="lf-designer-edge-tools"
          :class="{ 'is-menu-left': edgeToolsMenuLeft }"
          :style="edgeToolsStyle"
          @pointerdown.stop
          @click.stop
          @keydown.stop
        >
          <div class="lf-designer-edge-actions">
            <Tooltip title="插入节点">
              <button
                type="button"
                class="lf-designer-edge-insert-btn"
                aria-label="在连线中间插入节点"
                @click="insertNodeOnSelectedEdge()"
              >
                <PlusOutlined />
              </button>
            </Tooltip>
          </div>
        </div>
        <div
          v-if="editable && (selectedNode || selectedEdge || selectedCount > 1)"
          ref="propsPanelRef"
          class="lf-designer-props"
          :class="{ 'is-collapsed': propPanelCollapsed }"
        >
          <div v-if="propPanelCollapsed" class="lf-designer-props-collapsed-bar">
            <button
              type="button"
              class="lf-designer-props-collapse-toggle"
              title="展开属性面板"
              @click="togglePropPanel"
            >
              <MenuUnfoldOutlined />
              <span>属性</span>
            </button>
          </div>
          <template v-else>
            <div class="lf-designer-props-header">
              <div class="lf-designer-props-header-main">
                <span class="lf-designer-props-header-title">元素属性</span>
                <span class="lf-designer-props-type-tag">{{ propHeaderType }}</span>
                <span class="lf-designer-props-header-name" :title="propHeaderName">
                  {{ propHeaderName }}
                </span>
              </div>
              <Tooltip title="收起属性面板">
                <button
                  type="button"
                  class="lf-designer-props-collapse-toggle"
                  aria-label="收起属性面板"
                  @click="togglePropPanel"
                >
                  <MenuFoldOutlined />
                </button>
              </Tooltip>
            </div>
            <div class="lf-designer-props-body">
              <div v-if="selectedNode || selectedEdge" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('basic') }"
                  :aria-expanded="isPropSectionOpen('basic')"
                  @click="togglePropSection('basic')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">基础信息</span>
                </button>
                <div v-show="isPropSectionOpen('basic')" class="lf-prop-section-body">
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">
                      <span v-if="isTextRequired" class="lf-prop-required">*</span>
                      {{ selectedEdge ? (isArchitectureMode ? '说明' : '连线文字') : '文本' }}
                    </label>
                    <Input
                      ref="propTextInputRef"
                      v-model:value="propText"
                      size="small"
                      :placeholder="
                        selectedEdge
                          ? isArchitectureMode
                            ? '请输入说明'
                            : '请输入连线文字'
                          : '请输入节点名称'
                      "
                      @input="applyText"
                      @change="applyText"
                      @press-enter="applyText"
                    />
                  </div>
                </div>
              </div>

              <div v-if="selectedNode && showBusinessSection" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('business') }"
                  :aria-expanded="isPropSectionOpen('business')"
                  @click="togglePropSection('business')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">{{ businessSectionTitle }}</span>
                </button>
                <div v-show="isPropSectionOpen('business')" class="lf-prop-section-body">
                  <div v-if="isDictNode" class="lf-prop-field">
                    <template v-if="isKpiNode">
                      <label class="lf-prop-field-label">{{ props.kpiLabel }}</label>
                      <Select
                        :value="selectedFlowKpiRow?.key || undefined"
                        size="small"
                        :options="flowKpiNodeOptions"
                        :disabled="!editable"
                        :placeholder="
                          flowKpiNodeOptions.length
                            ? `请选择${props.kpiLabel}`
                            : `请先在右侧添加${props.kpiLabel}`
                        "
                        style="width: 100%"
                        @change="handleFlowKpiNodeSelect"
                      />
                    </template>
                    <template v-else>
                      <label class="lf-prop-field-label">业务字典</label>
                      <BusinessDictSelector
                        :value="propDictItemId"
                        :dict-type="dictNodeKey"
                        :selected-item="dictNodeSelectedItem"
                        :disabled="!editable"
                        :placeholder="dictNodePlaceholder"
                        :title="dictNodeSelectorTitle"
                        @change="handleDictNodeSelect"
                      />
                    </template>
                  </div>
                  <template v-if="isDictNode">
                    <template v-if="!isKpiNode">
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">责任人</label>
                        <PersonalSelector
                          :value="ownerSelectorValue"
                          :multiple="false"
                          title="选择责任人"
                          placeholder="请选择责任人"
                          @change="handleOwnerChange"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">责任部门</label>
                        <OrgSelector
                          :value="deptSelectorValue"
                          :multiple="false"
                          :select-type="deptSelectType"
                          title="选择责任部门"
                          placeholder="请选择责任部门"
                          @change="handleDeptChange"
                        />
                      </div>
                    </template>
                    <template v-if="isFormNode">
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">表单编号</label>
                        <Input
                          v-model:value="propFormCode"
                          size="small"
                          placeholder="如：FORM-001"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">使用场景/填报角色</label>
                        <Input
                          v-model:value="propFormScene"
                          size="small"
                          placeholder="如：预算申报 / 部门预算员填报"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                    </template>
                    <template v-if="isDeliverableNode">
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">交付物类型</label>
                        <div class="lf-choice-cards" role="radiogroup" aria-label="交付物类型">
                          <label
                            v-for="option in deliverableTypeOptions"
                            :key="option.value"
                            class="lf-choice-card"
                            :class="{ 'is-active': propDeliverableType === option.value }"
                          >
                            <input
                              class="lf-choice-card-input"
                              type="radio"
                              name="lf-deliverable-type"
                              :value="option.value"
                              :checked="propDeliverableType === option.value"
                              @change="selectNodeBizOption('deliverableType', option.value)"
                            />
                            <span class="lf-choice-card-label">{{ option.label }}</span>
                          </label>
                        </div>
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">验收标准</label>
                        <InputTextarea
                          v-model:value="propDeliverableAcceptance"
                          size="small"
                          placeholder="如：内容完整、审批签字齐全、数据口径一致"
                          :auto-size="{ minRows: 2 }"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                    </template>
                    <template v-if="isKpiNode">
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">{{ kpiConfigTitle }}</label>
                        <div v-if="selectedFlowKpiRow" class="lf-kpi-readonly">
                          <div class="lf-kpi-readonly-row">
                            <span>目标值</span>
                            <strong>{{ selectedFlowKpiRow.targetValue || '-' }}</strong>
                          </div>
                          <div class="lf-kpi-readonly-row">
                            <span>统计频率</span>
                            <strong>{{ formatKpiFrequency(selectedFlowKpiRow.frequency) }}</strong>
                          </div>
                          <div class="lf-kpi-readonly-row">
                            <span>责任人</span>
                            <strong>{{ selectedFlowKpiRow.owner || '-' }}</strong>
                          </div>
                          <div v-if="selectedFlowKpiRow.formula" class="lf-kpi-readonly-formula">
                            口径：{{ selectedFlowKpiRow.formula }}
                          </div>
                          <div class="lf-kpi-readonly-tip">{{ kpiMaintainedTip }}</div>
                        </div>
                        <div v-else class="lf-kpi-readonly-empty">
                          {{ propDictName ? kpiSyncTip : '请先选择业务字典 KPI' }}
                        </div>
                      </div>
                    </template>
                  </template>
                  <template v-if="isArchitectureCoreNode">
                    <div v-if="isArchProcessNode" class="lf-prop-field">
                      <label class="lf-prop-field-label lf-arch-flow-label">
                        <span>关联业务流程</span>
                        <span
                          class="lf-arch-flow-status"
                          :class="{ 'is-bound': !!propBoundFlowId }"
                        >
                          {{ propBoundFlowId ? '已关联' : '待建模' }}
                        </span>
                      </label>
                      <Select
                        :value="boundFlowDisplayLabel || undefined"
                        style="width: 100%"
                        :open="false"
                        :allow-clear="!!propBoundFlowId"
                        placeholder="待建模，可稍后关联"
                        @click="handleBoundFlowTriggerClick"
                        @change="handleBoundFlowTriggerChange"
                        @mousedown.stop
                      >
                        <template #suffixIcon>
                          <SearchOutlined style="color: #666" />
                        </template>
                      </Select>
                      <div v-if="recommendedBoundFlowOption" class="lf-arch-flow-match">
                        <span>发现同名业务流程「{{ recommendedBoundFlowOption.label }}」</span>
                        <Button type="link" size="small" @click="handleBindRecommendedFlow">
                          一键关联
                        </Button>
                      </div>
                      <div v-else class="lf-arch-flow-tip">
                        {{
                          propBoundFlowId
                            ? '已关联，节点名称随业务流程台账同步'
                            : '流程尚未建模时可保持待建模，不影响保存'
                        }}
                      </div>
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任人</label>
                      <PersonalSelector
                        :value="ownerSelectorValue"
                        :multiple="false"
                        title="选择责任人"
                        placeholder="请选择责任人"
                        @change="handleOwnerChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">支撑系统</label>
                      <SystemSelector
                        :value="propSystemId"
                        :selected-item="systemSelectedItem"
                        placeholder="请选择支撑系统"
                        @select="handleSystemSelect"
                      />
                    </div>
                  </template>
                  <template v-if="isArchitectureOrgNode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">节点类型</label>
                      <div class="lf-choice-cards" role="radiogroup" aria-label="组织或角色类型">
                        <label
                          v-for="option in architectureParticipantTypeOptions"
                          :key="option.value"
                          class="lf-choice-card"
                          :class="{ 'is-active': propArchParticipantType === option.value }"
                        >
                          <input
                            class="lf-choice-card-input"
                            type="radio"
                            name="lf-arch-participant-type"
                            :value="option.value"
                            :checked="propArchParticipantType === option.value"
                            @change="selectArchitectureParticipantType(option.value)"
                          />
                          <span class="lf-choice-card-label">{{ option.label }}</span>
                        </label>
                      </div>
                    </div>
                    <div v-if="propArchParticipantType === 'org'" class="lf-prop-field">
                      <label class="lf-prop-field-label">选择组织</label>
                      <OrgSelector
                        :value="archOrgSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择组织/部门"
                        placeholder="请选择组织/部门"
                        @change="handleArchParticipantChange"
                      />
                    </div>
                    <div v-else class="lf-prop-field">
                      <label class="lf-prop-field-label">选择角色</label>
                      <RoleSelector
                        :value="archRoleSelectorValue"
                        :multiple="false"
                        title="选择角色"
                        placeholder="请选择角色"
                        @change="handleArchParticipantChange"
                      />
                    </div>
                    <div v-if="propArchParticipantType === 'org'" class="lf-prop-field">
                      <label class="lf-prop-field-label">组织负责人</label>
                      <PersonalSelector
                        :value="ownerSelectorValue"
                        :multiple="false"
                        title="选择组织负责人"
                        placeholder="请选择组织负责人"
                        @change="handleOwnerChange"
                      />
                    </div>
                  </template>
                  <template v-if="showBusinessFields && !isRuleNode && !isRiskControlNode">
                    <div v-if="isFlowBindingNode" class="lf-prop-field">
                      <label class="lf-prop-field-label">
                        <span class="lf-prop-required">*</span>
                        {{ isSubProcessNode ? '关联子流程' : '被调用流程' }}
                      </label>
                      <Select
                        :value="boundFlowDisplayLabel || undefined"
                        style="width: 100%"
                        :open="false"
                        :allow-clear="!!propBoundFlowId"
                        :placeholder="isSubProcessNode ? '请选择关联子流程' : '请选择被调用流程'"
                        @click="handleBoundFlowTriggerClick"
                        @change="handleBoundFlowTriggerChange"
                        @mousedown.stop
                      >
                        <template #suffixIcon>
                          <SearchOutlined style="color: #666" />
                        </template>
                      </Select>
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">执行方式</label>
                      <div class="lf-choice-cards" role="radiogroup" aria-label="业务活动执行方式">
                        <label
                          v-for="option in executorTypeOptions"
                          :key="option.value"
                          class="lf-choice-card"
                          :class="{ 'is-active': propExecutorType === option.value }"
                        >
                          <input
                            class="lf-choice-card-input"
                            type="radio"
                            name="lf-executor-type"
                            :value="option.value"
                            :checked="propExecutorType === option.value"
                            @change="selectExecutorType(option.value)"
                          />
                          <span class="lf-choice-card-label">{{ option.label }}</span>
                        </label>
                      </div>
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">
                        <span
                          v-if="
                            propExecutorType !== 'system' && !propOwnerName && !propOwnerRoleName
                          "
                          class="lf-prop-required"
                        >
                          *
                        </span>
                        责任人
                      </label>
                      <PersonalSelector
                        :value="ownerSelectorValue"
                        :multiple="false"
                        title="选择责任人"
                        placeholder="请选择责任人"
                        @change="handleOwnerChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">
                        {{ isReviewNode ? '评审角色' : '责任角色' }}
                      </label>
                      <RoleSelector
                        :value="ownerRoleSelectorValue"
                        :multiple="false"
                        :title="isReviewNode ? '选择评审角色' : '选择责任角色'"
                        :placeholder="isReviewNode ? '请选择评审角色' : '请选择责任角色'"
                        @change="handleOwnerRoleChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">
                        <span
                          v-if="propExecutorType !== 'human' && !propSystemName"
                          class="lf-prop-required"
                        >
                          *
                        </span>
                        支撑系统
                      </label>
                      <SystemSelector
                        :value="propSystemId"
                        :selected-item="systemSelectedItem"
                        placeholder="请选择支撑系统"
                        @select="handleSystemSelect"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">时效/SLA</label>
                      <Input
                        v-model:value="propSla"
                        size="small"
                        placeholder="如：3个工作日"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                        @press-enter="applyNodeBizProps"
                      />
                    </div>
                    <template v-if="isReviewNode">
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">评审类型</label>
                        <div class="lf-choice-cards" role="radiogroup" aria-label="评审类型">
                          <label
                            v-for="option in reviewTypeOptions"
                            :key="option.value"
                            class="lf-choice-card"
                            :class="{ 'is-active': propReviewType === option.value }"
                          >
                            <input
                              class="lf-choice-card-input"
                              type="radio"
                              name="lf-review-type"
                              :value="option.value"
                              :checked="propReviewType === option.value"
                              @change="selectNodeBizOption('reviewType', option.value)"
                            />
                            <span class="lf-choice-card-label">{{ option.label }}</span>
                          </label>
                        </div>
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">评审方式</label>
                        <div class="lf-choice-cards" role="radiogroup" aria-label="评审方式">
                          <label
                            v-for="option in reviewMethodOptions"
                            :key="option.value"
                            class="lf-choice-card"
                            :class="{ 'is-active': propReviewMethod === option.value }"
                          >
                            <input
                              class="lf-choice-card-input"
                              type="radio"
                              name="lf-review-method"
                              :value="option.value"
                              :checked="propReviewMethod === option.value"
                              @change="selectNodeBizOption('reviewMethod', option.value)"
                            />
                            <span class="lf-choice-card-label">{{ option.label }}</span>
                          </label>
                        </div>
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">
                          <span class="lf-prop-required">*</span>
                          关联交付物
                        </label>
                        <BusinessDictSelector
                          :value="propReviewDeliverables"
                          dict-type="deliverable"
                          value-mode="name"
                          multiple
                          :disabled="!editable"
                          placeholder="请选择关联交付物"
                          title="选择关联交付物"
                          @change="handleReviewDeliverablesChange"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">
                          <span class="lf-prop-required">*</span>
                          通过标准
                        </label>
                        <InputTextarea
                          v-model:value="propReviewCriteria"
                          size="small"
                          placeholder="如：评审意见全部闭环且无高风险遗留问题"
                          :auto-size="{ minRows: 2 }"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                    </template>
                  </template>
                  <template v-if="isArchitectureRuleNode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">规则来源/制度依据</label>
                      <InstitutionSelector
                        :value="propRuleSourceId"
                        :selected-item="ruleSourceSelectedItem"
                        placeholder="请选择制度依据"
                        @select="handleRuleSourceSelect"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">规则说明</label>
                      <InputTextarea
                        v-model:value="propRuleCondition"
                        size="small"
                        placeholder="如：供应商准入必须完成合规审查并保留审批记录"
                        :auto-size="{ minRows: 2 }"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任人</label>
                      <PersonalSelector
                        :value="ownerSelectorValue"
                        :multiple="false"
                        title="选择责任人"
                        placeholder="请选择责任人"
                        @change="handleOwnerChange"
                      />
                    </div>
                  </template>
                  <template v-if="isRuleNode && !isArchitectureMode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">规则类型</label>
                      <div class="lf-choice-cards" role="radiogroup" aria-label="规则类型">
                        <label
                          v-for="option in ruleTypeOptions"
                          :key="option.value"
                          class="lf-choice-card"
                          :class="{ 'is-active': propRuleType === option.value }"
                        >
                          <input
                            class="lf-choice-card-input"
                            type="radio"
                            name="lf-rule-type"
                            :value="option.value"
                            :checked="propRuleType === option.value"
                            @change="selectNodeBizOption('ruleType', option.value)"
                          />
                          <span class="lf-choice-card-label">{{ option.label }}</span>
                        </label>
                      </div>
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">规则来源</label>
                      <InstitutionSelector
                        :value="propRuleSourceId"
                        :selected-item="ruleSourceSelectedItem"
                        placeholder="请选择规则来源制度"
                        @select="handleRuleSourceSelect"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">
                        <span class="lf-prop-required">*</span>
                        规则条件
                      </label>
                      <InputTextarea
                        v-model:value="propRuleCondition"
                        size="small"
                        placeholder="如：合同金额 > 100 万"
                        :auto-size="{ minRows: 2 }"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">
                        <span class="lf-prop-required">*</span>
                        决策结果
                      </label>
                      <Input
                        v-model:value="propDecisionResult"
                        size="small"
                        placeholder="如：需法务会签 / 不允许准入"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                        @press-enter="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任人</label>
                      <PersonalSelector
                        :value="ownerSelectorValue"
                        :multiple="false"
                        title="选择责任人"
                        placeholder="请选择责任人"
                        @change="handleOwnerChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任角色</label>
                      <RoleSelector
                        :value="ownerRoleSelectorValue"
                        :multiple="false"
                        title="选择责任角色"
                        placeholder="请选择责任角色"
                        @change="handleOwnerRoleChange"
                      />
                    </div>
                  </template>
                  <template v-if="isRiskControlNode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">类型</label>
                      <div class="lf-choice-cards" role="radiogroup" aria-label="风险控制类型">
                        <label
                          v-for="option in riskTypeOptions"
                          :key="option.value"
                          class="lf-choice-card"
                          :class="{ 'is-active': propRiskType === option.value }"
                        >
                          <input
                            class="lf-choice-card-input"
                            type="radio"
                            name="lf-risk-type"
                            :value="option.value"
                            :checked="propRiskType === option.value"
                            @change="selectNodeBizOption('riskType', option.value)"
                          />
                          <span class="lf-choice-card-label">{{ option.label }}</span>
                        </label>
                      </div>
                    </div>
                    <template v-if="propRiskType === 'risk'">
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">风险等级</label>
                        <div class="lf-choice-cards" role="radiogroup" aria-label="风险等级">
                          <label
                            v-for="option in riskLevelOptions"
                            :key="option.value"
                            class="lf-choice-card"
                            :class="{ 'is-active': propRiskLevel === option.value }"
                          >
                            <input
                              class="lf-choice-card-input"
                              type="radio"
                              name="lf-risk-level"
                              :value="option.value"
                              :checked="propRiskLevel === option.value"
                              @change="selectNodeBizOption('riskLevel', option.value)"
                            />
                            <span class="lf-choice-card-label">{{ option.label }}</span>
                          </label>
                        </div>
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">影响描述</label>
                        <InputTextarea
                          v-model:value="propRiskImpact"
                          size="small"
                          placeholder="描述风险发生后的业务影响"
                          :auto-size="{ minRows: 2 }"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">应对措施</label>
                        <InputTextarea
                          v-model:value="propRiskResponse"
                          size="small"
                          placeholder="填写风险应对/缓释措施"
                          :auto-size="{ minRows: 2 }"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                    </template>
                    <template v-else>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">控制方式</label>
                        <div class="lf-choice-cards" role="radiogroup" aria-label="控制方式">
                          <label
                            v-for="option in controlModeOptions"
                            :key="option.value"
                            class="lf-choice-card"
                            :class="{ 'is-active': propControlMode === option.value }"
                          >
                            <input
                              class="lf-choice-card-input"
                              type="radio"
                              name="lf-control-mode"
                              :value="option.value"
                              :checked="propControlMode === option.value"
                              @change="selectNodeBizOption('controlMode', option.value)"
                            />
                            <span class="lf-choice-card-label">{{ option.label }}</span>
                          </label>
                        </div>
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">控制责任人</label>
                        <PersonalSelector
                          :value="controlOwnerSelectorValue"
                          :multiple="false"
                          title="选择控制责任人"
                          placeholder="请选择控制责任人"
                          @change="handleControlOwnerChange"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">控制角色</label>
                        <RoleSelector
                          :value="controlRoleSelectorValue"
                          :multiple="false"
                          title="选择控制角色"
                          placeholder="请选择控制角色"
                          @change="handleControlRoleChange"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">控制频率</label>
                        <Select
                          v-model:value="propControlFrequency"
                          size="small"
                          :options="controlFrequencyOptions"
                          @change="applyNodeBizProps"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">控制要求</label>
                        <InputTextarea
                          v-model:value="propControlRequirement"
                          size="small"
                          placeholder="填写制度对当前控制点的具体要求"
                          :auto-size="{ minRows: 2 }"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                        />
                      </div>
                      <div class="lf-prop-field">
                        <label class="lf-prop-field-label">控制证据/表单</label>
                        <Input
                          v-model:value="propControlEvidence"
                          size="small"
                          placeholder="如：审批单 / 检查记录 / 台账"
                          @input="applyNodeBizProps"
                          @change="applyNodeBizProps"
                          @press-enter="applyNodeBizProps"
                        />
                      </div>
                    </template>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">关联制度</label>
                      <InstitutionSelector
                        :value="propInstitutionId"
                        :selected-item="riskInstitutionSelectedItem"
                        placeholder="请选择制度依据"
                        @select="handleRiskInstitutionSelect"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">关联条款</label>
                      <Input
                        v-model:value="propClauseRef"
                        size="small"
                        placeholder="如：第三章 第12条"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                        @press-enter="applyNodeBizProps"
                      />
                    </div>
                  </template>
                  <template v-if="isSystemNode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">关联系统</label>
                      <SystemSelector
                        :value="propSystemId"
                        :selected-item="systemSelectedItem"
                        placeholder="请选择系统/应用"
                        @select="handleSystemSelect"
                      />
                    </div>
                  </template>
                  <template v-if="isDataObjectNode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">关联系统</label>
                      <SystemSelector
                        :value="propSystemId"
                        :selected-item="systemSelectedItem"
                        placeholder="请选择关联系统"
                        @select="handleSystemSelect"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">数据来源/去向</label>
                      <Input
                        v-model:value="propDataFlow"
                        size="small"
                        placeholder="如：来源于业务系统，流向财务核算系统"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">字段/数据项</label>
                      <InputTextarea
                        v-model:value="propDataFields"
                        size="small"
                        placeholder="填写主要字段或数据项"
                        :auto-size="{ minRows: 2 }"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                  </template>
                  <template v-if="isDataStoreNode">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">关联系统</label>
                      <SystemSelector
                        :value="propSystemId"
                        :selected-item="systemSelectedItem"
                        placeholder="请选择关联系统"
                        @select="handleSystemSelect"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">存储位置/库表</label>
                      <Input
                        v-model:value="propDataLocation"
                        size="small"
                        placeholder="如：财务库 / 预算主表"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">读写方式</label>
                      <Input
                        v-model:value="propDataAccessMode"
                        size="small"
                        placeholder="如：只读 / 读写 / 批量同步"
                        @input="applyNodeBizProps"
                        @change="applyNodeBizProps"
                      />
                    </div>
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">责任部门</label>
                      <OrgSelector
                        :value="deptSelectorValue"
                        :multiple="false"
                        :select-type="deptSelectType"
                        title="选择责任部门"
                        placeholder="请选择责任部门"
                        @change="handleDeptChange"
                      />
                    </div>
                  </template>
                  <div v-if="isEventDefinitionNode" class="lf-prop-field">
                    <label class="lf-prop-field-label">事件定义</label>
                    <Select
                      v-model:value="propEventType"
                      size="small"
                      :options="eventTypeOptions"
                      @change="applyEventType"
                    />
                  </div>
                  <div v-if="showRemarkField" class="lf-prop-field">
                    <label class="lf-prop-field-label">{{
                      isArchitectureOrgNode ? '职责说明' : '说明'
                    }}</label>
                    <InputTextarea
                      v-model:value="propRemark"
                      size="small"
                      :placeholder="
                        isArchitectureOrgNode
                          ? '描述该组织或角色的职责、权限边界或参与方式'
                          : '节点说明/备注'
                      "
                      :auto-size="{ minRows: 2 }"
                      @input="applyNodeBizProps"
                      @change="applyNodeBizProps"
                    />
                  </div>
                </div>
              </div>

              <div v-if="selectedNode && showAttachmentSection" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('attachments') }"
                  :aria-expanded="isPropSectionOpen('attachments')"
                  @click="togglePropSection('attachments')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">附件</span>
                  <span class="lf-prop-section-count">{{ selectedNodeAttachments.length }}</span>
                </button>
                <div v-show="isPropSectionOpen('attachments')" class="lf-prop-section-body">
                  <div class="lf-attachment-actions">
                    <Button
                      size="small"
                      type="primary"
                      class="lf-attachment-upload-btn"
                      :loading="attachmentUploading"
                      @click="triggerAttachmentUpload"
                    >
                      <template #icon><PaperClipOutlined /></template>
                      上传附件
                    </Button>
                    <span class="lf-attachment-tip">PDF/Office/图片，单个 ≤50MB</span>
                    <input
                      ref="attachmentInputRef"
                      type="file"
                      class="lf-attachment-input"
                      multiple
                      @change="handleAttachmentFileChange"
                    />
                  </div>
                  <div v-if="!selectedNodeAttachments.length" class="lf-attachment-empty">
                    暂无附件
                  </div>
                  <div v-else class="lf-attachment-list">
                    <div
                      v-for="file in selectedNodeAttachments"
                      :key="file.id"
                      class="lf-attachment-item"
                    >
                      <FileTextOutlined class="lf-attachment-file-icon" />
                      <div class="lf-attachment-main">
                        <div class="lf-attachment-name" :title="file.name">{{ file.name }}</div>
                        <div class="lf-attachment-meta">
                          {{ formatAttachmentSize(file.size) }}
                          <span v-if="file.uploadTime"> · {{ file.uploadTime }}</span>
                        </div>
                      </div>
                      <div class="lf-attachment-item-actions">
                        <Tooltip title="预览">
                          <Button
                            type="text"
                            size="small"
                            class="lf-attachment-action-btn"
                            @click.stop="previewNodeAttachment(file)"
                          >
                            <EyeOutlined />
                          </Button>
                        </Tooltip>
                        <Tooltip title="下载">
                          <Button
                            type="text"
                            size="small"
                            class="lf-attachment-action-btn"
                            :loading="attachmentDownloadingId === file.id"
                            @click.stop="downloadNodeAttachment(file)"
                          >
                            <DownloadOutlined />
                          </Button>
                        </Tooltip>
                        <Tooltip title="移除">
                          <Button
                            type="text"
                            size="small"
                            danger
                            class="lf-attachment-action-btn"
                            @click.stop="removeNodeAttachment(file)"
                          >
                            <DeleteOutlined />
                          </Button>
                        </Tooltip>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="
                  selectedNode && (selectedNode.type === 'pool' || selectedNode.type === 'lane')
                "
                class="lf-prop-section"
              >
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('lane') }"
                  :aria-expanded="isPropSectionOpen('lane')"
                  @click="togglePropSection('lane')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">
                    {{ selectedNode.type === 'pool' ? '泳池设置' : '泳道设置' }}
                  </span>
                </button>
                <div v-show="isPropSectionOpen('lane')" class="lf-prop-section-body">
                  <div class="lf-prop-size-grid">
                    <div class="lf-prop-size-item">
                      <label class="lf-prop-field-label">
                        {{ selectedNode.type === 'pool' ? '泳池宽度' : '泳道宽度' }}
                      </label>
                      <InputNumber
                        v-model:value="propWidth"
                        size="small"
                        :min="propWidthMin"
                        :controls="false"
                        @change="applySize"
                      />
                    </div>
                    <div class="lf-prop-size-item">
                      <label class="lf-prop-field-label">
                        {{ selectedNode.type === 'pool' ? '泳池高度' : '泳道高度' }}
                      </label>
                      <InputNumber
                        v-model:value="propHeight"
                        size="small"
                        :min="propHeightMin"
                        :controls="false"
                        @change="applySize"
                      />
                    </div>
                  </div>
                  <div v-if="selectedNode.type === 'lane'" class="lf-prop-field">
                    <label class="lf-prop-field-label">所属泳池</label>
                    <span class="lf-prop-readonly-value">{{ selectedLanePoolName }}</span>
                    <span class="lf-prop-help-tip">
                      排列方向由所属泳池统一控制：
                      {{
                        selectedLaneDirection === 'horizontal'
                          ? '横向（泳道上下排列）'
                          : '纵向（泳道左右排列）'
                      }}
                    </span>
                  </div>
                  <div v-if="selectedNode.type === 'pool'" class="lf-prop-field">
                    <label class="lf-prop-field-label">排列方向</label>
                    <div class="lf-choice-cards" role="radiogroup" aria-label="泳池排列方向">
                      <label
                        v-for="option in poolDirectionOptions"
                        :key="option.value"
                        class="lf-choice-card lf-direction-card"
                        :class="{ 'is-active': propPoolDirection === option.value }"
                      >
                        <input
                          class="lf-choice-card-input"
                          type="radio"
                          name="lf-pool-direction"
                          :value="option.value"
                          :checked="propPoolDirection === option.value"
                          @change="selectPoolDirection(option.value)"
                        />
                        <span class="lf-choice-card-label">{{ option.label }}</span>
                        <span class="lf-choice-card-desc">{{ option.desc }}</span>
                      </label>
                    </div>
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">参与方类型</label>
                    <Select
                      v-model:value="propPoolParticipantType"
                      size="small"
                      :options="poolParticipantTypeOptions"
                      @change="applyPoolSemanticProps"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">负责部门</label>
                    <OrgSelector
                      :value="poolDeptSelectorValue"
                      :multiple="false"
                      :select-type="deptSelectType"
                      title="选择负责部门"
                      placeholder="请选择负责部门"
                      @change="handlePoolDeptChange"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">负责角色</label>
                    <RoleSelector
                      :value="poolRoleSelectorValue"
                      :multiple="false"
                      title="选择负责角色"
                      placeholder="请选择负责角色"
                      @change="handlePoolRoleChange"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">说明</label>
                    <InputTextarea
                      v-model:value="propPoolRemark"
                      size="small"
                      :placeholder="
                        selectedNode.type === 'pool'
                          ? '填写该泳池参与方的职责说明'
                          : '填写该泳道的职责说明'
                      "
                      :auto-size="{ minRows: 2 }"
                      @input="applyPoolSemanticProps"
                      @change="applyPoolSemanticProps"
                    />
                  </div>
                  <div class="lf-designer-lane-actions">
                    <template v-if="selectedNode.type === 'lane'">
                      <Button size="small" @click="handleInsertLane('before')">
                        {{
                          selectedLaneDirection === 'horizontal' ? '上方插入泳道' : '左侧插入泳道'
                        }}
                      </Button>
                      <Button size="small" @click="handleInsertLane('after')">
                        {{
                          selectedLaneDirection === 'horizontal' ? '下方插入泳道' : '右侧插入泳道'
                        }}
                      </Button>
                      <Button
                        size="small"
                        :disabled="!selectedLaneCanMovePrev"
                        @click="handleMoveSelectedLane('prev')"
                      >
                        {{ selectedLaneDirection === 'horizontal' ? '上移泳道' : '左移泳道' }}
                      </Button>
                      <Button
                        size="small"
                        :disabled="!selectedLaneCanMoveNext"
                        @click="handleMoveSelectedLane('next')"
                      >
                        {{ selectedLaneDirection === 'horizontal' ? '下移泳道' : '右移泳道' }}
                      </Button>
                      <Button
                        size="small"
                        danger
                        :disabled="!selectedLaneCanDelete"
                        @click="handleDeleteSelectedLane"
                      >
                        删除此泳道
                      </Button>
                    </template>
                    <template v-else>
                      <Button size="small" @click="handleAddLaneFromPanel">+ 添加泳道</Button>
                      <Button size="small" danger @click="handleDeleteSelectedPool"
                        >删除泳池</Button
                      >
                    </template>
                    <Button size="small" @click="handleEqualizeLanes">等分泳道</Button>
                  </div>
                </div>
              </div>

              <div v-if="selectedEdge" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('semantics') }"
                  :aria-expanded="isPropSectionOpen('semantics')"
                  @click="togglePropSection('semantics')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">
                    {{ isArchitectureMode ? '关系' : '流程语义' }}
                  </span>
                </button>
                <div v-show="isPropSectionOpen('semantics')" class="lf-prop-section-body">
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">
                      {{ isArchitectureMode ? '类型' : '连线语义' }}
                    </label>
                    <div
                      v-if="isArchitectureMode"
                      class="lf-choice-cards"
                      role="radiogroup"
                      aria-label="关系类型"
                    >
                      <label
                        v-for="option in architectureEdgeTypeOptions"
                        :key="option.value"
                        class="lf-choice-card"
                        :class="{ 'is-active': propFlowType === option.value }"
                      >
                        <input
                          class="lf-choice-card-input"
                          type="radio"
                          name="lf-architecture-edge-type"
                          :value="option.value"
                          :checked="propFlowType === option.value"
                          @change="selectEdgeFlowType(option.value)"
                        />
                        <span class="lf-choice-card-label">{{ option.label }}</span>
                      </label>
                    </div>
                    <Select
                      v-else
                      v-model:value="propFlowType"
                      size="small"
                      :options="edgeSemanticOptions"
                      @change="applyFlowType"
                    />
                  </div>
                  <div
                    v-if="
                      !isArchitectureMode &&
                      (propFlowType === 'condition' || propFlowType === 'exception')
                    "
                    class="lf-prop-field"
                  >
                    <label class="lf-prop-field-label">分支条件</label>
                    <Input
                      v-model:value="propCondition"
                      size="small"
                      placeholder="如：金额 > 10 万"
                      @change="applyEdgeCondition"
                      @press-enter="applyEdgeCondition"
                    />
                  </div>
                </div>
              </div>

              <div v-if="selectedNode || selectedEdge" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('style') }"
                  :aria-expanded="isPropSectionOpen('style')"
                  @click="togglePropSection('style')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">样式与尺寸</span>
                </button>
                <div v-show="isPropSectionOpen('style')" class="lf-prop-section-body">
                  <template v-if="selectedNode">
                    <div v-if="selectedNode.type === 'biz:arrow'" class="lf-prop-field">
                      <label class="lf-prop-field-label">箭头方向</label>
                      <Select
                        v-model:value="propArrowDirection"
                        size="small"
                        :options="arrowDirectionOptions"
                        @change="applyArrowDirection"
                      />
                      <span class="lf-prop-help-tip">
                        辅助箭头仅用于标注，不会连接节点；流程流转请使用连线工具或节点锚点。
                      </span>
                    </div>
                    <div
                      v-if="selectedNode.type !== 'pool' && selectedNode.type !== 'lane'"
                      class="lf-prop-size-grid"
                    >
                      <div class="lf-prop-size-item">
                        <label class="lf-prop-field-label">宽</label>
                        <InputNumber
                          v-model:value="propWidth"
                          size="small"
                          :min="propWidthMin"
                          :controls="false"
                          @change="applySize"
                        />
                      </div>
                      <div class="lf-prop-size-item">
                        <label class="lf-prop-field-label">高</label>
                        <InputNumber
                          v-model:value="propHeight"
                          size="small"
                          :min="propHeightMin"
                          :controls="false"
                          @change="applySize"
                        />
                      </div>
                    </div>
                    <div v-if="selectedNode.type !== 'biz:arrow'" class="lf-prop-color-field">
                      <div class="lf-prop-color-head">
                        <label class="lf-prop-field-label">填充色</label>
                      </div>
                      <div class="lf-prop-color-control">
                        <label class="lf-prop-color-swatch-wrap">
                          <input
                            type="color"
                            class="lf-prop-color-native"
                            :value="toColorInputValue(propFill)"
                            @input="onNativeNodeColor('fill', $event)"
                          />
                          <span
                            class="lf-prop-color-swatch"
                            :style="{ background: toColorInputValue(propFill) }"
                          ></span>
                        </label>
                        <span class="lf-prop-color-hex">{{ formatColorHex(propFill) }}</span>
                        <button
                          type="button"
                          class="lf-prop-color-reset"
                          title="恢复默认填充色"
                          @click="resetNodeColor('fill')"
                        >
                          默认
                        </button>
                      </div>
                      <div class="lf-prop-color-palette">
                        <button
                          v-for="color in nodeColorPalette"
                          :key="`fill-${color.value}`"
                          type="button"
                          class="lf-prop-color-dot"
                          :class="{ 'is-active': isSameColor(propFill, color.value) }"
                          :style="{ background: color.value }"
                          :title="color.label"
                          @click="setNodeColor('fill', color.value)"
                        ></button>
                      </div>
                    </div>
                    <div class="lf-prop-color-field">
                      <div class="lf-prop-color-head">
                        <label class="lf-prop-field-label">边框色</label>
                      </div>
                      <div class="lf-prop-color-control">
                        <label class="lf-prop-color-swatch-wrap">
                          <input
                            type="color"
                            class="lf-prop-color-native"
                            :value="toColorInputValue(propStroke)"
                            @input="onNativeNodeColor('stroke', $event)"
                          />
                          <span
                            class="lf-prop-color-swatch"
                            :style="{ background: toColorInputValue(propStroke) }"
                          ></span>
                        </label>
                        <span class="lf-prop-color-hex">{{ formatColorHex(propStroke) }}</span>
                        <button
                          type="button"
                          class="lf-prop-color-reset"
                          title="恢复默认边框色"
                          @click="resetNodeColor('stroke')"
                        >
                          默认
                        </button>
                      </div>
                      <div class="lf-prop-color-palette">
                        <button
                          v-for="color in nodeColorPalette"
                          :key="`stroke-${color.value}`"
                          type="button"
                          class="lf-prop-color-dot"
                          :class="{ 'is-active': isSameColor(propStroke, color.value) }"
                          :style="{ background: color.value }"
                          :title="color.label"
                          @click="setNodeColor('stroke', color.value)"
                        ></button>
                      </div>
                    </div>
                    <div class="lf-prop-style-footer">
                      <Button size="small" type="link" @click="resetNodeStyle">
                        恢复默认样式
                      </Button>
                    </div>
                  </template>
                  <template v-else-if="selectedEdge">
                    <div class="lf-prop-field">
                      <label class="lf-prop-field-label">连线类型</label>
                      <div class="lf-choice-cards" role="radiogroup" aria-label="连线类型">
                        <label
                          v-for="option in edgeTypeOptions"
                          :key="option.value"
                          class="lf-choice-card"
                          :class="{ 'is-active': propEdgeType === option.value }"
                        >
                          <input
                            class="lf-choice-card-input"
                            type="radio"
                            name="lf-edge-type"
                            :value="option.value"
                            :checked="propEdgeType === option.value"
                            @change="selectEdgeType(option.value)"
                          />
                          <span class="lf-choice-card-label">{{ option.label }}</span>
                        </label>
                      </div>
                    </div>
                    <div class="lf-prop-color-field">
                      <div class="lf-prop-color-head">
                        <label class="lf-prop-field-label">连线颜色</label>
                        <button
                          type="button"
                          class="lf-prop-color-reset"
                          title="恢复默认连线颜色"
                          @click="resetEdgeColor"
                        >
                          默认
                        </button>
                      </div>
                      <div class="lf-prop-color-control">
                        <label class="lf-prop-color-swatch-wrap">
                          <input
                            type="color"
                            class="lf-prop-color-native"
                            :value="toColorInputValue(propStroke)"
                            @input="onNativeEdgeColor($event)"
                          />
                          <span
                            class="lf-prop-color-swatch"
                            :style="{ background: toColorInputValue(propStroke) }"
                          ></span>
                        </label>
                        <span class="lf-prop-color-hex">{{ formatColorHex(propStroke) }}</span>
                      </div>
                      <div class="lf-prop-color-palette">
                        <button
                          v-for="color in edgeColorPalette"
                          :key="`edge-${color.value}`"
                          type="button"
                          class="lf-prop-color-dot"
                          :class="{ 'is-active': isSameColor(propStroke, color.value) }"
                          :style="{ background: color.value }"
                          :title="color.label"
                          @click="setEdgeColor(color.value)"
                        ></button>
                      </div>
                    </div>
                  </template>
                </div>
              </div>

              <div v-if="multiSelectedBusinessNodeIds.length" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('batch') }"
                  :aria-expanded="isPropSectionOpen('batch')"
                  @click="togglePropSection('batch')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">批量设置</span>
                  <span class="lf-prop-section-count">
                    {{ multiSelectedBusinessNodeIds.length }} 个业务节点
                  </span>
                </button>
                <div v-show="isPropSectionOpen('batch')" class="lf-prop-section-body">
                  <div class="lf-designer-props-tip">
                    修改后立即应用到选中的业务节点，留空表示不修改
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">执行方式</label>
                    <div class="lf-choice-cards" role="radiogroup" aria-label="批量设置执行方式">
                      <label
                        v-for="option in batchExecutorTypeOptions"
                        :key="option.value"
                        class="lf-choice-card"
                        :class="{ 'is-active': (batchExecutorType || '') === option.value }"
                      >
                        <input
                          class="lf-choice-card-input"
                          type="radio"
                          name="lf-batch-executor-type"
                          :value="option.value"
                          :checked="(batchExecutorType || '') === option.value"
                          @change="handleBatchExecutorCardChange(option.value)"
                        />
                        <span class="lf-choice-card-label">{{ option.label }}</span>
                      </label>
                    </div>
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">责任人</label>
                    <PersonalSelector
                      :value="batchOwnerSelected"
                      :multiple="false"
                      title="批量选择责任人"
                      placeholder="请选择责任人"
                      @change="handleBatchOwnerChange"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">时效/SLA</label>
                    <Input
                      v-model:value="batchSla"
                      size="small"
                      placeholder="不修改可留空"
                      @change="handleBatchSlaChange"
                      @press-enter="handleBatchSlaChange"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">责任部门</label>
                    <OrgSelector
                      :value="batchDeptSelected"
                      :multiple="false"
                      :select-type="deptSelectType"
                      title="批量选择责任部门"
                      placeholder="请选择责任部门"
                      @change="handleBatchDeptChange"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">责任角色</label>
                    <RoleSelector
                      :value="batchRoleSelected"
                      :multiple="false"
                      title="批量选择责任角色"
                      placeholder="请选择责任角色"
                      @change="handleBatchRoleChange"
                    />
                  </div>
                  <div class="lf-prop-field">
                    <label class="lf-prop-field-label">支撑系统</label>
                    <SystemSelector
                      :value="batchSystemSelected?.id || ''"
                      :selected-item="batchSystemSelected"
                      placeholder="请选择支撑系统"
                      @select="handleBatchSystemSelect"
                    />
                  </div>
                </div>
              </div>

              <div v-if="selectedCount > 1" class="lf-prop-section">
                <button
                  type="button"
                  class="lf-prop-section-header"
                  :class="{ 'is-collapsed': !isPropSectionOpen('align') }"
                  :aria-expanded="isPropSectionOpen('align')"
                  @click="togglePropSection('align')"
                >
                  <span class="lf-prop-section-chevron"><RightOutlined /></span>
                  <span class="lf-prop-section-title">对齐与分布</span>
                </button>
                <div v-show="isPropSectionOpen('align')" class="lf-prop-section-body">
                  <div class="lf-designer-align-btns">
                    <Button size="small" @click="alignSelected('left')">左对齐</Button>
                    <Button size="small" @click="alignSelected('centerX')">水平居中</Button>
                    <Button size="small" @click="alignSelected('right')">右对齐</Button>
                    <Button size="small" @click="alignSelected('top')">顶对齐</Button>
                    <Button size="small" @click="alignSelected('middleY')">垂直居中</Button>
                    <Button size="small" @click="alignSelected('bottom')">底对齐</Button>
                    <Button size="small" @click="distributeSelected('horizontal')">水平等距</Button>
                    <Button size="small" @click="distributeSelected('vertical')">垂直等距</Button>
                  </div>
                  <div class="lf-designer-props-tip">
                    可拖动批量移动，方向键微调位置（Shift + 方向键加速），或按 Delete 删除选中元素
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div v-if="undoToast" class="lf-designer-undo-toast" role="status" aria-live="polite">
          <span class="lf-designer-undo-toast-text">{{ undoToast.text }}</span>
          <button type="button" class="lf-designer-undo-toast-action" @click="handleUndoFromToast">
            撤销
          </button>
          <button
            type="button"
            class="lf-designer-undo-toast-close"
            aria-label="关闭提示"
            @click="dismissUndoToast"
          >
            ×
          </button>
        </div>
        <div
          v-if="editable && (connectMode || activeTool === 'hand')"
          class="lf-designer-hint is-connect-mode"
        >
          <span class="lf-designer-hint-text">{{
            activeTool === 'hand'
              ? '手型工具：按住拖动画布平移，按 V / ESC 切回选择工具'
              : connectHintText
          }}</span>
        </div>
      </div>
    </div>
    <Modal
      v-model:open="shortcutGuideOpen"
      title="操作指南与快捷键"
      :footer="null"
      :width="620"
      wrap-class-name="lf-shortcut-guide-modal"
    >
      <div class="lf-shortcut-guide">
        <div class="lf-shortcut-guide-group">
          <div class="lf-shortcut-guide-title">画布操作</div>
          <div class="lf-shortcut-guide-row">
            <span>选择工具：点击选择，空白处拖拽框选</span><kbd>V</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>手型工具：按住拖动画布平移</span><kbd>H</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>临时平移画布</span>
            <span class="lf-shortcut-guide-keys"><kbd>空格</kbd> + 拖动 / 中键拖动</span>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>连线工具：点击起点再点击终点</span><kbd>C</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>退出当前工具或关闭菜单</span><kbd>ESC</kbd>
          </div>
        </div>
        <div class="lf-shortcut-guide-group">
          <div class="lf-shortcut-guide-title">节点编辑</div>
          <div class="lf-shortcut-guide-row"> <span>查找节点</span><kbd>Ctrl / Cmd + F</kbd> </div>
          <div class="lf-shortcut-guide-row">
            <span>全选节点 / 加选节点</span>
            <span class="lf-shortcut-guide-keys"
              ><kbd>Ctrl / Cmd + A</kbd><kbd>Shift + 点击</kbd></span
            >
          </div>
          <div class="lf-shortcut-guide-row"> <span>重命名选中节点或连线</span><kbd>F2</kbd> </div>
          <div class="lf-shortcut-guide-row">
            <span>复制选中节点</span><kbd>Ctrl / Cmd + D</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>复制 / 粘贴</span><kbd>Ctrl / Cmd + C / V</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>删除选中节点或连线</span><kbd>Delete</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>微调位置（Shift 加速）</span><kbd>方向键</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>撤销 / 重做</span><kbd>Ctrl / Cmd + Z / Y</kbd>
          </div>
          <div class="lf-shortcut-guide-row">
            <span>保存当前业务流</span><kbd>Ctrl / Cmd + S</kbd>
          </div>
        </div>
      </div>
    </Modal>
    <BusinessFlowSelectorModal
      :open="boundFlowPickerOpen"
      :title="boundFlowSelectorTitle"
      :value="propBoundFlowId ? [propBoundFlowId] : []"
      :multiple="false"
      @update:open="boundFlowPickerOpen = $event"
      @confirm="handleBoundFlowPickerConfirm"
    />
    <NodeAttachmentPreviewModal
      v-model:open="attachmentPreviewOpen"
      :file-id="attachmentPreviewFileId"
      :file-name="attachmentPreviewFileName"
    />
    <Modal
      v-model:open="laneDeleteDialogOpen"
      title="删除泳道"
      :confirm-loading="laneDeleteSubmitting"
      ok-text="确认删除"
      cancel-text="取消"
      :width="480"
      @ok="confirmLaneDeleteDialog"
    >
      <div class="lf-lane-delete-dialog">
        <p class="lf-lane-delete-desc">
          泳道「{{ laneDeleteLaneLabel }}」下包含
          {{ laneDeleteChildCount }} 个节点，请选择处理方式：
        </p>
        <RadioGroup v-model:value="laneDeleteAction">
          <Radio value="move" :disabled="!laneDeleteAvailableTargets.length">
            保留节点，迁移到其他泳道
          </Radio>
          <Radio value="delete">同时删除泳道内节点及连线</Radio>
        </RadioGroup>
        <div v-if="laneDeleteAction === 'move'" class="lf-prop-field">
          <label class="lf-prop-field-label">迁移目标泳道</label>
          <Select
            v-model:value="laneDeleteTargetLaneId"
            size="small"
            :options="laneDeleteAvailableTargets"
            placeholder="请选择目标泳道"
            style="width: 100%"
          />
        </div>
      </div>
    </Modal>
  </div>
</template>

<script lang="ts" setup>
  import type { PropType, ShallowRef } from 'vue';
  import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
  import LogicFlow, { getNodeAnchorPosition } from '@logicflow/core';
  import {
    DndPanel,
    Snapshot,
    BpmnElement,
    Menu,
    SelectionSelect,
    PoolElements,
  } from '@logicflow/extension';
  import {
    Button,
    Divider,
    Dropdown,
    Input,
    InputNumber,
    Menu as DropdownMenu,
    MenuItem,
    Modal,
    Radio,
    RadioGroup,
    Select,
    Textarea as InputTextarea,
    Tooltip,
  } from 'ant-design-vue';
  import {
    AimOutlined,
    ApartmentOutlined,
    AuditOutlined,
    ClearOutlined,
    CompressOutlined,
    CopyOutlined,
    DeleteOutlined,
    DownloadOutlined,
    DragOutlined,
    EditOutlined,
    EllipsisOutlined,
    ExpandOutlined,
    EyeOutlined,
    FileTextOutlined,
    LinkOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    PaperClipOutlined,
    PlusOutlined,
    QuestionCircleOutlined,
    RedoOutlined,
    RightOutlined,
    SearchOutlined,
    SelectOutlined,
    ToolOutlined,
    UndoOutlined,
    ZoomInOutlined,
    ZoomOutOutlined,
  } from '@ant-design/icons-vue';
  import { getLfLocalStorage, setLfLocalStorage } from './utils';
  import { BPM_DESIGNER_DARK_TOKENS } from './designerTheme';
  import { normalizeArrowDirection } from './arrowGeometry';
  import {
    buildMinimapSnapshot,
    collectMinimapWorldGeometry,
    type MinimapSnapshotGeometry,
  } from './minimapGeometry';
  import {
    NON_FLOW_NODE_TYPES,
    getEdgeText,
    getNodeText,
    getValidationIssueSection,
    inferExecutorType,
    isEndNode,
    isGatewayNode,
    isNonFlowNode,
    isParallelGatewayNode,
    isSequenceEdge,
    isStartNode,
  } from './flowNodeTypes';
  import NodeAttachmentPreviewModal from './NodeAttachmentPreviewModal.vue';
  import { downloadNodeAttachmentFile, uploadNodeAttachment } from '#/api/bpm/nodeAttachment';
  import { getBusinessFlowOptions } from '#/api/bpm/businessflow';
  import BusinessFlowSelectorModal from '#/views/bpm/businessFlow/components/BusinessFlowSelectorModal.vue';
  import { downloadByData } from '#/utils/file/download';
  import { message as createMessage } from 'ant-design-vue';
  import {
    BusinessDictSelector,
    InstitutionSelector,
    OrgSelector,
    PersonalSelector,
    RoleSelector,
    SystemSelector,
  } from '#/components/selector';
  import { OrgSelectType } from '#/components/selector/types';
  import {
    BUSINESS_NODE_TYPE_LABELS,
    patchPoolElements,
    registerBusinessElements,
  } from './businessElements';
  import PaletteIcon from './PaletteIcon.vue';
  import {
    buildBusinessStarterTemplate,
    buildProcurementBusinessTemplate,
    buildRectificationBusinessTemplate,
    buildStrategyBusinessTemplate,
  } from './businessFlowTemplates';
  import '@logicflow/core/dist/index.css';
  import '@logicflow/extension/dist/index.css';
  import './style.css';

  defineOptions({ name: 'IntegralDesigner' });

  interface PaletteItem {
    type: string;
    label: string;
    shape?: string;
    text?: string;
    tooltip?: string;
    properties?: Record<string, any>;
  }

  const props = defineProps({
    data: {
      type: Object as PropType<any>,
      default: () => null,
    },
    useSave: {
      type: Boolean,
      default: false,
    },
    useOpen: {
      type: Boolean,
      default: false,
    },
    editable: {
      type: Boolean,
      default: true,
    },
    props: {
      type: Object as PropType<any>,
      default: () => null,
    },
    minimap: {
      type: Boolean,
      default: undefined,
    },
    panel: {
      type: Boolean,
      default: true,
    },
    /**
     * 校验模式：business 业务流程执行BPMN规范校验；architecture 流程体系/架构图不校验
     */
    validationMode: {
      type: String as PropType<'business' | 'architecture'>,
      default: 'business',
    },
    institutionOptions: {
      type: Array as PropType<Array<{ label: string; value: string }>>,
      default: () => [],
    },
    flowKpiRows: {
      type: Array as PropType<Array<Record<string, any>>>,
      default: () => [],
    },
    /**
     * 业务流程设计器表单当前值，用于规范检查补充流程级治理校验
     */
    flowMeta: {
      type: Object as PropType<Record<string, any> | null>,
      default: null,
    },
    kpiLabel: {
      type: String,
      default: '流程 KPI',
    },
    /**
     * 当前体系/架构节点 ID，用于架构模式关联当前架构下的业务流程台账
     */
    frameworkId: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'zh_CN',
    },
    theme: {
      type: String,
      default: 'light',
    },
    fileName: {
      type: String,
      default: 'Process',
    },
    translatePrefix: {
      type: String,
      default: '',
    },
    timeout: {
      type: Number,
      default: 5000,
    },
    showReadonlyToolbar: {
      type: Boolean,
      default: true,
    },
    autoFitOnResize: {
      type: Boolean,
      default: false,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    hideEmptyGuide: {
      type: Boolean,
      default: false,
    },
    /**
     * 规范检查问题转优化改进项回调，返回 false 时保持弹窗不关闭
     */
    convertIssuesToImprovement: {
      type: Function as PropType<
        ((issues: Array<Record<string, any>>) => Promise<boolean | void> | boolean | void) | null
      >,
      default: null,
    },
  });

  const emit = defineEmits(['dataChanged', 'selectionChange']);
  

  const MINIMAP_WIDTH = 180;
  const MINIMAP_HEIGHT = 120;

  interface MinimapSnapshot {
    nodes: Array<{
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
      rx: number;
      ry: number;
      container: boolean;
      tone: string;
      isArrow?: boolean;
      x1?: number;
      y1?: number;
      x2?: number;
      y2?: number;
    }>;
    edges: Array<{ id: string; points: string }>;
    viewport: { x: number; y: number; width: number; height: number };
    bounds: { left: number; top: number; right: number; bottom: number };
    scale: number;
    offsetX: number;
    offsetY: number;
  }

  const createEmptyMinimapSnapshot = (): MinimapSnapshot => ({
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, width: 0, height: 0 },
    bounds: { left: 0, top: 0, right: 1, bottom: 1 },
    scale: 0,
    offsetX: 0,
    offsetY: 0,
  });

  const canvasRef = ref<HTMLElement | null>(null);
  const minimapRef = ref<HTMLElement | null>(null);
  const propsPanelRef = ref<HTMLElement | null>(null);
  const propTextInputRef = ref<any>(null);
  const quickAddSearchRef = ref<any>(null);
  const minimapSnapshot = shallowRef<MinimapSnapshot>(createEmptyMinimapSnapshot());
  const lfInstance = shallowRef<LogicFlow | undefined>();
  const minimapVisible = ref<boolean>(props.minimap === true);
  let minimapRefreshRaf: number | undefined;
  let minimapDragging = false;
  let minimapDragSnapshot: MinimapSnapshot | null = null;
  const canUndo = ref(false);
  const canRedo = ref(false);
  const hasSelection = ref(false);
  const panelVisible = ref(props.panel !== false);
  const isDark = computed(() => props.theme === 'dark');
  const isArchitectureMode = computed(() => props.validationMode === 'architecture');
  const zoomPercent = ref(100);
  const selectedNode = ref<any>(null);
  const selectedEdge = ref<any>(null);
  const selectedCount = ref(0);
  const multiSelectedBusinessNodeIds = ref<string[]>([]);
  const batchExecutorType = ref<string | undefined>(undefined);
  const batchDeptSelected = ref<any[]>([]);
  const batchRoleSelected = ref<any[]>([]);
  const batchSystemSelected = ref<any>(null);
  const propText = ref('');
  const propWidth = ref(100);
  const propHeight = ref(60);
  const propArrowDirection = ref<'right' | 'left' | 'up' | 'down'>('right');
  const arrowDirectionOptions = [
    { label: '向右', value: 'right' },
    { label: '向左', value: 'left' },
    { label: '向上', value: 'up' },
    { label: '向下', value: 'down' },
  ];
  const propFill = ref('#ffffff');
  const propStroke = ref('#0096F5');
  const propEdgeType = ref('polyline');
  const deptSelectType = OrgSelectType.DEPT;
  const propExecutorType = ref<'human' | 'system' | 'hybrid'>('human');
  const propOwnerId = ref('');
  const propOwnerCode = ref('');
  const propOwnerName = ref('');
  const propOwnerRoleId = ref('');
  const propOwnerRoleCode = ref('');
  const propOwnerRoleName = ref('');
  const propDeptId = ref('');
  const propDeptCode = ref('');
  const propDeptName = ref('');
  const propDeptFullName = ref('');
  const propSystemId = ref('');
  const propSystemCode = ref('');
  const propSystemName = ref('');
  const propControlOwnerId = ref('');
  const propControlOwnerCode = ref('');
  const propControlOwnerName = ref('');
  const propControlRoleId = ref('');
  const propControlRoleCode = ref('');
  const propControlRoleName = ref('');
  const propSla = ref('');
  const propRemark = ref('');
  const propArchParticipantType = ref<'org' | 'role'>('org');
  const propArchParticipantId = ref('');
  const propArchParticipantCode = ref('');
  const propArchParticipantName = ref('');
  const propRuleType = ref('business');
  const propRuleSource = ref('');
  const propRuleSourceId = ref('');
  const propRuleSourceCode = ref('');
  const propRuleCondition = ref('');
  const propDecisionResult = ref('');
  const propRiskType = ref<'risk' | 'control'>('risk');
  const propRiskLevel = ref('medium');
  const propControlMode = ref('manual');
  const propControlFrequency = ref('perEvent');
  const propInstitutionId = ref('');
  const propInstitutionName = ref('');
  const propInstitutionCode = ref('');
  const propClauseRef = ref('');
  const propControlRequirement = ref('');
  const propControlEvidence = ref('');
  const propFlowType = ref('normal');
  const propCondition = ref('');
  const propEventType = ref('message');
  const propPoolDirection = ref<'horizontal' | 'vertical'>('horizontal');
  // 子流程/调用活动绑定
  const propBoundFlowId = ref('');
  const propBoundFlowCode = ref('');
  const propBoundFlowName = ref('');
  // 评审活动扩展
  const propReviewType = ref('business');
  const propReviewMethod = ref('meeting');
  const propReviewDeliverables = ref<string[]>([]);
  const propReviewCriteria = ref('');
  // 交付物/表单/KPI 扩展
  const propFormCode = ref('');
  const propFormScene = ref('');
  const propDeliverableType = ref('document');
  const propDeliverableAcceptance = ref('');
  const propKpiTargetValue = ref('');
  const propKpiFrequency = ref('monthly');
  const propKpiFormula = ref('');
  // 数据对象/数据存储扩展
  const propDataFlow = ref('');
  const propDataFields = ref('');
  const propDataLocation = ref('');
  const propDataAccessMode = ref('');
  // 风险点扩展
  const propRiskImpact = ref('');
  const propRiskResponse = ref('');
  // 泳池/泳道业务语义
  const propPoolParticipantType = ref('department');
  const propPoolOwnerDeptId = ref('');
  const propPoolOwnerDeptCode = ref('');
  const propPoolOwnerDeptName = ref('');
  const propPoolOwnerRoleId = ref('');
  const propPoolOwnerRoleCode = ref('');
  const propPoolOwnerRoleName = ref('');
  const propPoolRemark = ref('');
  const propDictItemId = ref('');
  const propDictCode = ref('');
  const propDictName = ref('');
  // 批量编辑扩展
  const batchOwnerSelected = ref<any[]>([]);
  const batchSla = ref('');
  const businessFlowOptions = ref<
    Array<{ label: string; value: string; code?: string; name?: string; frameworkId?: string }>
  >([]);
  const boundFlowPickerOpen = ref(false);
  const boundFlowDisplayLabel = computed(() => {
    if (!propBoundFlowId.value && !propBoundFlowCode.value && !propBoundFlowName.value) {
      return '';
    }
    const option = businessFlowOptions.value.find((item) => item.value === propBoundFlowId.value);
    if (option) return option.label;
    return `${propBoundFlowCode.value ? `${propBoundFlowCode.value} ` : ''}${propBoundFlowName.value || propBoundFlowId.value}`.trim();
  });
  const currentArchitectureFlowOptions = computed(() => {
    const frameworkId = String(props.frameworkId || '').trim();
    if (!frameworkId) return [];
    return businessFlowOptions.value.filter((item) => item.frameworkId === frameworkId);
  });
  const recommendedBoundFlowOption = computed(() => {
    if (!isArchProcessNode.value) return null;
    if (String(propBoundFlowId.value || '').trim()) return null;
    const currentName = String(propText.value || '')
      .trim()
      .toLowerCase();
    if (!currentName) return null;
    const matched = currentArchitectureFlowOptions.value.filter(
      (item) =>
        String(item.name || '')
          .trim()
          .toLowerCase() === currentName,
    );
    return matched.length === 1 ? matched[0] : null;
  });
  const boundFlowSelectorTitle = computed(() => {
    if (isArchProcessNode.value) return '选择要关联的业务流程';
    return isSubProcessNode.value ? '选择关联子流程' : '选择被调用流程';
  });
  let businessFlowOptionsLoading = false;
  let businessFlowOptionsLoaded = false;
  // 删除泳道对话框
  const laneDeleteDialogOpen = ref(false);
  const laneDeletePoolId = ref('');
  const laneDeleteLaneId = ref('');
  const laneDeleteLaneLabel = ref('');
  const laneDeleteChildCount = ref(0);
  const laneDeleteAction = ref<'move' | 'delete'>('move');
  const laneDeleteTargetLaneId = ref('');
  const laneDeleteSubmitting = ref(false);
  const attachmentInputRef = ref<HTMLInputElement | null>(null);
  const attachmentUploading = ref(false);
  const attachmentDownloadingId = ref('');
  const attachmentPreviewOpen = ref(false);
  const attachmentPreviewFileId = ref('');
  const attachmentPreviewFileName = ref('');
  const attachmentBadges = ref<
    Array<{ id: string; left: number; top: number; count: number; title: string }>
  >([]);
  const propPanelCollapsed = ref<boolean>(getLfLocalStorage('propPanelCollapsed', false) === true);
  const savedPropSections = getLfLocalStorage('propSectionState', {});
  const propSections = ref<Record<string, boolean>>({
    basic: true,
    business: true,
    lane: true,
    semantics: true,
    attachments: false,
    style: false,
    batch: true,
    align: true,
    ...(savedPropSections && typeof savedPropSections === 'object' ? savedPropSections : {}),
  });

  const BASIC_SHAPE_TYPES = new Set([
    'rect',
    'circle',
    'ellipse',
    'diamond',
    'text',
    'biz:basicRect',
    'biz:roundedRect',
    'biz:basicDiamond',
    'biz:arrow',
    'biz:annotation',
  ]);
  const BUSINESS_ACTIVITY_TYPES = new Set([
    'biz:activity',
    'bpmn:userTask',
    'bpmn:serviceTask',
    'bpmn:subProcess',
    'bpmn:callActivity',
    'biz:review',
  ]);
  const EVENT_DEFINITION_TYPES = new Set([
    'bpmn:intermediateCatchEvent',
    'bpmn:intermediateThrowEvent',
    'bpmn:boundaryEvent',
    'biz:intermediateCatchEvent',
    'biz:intermediateThrowEvent',
    'biz:boundaryEvent',
    'biz:boundaryTimerEvent',
    'biz:boundaryErrorEvent',
  ]);
  const NODE_DEFAULT_STYLES: Record<string, [string, string]> = {
    'biz:stage': ['#f2f9ff', '#0096F5'],
    'biz:archProcess': ['#f6ffed', '#52c41a'],
    'biz:archOrg': ['#fff7e6', '#fa8c16'],
    'biz:review': ['#fff7e8', '#fa8c16'],
    'biz:milestone': ['#e6fffb', '#13c2c2'],
    'biz:form': ['#f6ffed', '#00b42a'],
    'biz:rule': ['#f9f0ff', '#722ed1'],
    'biz:deliverable': ['#fffbe6', '#d4b106'],
    'biz:system': ['#f0f5ff', '#2f54eb'],
    'biz:dataObject': ['#f0f5ff', '#2f54eb'],
    'biz:dataStore': ['#e6fffb', '#13c2c2'],
    'biz:riskControl': ['#fff1f0', '#f53f3f'],
    'biz:kpi': ['#e6fffb', '#13c2c2'],
    'biz:annotation': ['transparent', '#d4b106'],
    'biz:arrow': ['transparent', '#0096F5'],
  };
  const nodeColorPalette = [
    { label: '白色', value: '#ffffff' },
    { label: '浅蓝', value: '#e6f4ff' },
    { label: '标准蓝', value: '#0096F5' },
    { label: '浅黄', value: '#fffbe6' },
    { label: '黄色', value: '#faad14' },
    { label: '浅红', value: '#fff1f0' },
    { label: '红色', value: '#f53f3f' },
    { label: '浅绿', value: '#f6ffed' },
    { label: '绿色', value: '#00b42a' },
    { label: '浅灰', value: '#f2f3f5' },
    { label: '灰色', value: '#86909c' },
  ];
  const edgeColorPalette = [
    { label: '标准蓝', value: '#0096F5' },
    { label: '异常红', value: '#f53f3f' },
    { label: '数据青', value: '#13c2c2' },
    { label: '中性灰', value: '#86909c' },
    { label: '通过绿', value: '#00b42a' },
    { label: '提示橙', value: '#fa8c16' },
    { label: '深色', value: '#1d2129' },
  ];
  const executorTypeOptions: Array<{
    value: 'human' | 'system' | 'hybrid';
    label: string;
  }> = [
    { value: 'human', label: '人工' },
    { value: 'system', label: '系统' },
    { value: 'hybrid', label: '人机协同' },
  ];
  const batchExecutorTypeOptions = [{ value: '', label: '不修改' }, ...executorTypeOptions];
  const reviewTypeOptions = [
    { value: 'business', label: '业务评审' },
    { value: 'technical', label: '技术评审' },
    { value: 'compliance', label: '合规评审' },
    { value: 'acceptance', label: '验收评审' },
  ];
  const reviewMethodOptions = [
    { value: 'meeting', label: '会议评审' },
    { value: 'signoff', label: '会签评审' },
    { value: 'online', label: '线上评审' },
    { value: 'written', label: '书面评审' },
  ];
  const deliverableTypeOptions = [
    { value: 'document', label: '文档' },
    { value: 'data', label: '数据' },
    { value: 'system', label: '系统输出' },
    { value: 'other', label: '其他' },
  ];
  const poolParticipantTypeOptions = [
    { value: 'department', label: '部门' },
    { value: 'role', label: '角色' },
    { value: 'external', label: '外部组织' },
    { value: 'system', label: '系统' },
    { value: 'other', label: '其他' },
  ];

  const ruleTypeOptions = [
    { value: 'business', label: '业务规则' },
    { value: 'risk', label: '风控规则' },
    { value: 'compliance', label: '合规规则' },
    { value: 'calculation', label: '计算规则' },
  ];
  const riskTypeOptions = [
    { value: 'risk', label: '风险点' },
    { value: 'control', label: '控制点' },
  ];
  const riskLevelOptions = [
    { value: 'high', label: '高' },
    { value: 'medium', label: '中' },
    { value: 'low', label: '低' },
  ];
  const controlModeOptions = [
    { value: 'manual', label: '人工控制' },
    { value: 'system', label: '系统控制' },
    { value: 'approval', label: '审批控制' },
  ];
  const controlFrequencyOptions = [
    { value: 'perEvent', label: '按次/逐笔' },
    { value: 'daily', label: '每日' },
    { value: 'weekly', label: '每周' },
    { value: 'monthly', label: '每月' },
    { value: 'quarterly', label: '每季度' },
    { value: 'yearly', label: '每年' },
  ];
  const eventTypeOptions = [
    { value: 'none', label: '无' },
    { value: 'message', label: '消息' },
    { value: 'timer', label: '定时' },
    { value: 'error', label: '错误' },
    { value: 'signal', label: '信号' },
  ];
  const poolDirectionOptions: Array<{
    value: 'horizontal' | 'vertical';
    label: string;
    desc: string;
  }> = [
    { value: 'horizontal', label: '横向', desc: '泳道上下排列' },
    { value: 'vertical', label: '纵向', desc: '泳道左右排列' },
  ];
  const edgeTypeOptions = [
    { value: 'polyline', label: '折线' },
    { value: 'line', label: '直线' },
    { value: 'bezier', label: '曲线' },
  ];

  const isPoolOrLaneNode = computed(() => {
    const type = selectedNode.value?.type;
    return type === 'pool' || type === 'lane';
  });
  const isBasicShapeNode = computed(() =>
    BASIC_SHAPE_TYPES.has(String(selectedNode.value?.type || '')),
  );
  const isEventDefinitionNode = computed(() =>
    EVENT_DEFINITION_TYPES.has(String(selectedNode.value?.type || '')),
  );
  const showBusinessFields = computed(
    () =>
      !isArchitectureMode.value &&
      BUSINESS_ACTIVITY_TYPES.has(String(selectedNode.value?.type || '')),
  );
  const isArchitectureCoreNode = computed(() => {
    if (!isArchitectureMode.value) return false;
    const type = selectedNode.value?.type;
    return type === 'biz:activity' || type === 'biz:archProcess';
  });
  const isArchitectureOrgNode = computed(() => selectedNode.value?.type === 'biz:archOrg');
  const isArchProcessNode = computed(
    () => isArchitectureMode.value && selectedNode.value?.type === 'biz:archProcess',
  );
  const architectureParticipantTypeOptions = [
    { value: 'org', label: '组织' },
    { value: 'role', label: '角色' },
  ] as const;
  const isRuleNode = computed(() => selectedNode.value?.type === 'biz:rule');
  const isArchitectureRuleNode = computed(
    () => isArchitectureMode.value && selectedNode.value?.type === 'biz:rule',
  );
  const isRiskControlNode = computed(() => selectedNode.value?.type === 'biz:riskControl');
  const isSystemNode = computed(() => selectedNode.value?.type === 'biz:system');
  const isFlowBindingNode = computed(() =>
    ['bpmn:subProcess', 'bpmn:callActivity', 'biz:subProcess', 'biz:callActivity'].includes(
      String(selectedNode.value?.type || ''),
    ),
  );
  const isSubProcessNode = computed(() =>
    ['bpmn:subProcess', 'biz:subProcess'].includes(String(selectedNode.value?.type || '')),
  );
  const isReviewNode = computed(() => selectedNode.value?.type === 'biz:review');
  const isFormNode = computed(() => selectedNode.value?.type === 'biz:form');
  const isDeliverableNode = computed(() => selectedNode.value?.type === 'biz:deliverable');
  const isKpiNode = computed(() => selectedNode.value?.type === 'biz:kpi');
  const kpiConfigTitle = computed(() =>
    isArchitectureMode.value ? `${props.kpiLabel} 配置` : '流程绩效配置',
  );
  const kpiMaintainedTip = computed(() =>
    isArchitectureMode.value ? `由右侧「${props.kpiLabel}」统一维护` : '由右侧「流程绩效」统一维护',
  );
  const kpiSyncTip = computed(() =>
    isArchitectureMode.value
      ? `该 KPI 尚未加入右侧${props.kpiLabel}，选择 KPI 后会自动同步`
      : '该 KPI 尚未加入右侧流程绩效，选择 KPI 后会自动同步',
  );
  const isDataObjectNode = computed(() => selectedNode.value?.type === 'biz:dataObject');
  const isDataStoreNode = computed(() => selectedNode.value?.type === 'biz:dataStore');
  const dictNodeKey = computed(() => {
    const type = selectedNode.value?.type;
    if (type === 'biz:form') return 'form';
    if (type === 'biz:deliverable') return 'deliverable';
    if (type === 'biz:kpi') return 'kpi';
    return '';
  });
  const isDictNode = computed(() => !!dictNodeKey.value);
  const dictNodeSelectedItem = computed(() => {
    if (!propDictItemId.value && !propDictCode.value && !propDictName.value) {
      return null;
    }
    return {
      id: propDictItemId.value,
      code: propDictCode.value,
      name: propDictName.value,
    };
  });
  const selectedFlowKpiRow = computed(() => {
    const rows = Array.isArray(props.flowKpiRows) ? props.flowKpiRows : [];
    if (!rows.length) return null;
    return (
      rows.find(
        (row: any) =>
          (propDictItemId.value &&
            String(row.dictItemId || row.id || '') === String(propDictItemId.value)) ||
          (propDictCode.value && String(row.code || '') === String(propDictCode.value)) ||
          (!propDictItemId.value &&
            !propDictCode.value &&
            propDictName.value &&
            String(row.name || '') === String(propDictName.value)),
      ) || null
    );
  });
  const flowKpiNodeOptions = computed(() =>
    (Array.isArray(props.flowKpiRows) ? props.flowKpiRows : [])
      .filter((row: any) => row && (row.name || row.code || row.dictItemId))
      .map((row: any) => {
        const name = String(row.name || '').trim();
        const code = String(row.code || '').trim();
        return {
          value: String(row.key || row.dictItemId || row.code || row.name),
          label: code ? `${code} ${name}` : name,
          row,
        };
      }),
  );
  const kpiFrequencyLabelMap: Record<string, string> = {
    realtime: '实时',
    daily: '每日',
    weekly: '每周',
    monthly: '每月',
    quarterly: '每季度',
    yearly: '每年',
  };
  function formatKpiFrequency(value?: string) {
    const key = String(value || '').trim();
    return key ? kpiFrequencyLabelMap[key] || key : '-';
  }
  const dictNodePlaceholder = computed(() => {
    if (dictNodeKey.value === 'form') return '请选择表单/单据';
    if (dictNodeKey.value === 'deliverable') return '请选择交付物';
    if (dictNodeKey.value === 'kpi') return '请选择绩效/KPI';
    return '请选择业务字典';
  });
  const dictNodeSelectorTitle = computed(() => {
    if (dictNodeKey.value === 'form') return '选择表单/单据';
    if (dictNodeKey.value === 'deliverable') return '选择交付物';
    if (dictNodeKey.value === 'kpi') return '选择绩效/KPI';
    return '选择业务字典';
  });
  const riskInstitutionSelectedItem = computed(() => {
    if (!propInstitutionId.value) return null;
    return {
      id: propInstitutionId.value,
      name: propInstitutionName.value || propInstitutionId.value,
      code: propInstitutionCode.value || '',
    };
  });
  const ruleSourceSelectedItem = computed(() => {
    if (!propRuleSourceId.value && !propRuleSource.value) return null;
    return {
      id: propRuleSourceId.value || '',
      name: propRuleSource.value || propRuleSourceId.value,
      code: propRuleSourceCode.value || '',
    };
  });
  const ownerSelectorValue = computed(() => {
    if (!propOwnerName.value) return [];
    const key = propOwnerCode.value || `legacy:${propOwnerName.value}`;
    return [
      {
        id: propOwnerId.value || key,
        code: key,
        name: propOwnerName.value,
        label: propOwnerName.value,
        key,
        value: key,
      },
    ];
  });
  const archOrgSelectorValue = computed(() => {
    if (propArchParticipantType.value !== 'org' || !propArchParticipantName.value) return [];
    const key = propArchParticipantId.value || `legacy:${propArchParticipantName.value}`;
    const code = propArchParticipantCode.value || key;
    return [
      {
        id: key,
        code,
        name: propArchParticipantName.value,
        shortName: propArchParticipantName.value,
        fullDeptName: propArchParticipantName.value,
        label: propArchParticipantName.value,
        key,
        value: code,
      },
    ];
  });
  const archRoleSelectorValue = computed(() => {
    if (propArchParticipantType.value !== 'role' || !propArchParticipantName.value) return [];
    const key = propArchParticipantId.value || `legacy:${propArchParticipantName.value}`;
    return [
      {
        id: key,
        code: propArchParticipantCode.value || key,
        sn: propArchParticipantCode.value || '',
        name: propArchParticipantName.value,
        label: propArchParticipantName.value,
        key,
        value: key,
      },
    ];
  });
  const ownerRoleSelectorValue = computed(() => {
    if (!propOwnerRoleName.value) return [];
    const key = propOwnerRoleId.value || `legacy:${propOwnerRoleName.value}`;
    return [
      {
        id: key,
        code: propOwnerRoleCode.value || key,
        name: propOwnerRoleName.value,
        label: propOwnerRoleName.value,
        key,
        value: key,
      },
    ];
  });
  const deptSelectorValue = computed(() => {
    if (!propDeptName.value) return [];
    const key = propDeptId.value || `legacy:${propDeptName.value}`;
    return [
      {
        id: key,
        code: propDeptCode.value || key,
        name: propDeptName.value,
        shortName: propDeptName.value,
        fullDeptName: propDeptFullName.value || propDeptName.value,
        label: propDeptName.value,
        key,
        value: key,
        sourceType: '2',
      },
    ];
  });
  const controlOwnerSelectorValue = computed(() => {
    if (!propControlOwnerName.value) return [];
    const key = propControlOwnerCode.value || `legacy:${propControlOwnerName.value}`;
    return [
      {
        id: propControlOwnerId.value || key,
        code: key,
        name: propControlOwnerName.value,
        label: propControlOwnerName.value,
        key,
        value: key,
      },
    ];
  });
  const controlRoleSelectorValue = computed(() => {
    if (!propControlRoleName.value) return [];
    const key = propControlRoleId.value || `legacy:${propControlRoleName.value}`;
    return [
      {
        id: key,
        code: propControlRoleCode.value || key,
        name: propControlRoleName.value,
        label: propControlRoleName.value,
        key,
        value: key,
      },
    ];
  });
  const systemSelectedItem = computed(() => {
    if (!propSystemId.value && !propSystemName.value) return null;
    return {
      id: propSystemId.value || '',
      name: propSystemName.value || propSystemId.value,
      code: propSystemCode.value || '',
    };
  });

  function isLegacySelectorKey(value: any) {
    return String(value || '').startsWith('legacy:');
  }

  function handleOwnerChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propOwnerId.value = '';
      propOwnerCode.value = '';
      propOwnerName.value = '';
    } else if (isLegacySelectorKey(item.code)) {
      propOwnerId.value = '';
      propOwnerCode.value = '';
      propOwnerName.value = item.name || propOwnerName.value;
    } else {
      propOwnerId.value = item.id || item.code || '';
      propOwnerCode.value = item.code || '';
      propOwnerName.value = item.name || item.label || '';
    }
    applyNodeBizProps();
  }

  function handleOwnerRoleChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propOwnerRoleId.value = '';
      propOwnerRoleCode.value = '';
      propOwnerRoleName.value = '';
    } else if (isLegacySelectorKey(item.id)) {
      propOwnerRoleId.value = '';
      propOwnerRoleCode.value = '';
      propOwnerRoleName.value = item.name || propOwnerRoleName.value;
    } else {
      propOwnerRoleId.value = item.id || '';
      propOwnerRoleCode.value = item.sn || item.code || '';
      propOwnerRoleName.value = item.name || item.label || '';
    }
    applyNodeBizProps();
  }

  function handleDeptChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propDeptId.value = '';
      propDeptCode.value = '';
      propDeptName.value = '';
      propDeptFullName.value = '';
    } else if (isLegacySelectorKey(item.id)) {
      propDeptId.value = '';
      propDeptCode.value = '';
      propDeptName.value = item.name || propDeptName.value;
      propDeptFullName.value = propDeptName.value;
    } else {
      propDeptId.value = item.id || '';
      propDeptCode.value = item.code || '';
      propDeptName.value = item.shortName || item.name || item.fullDeptName || '';
      propDeptFullName.value = item.fullDeptName || item.name || propDeptName.value;
    }
    applyNodeBizProps();
  }

  function handleSystemSelect(item: any) {
    if (!item) {
      propSystemId.value = '';
      propSystemCode.value = '';
      propSystemName.value = '';
      if (isSystemNode.value) {
        propText.value = '';
        const lf = lfInstance.value;
        if (lf && selectedNode.value?.id) {
          lf.updateText(selectedNode.value.id, '');
          selectedNode.value = { ...selectedNode.value, text: '' };
        }
      }
    } else {
      propSystemId.value = String(item.id || '');
      propSystemCode.value = item.code || '';
      propSystemName.value = item.name || '';
      if (isSystemNode.value) {
        propText.value = item.name || '';
        const lf = lfInstance.value;
        if (lf && selectedNode.value?.id) {
          lf.updateText(selectedNode.value.id, item.name || '');
          selectedNode.value = { ...selectedNode.value, text: item.name || '' };
        }
      }
    }
    applyNodeBizProps();
  }

  function handleControlOwnerChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propControlOwnerId.value = '';
      propControlOwnerCode.value = '';
      propControlOwnerName.value = '';
    } else if (isLegacySelectorKey(item.code)) {
      propControlOwnerId.value = '';
      propControlOwnerCode.value = '';
      propControlOwnerName.value = item.name || propControlOwnerName.value;
    } else {
      propControlOwnerId.value = item.id || item.code || '';
      propControlOwnerCode.value = item.code || '';
      propControlOwnerName.value = item.name || item.label || '';
    }
    applyNodeBizProps();
  }

  function handleControlRoleChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propControlRoleId.value = '';
      propControlRoleCode.value = '';
      propControlRoleName.value = '';
    } else if (isLegacySelectorKey(item.id)) {
      propControlRoleId.value = '';
      propControlRoleCode.value = '';
      propControlRoleName.value = item.name || propControlRoleName.value;
    } else {
      propControlRoleId.value = item.id || '';
      propControlRoleCode.value = item.sn || item.code || '';
      propControlRoleName.value = item.name || item.label || '';
    }
    applyNodeBizProps();
  }
  const poolDeptSelectorValue = computed(() => {
    if (!propPoolOwnerDeptName.value) return [];
    const key = propPoolOwnerDeptId.value || `legacy:${propPoolOwnerDeptName.value}`;
    return [
      {
        id: key,
        code: propPoolOwnerDeptCode.value || key,
        name: propPoolOwnerDeptName.value,
        shortName: propPoolOwnerDeptName.value,
        fullDeptName: propPoolOwnerDeptName.value,
        label: propPoolOwnerDeptName.value,
        key,
        value: key,
        sourceType: '2',
      },
    ];
  });
  const poolRoleSelectorValue = computed(() => {
    if (!propPoolOwnerRoleName.value) return [];
    const key = propPoolOwnerRoleId.value || `legacy:${propPoolOwnerRoleName.value}`;
    return [
      {
        id: key,
        code: propPoolOwnerRoleCode.value || key,
        name: propPoolOwnerRoleName.value,
        label: propPoolOwnerRoleName.value,
        key,
        value: key,
      },
    ];
  });
  const laneDeleteAvailableTargets = computed(() => {
    const lf: any = lfInstance.value;
    if (!lf || !laneDeletePoolId.value) return [];
    const pool: any = lf.getNodeModelById(laneDeletePoolId.value);
    if (!pool || pool.type !== 'pool') return [];
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    return getOrderedLanes(pool.getLanes?.() || [], horizontal)
      .filter((lane: any) => lane.id !== laneDeleteLaneId.value)
      .map((lane: any) => ({
        label: String(lane?.text?.value ?? lane?.text ?? '泳道'),
        value: lane.id,
      }));
  });
  const selectedNodeAttachments = computed<any[]>(() => {
    const attachments = selectedNode.value?.properties?.attachments;
    return Array.isArray(attachments) ? attachments : [];
  });
  const isTextRequired = computed(() => {
    const node = selectedNode.value;
    if (!node) return false;
    if (isBasicShapeNode.value || isPoolOrLaneNode.value) return false;
    return node.type !== 'biz:stage';
  });
  const showRemarkField = computed(() => {
    if (!selectedNode.value || isPoolOrLaneNode.value || isBasicShapeNode.value) return false;
    return true;
  });
  const showBusinessSection = computed(() => {
    if (!selectedNode.value || isPoolOrLaneNode.value || isBasicShapeNode.value) return false;
    return showBusinessFields.value || isEventDefinitionNode.value || showRemarkField.value;
  });
  const showAttachmentSection = computed(() => {
    const node = selectedNode.value;
    if (!node || isPoolOrLaneNode.value || isBasicShapeNode.value) return false;
    return !(node.type === 'biz:stage' || node.properties?.kind === 'stage');
  });

  watch(multiSelectedBusinessNodeIds, () => {
    batchExecutorType.value = undefined;
    batchOwnerSelected.value = [];
    batchSla.value = '';
    batchDeptSelected.value = [];
    batchRoleSelected.value = [];
    batchSystemSelected.value = null;
  });
  const businessSectionTitle = computed(() => {
    if (selectedNode.value?.type === 'biz:archOrg') {
      return propArchParticipantType.value === 'role' ? '角色属性' : '组织属性';
    }
    if (isArchitectureMode.value) {
      if (selectedNode.value?.type === 'biz:archProcess') return '流程属性';
      if (selectedNode.value?.type === 'biz:activity') return '架构属性';
    }
    if (isArchitectureRuleNode.value) return '业务规则/约束';
    if (isRuleNode.value) return '业务规则/决策';
    if (isRiskControlNode.value) return '风险控制';
    if (isFlowBindingNode.value) return '流程绑定';
    if (showBusinessFields.value) return isReviewNode.value ? '评审设置' : '业务属性';
    if (isDictNode.value) return '业务字典属性';
    if (isDataObjectNode.value || isDataStoreNode.value) return '数据属性';
    if (isSystemNode.value) return '系统属性';
    if (isEventDefinitionNode.value) return '事件设置';
    return '补充说明';
  });
  const propHeaderType = computed(() => {
    if (selectedEdge.value) return '连线';
    if (selectedNode.value) {
      if (isArchitectureOrgNode.value) {
        return propArchParticipantType.value === 'role' ? '角色' : '组织';
      }
      return getNodeTypeLabel(selectedNode.value.type);
    }
    return '多选';
  });
  const propHeaderName = computed(() => {
    if (selectedCount.value > 1) return `已选中 ${selectedCount.value} 个元素`;
    const target = selectedNode.value || selectedEdge.value;
    const text = target?.text?.value ?? target?.text ?? '';
    if (text) return String(text);
    if (selectedEdge.value) return '未命名连线';
    if (selectedNode.value) return getNodeTypeLabel(selectedNode.value.type);
    return '';
  });

  function togglePropPanel() {
    propPanelCollapsed.value = !propPanelCollapsed.value;
    setLfLocalStorage('propPanelCollapsed', propPanelCollapsed.value);
    nextTick(updateQuickAddPosition);
  }

  function isPropSectionOpen(key: string) {
    return propSections.value[key] !== false;
  }

  function togglePropSection(key: string) {
    propSections.value = {
      ...propSections.value,
      [key]: !isPropSectionOpen(key),
    };
    setLfLocalStorage('propSectionState', propSections.value);
  }

  function formatColorHex(color: string) {
    if (!color) return '';
    if (String(color).toLowerCase() === 'transparent') return '透明';
    let value = String(color).trim();
    if (/^#[0-9a-f]{3}$/i.test(value)) {
      value = `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
    }
    return value.toUpperCase();
  }

  function toColorInputValue(color: string) {
    const value = String(color || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(value)) {
      return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`.toLowerCase();
    }
    return '#ffffff';
  }

  function isSameColor(a: string, b: string) {
    return formatColorHex(a) === formatColorHex(b);
  }

  function getDefaultNodeColors(type?: string): [string, string] {
    return NODE_DEFAULT_STYLES[String(type || '')] || ['#ffffff', '#0096F5'];
  }

  function setNodeColor(kind: 'fill' | 'stroke', value: string) {
    if (kind === 'fill') propFill.value = value;
    else propStroke.value = value;
    applyNodeStyle();
  }

  function onNativeNodeColor(kind: 'fill' | 'stroke', event: Event) {
    const value = (event.target as HTMLInputElement)?.value;
    if (!value) return;
    setNodeColor(kind, value);
  }

  function resetNodeColor(kind: 'fill' | 'stroke') {
    const [fill, stroke] = getDefaultNodeColors(selectedNode.value?.type);
    setNodeColor(kind, kind === 'fill' ? fill : stroke);
  }

  function resetNodeStyle() {
    const [fill, stroke] = getDefaultNodeColors(selectedNode.value?.type);
    propFill.value = fill;
    propStroke.value = stroke;
    applyNodeStyle();
  }

  function setEdgeColor(value: string) {
    propStroke.value = value;
    applyEdgeStyle();
  }

  function onNativeEdgeColor(event: Event) {
    const value = (event.target as HTMLInputElement)?.value;
    if (!value) return;
    setEdgeColor(value);
  }

  function resetEdgeColor() {
    setEdgeColor('#0096F5');
  }
  const selectedLanePoolName = computed(() => {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || node?.type !== 'lane') return '';
    const model: any = lf.getNodeModelById(node.id);
    const pool = model?.getPoolModel?.() || findPoolByLaneId(lf, node.id);
    const raw = pool?.text?.value ?? pool?.text ?? '';
    const name = String(raw || '').trim();
    return name || '泳池';
  });
  const selectedLaneDirection = computed<'horizontal' | 'vertical'>(() => {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || !node?.id) return 'horizontal';
    const model: any = lf.getNodeModelById(node.id);
    if (model?.type === 'pool') {
      return model.properties?.direction === 'vertical' ? 'vertical' : 'horizontal';
    }
    if (model?.type === 'lane') {
      const pool = model.getPoolModel?.() || findPoolByLaneId(lf, node.id);
      return pool?.properties?.direction === 'vertical' ? 'vertical' : 'horizontal';
    }
    return 'horizontal';
  });
  const selectedLaneCanDelete = computed(() => {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || node?.type !== 'lane') return false;
    const model: any = lf.getNodeModelById(node.id);
    const pool = model?.getPoolModel?.() || findPoolByLaneId(lf, node.id);
    return (pool?.getLanes?.() || []).length > 1;
  });
  const selectedLaneOrderInfo = computed(() => {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || node?.type !== 'lane') return null;
    return getLaneOrderInfo(lf, node.id);
  });
  const selectedLaneCanMovePrev = computed(
    () => !!selectedLaneOrderInfo.value && selectedLaneOrderInfo.value.index > 0,
  );
  const selectedLaneCanMoveNext = computed(() => {
    const info = selectedLaneOrderInfo.value;
    return !!info && info.index >= 0 && info.index < info.ordered.length - 1;
  });
  const selectedPoolLaneCount = computed(() => {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || !node?.id) return 1;
    if (node.type !== 'pool' && node.type !== 'lane') return 1;
    const model: any = lf.getNodeModelById(node.id);
    const pool = getPoolForLaneAction(lf, model);
    return Math.max(1, (pool?.getLanes?.() || []).length);
  });
  const propWidthMin = computed(() => {
    const type = selectedNode.value?.type;
    if (type === 'pool') {
      return selectedLaneDirection.value === 'horizontal'
        ? 180
        : Math.max(120, selectedPoolLaneCount.value * 120);
    }
    if (type === 'lane') return 120;
    if (type === 'biz:arrow') return 30;
    return 40;
  });
  const propHeightMin = computed(() => {
    const type = selectedNode.value?.type;
    if (type === 'pool') {
      return selectedLaneDirection.value === 'horizontal'
        ? Math.max(80, selectedPoolLaneCount.value * 80)
        : 140;
    }
    if (type === 'lane') return 80;
    return 30;
  });
  const autoConnectOnAdd = ref<boolean>(getLfLocalStorage('autoConnectOnAdd') !== false);
  const activeTool = ref<'select' | 'hand' | 'connect'>('select');
  const connectMode = computed(() => activeTool.value === 'connect');
  const spacePressed = ref(false);
  const isPanning = ref(false);
  const connectSourceNodeId = ref<string | null>(null);
  const connectSourceLabel = ref('');
  const quickAddMenuOpen = ref(false);
  const nodeMoreMenuOpen = ref(false);
  const convertMenuOpen = ref(false);
  const quickAddMenuLeft = ref(false);
  const quickAddKeyword = ref('');
  const quickAddPosition = ref({ left: 0, top: 0 });
  const quickAddRef = ref<HTMLElement | null>(null);
  const edgeToolsRef = ref<HTMLElement | null>(null);
  const edgeToolsPosition = ref({ left: 0, top: 0 });
  const edgeToolsMenuLeft = ref(false);
  const edgeToolsStyle = computed(() => ({
    left: `${edgeToolsPosition.value.left}px`,
    top: `${edgeToolsPosition.value.top}px`,
  }));
  const edgeToolsVisible = computed(
    () =>
      props.editable &&
      !connectMode.value &&
      selectedCount.value === 1 &&
      !!selectedEdge.value?.id &&
      !selectedNode.value?.id,
  );
  const nodeSearchOpen = ref(false);
  const nodeSearchKeyword = ref('');
  const nodeSearchInputRef = ref<any>(null);
  const nodeSearchCandidates = ref<
    Array<{ id: string; name: string; typeLabel: string; stageName: string }>
  >([]);
  const nodeSearchResults = computed(() => {
    const keyword = nodeSearchKeyword.value.trim().toLowerCase();
    if (!keyword) return nodeSearchCandidates.value.slice(0, 12);
    return nodeSearchCandidates.value
      .filter((item) =>
        `${item.name} ${item.typeLabel} ${item.stageName}`.toLowerCase().includes(keyword),
      )
      .slice(0, 12);
  });
  const validationIssueCount = ref(0);
  let validationRefreshTimer: number | undefined;
  const canvasEmpty = ref(true);
  const shortcutGuideOpen = ref(false);
  const undoToast = ref<{ text: string } | null>(null);
  let undoToastTimer: number | undefined;
  let deleteToastSuppressed = false;
  let canvasPanState: { pointerId: number; lastX: number; lastY: number; moved: boolean } | null =
    null;
  let suppressCanvasClickUntil = 0;
  let shiftSelectionBaseIds: string[] = [];
  const quickAddStyle = computed(() => ({
    left: `${quickAddPosition.value.left}px`,
    top: `${quickAddPosition.value.top}px`,
  }));
  const selectedConnectTargetLabel = computed(() => {
    const node = selectedNode.value;
    if (!node?.id) return '';
    return getNodeText(node) || getNodeTypeLabel(node.type);
  });

  const QUICK_ADD_TYPES = [
    'biz:activity',
    'biz:review',
    'biz:rule',
    'biz:riskControl',
    'biz:deliverable',
    'biz:form',
    'biz:system',
    'biz:kpi',
    'biz:milestone',
    'biz:dataObject',
    'biz:dataStore',
    'biz:archOrg',
  ];

  const quickAddOptions = computed<PaletteItem[]>(() => {
    if (isArchitectureMode.value) {
      const elementGroup = paletteGroups.value.find((group) => group.title === '架构元素');
      return (elementGroup?.items || []).filter((item) => item.type !== 'biz:stage');
    }
    const allItems = paletteGroups.value.reduce<PaletteItem[]>(
      (items, group) => items.concat(group.items),
      [],
    );
    const result: PaletteItem[] = [];
    const seen = new Set<string>();
    QUICK_ADD_TYPES.forEach((type) => {
      const item = allItems.find((candidate) => candidate.type === type);
      if (item && !seen.has(item.type)) {
        seen.add(item.type);
        result.push(item);
      }
    });
    return result;
  });

  const filteredQuickAddOptions = computed<PaletteItem[]>(() => {
    const keyword = quickAddKeyword.value.trim().toLowerCase();
    if (!keyword) return quickAddOptions.value;
    return quickAddOptions.value.filter((item) =>
      `${item.label} ${item.tooltip || ''}`.toLowerCase().includes(keyword),
    );
  });

  const quickAddVisible = computed(() => {
    return (
      props.editable &&
      !connectMode.value &&
      selectedCount.value === 1 &&
      !!selectedNode.value?.id &&
      !selectedEdge.value &&
      !isNonFlowNode(selectedNode.value)
    );
  });
  const quickAddActionLabel = computed(() =>
    isArchitectureMode.value ? '添加关联节点' : '添加下一步',
  );
  const quickAddActionTooltip = computed(() =>
    isArchitectureMode.value ? '添加关联节点并自动连线' : '添加下一步并自动连线',
  );

  const CONVERT_EXCLUDED_TYPES = new Set([
    'pool',
    'lane',
    'bpmn:boundaryEvent',
    'biz:boundaryTimerEvent',
    'biz:boundaryErrorEvent',
  ]);

  const convertOptionGroups = computed(() => {
    const currentType = selectedNode.value?.type;
    return paletteGroups.value
      .filter((group) => group.title !== '基础绘图')
      .map((group) => ({
        title: group.title,
        items: group.items.filter(
          (item) => !CONVERT_EXCLUDED_TYPES.has(item.type) && item.type !== currentType,
        ),
      }))
      .filter((group) => group.items.length > 0);
  });

  const canConvertSelectedNode = computed(() => {
    if (!props.editable) return false;
    const node = selectedNode.value;
    if (!node?.id || selectedEdge.value || selectedCount.value !== 1) return false;
    if (node.type === 'pool' || node.type === 'lane') return false;
    return convertOptionGroups.value.some((group) => group.items.length > 0);
  });

  const canDeleteSelectedNode = computed(() => {
    return (
      props.editable &&
      !connectMode.value &&
      selectedCount.value === 1 &&
      !!selectedNode.value?.id &&
      !selectedEdge.value &&
      selectedNode.value?.type !== 'pool' &&
      selectedNode.value?.type !== 'lane'
    );
  });

  const nodeToolsVisible = computed(() => {
    return (
      props.editable &&
      !connectMode.value &&
      selectedCount.value === 1 &&
      !!selectedNode.value?.id &&
      !selectedEdge.value &&
      (quickAddVisible.value || canConvertSelectedNode.value || canDeleteSelectedNode.value)
    );
  });

  const connectHintText = computed(() => {
    if (connectSourceNodeId.value) {
      return `连线模式：已选择「${connectSourceLabel.value}」，点击终点节点完成连线（ESC 取消）`;
    }
    return '连线模式：点击起点节点，再点击终点节点完成连线（ESC 退出）';
  });

  const FLOW_TYPE_STYLES: Record<string, Record<string, any>> = {
    normal: { stroke: '#0096F5', strokeDasharray: '' },
    condition: { stroke: '#0096F5', strokeDasharray: '' },
    exception: { stroke: '#f53f3f', strokeDasharray: '6 4' },
    message: { stroke: '#0096F5', strokeDasharray: '6 4' },
    data: { stroke: '#13c2c2', strokeDasharray: '8 4 2 4' },
    association: { stroke: '#86909c', strokeDasharray: '2 4' },
  };

  const flowTypeOptions = [
    { value: 'normal', label: '普通流' },
    { value: 'condition', label: '条件流' },
    { value: 'exception', label: '异常流' },
    { value: 'message', label: '消息流' },
    { value: 'data', label: '数据流' },
    { value: 'association', label: '关联' },
  ];

  const ARCHITECTURE_EDGE_TYPE_STYLES: Record<string, Record<string, any>> = {
    association: { stroke: '#86909c', strokeDasharray: '2 4' },
    dependency: { stroke: '#0096F5', strokeDasharray: '' },
    io: { stroke: '#13c2c2', strokeDasharray: '8 4 2 4' },
    support: { stroke: '#52c41a', strokeDasharray: '6 4' },
  };

  const architectureEdgeTypeOptions = [
    { value: 'association', label: '关联' },
    { value: 'dependency', label: '依赖' },
    { value: 'io', label: '输入输出' },
    { value: 'support', label: '支撑' },
  ];

  const edgeSemanticOptions = computed(() =>
    isArchitectureMode.value ? architectureEdgeTypeOptions : flowTypeOptions,
  );

  function normalizeArchitectureEdgeType(rawFlowType?: string) {
    if (architectureEdgeTypeOptions.some((option) => option.value === rawFlowType)) {
      return rawFlowType as string;
    }
    if (rawFlowType === 'data') return 'io';
    return 'dependency';
  }

  const QUICK_TEMPLATE_GROUP = '快速模板';
  const PALETTE_COLLAPSED_STORAGE_KEY = 'paletteCollapsedGroups';

  const architecturePaletteGroups: { title: string; items: PaletteItem[] }[] = [
    {
      title: '流程元素',
      items: [
        {
          type: 'bpmn:startEvent',
          label: '开始事件',
          shape: 'start',
          text: '开始事件',
          properties: { r: 18 },
        },
        {
          type: 'biz:activity',
          label: '业务活动',
          shape: 'rect',
          text: '业务活动',
          properties: { width: 140, height: 60, radius: 6 },
        },
        {
          type: 'bpmn:userTask',
          label: '用户任务',
          shape: 'rect',
          text: '用户任务',
          properties: { width: 140, height: 60 },
        },
        {
          type: 'bpmn:serviceTask',
          label: '服务任务',
          shape: 'rect',
          text: '服务任务',
          properties: { width: 140, height: 60 },
        },
        {
          type: 'bpmn:exclusiveGateway',
          label: '排他网关',
          shape: 'diamond',
          text: '排他网关',
          properties: { width: 50, height: 50 },
        },
        {
          type: 'bpmn:parallelGateway',
          label: '并行网关',
          shape: 'diamond',
          text: '并行网关',
          properties: { width: 50, height: 50 },
        },
        {
          type: 'bpmn:inclusiveGateway',
          label: '包容网关',
          shape: 'diamond',
          text: '包容网关',
          properties: { width: 50, height: 50 },
        },
        {
          type: 'bpmn:subProcess',
          label: '子流程',
          shape: 'subprocess',
          text: '子流程',
          properties: { width: 150, height: 80 },
        },
        {
          type: 'bpmn:callActivity',
          label: '调用活动',
          shape: 'call',
          text: '调用活动',
          properties: { width: 140, height: 64 },
        },
        {
          type: 'bpmn:endEvent',
          label: '结束事件',
          shape: 'end',
          text: '结束事件',
          properties: { r: 18 },
        },
      ],
    },
    {
      title: '泳池/泳道',
      items: [
        {
          type: 'pool',
          label: '泳池',
          shape: 'pool',
          text: '泳池/流程参与方',
          tooltip: '流程参与方容器，可包含多条泳道',
          properties: {
            width: 720,
            height: 140,
            direction: 'horizontal',
            collapsible: false,
            style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.5 },
          },
        },
        {
          type: 'lane',
          label: '泳道',
          shape: 'lane',
          text: '泳道',
          tooltip: '泳池内的角色/职责分区，需添加到已有泳池',
          properties: { kind: 'laneAction' },
        },
      ],
    },
    {
      title: '业务元素',
      items: [
        {
          type: 'biz:stage',
          label: '阶段分区',
          shape: 'stage',
          text: '阶段名称',
          properties: { width: 340, height: 220, kind: 'stage' },
        },
        {
          type: 'biz:review',
          label: '评审活动',
          shape: 'review',
          text: '评审活动',
          properties: { width: 120, height: 64, kind: 'review' },
        },
        {
          type: 'biz:milestone',
          label: '里程碑',
          shape: 'milestone',
          text: '里程碑',
          properties: { width: 92, height: 60, kind: 'milestone' },
        },
        {
          type: 'biz:deliverable',
          label: '交付物',
          shape: 'deliverable',
          text: '交付物名称',
          properties: { width: 156, height: 62, kind: 'deliverable' },
        },
        {
          type: 'biz:form',
          label: '表单/单据',
          shape: 'form',
          text: '表单/单据',
          properties: { width: 136, height: 64, kind: 'form' },
        },
        {
          type: 'biz:rule',
          label: '业务规则/决策',
          shape: 'rule',
          text: '业务规则/决策',
          tooltip:
            '记录制度依据、判断规则与决策结论，不代替流程分支；流程走向请使用条件分支（排他网关）',
          properties: {
            width: 120,
            height: 62,
            kind: 'rule',
            ruleType: 'business',
            ruleSource: '',
            ruleCondition: '',
            decisionResult: '',
          },
        },
        {
          type: 'biz:riskControl',
          label: '风险/控制点',
          shape: 'risk',
          text: '风险/控制点',
          tooltip: '风险点记录可能发生的问题，控制点记录相应的防范措施',
          properties: {
            width: 88,
            height: 62,
            riskType: 'risk',
            riskLevel: 'medium',
            controlMode: 'manual',
            controlOwner: '',
            controlFrequency: 'perEvent',
          },
        },
        {
          type: 'biz:kpi',
          label: '绩效/KPI',
          shape: 'kpi',
          text: '绩效/KPI',
          properties: { rx: 52, ry: 26, width: 104, height: 52 },
        },
        {
          type: 'biz:system',
          label: '系统/应用',
          shape: 'system',
          text: '系统/应用',
          properties: { width: 96, height: 60 },
        },
        {
          type: 'biz:dataObject',
          label: '数据对象',
          shape: 'data',
          text: '数据对象',
          properties: { width: 120, height: 56 },
        },
        {
          type: 'biz:dataStore',
          label: '数据存储',
          shape: 'data',
          text: '数据存储',
          properties: { width: 120, height: 60 },
        },
        {
          type: 'biz:annotation',
          label: '注释',
          shape: 'annotation',
          text: '注释说明',
          properties: { width: 160, height: 52, kind: 'annotation' },
        },
      ],
    },
    {
      title: '事件',
      items: [
        {
          type: 'bpmn:intermediateCatchEvent',
          label: '中间捕获事件',
          shape: 'event',
          text: '中间捕获事件',
          properties: { r: 18, eventType: 'message' },
        },
        {
          type: 'bpmn:intermediateThrowEvent',
          label: '中间抛出事件',
          shape: 'event',
          text: '中间抛出事件',
          properties: { r: 18, eventType: 'message' },
        },
        {
          type: 'bpmn:boundaryEvent',
          label: '边界定时事件',
          shape: 'event',
          text: '边界定时事件',
          properties: { r: 18, eventType: 'timer' },
        },
        {
          type: 'bpmn:boundaryEvent',
          label: '边界错误事件',
          shape: 'event',
          text: '边界错误事件',
          properties: { r: 18, eventType: 'error' },
        },
      ],
    },
    {
      title: '基础绘图',
      items: [
        {
          type: 'biz:basicRect',
          label: '矩形',
          shape: 'rect',
          text: '',
          tooltip: '通用说明框、范围框、标题框或草图占位',
          properties: {
            width: 120,
            height: 60,
            radius: 0,
            style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.6 },
          },
        },
        {
          type: 'biz:roundedRect',
          label: '圆角矩形',
          shape: 'rounded-rect',
          text: '',
          tooltip: '辅助活动、外部参与方、外部系统或备注型节点',
          properties: {
            width: 120,
            height: 60,
            radius: 16,
            style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.6 },
          },
        },
        {
          type: 'biz:basicDiamond',
          label: '菱形',
          shape: 'diamond',
          text: '',
          tooltip: '辅助判断或示意性分支；正式流程分支请使用流程控制中的条件分支',
          properties: {
            width: 76,
            height: 52,
            style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.6 },
          },
        },
        {
          type: 'biz:arrow',
          label: '辅助箭头',
          shape: 'arrow',
          text: '',
          tooltip: '仅用于说明、标注或草图指向，不会自动连接节点；流程流转请使用节点锚点或连线工具',
          properties: {
            width: 120,
            height: 30,
            arrowDirection: 'right',
            style: { fill: 'transparent', stroke: '#0096F5', strokeWidth: 1.6 },
          },
        },
        { type: 'circle', label: '圆形', shape: 'circle', text: '', properties: { r: 24 } },
        {
          type: 'ellipse',
          label: '椭圆',
          shape: 'ellipse',
          text: '',
          properties: { rx: 60, ry: 25, width: 120, height: 50 },
        },
        { type: 'text', label: '文本', shape: 'text', text: '文本' },
      ],
    },
  ];

  function findPaletteGroupItems(title: string): PaletteItem[] {
    return architecturePaletteGroups.find((group) => group.title === title)?.items || [];
  }

  const businessActivityPaletteItem: PaletteItem = {
    type: 'biz:activity',
    label: '业务活动',
    shape: 'rect',
    text: '业务活动',
    properties: {
      width: 140,
      height: 60,
      radius: 6,
      executorType: 'human',
      style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.6 },
    },
  };

  const businessOrgRolePaletteItem: PaletteItem = {
    type: 'biz:archOrg',
    label: '组织 / 角色',
    shape: 'rect',
    text: '组织',
    tooltip: '用于表达协同部门、审批角色或外部参与方，不替代泳池/泳道中的主责分工',
    properties: {
      width: 156,
      height: 48,
      radius: 24,
      archParticipantType: 'org',
      style: { fill: '#fff7e6', stroke: '#fa8c16', strokeWidth: 1.5 },
    },
  };

  const businessPaletteGroups: { title: string; items: PaletteItem[] }[] = [
    {
      title: '业务元素',
      items: [businessActivityPaletteItem, ...findPaletteGroupItems('业务元素')],
    },
    {
      title: '泳道/参与方',
      items: [...findPaletteGroupItems('泳池/泳道'), businessOrgRolePaletteItem],
    },
    {
      title: '流程控制',
      items: [
        {
          type: 'bpmn:startEvent',
          label: '流程起点',
          shape: 'start',
          text: '流程起点',
          tooltip: '标识业务流程的入口，可选使用',
          properties: { r: 18 },
        },
        {
          type: 'bpmn:endEvent',
          label: '流程终点',
          shape: 'end',
          text: '流程终点',
          tooltip: '标识业务流程的出口，可选使用',
          properties: { r: 18 },
        },
        {
          type: 'bpmn:exclusiveGateway',
          label: '条件分支（排他网关）',
          shape: 'diamond',
          text: '条件分支',
          tooltip:
            '用于控制流程走向，二选一或多选一；多条出线需填写分支条件（制度依据/判断结论请使用业务规则/决策节点）',
          properties: { width: 50, height: 50 },
        },
        {
          type: 'bpmn:parallelGateway',
          label: '并行分流/汇聚（并行网关）',
          shape: 'diamond',
          text: '并行分流',
          tooltip: '用于并行执行多个分支，或在并行处理后进行汇聚',
          properties: { width: 50, height: 50 },
        },
        {
          type: 'bpmn:inclusiveGateway',
          label: '多选分支（包容网关）',
          shape: 'diamond',
          text: '多选分支',
          tooltip: '用于满足多个条件时可以同时走多条分支的场景',
          properties: { width: 50, height: 50 },
        },
        {
          type: 'bpmn:subProcess',
          label: '子流程（内嵌流程）',
          shape: 'subprocess',
          text: '子流程',
          tooltip: '在当前业务流程内部嵌套一段可复用的子流程',
          properties: { width: 150, height: 80 },
        },
        {
          type: 'bpmn:callActivity',
          label: '调用活动（调用外部流程）',
          shape: 'call',
          text: '调用活动',
          tooltip: '调用其他已定义的业务流程或外部流程',
          properties: { width: 140, height: 64 },
        },
      ],
    },
    {
      title: '事件',
      items: findPaletteGroupItems('事件'),
    },
    {
      title: '基础绘图',
      items: findPaletteGroupItems('基础绘图').filter((item) => item.type !== 'biz:basicDiamond'),
    },
  ];

  const showQuickTemplates = computed(() => !isArchitectureMode.value);

  const architectureModulePaletteItem: PaletteItem = {
    type: 'biz:activity',
    label: '架构模块',
    shape: 'rect',
    text: '架构模块',
    tooltip: '用于表达业务能力、功能模块或流程模块',
    properties: {
      width: 160,
      height: 64,
      radius: 8,
      style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.6 },
    },
  };

  const architectureProcessPaletteItem: PaletteItem = {
    type: 'biz:archProcess',
    label: '业务流程',
    shape: 'rect',
    text: '业务流程',
    tooltip: '架构模块下承载的具体业务流程',
    properties: {
      width: 176,
      height: 56,
      radius: 10,
      style: { fill: '#f6ffed', stroke: '#52c41a', strokeWidth: 1.5 },
    },
  };

  const architectureOrgPaletteItem: PaletteItem = {
    type: 'biz:archOrg',
    label: '组织 / 角色',
    shape: 'rect',
    text: '组织',
    tooltip: '归口部门、责任角色或协同参与方',
    properties: {
      width: 156,
      height: 48,
      radius: 24,
      style: { fill: '#fff7e6', stroke: '#fa8c16', strokeWidth: 1.5 },
    },
  };

  const architectureRulePaletteItem: PaletteItem = {
    type: 'biz:rule',
    label: '业务规则/约束',
    shape: 'rule',
    text: '业务规则/约束',
    tooltip: '表达制度约束、合规红线、业务规则边界或授权原则',
    properties: {
      width: 120,
      height: 62,
      ruleType: 'architecture',
      ruleSource: '',
      ruleCondition: '',
      style: { fill: '#f9f0ff', stroke: '#722ed1', strokeWidth: 1.6 },
    },
  };

  const architectureDesignerPaletteGroups = computed<{ title: string; items: PaletteItem[] }[]>(
    () => {
      const businessElementItems = findPaletteGroupItems('业务元素');
      const findElement = (type: string) => businessElementItems.find((item) => item.type === type);
      const stageItem = findElement('biz:stage');
      const kpiItem = findElement('biz:kpi');
      const architectureElements = [
        architectureModulePaletteItem,
        stageItem ? { ...stageItem, label: '架构分组', text: '架构分组' } : null,
        architectureProcessPaletteItem,
        architectureOrgPaletteItem,
        findElement('biz:system'),
        findElement('biz:dataObject'),
        findElement('biz:dataStore'),
        kpiItem ? { ...kpiItem, label: 'KPI / 绩效指标', text: 'KPI' } : null,
        findElement('biz:riskControl'),
        architectureRulePaletteItem,
        findElement('biz:annotation'),
      ].filter(Boolean) as PaletteItem[];
      return [
        {
          title: '架构元素',
          items: architectureElements,
        },
        {
          title: '基础绘图',
          items: findPaletteGroupItems('基础绘图').filter(
            (item) => item.type !== 'biz:basicDiamond',
          ),
        },
      ];
    },
  );

  const paletteGroups = computed<{ title: string; items: PaletteItem[] }[]>(() =>
    isArchitectureMode.value ? architectureDesignerPaletteGroups.value : businessPaletteGroups,
  );

  const PALETTE_ICON_META: Record<string, { name: string; tone?: string }> = {
    'bpmn:startEvent': { name: 'start', tone: 'blue' },
    'bpmn:endEvent': { name: 'end', tone: 'blue' },
    'bpmn:userTask': { name: 'userTask' },
    'bpmn:serviceTask': { name: 'serviceTask' },
    'bpmn:exclusiveGateway': { name: 'exclusiveGateway' },
    'bpmn:parallelGateway': { name: 'parallelGateway' },
    'bpmn:inclusiveGateway': { name: 'inclusiveGateway' },
    'bpmn:subProcess': { name: 'subProcess' },
    'bpmn:callActivity': { name: 'callActivity' },
    'bpmn:intermediateCatchEvent': { name: 'intermediateCatchEvent' },
    'bpmn:intermediateThrowEvent': { name: 'intermediateThrowEvent' },
    'bpmn:boundaryEvent': { name: 'boundaryEvent' },
    pool: { name: 'pool', tone: 'blue' },
    lane: { name: 'lane', tone: 'blue' },
    'biz:activity': { name: 'activity', tone: 'blue' },
    'biz:archProcess': { name: 'archProcess', tone: 'green' },
    'biz:archOrg': { name: 'archOrg', tone: 'orange' },
    'biz:stage': { name: 'stage', tone: 'blue' },
    'biz:review': { name: 'review', tone: 'orange' },
    'biz:milestone': { name: 'milestone', tone: 'cyan' },
    'biz:deliverable': { name: 'deliverable', tone: 'gold' },
    'biz:form': { name: 'form', tone: 'green' },
    'biz:system': { name: 'system', tone: 'indigo' },
    'biz:dataObject': { name: 'dataObject', tone: 'blue' },
    'biz:dataStore': { name: 'dataStore', tone: 'gray' },
    'biz:rule': { name: 'rule', tone: 'purple' },
    'biz:riskControl': { name: 'risk', tone: 'red' },
    'biz:kpi': { name: 'kpi', tone: 'cyan' },
    'biz:annotation': { name: 'annotation', tone: 'gold' },
    'biz:basicRect': { name: 'rect' },
    'biz:roundedRect': { name: 'roundedRect' },
    'biz:basicDiamond': { name: 'diamond' },
    'biz:arrow': { name: 'arrow' },
    circle: { name: 'circle' },
    ellipse: { name: 'ellipse' },
    text: { name: 'text' },
  };

  function getPaletteIconMeta(item: PaletteItem) {
    const kind = item.properties?.kind;
    if (kind === 'laneAction') return { name: 'lane', tone: 'blue' };
    if (kind === 'stage') return { name: 'stage', tone: 'blue' };
    if (kind === 'review') return { name: 'review', tone: 'orange' };
    if (kind === 'milestone') return { name: 'milestone', tone: 'cyan' };
    if (kind === 'deliverable') return { name: 'deliverable', tone: 'gold' };
    if (kind === 'form') return { name: 'form', tone: 'green' };
    if (kind === 'annotation') return { name: 'annotation', tone: 'gold' };
    if (item.type === 'bpmn:boundaryEvent') {
      const eventType = item.properties?.eventType;
      if (eventType === 'timer') return { name: 'boundaryTimer', tone: 'orange' };
      if (eventType === 'error') return { name: 'boundaryError', tone: 'red' };
      return { name: 'boundaryEvent', tone: 'blue' };
    }
    if (item.type === 'bpmn:intermediateCatchEvent') {
      const eventType = item.properties?.eventType;
      if (eventType === 'timer') return { name: 'boundaryTimer', tone: 'orange' };
      if (eventType === 'error') return { name: 'boundaryError', tone: 'red' };
      return { name: 'intermediateCatchEvent', tone: 'blue' };
    }
    if (item.type === 'bpmn:intermediateThrowEvent') {
      return { name: 'intermediateThrowEvent', tone: 'blue' };
    }
    return PALETTE_ICON_META[item.type] || { name: 'circle', tone: 'blue' };
  }

  const paletteKeyword = ref('');
  const paletteHasSearch = computed(() => paletteKeyword.value.trim().length > 0);
  const paletteSearchPlaceholder = computed(() =>
    isArchitectureMode.value ? '搜索组件，如：模块、系统' : '搜索组件，如：活动、风险',
  );

  const PALETTE_WIDTH_KEY = 'paletteWidth';
  const PALETTE_DEFAULT_WIDTH = 176;
  const PALETTE_MIN_WIDTH = 156;
  const PALETTE_MAX_WIDTH = 280;

  function getStoredPaletteWidth() {
    const raw = Number(getLfLocalStorage(PALETTE_WIDTH_KEY, 0));
    if (Number.isFinite(raw) && raw > 0) {
      return Math.min(PALETTE_MAX_WIDTH, Math.max(PALETTE_MIN_WIDTH, raw));
    }
    return PALETTE_DEFAULT_WIDTH;
  }

  const paletteWidth = ref(getStoredPaletteWidth());
  const paletteResizing = ref(false);
  let paletteResizeStartX = 0;
  let paletteResizeStartWidth = 0;

  function persistPaletteWidth() {
    setLfLocalStorage(PALETTE_WIDTH_KEY, paletteWidth.value);
  }

  function startPaletteResize(event: PointerEvent) {
    event.preventDefault();
    paletteResizing.value = true;
    paletteResizeStartX = event.clientX;
    paletteResizeStartWidth = paletteWidth.value;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onPaletteResizeMove);
    window.addEventListener('pointerup', stopPaletteResize, { once: true });
  }

  function onPaletteResizeMove(event: PointerEvent) {
    if (!paletteResizing.value) return;
    const nextWidth = Math.min(
      PALETTE_MAX_WIDTH,
      Math.max(PALETTE_MIN_WIDTH, paletteResizeStartWidth + (event.clientX - paletteResizeStartX)),
    );
    paletteWidth.value = Math.round(nextWidth);
  }

  function stopPaletteResize() {
    if (!paletteResizing.value) return;
    paletteResizing.value = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    window.removeEventListener('pointermove', onPaletteResizeMove);
    persistPaletteWidth();
  }

  function resetPaletteWidth() {
    paletteWidth.value = PALETTE_DEFAULT_WIDTH;
    persistPaletteWidth();
  }

  function paletteItemMatches(item: PaletteItem, keyword: string) {
    if (!keyword) return true;
    const haystack = [item.label, item.tooltip, item.type, item.text]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(keyword);
  }

  const filteredQuickTemplates = computed(() => {
    const keyword = paletteKeyword.value.trim().toLowerCase();
    if (!keyword) return quickTemplates.value;
    return quickTemplates.value.filter((tpl) => tpl.title.toLowerCase().includes(keyword));
  });

  const filteredPaletteGroups = computed(() => {
    const keyword = paletteKeyword.value.trim().toLowerCase();
    if (!keyword) return paletteGroups.value;
    return paletteGroups.value
      .map((group) => ({
        title: group.title,
        items: group.items.filter(
          (item) =>
            paletteItemMatches(item, keyword) || group.title.toLowerCase().includes(keyword),
        ),
      }))
      .filter((group) => group.items.length > 0);
  });

  const paletteGroupTitles = computed(() => [
    ...(showQuickTemplates.value ? [QUICK_TEMPLATE_GROUP] : []),
    ...paletteGroups.value.map((group) => group.title),
  ]);

  const paletteCollapsedStorageKey = computed(
    () =>
      `${PALETTE_COLLAPSED_STORAGE_KEY}_unified_v4_${isArchitectureMode.value ? 'arch' : 'flow'}`,
  );

  function createDefaultCollapsedPaletteGroups(): Record<string, boolean> {
    const state: Record<string, boolean> = {};
    const defaultExpanded = isArchitectureMode.value ? '架构元素' : '业务元素';
    paletteGroupTitles.value.forEach((title) => {
      state[title] = title !== defaultExpanded;
    });
    return state;
  }

  function loadCollapsedPaletteGroups(): Record<string, boolean> {
    const state = createDefaultCollapsedPaletteGroups();
    const stored = getLfLocalStorage(paletteCollapsedStorageKey.value);
    if (stored && typeof stored === 'object') {
      Object.keys(state).forEach((title) => {
        if (typeof stored[title] === 'boolean') {
          state[title] = stored[title];
        }
      });
    }
    return state;
  }

  const collapsedPaletteGroups = ref<Record<string, boolean>>(loadCollapsedPaletteGroups());

  const allPaletteCollapsed = computed(() =>
    paletteGroupTitles.value.every((title) => !!collapsedPaletteGroups.value[title]),
  );

  function isPaletteGroupCollapsed(title: string) {
    if (paletteHasSearch.value) return false;
    return !!collapsedPaletteGroups.value[title];
  }

  function persistPaletteCollapsedState() {
    setLfLocalStorage(paletteCollapsedStorageKey.value, collapsedPaletteGroups.value);
  }

  function togglePaletteGroup(title: string) {
    collapsedPaletteGroups.value[title] = !collapsedPaletteGroups.value[title];
    persistPaletteCollapsedState();
  }

  function toggleAllPaletteGroups() {
    const nextCollapsed = !allPaletteCollapsed.value;
    paletteGroupTitles.value.forEach((title) => {
      collapsedPaletteGroups.value[title] = nextCollapsed;
    });
    persistPaletteCollapsedState();
  }

  let emitTimer: ReturnType<typeof setTimeout> | undefined;
  let suppressEmit = false;
  let resizeObserver: ResizeObserver | undefined;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  let minimapSyncTimer: ReturnType<typeof setTimeout> | undefined;
  let laneDividerCleanup: (() => void) | undefined;
  let laneDividerDragState: any = null;
  const authorizedDeleteIds = new Set<string>();
  interface LaneDividerHint {
    lineStyle: Record<string, string>;
    tooltipStyle: Record<string, string>;
    tooltip: string;
    axis: 'x' | 'y';
    dragging: boolean;
  }
  interface PoolResizeHandle {
    key: string;
    handle: string;
    left: number;
    top: number;
    title: string;
  }
  const laneDividerHint = ref<LaneDividerHint | null>(null);
  const poolResizeHandles = ref<PoolResizeHandle[]>([]);
  const poolResizeTooltip = ref<{ left: number; top: number; text: string } | null>(null);
  let poolResizeCleanup: (() => void) | undefined;
  let designerGroupClipboard: {
    kind: 'pool' | 'lane' | 'stage';
    sourceId: string;
    pasteCount: number;
  } | null = null;

  const LEGACY_NODE_TYPE_MAP: Record<string, string> = {
    'pro-rect': 'rect',
    'rect-radius': 'rect',
    'rect-round': 'rect',
    document: 'rect',
    note: 'rect',
    cylinder: 'biz:dataStore',
    callout: 'rect',
    action: 'rect',
    division: 'rect',
    addition: 'rect',
    subtraction: 'rect',
    multiplication: 'rect',
    'archimate-event': 'rect',
    'hollow-arrow': 'rect',
    sNext: 'rect',
    ePre: 'rect',
    'icon-message': 'rect',
    'right-angled-pentagon': 'rect',
    parallelogram: 'rect',
    trapezoid: 'rect',
    triangle: 'rect',
    pentagon: 'rect',
    hexagon: 'rect',
    heptagon: 'rect',
    octagon: 'rect',
    star: 'rect',
    'pro-circle': 'circle',
    start: 'circle',
    end: 'circle',
    'report-end': 'circle',
    'pro-diamond': 'diamond',
    'pro-ellipse': 'ellipse',
    'pro-text': 'text',
    'pro-polyline': 'polyline',
    'pro-bezier': 'bezier',
    'pro-line': 'line',
    polyline: 'polyline',
    bezier: 'bezier',
    line: 'line',
    // 旧业务组件类型 -> 新标准类型
    'biz:parallelGateway': 'bpmn:parallelGateway',
    'biz:inclusiveGateway': 'bpmn:inclusiveGateway',
    'biz:subProcess': 'bpmn:subProcess',
    'biz:callActivity': 'bpmn:callActivity',
    'biz:intermediateCatchEvent': 'bpmn:intermediateCatchEvent',
    'biz:intermediateThrowEvent': 'bpmn:intermediateThrowEvent',
    'biz:boundaryTimerEvent': 'bpmn:boundaryEvent',
    'biz:boundaryErrorEvent': 'bpmn:boundaryEvent',
  };

  const KNOWN_NODE_TYPES = new Set([
    'rect',
    'circle',
    'diamond',
    'ellipse',
    'text',
    'html',
    'polygon',
    'pool',
    'lane',
    'bpmn:startEvent',
    'bpmn:endEvent',
    'bpmn:userTask',
    'bpmn:serviceTask',
    'bpmn:exclusiveGateway',
    'bpmn:parallelGateway',
    'bpmn:inclusiveGateway',
    'bpmn:subProcess',
    'bpmn:callActivity',
    'bpmn:intermediateCatchEvent',
    'bpmn:intermediateThrowEvent',
    'bpmn:boundaryEvent',
    'biz:activity',
    'biz:stage',
    'biz:review',
    'biz:milestone',
    'biz:deliverable',
    'biz:form',
    'biz:rule',
    'biz:system',
    'biz:dataObject',
    'biz:dataStore',
    'biz:riskControl',
    'biz:kpi',
    'biz:annotation',
    'biz:basicRect',
    'biz:roundedRect',
    'biz:basicDiamond',
    'biz:arrow',
  ]);

  const KNOWN_EDGE_TYPES = new Set(['line', 'polyline', 'bezier', 'bpmn:sequenceFlow']);

  function normalizeGraphData(raw: any) {
    if (!raw) {
      return { nodes: [], edges: [] };
    }
    let data = raw;
    if (typeof raw === 'string') {
      try {
        data = JSON.parse(raw);
      } catch (e) {
        return { nodes: [], edges: [] };
      }
    }
    if (Array.isArray(data)) {
      return { nodes: data, edges: [] };
    }
    const nodes = Array.isArray(data.nodes) ? data.nodes : [];
    const edges = Array.isArray(data.edges) ? data.edges : [];
    const normalizedNodes = nodes.map((node) => {
      const item = { ...node };
      const props: Record<string, any> = { ...(item.properties || {}) };
      let nextType = item.type;

      // 旧版业务组件是 rect / diamond + kind，这里升级为真实组件类型
      const legacyKind = props.kind;
      if ((nextType === 'rect' || nextType === 'diamond') && legacyKind) {
        if (legacyKind === 'stage') {
          nextType = 'biz:stage';
          if (!props.width) props.width = 340;
          if (!props.height) props.height = 220;
        } else if (legacyKind === 'lane') {
          nextType = 'pool';
          props.direction = props.direction || 'horizontal';
          props.collapsible = false;
          props.style = { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.5 };
        } else if (legacyKind === 'review') {
          nextType = 'biz:review';
          props.width = props.width || 120;
          props.height = props.height || 64;
          props.style = { fill: '#fff7e8', stroke: '#fa8c16', strokeWidth: 1.8 };
        } else if (legacyKind === 'milestone') {
          nextType = 'biz:milestone';
          props.width = props.width || 92;
          props.height = props.height || 60;
          props.style = { fill: '#e6fffb', stroke: '#13c2c2', strokeWidth: 1.8 };
        } else if (legacyKind === 'deliverable') {
          nextType = 'biz:deliverable';
          props.style = { fill: '#fffbe6', stroke: '#d4b106', strokeWidth: 1.5 };
        } else if (legacyKind === 'form') {
          nextType = 'biz:form';
          props.width = props.width || 136;
          props.height = props.height || 64;
          props.style = { fill: '#f6ffed', stroke: '#00b42a', strokeWidth: 1.5 };
        } else if (legacyKind === 'rule') {
          nextType = 'biz:rule';
          props.width = props.width || 120;
          props.height = props.height || 62;
          props.style = { fill: '#f9f0ff', stroke: '#722ed1', strokeWidth: 1.6 };
        } else if (legacyKind === 'annotation') {
          nextType = 'biz:annotation';
        }
      }

      if (nextType === 'biz:boundaryTimerEvent') {
        props.eventType = props.eventType || 'timer';
      } else if (nextType === 'biz:boundaryErrorEvent') {
        props.eventType = props.eventType || 'error';
      }
      if (nextType === 'pool' || nextType === 'lane') {
        props.collapsible = false;
      }

      if (nextType && !KNOWN_NODE_TYPES.has(nextType)) {
        let mapped = LEGACY_NODE_TYPE_MAP[nextType];
        if (!mapped) {
          if (/start/i.test(nextType)) mapped = 'circle';
          else if (/end/i.test(nextType)) mapped = 'circle';
          else if (/diamond|gateway/i.test(nextType)) mapped = 'diamond';
          else if (/circle/i.test(nextType)) mapped = 'circle';
          else if (/ellipse/i.test(nextType)) mapped = 'ellipse';
          else if (/text/i.test(nextType)) mapped = 'text';
          else mapped = 'rect';
        }
        nextType = mapped;
      }

      item.type = nextType;
      item.properties = props;
      return item;
    });
    const nodeIds = new Set(normalizedNodes.map((node) => node.id).filter(Boolean));
    const normalizedEdges = edges
      .map((edge) => {
        const item = { ...edge };
        const rawType = item.type;
        const isLegacyType = !!rawType && !KNOWN_EDGE_TYPES.has(rawType);
        if (isLegacyType) {
          item.type = LEGACY_NODE_TYPE_MAP[rawType] || 'polyline';
        }
        const hasValidPointsList = Array.isArray(item.pointsList) && item.pointsList.length > 0;
        // 旧格式连线常带 0,0 的无效几何数据，会导致箭头堆在原点；清除后由 LogicFlow 按节点重新计算路径。
        // 有合法 pointsList 时保留，用于模板中显式指定驳回/回路连线的走向。
        if (isLegacyType || !hasValidPointsList) {
          delete item.startPoint;
          delete item.endPoint;
          delete item.pointsList;
          delete item.sourceAnchorId;
          delete item.targetAnchorId;
        }
        return item;
      })
      .filter((edge) => {
        const sourceNodeId = edge.sourceNodeId;
        const targetNodeId = edge.targetNodeId;
        return (
          !!sourceNodeId &&
          !!targetNodeId &&
          sourceNodeId !== targetNodeId &&
          nodeIds.has(sourceNodeId) &&
          nodeIds.has(targetNodeId)
        );
      });
    return {
      nodes: normalizedNodes,
      edges: normalizedEdges,
    };
  }

  function getEffectiveTheme(theme?: string) {
    if (theme === 'dark' || theme === 'light') {
      return theme;
    }
    return document.documentElement.getAttribute('data-theme') === 'dark' ||
      document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light';
  }

  function patchPoolDynamicGroup(lf: LogicFlow) {
    const dynamicGroup: any = (lf.graphModel as any)?.dynamicGroup;
    if (!dynamicGroup) return;
    dynamicGroup.disallowEdgeConnectToGroup = true;
    if (!dynamicGroup.getGroupByNodeId) {
      dynamicGroup.getGroupByNodeId = (nodeId: string) => {
        const laneId = dynamicGroup.nodeLaneMap?.get?.(nodeId);
        return laneId ? lf.getNodeModelById(laneId) : undefined;
      };
    }
    if (!dynamicGroup.registerCollapsedVirtualEdge) {
      dynamicGroup.registerCollapsedVirtualEdge = () => undefined;
    }
    if (!dynamicGroup.unregisterCollapsedVirtualEdge) {
      dynamicGroup.unregisterCollapsedVirtualEdge = () => undefined;
    }
    // 泳道归属判断：优先完全包含，其次按节点中心点所在泳道判断，
    // 这样活动跨泳道拖动时目标泳道可以实时高亮，且不会因为压在分隔线上而脱离泳道
    const originalGetLaneByBounds = dynamicGroup.getLaneByBounds?.bind(dynamicGroup);
    dynamicGroup.getLaneByBounds = (bounds: any, nodeData: any) => {
      const type = String(nodeData?.type || '');
      if (type === 'pool' || type === 'lane' || type === 'biz:stage' || nodeData?.isGroup) {
        return originalGetLaneByBounds ? originalGetLaneByBounds(bounds, nodeData) : undefined;
      }
      if (!bounds) return undefined;
      const lanes: any[] = (lf.graphModel?.nodes || []).filter(
        (node: any) => node?.isGroup && node.type === 'lane' && node.id !== nodeData?.id,
      );
      if (!lanes.length) return undefined;
      const pickTop = (list: any[]) => {
        if (!list.length) return undefined;
        return list.reduce((top: any, item: any) =>
          Number(item.zIndex || 0) > Number(top.zIndex || 0) ? item : top,
        );
      };
      const minX = toFiniteNumber(bounds.minX);
      const maxX = toFiniteNumber(bounds.maxX);
      const minY = toFiniteNumber(bounds.minY);
      const maxY = toFiniteNumber(bounds.maxY);
      const exact = lanes.filter((lane: any) => {
        const laneBounds = getLaneBounds(lane);
        return (
          minX >= laneBounds.left - 0.5 &&
          maxX <= laneBounds.right + 0.5 &&
          minY >= laneBounds.top - 0.5 &&
          maxY <= laneBounds.bottom + 0.5
        );
      });
      if (exact.length) return pickTop(exact);
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const containing = lanes.filter((lane: any) =>
        isPointInsideBounds(centerX, centerY, getLaneBounds(lane), 0.5),
      );
      if (containing.length) return pickTop(containing);
      return undefined;
    };
  }

  const GROUP_COPY_EVENT = 'node:group-copy-add';

  function cloneNodeConfigWithOffset(model: any, offsetX = 0, offsetY = 0) {
    const raw = typeof model?.getData === 'function' ? model.getData() : {};
    const data = JSON.parse(JSON.stringify(raw || {}));
    delete data.id;
    delete data.children;
    delete data.selected;
    delete data.isSelected;
    if (data.properties) {
      const props = { ...data.properties };
      delete props.children;
      delete props.parent;
      if (isBoundaryEventNode(model)) {
        delete props.attachedToRef;
      }
      data.properties = props;
    }
    const baseX = toFiniteNumber(data.x, toFiniteNumber(model?.x, 0));
    const baseY = toFiniteNumber(data.y, toFiniteNumber(model?.y, 0));
    data.x = baseX + offsetX;
    data.y = baseY + offsetY;
    if (data.text && typeof data.text === 'object') {
      data.text = {
        ...data.text,
        x: toFiniteNumber(data.text.x, baseX) + offsetX,
        y: toFiniteNumber(data.text.y, baseY) + offsetY,
      };
    } else if (typeof data.text === 'string') {
      data.text = { value: data.text, x: data.x, y: data.y };
    }
    return data;
  }

  function appendCloneSuffix(config: any) {
    if (!config) return;
    if (config.text && typeof config.text === 'object') {
      const value = String(config.text.value ?? '').trim();
      config.text = { ...config.text, value: value ? `${value} 副本` : '副本' };
    } else if (typeof config.text === 'string') {
      const value = config.text.trim();
      config.text = value ? `${value} 副本` : '副本';
    }
  }

  function cloneInternalEdgesBetween(lf: any, idMap: Map<string, any>) {
    const sourceEdges: any[] = lf.graphModel?.edges || [];
    sourceEdges.forEach((edge: any) => {
      const newSource = idMap.get(edge.sourceNodeId);
      const newTarget = idMap.get(edge.targetNodeId);
      if (!newSource || !newTarget) return;
      if (
        ['pool', 'lane'].includes(String(newSource.type || '')) ||
        ['pool', 'lane'].includes(String(newTarget.type || ''))
      ) {
        return;
      }
      try {
        const raw = typeof edge.getData === 'function' ? edge.getData() : edge;
        const data = JSON.parse(JSON.stringify(raw || {}));
        delete data.id;
        delete data.startPoint;
        delete data.endPoint;
        delete data.pointsList;
        delete data.sourceAnchorId;
        delete data.targetAnchorId;
        delete data.selected;
        delete data.isSelected;
        if (data.text && typeof data.text === 'object') {
          const textValue = data.text.value;
          data.text = textValue ? { value: textValue } : undefined;
        } else if (data.text) {
          data.text = { value: String(data.text) };
        }
        data.sourceNodeId = newSource.id;
        data.targetNodeId = newTarget.id;
        lf.graphModel.addEdge(data);
      } catch (e) {
        console.warn('复制内部连线失败', e);
      }
    });
  }

  function getPoolCopyOffset(lf: any, pool: any, preferredOffset = 40) {
    const left = toFiniteNumber(pool.x, 0) - toFiniteNumber(pool.width, 0) / 2;
    const top = toFiniteNumber(pool.y, 0) - toFiniteNumber(pool.height, 0) / 2;
    const width = toFiniteNumber(pool.width, 0);
    const height = toFiniteNumber(pool.height, 0);
    const otherPools = (lf.graphModel?.nodes || [])
      .filter((node: any) => node?.type === 'pool' && node.id !== pool.id)
      .map((node: any) => ({
        left: toFiniteNumber(node.x, 0) - toFiniteNumber(node.width, 0) / 2,
        top: toFiniteNumber(node.y, 0) - toFiniteNumber(node.height, 0) / 2,
        right: toFiniteNumber(node.x, 0) + toFiniteNumber(node.width, 0) / 2,
        bottom: toFiniteNumber(node.y, 0) + toFiniteNumber(node.height, 0) / 2,
      }));
    if (!otherPools.length) return { x: preferredOffset, y: preferredOffset };
    const overlapsOtherPool = (offsetX: number, offsetY: number) => {
      const nextLeft = left + offsetX;
      const nextTop = top + offsetY;
      const nextRight = nextLeft + width;
      const nextBottom = nextTop + height;
      return otherPools.some(
        (rect: any) =>
          nextLeft < rect.right - 1 &&
          nextRight > rect.left + 1 &&
          nextTop < rect.bottom - 1 &&
          nextBottom > rect.top + 1,
      );
    };
    const candidates = Array.from(
      new Set([preferredOffset, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400]),
    ).filter((value) => value >= preferredOffset);
    for (const candidate of candidates) {
      if (!overlapsOtherPool(candidate, candidate)) {
        return { x: candidate, y: candidate };
      }
    }
    const maxRight = Math.max(left + width, ...otherPools.map((rect: any) => rect.right));
    return { x: Math.max(preferredOffset, maxRight + 60 - left), y: 0 };
  }

  function clonePoolWithContents(poolId?: string, offset = 40) {
    const lf: any = lfInstance.value;
    if (!lf || !poolId) return null;
    const pool: any = lf.getNodeModelById(poolId);
    if (!pool || pool.type !== 'pool') return null;
    const direction = normalizePoolDirection(pool);
    const horizontal = direction === 'horizontal';
    const lanes: any[] = getOrderedLanes(pool.getLanes?.() || [], horizontal);
    if (!lanes.length) return null;
    const copyOffset = getPoolCopyOffset(lf, pool, offset);
    const idMap = new Map<string, any>();
    const poolConfig = cloneNodeConfigWithOffset(pool, copyOffset.x, copyOffset.y);
    appendCloneSuffix(poolConfig);
    poolConfig.properties = {
      ...(poolConfig.properties || {}),
      children: [],
      collapsible: false,
      direction,
    };
    delete poolConfig.children;
    const newPool: any = lf.addNode(poolConfig, GROUP_COPY_EVENT);
    if (!newPool) return null;
    // 阻止 PoolView 首次挂载时自动补建默认泳道
    newPool._defaultLaneCreated = true;
    idMap.set(pool.id, newPool);
    const newLanes: any[] = [];
    lanes.forEach((lane: any) => {
      const laneConfig = cloneNodeConfigWithOffset(lane, copyOffset.x, copyOffset.y);
      appendCloneSuffix(laneConfig);
      laneConfig.properties = {
        ...(laneConfig.properties || {}),
        children: [],
        collapsible: false,
        isHorizontal: horizontal,
        direction,
        parent: newPool.id,
      };
      delete laneConfig.children;
      const newLane: any = lf.addNode(laneConfig, GROUP_COPY_EVENT);
      if (!newLane) return;
      idMap.set(lane.id, newLane);
      newLanes.push(newLane);
      newPool.addChild?.(newLane.id);
    });
    newPool.properties = {
      ...(newPool.properties || {}),
      children: newLanes.map((lane: any) => lane.id),
      collapsible: false,
      direction,
    };
    const sourceNodes: any[] = [];
    const seenIds = new Set<string>();
    lanes.forEach((lane: any) => {
      collectLaneChildIds(lane).forEach((childId: string) => {
        if (seenIds.has(childId)) return;
        const model: any = lf.getNodeModelById(childId);
        if (model) {
          seenIds.add(childId);
          sourceNodes.push(model);
        }
      });
    });
    sourceNodes.slice().forEach((node: any) => {
      if (!isTaskLikeType(node.type)) return;
      (lf.graphModel?.nodes || []).forEach((candidate: any) => {
        if (
          isBoundaryEventNode(candidate) &&
          candidate.properties?.attachedToRef === node.id &&
          !seenIds.has(candidate.id)
        ) {
          seenIds.add(candidate.id);
          sourceNodes.push(candidate);
        }
      });
    });
    sourceNodes.sort(
      (a: any, b: any) => Number(isBoundaryEventNode(a)) - Number(isBoundaryEventNode(b)),
    );
    const nodeRecords: Array<{ source: any; target: any }> = [];
    sourceNodes.forEach((source: any) => {
      const config = cloneNodeConfigWithOffset(source, copyOffset.x, copyOffset.y);
      const newModel: any = lf.addNode(config, GROUP_COPY_EVENT);
      if (!newModel) return;
      idMap.set(source.id, newModel);
      nodeRecords.push({ source, target: newModel });
    });
    nodeRecords.forEach(({ source, target }) => {
      if (isBoundaryEventNode(target)) {
        const oldRef = source.properties?.attachedToRef;
        const mappedRef = oldRef ? idMap.get(oldRef) : null;
        const nextProps: Record<string, any> = {
          ...(target.properties || {}),
          attachedToRef: mappedRef?.id,
        };
        if (!mappedRef) delete nextProps.attachedToRef;
        try {
          target.setProperties?.(nextProps);
        } catch (e) {
          target.properties = nextProps;
        }
      }
      const oldLane = getNodeLaneModel(lf, source);
      if (oldLane && idMap.has(oldLane.id)) {
        reassignNodeToLane(lf, target, idMap.get(oldLane.id));
      } else if (newLanes.length) {
        reassignNodeToLane(lf, target, newLanes[0]);
      }
    });
    newLanes.forEach((lane: any) => {
      lane.properties = {
        ...(lane.properties || {}),
        children: collectLaneChildIds(lane),
      };
    });
    refreshPoolLayout(lf, newPool, newLanes);
    repairPoolNodes(lf, newPool);
    newLanes.forEach((lane: any) => {
      lane.properties = {
        ...(lane.properties || {}),
        children: collectLaneChildIds(lane),
      };
    });
    cloneInternalEdgesBetween(lf, idMap);
    lf.clearSelectElements();
    lf.selectElementById(newPool.id);
    updateSelectionState(lf);
    updatePoolResizeHandles();
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
    scheduleEmit();
    return newPool;
  }

  function cloneLaneWithContents(laneId?: string) {
    const lf: any = lfInstance.value;
    if (!lf || !laneId) return null;
    const info = getLaneOrderInfo(lf, laneId);
    if (!info) return null;
    const { laneModel, pool, horizontal, ordered, index } = info;
    if (!pool) return null;
    const oldLaneCenters = new Map<string, { x: number; y: number }>();
    ordered.forEach((lane: any) => {
      oldLaneCenters.set(lane.id, {
        x: toFiniteNumber(lane.x),
        y: toFiniteNumber(lane.y),
      });
    });
    const originalLaneX = toFiniteNumber(laneModel.x);
    const originalLaneY = toFiniteNumber(laneModel.y);
    const sourceNodes: any[] = [];
    const seenIds = new Set<string>();
    collectLaneChildIds(laneModel).forEach((childId: string) => {
      if (seenIds.has(childId)) return;
      const model: any = lf.getNodeModelById(childId);
      if (model) {
        seenIds.add(childId);
        sourceNodes.push(model);
      }
    });
    sourceNodes.slice().forEach((node: any) => {
      if (!isTaskLikeType(node.type)) return;
      (lf.graphModel?.nodes || []).forEach((candidate: any) => {
        if (
          isBoundaryEventNode(candidate) &&
          candidate.properties?.attachedToRef === node.id &&
          !seenIds.has(candidate.id)
        ) {
          seenIds.add(candidate.id);
          sourceNodes.push(candidate);
        }
      });
    });
    sourceNodes.sort(
      (a: any, b: any) => Number(isBoundaryEventNode(a)) - Number(isBoundaryEventNode(b)),
    );
    const direction = normalizePoolDirection(pool);
    const laneConfig = cloneNodeConfigWithOffset(laneModel, 0, 0);
    appendCloneSuffix(laneConfig);
    laneConfig.properties = {
      ...(laneConfig.properties || {}),
      children: [],
      collapsible: false,
      isHorizontal: horizontal,
      direction,
      parent: pool.id,
    };
    delete laneConfig.children;
    const newLane: any = lf.addNode(laneConfig, GROUP_COPY_EVENT);
    if (!newLane) return null;
    pool.addChild?.(newLane.id);
    const idMap = new Map<string, any>();
    idMap.set(laneModel.id, newLane);
    const nodeRecords: Array<{ source: any; target: any }> = [];
    sourceNodes.forEach((source: any) => {
      const config = cloneNodeConfigWithOffset(source, 0, 0);
      const newModel: any = lf.addNode(config, GROUP_COPY_EVENT);
      if (!newModel) return;
      idMap.set(source.id, newModel);
      nodeRecords.push({ source, target: newModel });
    });
    nodeRecords.forEach(({ source, target }) => {
      if (isBoundaryEventNode(target)) {
        const oldRef = source.properties?.attachedToRef;
        const mappedRef = oldRef ? idMap.get(oldRef) : null;
        const nextProps: Record<string, any> = {
          ...(target.properties || {}),
          attachedToRef: mappedRef?.id,
        };
        if (!mappedRef) delete nextProps.attachedToRef;
        try {
          target.setProperties?.(nextProps);
        } catch (e) {
          target.properties = nextProps;
        }
      }
      reassignNodeToLane(lf, target, newLane);
    });
    newLane.properties = {
      ...(newLane.properties || {}),
      children: collectLaneChildIds(newLane),
    };
    const nextOrdered = ordered.slice();
    nextOrdered.splice(index + 1, 0, newLane);
    refreshPoolLayout(lf, pool, nextOrdered);
    nextOrdered.forEach((lane: any) => {
      const childIds = collectLaneChildIds(lane).filter((id: string) =>
        Boolean(lf.getNodeModelById(id)),
      );
      if (!childIds.length) return;
      let dx = 0;
      let dy = 0;
      if (lane.id === newLane.id) {
        dx = toFiniteNumber(lane.x) - originalLaneX;
        dy = toFiniteNumber(lane.y) - originalLaneY;
      } else {
        const previous = oldLaneCenters.get(lane.id);
        if (!previous) return;
        dx = toFiniteNumber(lane.x) - previous.x;
        dy = toFiniteNumber(lane.y) - previous.y;
      }
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        lf.graphModel?.moveNodes?.(childIds, dx, dy, true);
      }
    });
    repairPoolNodes(lf, pool);
    newLane.properties = {
      ...(newLane.properties || {}),
      children: collectLaneChildIds(newLane),
    };
    cloneInternalEdgesBetween(lf, idMap);
    lf.clearSelectElements();
    lf.selectElementById(newLane.id);
    updateSelectionState(lf);
    updatePoolResizeHandles();
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
    scheduleEmit();
    return newLane;
  }

  function cloneStageWithContents(stageId?: string, offset = 40) {
    const lf: any = lfInstance.value;
    if (!lf || !stageId) return null;
    const stage: any = lf.getNodeModelById(stageId);
    if (!stage || !isStageNode(stage)) return null;
    const idMap = new Map<string, any>();
    const stageConfig = cloneNodeConfigWithOffset(stage, offset, offset);
    appendCloneSuffix(stageConfig);
    delete stageConfig.children;
    const newStage: any = lf.addNode(stageConfig, GROUP_COPY_EVENT);
    if (!newStage) return null;
    idMap.set(stage.id, newStage);
    const sourceNodes: any[] = [];
    const seenIds = new Set<string>();
    (lf.graphModel?.nodes || []).forEach((node: any) => {
      if (!node || node.id === stageId) return;
      if (isStageNode(node) || node.type === 'pool' || node.type === 'lane') return;
      if (node.properties?.parentStageId === stageId && !seenIds.has(node.id)) {
        seenIds.add(node.id);
        sourceNodes.push(node);
      }
    });
    sourceNodes.slice().forEach((node: any) => {
      if (!isTaskLikeType(node.type)) return;
      (lf.graphModel?.nodes || []).forEach((candidate: any) => {
        if (
          isBoundaryEventNode(candidate) &&
          candidate.properties?.attachedToRef === node.id &&
          !seenIds.has(candidate.id)
        ) {
          seenIds.add(candidate.id);
          sourceNodes.push(candidate);
        }
      });
    });
    sourceNodes.sort(
      (a: any, b: any) => Number(isBoundaryEventNode(a)) - Number(isBoundaryEventNode(b)),
    );
    const records: Array<{ source: any; target: any }> = [];
    sourceNodes.forEach((source: any) => {
      const config = cloneNodeConfigWithOffset(source, offset, offset);
      if (config.properties) {
        config.properties = { ...config.properties, parentStageId: newStage.id };
      }
      const newModel: any = lf.addNode(config, GROUP_COPY_EVENT);
      if (!newModel) return;
      idMap.set(source.id, newModel);
      records.push({ source, target: newModel });
    });
    records.forEach(({ source, target }) => {
      if (isBoundaryEventNode(target)) {
        const oldRef = source.properties?.attachedToRef;
        const mappedRef = oldRef ? idMap.get(oldRef) : null;
        const nextProps: Record<string, any> = {
          ...(target.properties || {}),
          attachedToRef: mappedRef?.id,
        };
        if (!mappedRef) delete nextProps.attachedToRef;
        try {
          target.setProperties?.(nextProps);
        } catch (e) {
          target.properties = nextProps;
        }
      }
    });
    cloneInternalEdgesBetween(lf, idMap);
    lf.clearSelectElements();
    lf.selectElementById(newStage.id);
    updateSelectionState(lf);
    updatePoolResizeHandles();
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
    scheduleEmit();
    return newStage;
  }

  function setupContextMenus(lf: LogicFlow) {
    const setMenuConfig = (lf as any).setMenuConfig;
    if (typeof setMenuConfig !== 'function') return;
    const deleteNodeFromMenu = (node: any) => {
      const id = node?.id;
      if (!id) return;
      const model: any = lf.getNodeModelById(id);
      if (!model) return;
      if (model.type === 'pool') {
        confirmDeletePool(model.id);
        return;
      }
      if (model.type === 'lane') {
        confirmDeleteLane(model.id);
        return;
      }
      lf.deleteNode(model.id);
      nextTick(() => updateSelectionState(lf));
    };
    const deleteSelectionFromMenu = () => {
      const currentLf = lfInstance.value || lf;
      const { nodes } = currentLf.getSelectElements();
      if (nodes?.length === 1) {
        const target = nodes[0];
        if (target?.type === 'pool') {
          confirmDeletePool(target.id);
          return;
        }
        if (target?.type === 'lane') {
          confirmDeleteLane(target.id);
          return;
        }
      }
      deleteSelected();
    };
    const editNodeTextFromMenu = (node: any) => {
      if (node?.id) (lf as any).graphModel?.editText?.(node.id);
    };
    const copyNodeFromMenu = (node: any) => {
      if (!node?.id) return;
      const model: any = lf.getNodeModelById(node.id);
      if (!model) return;
      if (model.type === 'pool') {
        clonePoolWithContents(model.id);
        return;
      }
      if (model.type === 'lane') {
        cloneLaneWithContents(model.id);
        return;
      }
      if (isStageNode(model)) {
        cloneStageWithContents(model.id);
        return;
      }
      lf.cloneNode(model.id);
      nextTick(() => {
        updateSelectionState(lf);
        updatePoolResizeHandles();
      });
    };
    const CONTEXT_MENU_ICONS: Record<string, string> = {
      copy: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="5.5" width="7" height="7" rx="1.4"/><path d="M10.5 5.5V4.2A1.2 1.2 0 0 0 9.3 3H4.2A1.2 1.2 0 0 0 3 4.2v5.1a1.2 1.2 0 0 0 1.2 1.2h1.3"/></svg>',
      switch:
        '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5h8M8.5 3 10.5 5 8.5 7M13.5 11h-8M7.5 9 5.5 11l2 2"/></svg>',
      edit: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 2.8 13.2 5.4 6.2 12.4l-3.1.7.7-3.1 6.8-7.2Z"/><path d="m9.4 4 2.6 2.6"/></svg>',
      delete:
        '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5h10M6 4.5V3.2h4v1.3M4.5 4.5l.6 8.3h5.8l.6-8.3M6.5 7v3.6M9.5 7v3.6"/></svg>',
      plus: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>',
      equal:
        '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M3 5h10M3 8h10M3 11h10"/></svg>',
      arrowLeft:
        '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 8h-9M6.5 5 3.5 8l3 3"/></svg>',
      arrowRight:
        '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h9M9.5 5l3 3-3 3"/></svg>',
    };
    const menuIcon = (name: keyof typeof CONTEXT_MENU_ICONS) => CONTEXT_MENU_ICONS[name];
    const menuDivider = {
      text: '',
      className: 'lf-menu-divider',
      callback: () => {},
    };
    const openConvertMenuForNode = (node: any) => {
      if (!node?.id) return;
      selectNodeById(node.id);
      nextTick(() => {
        updateSelectionState(lf);
        updateQuickAddPosition();
        if (canConvertSelectedNode.value) {
          convertMenuOpen.value = true;
        }
      });
    };
    setMenuConfig.call(lf, {
      nodeMenu: [
        {
          text: '复制',
          icon: menuIcon('copy'),
          callback: (node: any) => copyNodeFromMenu(node),
        },
        {
          text: '切换',
          icon: menuIcon('switch'),
          callback: (node: any) => openConvertMenuForNode(node),
        },
        {
          text: '编辑',
          icon: menuIcon('edit'),
          callback: (node: any) => editNodeTextFromMenu(node),
        },
        menuDivider,
        {
          text: '删除',
          icon: menuIcon('delete'),
          className: 'is-danger',
          callback: (node: any) => deleteNodeFromMenu(node),
        },
      ],
      selectionMenu: [
        {
          text: '删除',
          icon: menuIcon('delete'),
          className: 'is-danger',
          callback: () => deleteSelectionFromMenu(),
        },
      ],
      edgeMenu: [
        {
          text: '编辑',
          icon: menuIcon('edit'),
          callback: (edge: any) => {
            if (edge?.id) (lf as any).editText?.(edge.id);
          },
        },
        {
          text: '插入节点',
          icon: menuIcon('plus'),
          callback: (edge: any) => {
            if (edge?.id) insertNodeOnEdgeById(edge.id);
          },
        },
        isArchitectureMode.value
          ? {
              text: '切换关系',
              icon: menuIcon('switch'),
              callback: (edge: any) => {
                if (!edge?.id) return;
                lf.selectElementById(edge.id);
                syncEdgeSelection(edge);
                const currentIndex = architectureEdgeTypeOptions.findIndex(
                  (option) => option.value === propFlowType.value,
                );
                const next =
                  architectureEdgeTypeOptions[
                    (currentIndex + 1) % architectureEdgeTypeOptions.length
                  ];
                propFlowType.value = next.value;
                applyFlowType();
              },
            }
          : {
              text: '切换条件流',
              icon: menuIcon('switch'),
              callback: (edge: any) => {
                if (!edge?.id) return;
                lf.selectElementById(edge.id);
                syncEdgeSelection(edge);
                propFlowType.value = 'condition';
                applyFlowType();
              },
            },
        menuDivider,
        {
          text: '删除',
          icon: menuIcon('delete'),
          className: 'is-danger',
          callback: (edge: any) => {
            if (!edge?.id) return;
            lf.deleteEdge(edge.id);
            nextTick(() => updateSelectionState(lf));
          },
        },
      ],
    });
    const setMenuByType = (lf as any).setMenuByType;
    if (typeof setMenuByType === 'function') {
      setMenuByType.call(lf, {
        type: 'pool',
        menu: [
          {
            text: '添加泳道',
            icon: menuIcon('plus'),
            callback: (node: any) => addLaneToPoolById(node?.id),
          },
          {
            text: '等分泳道',
            icon: menuIcon('equal'),
            callback: (node: any) => equalizePoolById(node?.id),
          },
          {
            text: '编辑',
            icon: menuIcon('edit'),
            callback: (node: any) => editNodeTextFromMenu(node),
          },
          {
            text: '复制',
            icon: menuIcon('copy'),
            callback: (node: any) => copyNodeFromMenu(node),
          },
          menuDivider,
          {
            text: '删除',
            icon: menuIcon('delete'),
            className: 'is-danger',
            callback: (node: any) => deleteNodeFromMenu(node),
          },
        ],
      });
      setMenuByType.call(lf, {
        type: 'lane',
        menu: [
          {
            text: '之前插入',
            icon: menuIcon('arrowLeft'),
            callback: (node: any) => insertLaneRelative(node?.id, 'before'),
          },
          {
            text: '之后插入',
            icon: menuIcon('arrowRight'),
            callback: (node: any) => insertLaneRelative(node?.id, 'after'),
          },
          {
            text: '前移',
            icon: menuIcon('arrowLeft'),
            callback: (node: any) => moveLaneRelative(node?.id, 'prev'),
          },
          {
            text: '后移',
            icon: menuIcon('arrowRight'),
            callback: (node: any) => moveLaneRelative(node?.id, 'next'),
          },
          {
            text: '等分泳道',
            icon: menuIcon('equal'),
            callback: (node: any) => {
              const laneModel: any = node?.id ? lf.getNodeModelById(node.id) : null;
              const pool = getPoolForLaneAction(lf, laneModel);
              if (pool?.id) equalizePoolById(pool.id);
            },
          },
          {
            text: '编辑',
            icon: menuIcon('edit'),
            callback: (node: any) => editNodeTextFromMenu(node),
          },
          {
            text: '复制',
            icon: menuIcon('copy'),
            callback: (node: any) => copyNodeFromMenu(node),
          },
          menuDivider,
          {
            text: '删除',
            icon: menuIcon('delete'),
            className: 'is-danger',
            callback: (node: any) => deleteNodeFromMenu(node),
          },
        ],
      });
    }
  }

  function setupPoolMoveRules(lf: LogicFlow) {
    const graphModel: any = (lf as any).graphModel;
    if (!graphModel?.addNodeMoveRules) return;
    graphModel.addNodeMoveRules((model: any, deltaX: number, deltaY: number) => {
      if (!model) return true;
      const type = String(model.type || '');
      if (type === 'lane') {
        // 泳道只能跟随泳池整体移动，禁止单独拖动/多选顺带拖动
        const pool = getPoolOfLane(lf, model);
        return !!(pool && (pool.__movingWithChildren || pool.isDragging));
      }
      if (type === 'pool' || type === 'biz:stage' || model.isGroup) return true;
      const lane = getNodeLaneModel(lf, model);
      if (!lane) return true;
      const pool = getPoolOfLane(lf, lane);
      if (!pool) return true;
      if (pool.__movingWithChildren || pool.isDragging) return true;
      const bounds = getPoolContentBounds(pool);
      const halfWidth = Math.max(0, toFiniteNumber(model.width, 0) / 2);
      const halfHeight = Math.max(0, toFiniteNumber(model.height, 0) / 2);
      const minX = bounds.left + halfWidth;
      const maxX = bounds.right - halfWidth;
      const minY = bounds.top + halfHeight;
      const maxY = bounds.bottom - halfHeight;
      const currentX = toFiniteNumber(model.x, 0);
      const currentY = toFiniteNumber(model.y, 0);
      const nextX = currentX + toFiniteNumber(deltaX, 0);
      const nextY = currentY + toFiniteNumber(deltaY, 0);
      const axisAllowed = (
        current: number,
        next: number,
        min: number,
        max: number,
        contentMin: number,
        contentMax: number,
      ) => {
        if (min > max) {
          // 节点比泳池内容区还大时退化为限制中心点
          return next >= contentMin && next <= contentMax;
        }
        if (current >= min - 0.01 && current <= max + 0.01) {
          return next >= min - 0.01 && next <= max + 0.01;
        }
        if (current < min) {
          return next >= current - 0.01 && next <= max + 0.01;
        }
        return next <= current + 0.01 && next >= min - 0.01;
      };
      return {
        x: axisAllowed(currentX, nextX, minX, maxX, bounds.left, bounds.right),
        y: axisAllowed(currentY, nextY, minY, maxY, bounds.top, bounds.bottom),
      };
    });
    if (graphModel.addNodeResizeRules) {
      graphModel.addNodeResizeRules((model: any) => {
        const type = String(model?.type || '');
        if (type === 'pool' || type === 'lane') return false;
        return true;
      });
    }
  }

  function isTaskLikeType(type?: string) {
    return [
      'bpmn:userTask',
      'bpmn:serviceTask',
      'bpmn:subProcess',
      'bpmn:callActivity',
      'biz:activity',
    ].includes(String(type || ''));
  }

  function isStageNode(node: any) {
    return node?.type === 'biz:stage';
  }

  function clearNodeProperty(lf: any, nodeId: string, key: string) {
    if (!lf || !nodeId || !key) return;
    try {
      if (typeof lf.deleteProperty === 'function') {
        lf.deleteProperty(nodeId, key);
        return;
      }
      const model: any = lf.getNodeModelById?.(nodeId);
      if (typeof model?.deleteProperty === 'function') {
        model.deleteProperty(key);
      }
    } catch (e) {
      // ignore clear property errors
    }
  }

  function getContainingStage(lf: any, node: any) {
    const model: any = lf.getNodeModelById(node.id) || node;
    const x = Number(model.x);
    const y = Number(model.y);
    const stages = (lf.graphModel?.nodes || [])
      .filter((item: any) => isStageNode(item) && item.id !== node.id)
      .sort((a: any, b: any) => {
        const areaA = Number(a.width || 0) * Number(a.height || 0);
        const areaB = Number(b.width || 0) * Number(b.height || 0);
        return areaA - areaB;
      });
    return stages.find((stage: any) => {
      const left = stage.x - stage.width / 2;
      const right = stage.x + stage.width / 2;
      const top = stage.y - stage.height / 2;
      const bottom = stage.y + stage.height / 2;
      return x >= left && x <= right && y >= top && y <= bottom;
    });
  }

  function updateStageMembership(lf: any, nodeId: string) {
    if (!lf || !nodeId) return;
    const node: any = lf.getNodeModelById(nodeId);
    if (!node) return;
    if (
      isStageNode(node) ||
      node.type === 'pool' ||
      node.type === 'lane' ||
      node.type === 'bpmn:boundaryEvent' ||
      String(node.type).startsWith('biz:boundary')
    ) {
      return;
    }
    const stage = getContainingStage(lf, node);
    const currentParent = node.properties?.parentStageId || '';
    const nextParent = stage?.id || '';
    if (currentParent !== nextParent) {
      if (nextParent) {
        lf.setProperties(nodeId, { parentStageId: nextParent });
      } else {
        clearNodeProperty(lf, nodeId, 'parentStageId');
      }
    }
  }

  const POOL_TITLE_SIZE = 60;
  const MIN_LANE_WIDTH = 120;
  const MIN_LANE_HEIGHT = 80;

  function toFiniteNumber(value: any, fallback = 0) {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
  }

  function distributeSizes(total: number, count: number, minSize: number) {
    const safeCount = Math.max(1, count);
    const safeTotal = Math.max(Math.round(toFiniteNumber(total, 0)), safeCount * minSize);
    const base = Math.floor(safeTotal / safeCount);
    const remainder = safeTotal - base * safeCount;
    return Array.from({ length: safeCount }, (_, index) => base + (index < remainder ? 1 : 0));
  }

  function distributeProportionalSizes(
    startValues: number[],
    targetTotal: number,
    minSize: number,
  ) {
    const count = startValues.length;
    if (!count) return [];
    const safeMin = Math.max(1, minSize);
    const normalized = startValues.map((value) =>
      Math.max(toFiniteNumber(value, safeMin), safeMin),
    );
    const startSum = normalized.reduce((sum, value) => sum + value, 0);
    const total = Math.max(Math.round(toFiniteNumber(targetTotal, startSum)), count * safeMin);
    if (Math.abs(total - startSum) < 0.5) {
      return normalized.map((value) => Math.round(value));
    }
    const weightSum = normalized.reduce((sum, value) => sum + value, 0) || 1;
    const remaining = total - count * safeMin;
    const raw = normalized.map((value) => (remaining * value) / weightSum);
    const sizes = raw.map((value) => Math.floor(value) + safeMin);
    let diff = total - sizes.reduce((sum, value) => sum + value, 0);
    const remainderOrder = raw
      .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
      .sort((a, b) => b.fraction - a.fraction);
    let cursor = 0;
    while (diff > 0 && count) {
      sizes[remainderOrder[cursor % count].index] += 1;
      cursor += 1;
      diff -= 1;
    }
    return sizes;
  }

  function getOrderedLanes(lanes: any[], horizontal: boolean) {
    return lanes.slice().sort((a: any, b: any) => {
      const primaryA = horizontal ? toFiniteNumber(a?.y) : toFiniteNumber(a?.x);
      const primaryB = horizontal ? toFiniteNumber(b?.y) : toFiniteNumber(b?.x);
      if (Math.abs(primaryA - primaryB) >= 0.5) return primaryA - primaryB;
      const secondaryA = horizontal ? toFiniteNumber(a?.x) : toFiniteNumber(a?.y);
      const secondaryB = horizontal ? toFiniteNumber(b?.x) : toFiniteNumber(b?.y);
      return secondaryA - secondaryB;
    });
  }

  function getPoolContentBounds(pool: any) {
    const width = Math.max(0, toFiniteNumber(pool?.width, 0));
    const height = Math.max(0, toFiniteNumber(pool?.height, 0));
    const left = toFiniteNumber(pool?.x, 0) - width / 2;
    const top = toFiniteNumber(pool?.y, 0) - height / 2;
    const right = left + width;
    const bottom = top + height;
    if (normalizePoolDirection(pool) === 'horizontal') {
      return {
        left: left + POOL_TITLE_SIZE,
        right,
        top,
        bottom,
        width: Math.max(0, width - POOL_TITLE_SIZE),
        height,
      };
    }
    return {
      left,
      right,
      top: top + POOL_TITLE_SIZE,
      bottom,
      width,
      height: Math.max(0, height - POOL_TITLE_SIZE),
    };
  }

  function getLaneBounds(lane: any) {
    const width = Math.max(0, toFiniteNumber(lane?.width, 0));
    const height = Math.max(0, toFiniteNumber(lane?.height, 0));
    const x = toFiniteNumber(lane?.x, 0);
    const y = toFiniteNumber(lane?.y, 0);
    return {
      left: x - width / 2,
      right: x + width / 2,
      top: y - height / 2,
      bottom: y + height / 2,
      width,
      height,
    };
  }

  function isPointInsideBounds(
    x: number,
    y: number,
    bounds: { left: number; right: number; top: number; bottom: number },
    epsilon = 0.5,
  ) {
    return (
      x >= bounds.left - epsilon &&
      x <= bounds.right + epsilon &&
      y >= bounds.top - epsilon &&
      y <= bounds.bottom + epsilon
    );
  }

  function findLaneAtPoint(pool: any, x: number, y: number) {
    const lanes: any[] = pool?.getLanes?.() || [];
    if (!lanes.length) return null;
    const inside = lanes.find((lane: any) => isPointInsideBounds(x, y, getLaneBounds(lane)));
    if (inside) return inside;
    let nearest: any = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    lanes.forEach((lane: any) => {
      const bounds = getLaneBounds(lane);
      const dx = x < bounds.left ? bounds.left - x : x > bounds.right ? x - bounds.right : 0;
      const dy = y < bounds.top ? bounds.top - y : y > bounds.bottom ? y - bounds.bottom : 0;
      const distance = dx * dx + dy * dy;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = lane;
      }
    });
    return nearest;
  }

  function findPoolAtPoint(lf: any, x: number, y: number) {
    const pools: any[] = (lf?.graphModel?.nodes || []).filter((node: any) => node?.type === 'pool');
    let best: any = null;
    let bestArea = Number.POSITIVE_INFINITY;
    pools.forEach((pool: any) => {
      const bounds = getPoolContentBounds(pool);
      if (!isPointInsideBounds(x, y, bounds, 0.5)) return;
      const area = Math.max(1, bounds.width * bounds.height);
      if (area < bestArea) {
        bestArea = area;
        best = pool;
      }
    });
    return best;
  }

  function getNodeLaneModel(lf: any, node: any) {
    if (!lf || !node?.id) return null;
    const dynamicGroup: any = (lf.graphModel as any)?.dynamicGroup;
    const laneId = dynamicGroup?.nodeLaneMap?.get?.(node.id);
    if (laneId) {
      const lane: any = lf.getNodeModelById(laneId);
      if (
        lane?.type === 'lane' &&
        (lane.children?.has?.(node.id) || node.properties?.parent === lane.id)
      ) {
        return lane;
      }
    }
    const parentId = node.properties?.parent;
    if (parentId) {
      const parent: any = lf.getNodeModelById(parentId);
      if (parent?.type === 'lane') return parent;
    }
    const lanes: any[] = (lf.graphModel?.nodes || []).filter((item: any) => item?.type === 'lane');
    return lanes.find((lane: any) => lane.children?.has?.(node.id)) || null;
  }

  function getPoolOfLane(lf: any, lane: any) {
    if (!lane) return null;
    return lane.getPoolModel?.() || findPoolByLaneId(lf, lane.id) || null;
  }

  function isBoundaryEventNode(node: any) {
    const type = String(node?.type || '');
    return type === 'bpmn:boundaryEvent' || type.startsWith('biz:boundary');
  }

  function reassignNodeToLane(lf: any, node: any, lane: any) {
    if (!lf || !node || !lane || lane.type !== 'lane') return;
    if (node.type === 'pool' || node.type === 'lane' || node.isGroup) return;
    const dynamicGroup: any = (lf.graphModel as any)?.dynamicGroup;
    const oldLane = getNodeLaneModel(lf, node);
    if (oldLane && oldLane.id !== lane.id && oldLane.children?.has?.(node.id)) {
      oldLane.removeChild?.(node.id);
    }
    if (!lane.children?.has?.(node.id)) {
      lane.addChild?.(node.id);
    }
    dynamicGroup?.nodeLaneMap?.set?.(node.id, lane.id);
    if (node.properties?.parent !== lane.id) {
      try {
        node.setProperties?.({ ...(node.properties || {}), parent: lane.id });
      } catch (e) {
        node.properties = { ...(node.properties || {}), parent: lane.id };
      }
    }
  }

  function clampNodeModelToBounds(lf: any, node: any, bounds: any) {
    const halfWidth = Math.max(0, toFiniteNumber(node?.width, 0) / 2);
    const halfHeight = Math.max(0, toFiniteNumber(node?.height, 0) / 2);
    const minX = bounds.left + halfWidth;
    const maxX = bounds.right - halfWidth;
    const minY = bounds.top + halfHeight;
    const maxY = bounds.bottom - halfHeight;
    const currentX = toFiniteNumber(node?.x, 0);
    const currentY = toFiniteNumber(node?.y, 0);
    let targetX = currentX;
    let targetY = currentY;
    if (minX <= maxX) {
      targetX = Math.min(maxX, Math.max(minX, currentX));
    } else {
      targetX = (bounds.left + bounds.right) / 2;
    }
    if (minY <= maxY) {
      targetY = Math.min(maxY, Math.max(minY, currentY));
    } else {
      targetY = (bounds.top + bounds.bottom) / 2;
    }
    const dx = targetX - currentX;
    const dy = targetY - currentY;
    if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
      lf.graphModel?.moveNodes?.([node.id], dx, dy, true);
      return { dx: Math.abs(dx) > 0.01 ? dx : 0, dy: Math.abs(dy) > 0.01 ? dy : 0 };
    }
    return { dx: 0, dy: 0 };
  }

  /**
   * 统一重排泳池与泳道：
   * - 横向泳池：泳道自上而下排列，统一宽度，高度各自保留（并保证最小高度）
   * - 纵向泳池：泳道自左向右排列，统一高度，宽度各自保留（并保证最小宽度）
   * - 泳池外框始终由泳道尺寸推导，泳道坐标全部落在泳池内容区内
   */
  function refreshPoolLayout(lf: any, pool: any, preferredOrder?: any[]) {
    if (!lf || !pool) return;
    const lanes: any[] = pool.getLanes?.() || [];
    const direction = normalizePoolDirection(pool);
    const horizontal = direction === 'horizontal';
    pool.properties = {
      ...(pool.properties || {}),
      direction,
      collapsible: false,
    };
    if (!lanes.length) {
      pool.collapsible = false;
      pool.updateTextPosition?.();
      return;
    }
    let ordered: any[] =
      preferredOrder && preferredOrder.length
        ? preferredOrder.filter((lane: any) => lanes.includes(lane))
        : getOrderedLanes(lanes, horizontal);
    if (ordered.length < lanes.length) {
      lanes.forEach((lane: any) => {
        if (!ordered.includes(lane)) ordered.push(lane);
      });
    }
    const centerX = toFiniteNumber(pool.x, 0);
    const centerY = toFiniteNumber(pool.y, 0);
    pool.x = centerX;
    pool.y = centerY;
    if (horizontal) {
      const laneWidth = Math.max(
        MIN_LANE_WIDTH,
        ...ordered.map((lane: any) => toFiniteNumber(lane.width, 0)),
      );
      const heights = ordered.map((lane: any) =>
        Math.max(MIN_LANE_HEIGHT, toFiniteNumber(lane.height, MIN_LANE_HEIGHT)),
      );
      const totalHeight = heights.reduce((sum, item) => sum + item, 0);
      pool.width = laneWidth + POOL_TITLE_SIZE;
      pool.height = totalHeight;
      const left = centerX - pool.width / 2;
      const top = centerY - pool.height / 2;
      let cursorY = top;
      ordered.forEach((lane: any, index: number) => {
        const height = heights[index];
        const laneX = left + POOL_TITLE_SIZE + laneWidth / 2;
        const laneY = cursorY + height / 2;
        setLaneSize(lane, laneWidth, height);
        lane.collapsible = false;
        lane.properties = {
          ...(lane.properties || {}),
          collapsible: false,
          isHorizontal: true,
          direction,
          parent: pool.id,
          width: laneWidth,
          height,
        };
        if (typeof lane.moveTo === 'function') {
          lane.moveTo(laneX, laneY, true);
        } else {
          lane.x = laneX;
          lane.y = laneY;
        }
        cursorY += height;
      });
    } else {
      const laneHeight = Math.max(
        MIN_LANE_HEIGHT,
        ...ordered.map((lane: any) => toFiniteNumber(lane.height, 0)),
      );
      const widths = ordered.map((lane: any) =>
        Math.max(MIN_LANE_WIDTH, toFiniteNumber(lane.width, MIN_LANE_WIDTH)),
      );
      const totalWidth = widths.reduce((sum, item) => sum + item, 0);
      pool.width = totalWidth;
      pool.height = laneHeight + POOL_TITLE_SIZE;
      const left = centerX - pool.width / 2;
      const top = centerY - pool.height / 2;
      let cursorX = left;
      ordered.forEach((lane: any, index: number) => {
        const width = widths[index];
        const laneX = cursorX + width / 2;
        const laneY = top + POOL_TITLE_SIZE + laneHeight / 2;
        setLaneSize(lane, width, laneHeight);
        lane.collapsible = false;
        lane.properties = {
          ...(lane.properties || {}),
          collapsible: false,
          isHorizontal: false,
          direction,
          parent: pool.id,
          width,
          height: laneHeight,
        };
        if (typeof lane.moveTo === 'function') {
          lane.moveTo(laneX, laneY, true);
        } else {
          lane.x = laneX;
          lane.y = laneY;
        }
        cursorX += width;
      });
    }
    pool.properties = {
      ...(pool.properties || {}),
      direction,
      width: pool.width,
      height: pool.height,
      collapsible: false,
    };
    pool.collapsible = false;
    pool.updateTextPosition?.();
    ordered.forEach((lane: any) => {
      lane.updateTextPosition?.();
      lane.setTextPosition?.();
    });
  }

  /**
   * 修复泳池内节点归属与位置：
   * - 只处理已经属于当前泳池泳道的节点，避免拖动/缩放泳池时把外部节点误吞进泳池；
   * - 加载历史数据时可显式开启 adoptOrphans，回收落在泳池内容区内且未归属任何阶段的历史节点；
   * - 节点超出泳池内容区时回弹到泳池内容区内，并归属到其中心所在泳道。
   */
  function repairPoolNodes(lf: any, pool: any, options: { adoptOrphans?: boolean } = {}) {
    if (!lf || !pool) return;
    const adoptOrphans = options.adoptOrphans === true;
    const lanes: any[] = pool.getLanes?.() || [];
    if (!lanes.length) return;
    const laneIdSet = new Set(lanes.map((lane: any) => lane.id));
    const content = getPoolContentBounds(pool);
    const allNodes: any[] = lf.graphModel?.nodes || [];
    const shifts = new Map<string, { dx: number; dy: number }>();
    const boundaryNodes: any[] = [];
    const belongsToStage = (node: any) => !!node?.properties?.parentStageId;
    const shouldHandleNode = (node: any, oldLaneInPool: boolean, inContent: boolean) => {
      if (oldLaneInPool) return true;
      // 阶段内节点不属于泳池，即使泳池拖到阶段上方也不能吞并
      if (belongsToStage(node)) return false;
      if (!inContent) return false;
      return adoptOrphans;
    };
    allNodes.forEach((node: any) => {
      if (!node || node.id === pool.id) return;
      const type = String(node.type || '');
      if (type === 'pool' || type === 'lane' || node.isGroup) return;
      if (isStageNode(node)) return;
      if (isBoundaryEventNode(node)) {
        boundaryNodes.push(node);
        return;
      }
      const oldLane = getNodeLaneModel(lf, node);
      const oldLaneInPool = !!oldLane && laneIdSet.has(oldLane.id);
      // 已归属其他泳池/泳道的节点不能被当前泳池吞并
      if (oldLane && !oldLaneInPool) return;
      const cx = toFiniteNumber(node.x, 0);
      const cy = toFiniteNumber(node.y, 0);
      const inContent = isPointInsideBounds(cx, cy, content, 0.5);
      if (!shouldHandleNode(node, oldLaneInPool, inContent)) return;
      let targetLane: any = null;
      if (inContent) {
        targetLane = findLaneAtPoint(pool, cx, cy) || (oldLaneInPool ? oldLane : lanes[0]);
      } else {
        targetLane = oldLaneInPool ? oldLane : lanes[0];
      }
      if (!targetLane) return;
      const shift = clampNodeModelToBounds(lf, node, content);
      if (shift.dx || shift.dy) shifts.set(node.id, shift);
      const finalLane =
        findLaneAtPoint(pool, toFiniteNumber(node.x, 0), toFiniteNumber(node.y, 0)) || targetLane;
      reassignNodeToLane(lf, node, finalLane);
    });
    boundaryNodes.forEach((node: any) => {
      const attachedId = node.properties?.attachedToRef;
      const task = attachedId ? lf.getNodeModelById(attachedId) : null;
      const taskLane = task ? getNodeLaneModel(lf, task) : null;
      if (taskLane && laneIdSet.has(taskLane.id)) {
        reassignNodeToLane(lf, node, taskLane);
        const shift = shifts.get(task.id);
        if (shift && (shift.dx || shift.dy)) {
          lf.graphModel?.moveNodes?.([node.id], shift.dx, shift.dy, true);
        }
        return;
      }
      const oldLane = getNodeLaneModel(lf, node);
      const oldLaneInPool = !!oldLane && laneIdSet.has(oldLane.id);
      if (oldLane && !oldLaneInPool) return;
      const cx = toFiniteNumber(node.x, 0);
      const cy = toFiniteNumber(node.y, 0);
      const inContent = isPointInsideBounds(cx, cy, content, 0.5);
      if (!shouldHandleNode(node, oldLaneInPool, inContent)) return;
      const targetLane = inContent
        ? findLaneAtPoint(pool, cx, cy) || (oldLaneInPool ? oldLane : lanes[0])
        : oldLaneInPool
          ? oldLane
          : lanes[0];
      if (!targetLane) return;
      clampNodeModelToBounds(lf, node, content);
      const finalLane =
        findLaneAtPoint(pool, toFiniteNumber(node.x, 0), toFiniteNumber(node.y, 0)) || targetLane;
      reassignNodeToLane(lf, node, finalLane);
    });
  }

  function updatePoolResizeHandles() {
    const lf: any = lfInstance.value;
    if (!lf || !canvasRef.value || !props.editable) {
      poolResizeHandles.value = [];
      return;
    }
    const node = selectedNode.value;
    if (!node?.id || node.type !== 'pool') {
      poolResizeHandles.value = [];
      return;
    }
    const pool: any = lf.getNodeModelById(node.id);
    if (!pool || pool.type !== 'pool' || pool.isDragging) {
      poolResizeHandles.value = [];
      return;
    }
    const transformModel: any = (lf as any).graphModel?.transformModel;
    if (!transformModel?.CanvasPointToHtmlPoint) {
      poolResizeHandles.value = [];
      return;
    }
    const left = toFiniteNumber(pool.x) - toFiniteNumber(pool.width) / 2;
    const right = toFiniteNumber(pool.x) + toFiniteNumber(pool.width) / 2;
    const top = toFiniteNumber(pool.y) - toFiniteNumber(pool.height) / 2;
    const bottom = toFiniteNumber(pool.y) + toFiniteNumber(pool.height) / 2;
    const centerX = toFiniteNumber(pool.x);
    const centerY = toFiniteNumber(pool.y);
    const points = [
      { handle: 'nw', x: left, y: top },
      { handle: 'n', x: centerX, y: top },
      { handle: 'ne', x: right, y: top },
      { handle: 'e', x: right, y: centerY },
      { handle: 'se', x: right, y: bottom },
      { handle: 's', x: centerX, y: bottom },
      { handle: 'sw', x: left, y: bottom },
      { handle: 'w', x: left, y: centerY },
    ];
    const handles: PoolResizeHandle[] = [];
    points.forEach((point) => {
      const htmlPoint = transformModel.CanvasPointToHtmlPoint([point.x, point.y]);
      if (!htmlPoint) return;
      handles.push({
        key: point.handle,
        handle: point.handle,
        left: Number(htmlPoint[0].toFixed(1)),
        top: Number(htmlPoint[1].toFixed(1)),
        title: '拖动调整泳池大小',
      });
    });
    poolResizeHandles.value = handles;
  }

  function startPoolResize(event: PointerEvent, handle: string) {
    if (event.button !== 0 || !props.editable) return;
    const lf: any = lfInstance.value;
    if (!lf) return;
    const pool: any = lf.getNodeModelById(selectedNode.value?.id);
    if (!pool || pool.type !== 'pool') return;
    event.preventDefault();
    event.stopPropagation();
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    const ordered = getOrderedLanes(pool.getLanes?.() || [], horizontal);
    if (!ordered.length) return;
    const startLeft = toFiniteNumber(pool.x) - toFiniteNumber(pool.width) / 2;
    const startTop = toFiniteNumber(pool.y) - toFiniteNumber(pool.height) / 2;
    const startRight = toFiniteNumber(pool.x) + toFiniteNumber(pool.width) / 2;
    const startBottom = toFiniteNumber(pool.y) + toFiniteNumber(pool.height) / 2;
    const startLaneWidths = ordered.map((lane: any) =>
      Math.max(MIN_LANE_WIDTH, toFiniteNumber(lane.width, MIN_LANE_WIDTH)),
    );
    const startLaneHeights = ordered.map((lane: any) =>
      Math.max(MIN_LANE_HEIGHT, toFiniteNumber(lane.height, MIN_LANE_HEIGHT)),
    );
    const containedIds = new Set<string>();
    ordered.forEach((lane: any) => {
      collectLaneChildIds(lane).forEach((id: string) => {
        if (lf.getNodeModelById(id)) containedIds.add(id);
      });
    });
    Array.from(containedIds).forEach((id) => {
      const model: any = lf.getNodeModelById(id);
      if (model && isTaskLikeType(model.type)) {
        (lf.graphModel?.nodes || []).forEach((node: any) => {
          if (isBoundaryEventNode(node) && node.properties?.attachedToRef === id) {
            containedIds.add(node.id);
          }
        });
      }
    });
    const containedIdList = Array.from(containedIds);
    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const minWidth = horizontal
      ? MIN_LANE_WIDTH + POOL_TITLE_SIZE
      : ordered.length * MIN_LANE_WIDTH;
    const minHeight = horizontal
      ? ordered.length * MIN_LANE_HEIGHT
      : MIN_LANE_HEIGHT + POOL_TITLE_SIZE;
    const cursorMap: Record<string, string> = {
      nw: 'nwse-resize',
      n: 'ns-resize',
      ne: 'nesw-resize',
      e: 'ew-resize',
      se: 'nwse-resize',
      s: 'ns-resize',
      sw: 'nesw-resize',
      w: 'ew-resize',
    };
    const cursor = cursorMap[handle] || 'move';
    document.body.style.cursor = cursor;
    let appliedShiftX = 0;
    let appliedShiftY = 0;

    const updateTooltip = () => {
      const transformModel: any = (lf as any).graphModel?.transformModel;
      const wrapEl = canvasRef.value?.parentElement;
      if (!transformModel?.CanvasPointToHtmlPoint || !wrapEl) return;
      const topLeft = transformModel.CanvasPointToHtmlPoint([
        toFiniteNumber(pool.x) - toFiniteNumber(pool.width) / 2,
        toFiniteNumber(pool.y) - toFiniteNumber(pool.height) / 2,
      ]);
      if (!topLeft) return;
      const wrapWidth = wrapEl.clientWidth || 0;
      const wrapHeight = wrapEl.clientHeight || 0;
      poolResizeTooltip.value = {
        left: Math.round(Math.max(8, Math.min(topLeft[0], wrapWidth - 150))),
        top: Math.round(Math.max(8, Math.min(topLeft[1] - 34, wrapHeight - 32))),
        text: `泳池尺寸 ${Math.round(Number(pool.width) || 0)} × ${Math.round(Number(pool.height) || 0)}`,
      };
    };

    const handleMove = (moveEvent: PointerEvent) => {
      moveEvent.preventDefault();
      const transform = lf.getTransform?.() || ({} as any);
      const scaleX = Math.max(0.1, Number(transform.SCALE_X) || 1);
      const scaleY = Math.max(0.1, Number(transform.SCALE_Y) || 1);
      const dx = (moveEvent.clientX - startClientX) / scaleX;
      const dy = (moveEvent.clientY - startClientY) / scaleY;
      let left = startLeft;
      let right = startRight;
      let top = startTop;
      let bottom = startBottom;
      const hasWest = handle.includes('w');
      const hasEast = handle.includes('e');
      const hasNorth = handle.includes('n');
      const hasSouth = handle.includes('s');
      if (hasWest) left = startLeft + dx;
      if (hasEast) right = startRight + dx;
      if (hasNorth) top = startTop + dy;
      if (hasSouth) bottom = startBottom + dy;
      if (right - left < minWidth) {
        if (hasWest) left = right - minWidth;
        else right = left + minWidth;
      }
      if (bottom - top < minHeight) {
        if (hasNorth) top = bottom - minHeight;
        else bottom = top + minHeight;
      }
      left = Math.round(left);
      right = Math.round(right);
      top = Math.round(top);
      bottom = Math.round(bottom);
      const newWidth = Math.max(1, right - left);
      const newHeight = Math.max(1, bottom - top);
      if (horizontal) {
        const laneWidth = Math.max(MIN_LANE_WIDTH, newWidth - POOL_TITLE_SIZE);
        const heights = distributeProportionalSizes(startLaneHeights, newHeight, MIN_LANE_HEIGHT);
        ordered.forEach((lane: any, index: number) => {
          setLaneSize(lane, laneWidth, heights[index]);
        });
      } else {
        const widths = distributeProportionalSizes(startLaneWidths, newWidth, MIN_LANE_WIDTH);
        const laneHeight = Math.max(MIN_LANE_HEIGHT, newHeight - POOL_TITLE_SIZE);
        ordered.forEach((lane: any, index: number) => {
          setLaneSize(lane, widths[index], laneHeight);
        });
      }
      pool.x = (left + right) / 2;
      pool.y = (top + bottom) / 2;
      pool.width = newWidth;
      pool.height = newHeight;
      refreshPoolLayout(lf, pool, ordered);
      const desiredShiftX = left - startLeft;
      const desiredShiftY = top - startTop;
      const deltaX = desiredShiftX - appliedShiftX;
      const deltaY = desiredShiftY - appliedShiftY;
      if (containedIdList.length && (Math.abs(deltaX) > 0.01 || Math.abs(deltaY) > 0.01)) {
        lf.graphModel?.moveNodes?.(containedIdList, deltaX, deltaY, true);
        appliedShiftX = desiredShiftX;
        appliedShiftY = desiredShiftY;
      }
      selectedNode.value = pool.getData?.() || selectedNode.value;
      propWidth.value = Math.round(Number(pool.width) || 0);
      propHeight.value = Math.round(Number(pool.height) || 0);
      updatePoolResizeHandles();
      updateTooltip();
      updateQuickAddPosition();
      scheduleMinimapRefresh();
    };

    const finish = () => {
      document.removeEventListener('pointermove', handleMove, true);
      document.removeEventListener('pointerup', finish, true);
      document.removeEventListener('pointercancel', finish, true);
      document.body.style.cursor = '';
      poolResizeTooltip.value = null;
      poolResizeCleanup = undefined;
      refreshPoolLayout(lf, pool, ordered);
      repairPoolNodes(lf, pool);
      updateSelectionState(lf);
      updatePoolResizeHandles();
      nextTick(() => {
        updateQuickAddPosition();
        updateAttachmentBadges();
        scheduleMinimapRefresh();
      });
      scheduleEmit();
    };

    document.addEventListener('pointermove', handleMove, true);
    document.addEventListener('pointerup', finish, true);
    document.addEventListener('pointercancel', finish, true);
    poolResizeCleanup = () => {
      document.removeEventListener('pointermove', handleMove, true);
      document.removeEventListener('pointerup', finish, true);
      document.removeEventListener('pointercancel', finish, true);
      document.body.style.cursor = '';
      poolResizeTooltip.value = null;
    };
    updateTooltip();
  }

  function normalizePoolLayout(lf: any) {
    if (!lf) return;
    const pools: any[] = (lf.graphModel?.nodes || []).filter((node: any) => node.type === 'pool');
    const allNodes: any[] = lf.graphModel?.nodes || [];
    pools.forEach((pool: any) => {
      // 兼容历史误用 Ctrl+C/Ctrl+V 产生的孤立泳道：如仍指向当前泳池则重新挂回泳池
      const orphanLanes = allNodes.filter(
        (node: any) =>
          node?.type === 'lane' &&
          !findPoolByLaneId(lf, node.id) &&
          node.properties?.parent === pool.id,
      );
      orphanLanes.forEach((lane: any) => {
        if (!pool.children?.has?.(lane.id)) {
          pool.addChild?.(lane.id);
          lane.collapsible = false;
          if (lane.properties) lane.properties.parent = pool.id;
        }
      });
      const lanes: any[] = pool.getLanes?.() || [];
      pool.collapsible = false;
      if (pool.properties) pool.properties.collapsible = false;
      if (!lanes.length) {
        pool.updateTextPosition?.();
        return;
      }
      const horizontal = normalizePoolDirection(pool) === 'horizontal';
      const ordered = getOrderedLanes(lanes, horizontal);
      refreshPoolLayout(lf, pool, ordered);
      // 历史数据兼容：加载/清理时只回收未归属阶段且无泳道的泳池内旧节点
      repairPoolNodes(lf, pool, { adoptOrphans: true });
    });
  }

  function syncAllStageMembership(lf: any) {
    if (!lf) return;
    const stages = (lf.graphModel?.nodes || []).filter((node: any) => isStageNode(node));
    if (!stages.length) return;
    (lf.graphModel?.nodes || []).forEach((node: any) => {
      if (isStageNode(node) || node.type === 'pool' || node.type === 'lane') return;
      if (node.properties?.parentStageId) return;
      const stage = getContainingStage(lf, node);
      if (stage) {
        lf.setProperties(node.id, { parentStageId: stage.id });
      }
    });
  }

  function syncAllStageMembershipStrict(lf: any) {
    if (!lf) return;
    const stages = (lf.graphModel?.nodes || []).filter((node: any) => isStageNode(node));
    if (!stages.length) return;
    (lf.graphModel?.nodes || []).forEach((node: any) => {
      if (
        !node ||
        isStageNode(node) ||
        node.type === 'pool' ||
        node.type === 'lane' ||
        node.isGroup
      ) {
        return;
      }
      const stage = getContainingStage(lf, node);
      const nextParentId = stage?.id || '';
      const currentParentId = node.properties?.parentStageId || '';
      if (currentParentId !== nextParentId) {
        if (nextParentId) {
          lf.setProperties(node.id, { parentStageId: nextParentId });
        } else {
          clearNodeProperty(lf, node.id, 'parentStageId');
        }
      }
    });
  }

  function findTaskModelForBoundary(lf: any, preferred?: any) {
    if (preferred && isTaskLikeType(preferred.type)) return preferred;
    const selectedId = selectedNode.value?.id;
    if (selectedId) {
      const selectedModel: any = lf.getNodeModelById(selectedId);
      if (selectedModel && isTaskLikeType(selectedModel.type)) return selectedModel;
    }
    const tasks = (lf.graphModel?.nodes || []).filter((node: any) => isTaskLikeType(node.type));
    if (!tasks.length) return null;
    const center = getCanvasCenterPoint();
    let best = tasks[0];
    let bestDistance = Number.MAX_SAFE_INTEGER;
    tasks.forEach((task: any) => {
      const dx = Number(task.x) - Number(center.x);
      const dy = Number(task.y) - Number(center.y);
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = task;
      }
    });
    return best;
  }

  function attachBoundaryEventToTask(lf: any, boundary: any, task?: any) {
    if (!lf || !boundary || !task) return;
    const bModel: any = lf.getNodeModelById(boundary.id) || boundary;
    const tModel: any = lf.getNodeModelById(task.id) || task;
    if (!bModel || !tModel) return;
    const offsetX = 0;
    const offsetY = Number(tModel.height || 60) / 2;
    bModel.moveTo(Number(tModel.x) + offsetX, Number(tModel.y) + offsetY);
    lf.setProperties(bModel.id, {
      attachedToRef: tModel.id,
      boundaryOffsetX: offsetX,
      boundaryOffsetY: offsetY,
      parentStageId: tModel.properties?.parentStageId,
    });
  }

  function findNearestTaskForPoint(lf: any, x: number, y: number, maxDistance = 160) {
    const tasks = (lf.graphModel?.nodes || []).filter((node: any) => isTaskLikeType(node.type));
    let best: any = null;
    let bestDistance = Number.MAX_SAFE_INTEGER;
    tasks.forEach((task: any) => {
      const left = task.x - task.width / 2;
      const right = task.x + task.width / 2;
      const top = task.y - task.height / 2;
      const bottom = task.y + task.height / 2;
      const dx = x < left ? left - x : x > right ? x - right : 0;
      const dy = y < top ? top - y : y > bottom ? y - bottom : 0;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = task;
      }
    });
    return bestDistance <= maxDistance ? best : null;
  }

  function findPoolByLaneId(lf: any, laneId: string) {
    return (lf?.graphModel?.nodes || []).find(
      (node: any) => node.type === 'pool' && node.children?.has?.(laneId),
    );
  }

  function getPoolForLaneAction(lf: any, selectedModel?: any) {
    if (selectedModel?.type === 'pool') return selectedModel;
    if (selectedModel?.type === 'lane') {
      const parentPool = selectedModel.getPoolModel?.();
      if (parentPool) return parentPool;
      return findPoolByLaneId(lf, selectedModel.id);
    }
    return null;
  }

  function getSelectedPoolModel() {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || !node?.id) return null;
    return getPoolForLaneAction(lf, lf.getNodeModelById(node.id));
  }

  function normalizePoolDirection(pool: any): 'horizontal' | 'vertical' {
    return pool?.properties?.direction === 'vertical' ? 'vertical' : 'horizontal';
  }

  function getNextLaneName(pool: any) {
    const names = new Set(
      (pool?.getLanes?.() || [])
        .map((lane: any) => String(lane?.text?.value ?? lane?.text ?? '').trim())
        .filter(Boolean),
    );
    let index = 1;
    while (names.has(`泳道${index}`)) {
      index += 1;
    }
    return `泳道${index}`;
  }

  function setLaneText(lf: any, lane: any, text: string) {
    if (!lane) return;
    if (typeof lane.updateText === 'function') {
      lane.updateText(text);
    } else {
      lf?.updateText?.(lane.id, text);
    }
    lane.updateTextPosition?.();
  }

  function setLaneSize(lane: any, width: number, height: number) {
    if (!lane) return;
    lane.width = width;
    lane.height = height;
    lane.properties = {
      ...(lane.properties || {}),
      width,
      height,
    };
  }

  function equalizePoolLanes(lf: any, pool: any) {
    if (!lf || !pool) return;
    const lanes: any[] = pool.getLanes?.() || [];
    if (lanes.length < 2) return;
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    const ordered = getOrderedLanes(lanes, horizontal);
    if (horizontal) {
      const totalHeight =
        ordered.reduce((sum, lane: any) => sum + toFiniteNumber(lane.height, 0), 0) ||
        toFiniteNumber(pool.height, 0) ||
        MIN_LANE_HEIGHT * ordered.length;
      const heights = distributeSizes(totalHeight, ordered.length, MIN_LANE_HEIGHT);
      const laneWidth = Math.max(MIN_LANE_WIDTH, toFiniteNumber(pool.width, 0) - POOL_TITLE_SIZE);
      ordered.forEach((lane: any, index: number) => setLaneSize(lane, laneWidth, heights[index]));
    } else {
      const totalWidth =
        ordered.reduce((sum, lane: any) => sum + toFiniteNumber(lane.width, 0), 0) ||
        toFiniteNumber(pool.width, 0) ||
        MIN_LANE_WIDTH * ordered.length;
      const widths = distributeSizes(totalWidth, ordered.length, MIN_LANE_WIDTH);
      const laneHeight = Math.max(
        MIN_LANE_HEIGHT,
        toFiniteNumber(pool.height, 0) - POOL_TITLE_SIZE,
      );
      ordered.forEach((lane: any, index: number) => setLaneSize(lane, widths[index], laneHeight));
    }
    refreshPoolLayout(lf, pool, ordered);
    repairPoolNodes(lf, pool);
  }

  function addLaneToPool(
    lf: any,
    pool: any,
    referenceLane?: any,
    position?: 'above' | 'below' | 'left' | 'right',
  ) {
    if (!lf || !pool) return null;
    const direction = normalizePoolDirection(pool);
    const horizontal = direction === 'horizontal';
    const resolvedPosition = position || (horizontal ? 'below' : 'right');
    const nextLaneName = getNextLaneName(pool);
    const existingLanes: any[] = pool.getLanes?.() || [];
    let effectiveReferenceLane = referenceLane;
    if (!effectiveReferenceLane && existingLanes.length) {
      // 未指定参考泳道时追加到泳池末尾，避免 PoolModel 默认插到中间
      const ordered = getOrderedLanes(existingLanes, horizontal);
      effectiveReferenceLane = ordered[ordered.length - 1];
    }
    const referenceData: any = effectiveReferenceLane?.getData?.() || {};
    if (effectiveReferenceLane?.id) {
      // PoolModel.addLane 依赖 laneData.id 识别参考泳道，不能提前删除
      referenceData.id = effectiveReferenceLane.id;
    }
    referenceData.properties = {
      ...(referenceData.properties || {}),
      collapsible: false,
      isHorizontal: horizontal,
      direction,
    };
    let newLane: any = null;
    try {
      newLane =
        typeof pool.addLane === 'function' ? pool.addLane(resolvedPosition, referenceData) : null;
    } catch (e) {
      console.warn('添加泳道失败，使用兼容方式', e);
      newLane = null;
    }
    if (!newLane) {
      newLane = horizontal
        ? pool.addChildBelow?.(referenceData)
        : pool.addChildRight?.(referenceData);
    }
    if (newLane) {
      newLane.collapsible = false;
      newLane.draggable = false;
      newLane.resizable = false;
      newLane.rotatable = false;
      newLane.properties = {
        ...(newLane.properties || {}),
        collapsible: false,
        isHorizontal: horizontal,
        direction,
        parent: pool.id,
      };
      setLaneText(lf, newLane, nextLaneName);
      const ordered = getOrderedLanes(pool.getLanes?.() || [], horizontal);
      refreshPoolLayout(lf, pool, ordered);
      repairPoolNodes(lf, pool);
    }
    return newLane;
  }

  function initializeNewPoolWithLanes(lf: any, pool: any, attempt = 0) {
    if (!lf || !pool) return;
    const lanes: any[] = pool.getLanes?.() || [];
    if (!lanes.length) {
      if (attempt < 8) {
        setTimeout(() => initializeNewPoolWithLanes(lf, pool, attempt + 1), 50);
      }
      return;
    }
    if (lanes.length === 1) {
      // 泳池默认只创建 1 条泳道，更多泳道由用户通过“泳道”或属性面板按需添加
      const firstLane = lanes[0];
      firstLane.collapsible = false;
      setLaneText(lf, firstLane, '泳道1');
      refreshPoolLayout(lf, pool, [firstLane]);
      repairPoolNodes(lf, pool);
    }
    const ordered = getOrderedLanes(
      pool.getLanes?.() || [],
      normalizePoolDirection(pool) === 'horizontal',
    );
    refreshPoolLayout(lf, pool, ordered);
    repairPoolNodes(lf, pool);
    updateSelectionState(lf);
    nextTick(updateQuickAddPosition);
    scheduleEmit();
  }

  function getLaneOrderInfo(lf: any, laneId?: string) {
    if (!lf) return null;
    const targetId = laneId || selectedNode.value?.id;
    if (!targetId) return null;
    const laneModel: any = lf.getNodeModelById(targetId);
    if (!laneModel || laneModel.type !== 'lane') return null;
    const pool = getPoolForLaneAction(lf, laneModel);
    if (!pool) return null;
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    const ordered = getOrderedLanes(pool.getLanes?.() || [], horizontal);
    const index = ordered.findIndex((item: any) => item.id === laneModel.id);
    if (index < 0) return null;
    return { lf, laneModel, pool, horizontal, ordered, index };
  }

  function addLaneToPoolById(poolId?: string) {
    const lf = lfInstance.value;
    if (!lf || !poolId) return null;
    const pool: any = lf.getNodeModelById(poolId);
    if (!pool || pool.type !== 'pool') return null;
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    const ordered = getOrderedLanes(pool.getLanes?.() || [], horizontal);
    const referenceLane = ordered[ordered.length - 1];
    const newLane = addLaneToPool(lf, pool, referenceLane, horizontal ? 'below' : 'right');
    if (newLane?.id) {
      lf.clearSelectElements();
      lf.selectElementById(newLane.id);
      updateSelectionState(lf);
      nextTick(updateQuickAddPosition);
      scheduleEmit();
    }
    return newLane;
  }

  function insertLaneRelative(laneId: string | undefined, where: 'before' | 'after') {
    const lf = lfInstance.value;
    const targetId = laneId || selectedNode.value?.id;
    if (!lf || !targetId) return null;
    const laneModel: any = lf.getNodeModelById(targetId);
    if (!laneModel || laneModel.type !== 'lane') return null;
    const pool = getPoolForLaneAction(lf, laneModel);
    if (!pool) return null;
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    const position = horizontal
      ? where === 'before'
        ? 'above'
        : 'below'
      : where === 'before'
        ? 'left'
        : 'right';
    const newLane = addLaneToPool(lf, pool, laneModel, position);
    if (newLane?.id) {
      lf.clearSelectElements();
      lf.selectElementById(newLane.id);
      updateSelectionState(lf);
      nextTick(updateQuickAddPosition);
      scheduleEmit();
    }
    return newLane;
  }

  function handleAddLaneFromPanel() {
    const lf = lfInstance.value;
    const pool = getSelectedPoolModel();
    if (!lf || !pool) return;
    addLaneToPoolById(pool.id);
  }

  function handleInsertLane(where: 'before' | 'after') {
    insertLaneRelative(selectedNode.value?.id, where);
  }

  function moveLaneRelative(laneId: string | undefined, direction: 'prev' | 'next') {
    const lf = lfInstance.value;
    if (!lf) return;
    const info = getLaneOrderInfo(lf, laneId);
    if (!info) return;
    const { laneModel, pool, ordered, index } = info;
    const targetIndex = direction === 'prev' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= ordered.length) return;
    const reordered = ordered.slice();
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    const laneCenters = new Map<string, { x: number; y: number }>();
    ordered.forEach((lane: any) => {
      laneCenters.set(lane.id, {
        x: toFiniteNumber(lane.x),
        y: toFiniteNumber(lane.y),
      });
    });
    refreshPoolLayout(lf, pool, reordered);
    reordered.forEach((lane: any) => {
      const previousCenter = laneCenters.get(lane.id);
      if (!previousCenter) return;
      const dx = toFiniteNumber(lane.x) - previousCenter.x;
      const dy = toFiniteNumber(lane.y) - previousCenter.y;
      if (Math.abs(dx) <= 0.01 && Math.abs(dy) <= 0.01) return;
      const childIds = collectLaneChildIds(lane).filter((id: string) => !!lf.getNodeModelById(id));
      if (childIds.length) {
        lf.graphModel?.moveNodes?.(childIds, dx, dy, true);
      }
    });
    repairPoolNodes(lf, pool);
    lf.clearSelectElements();
    lf.selectElementById(laneModel.id);
    updateSelectionState(lf);
    updatePoolResizeHandles();
    nextTick(updateQuickAddPosition);
    scheduleMinimapRefresh();
    scheduleEmit();
  }

  function handleMoveSelectedLane(direction: 'prev' | 'next') {
    moveLaneRelative(selectedNode.value?.id, direction);
  }

  function collectLaneChildIds(lane: any) {
    const children = lane?.children;
    if (children instanceof Set)
      return Array.from(children).filter((id: any) => typeof id === 'string');
    if (Array.isArray(children)) return children.filter((id: any) => typeof id === 'string');
    return [];
  }

  function collectPoolRemoveIds(lf: any, pool: any) {
    const ids = new Set<string>();
    if (!pool) return ids;
    ids.add(pool.id);
    (pool.getLanes?.() || []).forEach((lane: any) => {
      ids.add(lane.id);
      collectLaneChildIds(lane).forEach((childId: string) => ids.add(childId));
    });
    return ids;
  }

  function runAuthorizedDelete(ids: Iterable<string>, action: () => void) {
    const list = Array.from(ids);
    list.forEach((id) => authorizedDeleteIds.add(id));
    try {
      action();
    } finally {
      setTimeout(() => {
        list.forEach((id) => authorizedDeleteIds.delete(id));
      }, 0);
    }
  }

  function confirmDeleteLane(laneId?: string) {
    const lf = lfInstance.value;
    const targetId = laneId || selectedNode.value?.id;
    if (!lf || !targetId) return;
    const laneModel: any = lf.getNodeModelById(targetId);
    if (!laneModel || laneModel.type !== 'lane') return;
    const pool = getPoolForLaneAction(lf, laneModel);
    const lanes: any[] = pool?.getLanes?.() || [];
    const childIds = collectLaneChildIds(laneModel);
    const laneLabel = String(laneModel?.text?.value ?? laneModel?.text ?? '当前泳道');
    if (!pool) {
      // 兼容历史 Ctrl+C/Ctrl+V 产生的孤立泳道，允许直接确认删除
      const executeOrphan = () => {
        runAuthorizedDelete([laneModel.id, ...childIds], () => {
          try {
            lf.deleteNode(laneModel.id);
          } catch (e) {
            console.warn('删除孤立泳道失败', e);
          }
        });
        lf.clearSelectElements();
        updateSelectionState(lf);
        updatePoolResizeHandles();
        nextTick(() => {
          updateQuickAddPosition();
          updateAttachmentBadges();
          scheduleMinimapRefresh();
        });
        scheduleEmit();
      };
      if (childIds.length > 0) {
        Modal.confirm({
          title: '确认删除泳道？',
          content: `泳道“${laneLabel}”下包含 ${childIds.length} 个节点，删除泳道将同时删除这些节点及其连线。`,
          okText: '删除',
          okButtonProps: { danger: true },
          cancelText: '取消',
          onOk: executeOrphan,
        });
      } else {
        executeOrphan();
      }
      return;
    }
    if (lanes.length <= 1) {
      createMessage.warning('泳池至少保留一条泳道');
      return;
    }
    const execute = () => {
      runAuthorizedDelete([laneModel.id, ...childIds], () => {
        try {
          pool.deleteChild?.(laneModel.id);
        } catch (e) {
          console.warn('删除泳道失败', e);
        }
      });
      refreshPoolLayout(lf, pool);
      repairPoolNodes(lf, pool);
      lf.clearSelectElements();
      lf.selectElementById(pool.id);
      updateSelectionState(lf);
      nextTick(updateQuickAddPosition);
      scheduleEmit();
    };
    if (childIds.length > 0) {
      const candidates = getOrderedLanes(lanes, normalizePoolDirection(pool) === 'horizontal');
      const currentIndex = candidates.findIndex((item: any) => item.id === laneModel.id);
      const preferredTarget =
        candidates[currentIndex + 1] || candidates[currentIndex - 1] || candidates[0];
      laneDeletePoolId.value = pool.id;
      laneDeleteLaneId.value = laneModel.id;
      laneDeleteLaneLabel.value = laneLabel;
      laneDeleteChildCount.value = childIds.length;
      laneDeleteAction.value = 'move';
      laneDeleteTargetLaneId.value = preferredTarget?.id || '';
      laneDeleteDialogOpen.value = true;
      return;
    }
    execute();
  }

  function moveLaneNodesToTargetLane(
    lf: any,
    pool: any,
    laneModel: any,
    targetLane: any,
    childIds: string[],
  ) {
    const horizontal = normalizePoolDirection(pool) === 'horizontal';
    const ordered = getOrderedLanes(pool.getLanes?.() || [], horizontal);
    const oldCenters = new Map<string, { x: number; y: number }>();
    ordered.forEach((lane: any) => {
      oldCenters.set(lane.id, {
        x: toFiniteNumber(lane.x),
        y: toFiniteNumber(lane.y),
      });
    });
    const oldLaneCenter = {
      x: toFiniteNumber(laneModel.x),
      y: toFiniteNumber(laneModel.y),
    };
    const nodeOrigins = new Map<string, { x: number; y: number }>();
    childIds.forEach((childId) => {
      const model: any = lf.getNodeModelById(childId);
      if (model) {
        nodeOrigins.set(childId, {
          x: toFiniteNumber(model.x),
          y: toFiniteNumber(model.y),
        });
      }
    });
    // 把被删泳道的大小合并到目标泳道，保持泳池整体大小稳定
    const deletedWidth = toFiniteNumber(laneModel.width, 0);
    const deletedHeight = toFiniteNumber(laneModel.height, 0);
    if (horizontal) {
      setLaneSize(
        targetLane,
        toFiniteNumber(targetLane.width, 0),
        toFiniteNumber(targetLane.height, 0) + deletedHeight,
      );
    } else {
      setLaneSize(
        targetLane,
        toFiniteNumber(targetLane.width, 0) + deletedWidth,
        toFiniteNumber(targetLane.height, 0),
      );
    }
    // 先把子节点从被删泳道迁移到目标泳道，避免删除泳道时被级联删除
    childIds.forEach((childId) => {
      const model: any = lf.getNodeModelById(childId);
      if (!model) return;
      reassignNodeToLane(lf, model, targetLane);
      model.properties = { ...(model.properties || {}), parent: targetLane.id };
    });
    runAuthorizedDelete([laneModel.id], () => {
      try {
        pool.deleteChild?.(laneModel.id);
      } catch (e) {
        console.warn('删除泳道失败', e);
      }
    });
    const remaining = getOrderedLanes(pool.getLanes?.() || [], horizontal);
    refreshPoolLayout(lf, pool, remaining);
    remaining.forEach((lane: any) => {
      const childIdsInLane = collectLaneChildIds(lane).filter((id: string) =>
        Boolean(lf.getNodeModelById(id)),
      );
      childIdsInLane.forEach((childId) => {
        const model: any = lf.getNodeModelById(childId);
        if (!model) return;
        const origin = nodeOrigins.get(childId);
        let originCenter = oldCenters.get(lane.id) || oldLaneCenter;
        if (origin && oldCenters.has(laneModel.id) && childIds.includes(childId)) {
          originCenter = oldLaneCenter;
        }
        const dx = origin ? toFiniteNumber(lane.x) - originCenter.x : 0;
        const dy = origin ? toFiniteNumber(lane.y) - originCenter.y : 0;
        if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
          lf.graphModel?.moveNodes?.([childId], dx, dy, true);
        }
      });
    });
    repairPoolNodes(lf, pool);
    pool.getLanes?.().forEach((lane: any) => {
      lane.properties = {
        ...(lane.properties || {}),
        children: collectLaneChildIds(lane),
      };
    });
  }

  function confirmLaneDeleteDialog() {
    const lf = lfInstance.value;
    if (!lf) return;
    const pool: any = lf.getNodeModelById(laneDeletePoolId.value);
    const laneModel: any = lf.getNodeModelById(laneDeleteLaneId.value);
    if (!pool || !laneModel) {
      laneDeleteDialogOpen.value = false;
      return;
    }
    const childIds = collectLaneChildIds(laneModel);
    if (laneDeleteAction.value === 'move') {
      const targetLane: any = lf.getNodeModelById(laneDeleteTargetLaneId.value);
      if (!targetLane || targetLane.type !== 'lane') {
        createMessage.warning('请选择迁移目标泳道');
        return Promise.reject();
      }
      if (getPoolOfLane(lf, targetLane)?.id !== pool.id) {
        createMessage.warning('目标泳道不属于当前泳池');
        return Promise.reject();
      }
      moveLaneNodesToTargetLane(lf, pool, laneModel, targetLane, childIds);
      lf.clearSelectElements();
      lf.selectElementById(targetLane.id);
      updateSelectionState(lf);
      updatePoolResizeHandles();
      nextTick(() => {
        updateQuickAddPosition();
        updateAttachmentBadges();
        scheduleMinimapRefresh();
      });
      scheduleEmit();
      laneDeleteDialogOpen.value = false;
      return;
    }
    runAuthorizedDelete([laneModel.id, ...childIds], () => {
      try {
        pool.deleteChild?.(laneModel.id);
      } catch (e) {
        console.warn('删除泳道失败', e);
      }
    });
    refreshPoolLayout(lf, pool);
    repairPoolNodes(lf, pool);
    lf.clearSelectElements();
    lf.selectElementById(pool.id);
    updateSelectionState(lf);
    updatePoolResizeHandles();
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
    scheduleEmit();
    laneDeleteDialogOpen.value = false;
    return;
  }

  function handleDeleteSelectedLane() {
    confirmDeleteLane(selectedNode.value?.id);
  }

  function confirmDeletePool(poolId?: string) {
    const lf = lfInstance.value;
    const targetId = poolId || selectedNode.value?.id;
    if (!lf || !targetId) return;
    const pool: any = lf.getNodeModelById(targetId);
    if (!pool || pool.type !== 'pool') return;
    const lanes: any[] = pool.getLanes?.() || [];
    const childIds = lanes.flatMap((lane: any) => collectLaneChildIds(lane));
    const poolLabel = String(pool?.text?.value ?? pool?.text ?? '当前泳池');
    const execute = () => {
      const ids = collectPoolRemoveIds(lf, pool);
      runAuthorizedDelete(ids, () => {
        lf.deleteNode(pool.id);
      });
      lf.clearSelectElements();
      updateSelectionState(lf);
      nextTick(updateQuickAddPosition);
      scheduleEmit();
    };
    Modal.confirm({
      title: '确认删除泳池？',
      content: `泳池“${poolLabel}”包含 ${lanes.length} 条泳道、${childIds.length} 个节点，删除泳池将同时删除这些泳道、节点及其连线。`,
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: execute,
    });
  }

  function handleDeleteSelectedPool() {
    confirmDeletePool(selectedNode.value?.id);
  }

  function equalizePoolById(poolId?: string) {
    const lf = lfInstance.value;
    if (!lf || !poolId) return;
    const pool: any = lf.getNodeModelById(poolId);
    if (!pool || pool.type !== 'pool') return;
    equalizePoolLanes(lf, pool);
    updateSelectionState(lf);
    updatePoolResizeHandles();
    nextTick(updateQuickAddPosition);
    scheduleEmit();
  }

  function handleEqualizeLanes() {
    const pool = getSelectedPoolModel();
    if (pool?.id) equalizePoolById(pool.id);
  }

  function setupLogicFlow() {
    patchPoolElements();
    LogicFlow.use(DndPanel);
    LogicFlow.use(Snapshot);
    LogicFlow.use(BpmnElement);
    LogicFlow.use(PoolElements);
    LogicFlow.use(Menu);
    LogicFlow.use(SelectionSelect);

    const lfEl = canvasRef.value;
    if (!lfEl) return;

    const themeMode = getEffectiveTheme(props.theme) === 'dark' ? 'dark' : 'default';
    const options: any = {
      container: lfEl,
      grid: true,
      keyboard: { enabled: true },
      background: {
        color: themeMode === 'dark' ? BPM_DESIGNER_DARK_TOKENS.background : '#f7fbff',
      },
      ...(props.props || {}),
    };
    const externalGuards: any = (props.props as any)?.guards || {};
    // 泳池/泳道禁止通过键盘 Delete 或通用删除按钮误删，只允许属性面板中的确认删除
    options.guards = {
      ...externalGuards,
      beforeDelete: (data: any) => {
        const type = String(data?.type || '');
        if (type === 'pool' || type === 'lane') {
          if (!authorizedDeleteIds.has(data?.id)) return false;
        }
        return externalGuards.beforeDelete ? externalGuards.beforeDelete(data) : true;
      },
    };
    const lf = new LogicFlow(options);
    registerBusinessElements(lf);
    patchPoolDynamicGroup(lf);
    setupPoolMoveRules(lf);
    setupContextMenus(lf);
    lf.setDefaultEdgeType('polyline');
    lfInstance.value = lf;
    applyTheme(props.theme || getEffectiveTheme(props.theme));
    applyEditable(props.editable);
    bindEvents(lf);
    setupLaneDividerInteractions(lf);
    renderFromProps();
    nextTick(() => {
      scheduleMinimapSync();
    });
    observeCanvasResize(lf);
  }

  function getLaneDividerAt(lf: LogicFlow, clientX: number, clientY: number) {
    try {
      const point = (lf as any).graphModel?.getPointByClient?.({
        x: clientX,
        y: clientY,
      })?.canvasOverlayPosition;
      if (!point) return null;
      const transform = lf.getTransform?.() || ({} as any);
      const scale = Math.max(0.2, Number(transform.SCALE_X) || 1);
      const threshold = 7 / scale;
      const pools = ((lf as any).graphModel?.nodes || []).filter(
        (node: any) => node.type === 'pool',
      );
      for (const pool of pools) {
        const lanes: any[] = pool.getLanes?.() || [];
        if (lanes.length < 2) continue;
        const horizontal = normalizePoolDirection(pool) === 'horizontal';
        const ordered = getOrderedLanes(lanes, horizontal);
        const content = getPoolContentBounds(pool);
        for (let i = 0; i < ordered.length - 1; i += 1) {
          const first = ordered[i];
          const second = ordered[i + 1];
          if (horizontal) {
            const firstBounds = getLaneBounds(first);
            const boundaryY = firstBounds.bottom;
            if (
              Math.abs(point.y - boundaryY) <= threshold &&
              point.x >= content.left - 6 &&
              point.x <= content.right + 6
            ) {
              return {
                pool,
                first,
                second,
                axis: 'y' as const,
                cursor: 'row-resize',
                total: Number(first.height) + Number(second.height),
                startFirst: Number(first.height),
              };
            }
          } else {
            const firstBounds = getLaneBounds(first);
            const boundaryX = firstBounds.right;
            if (
              Math.abs(point.x - boundaryX) <= threshold &&
              point.y >= content.top - 6 &&
              point.y <= content.bottom + 6
            ) {
              return {
                pool,
                first,
                second,
                axis: 'x' as const,
                cursor: 'col-resize',
                total: Number(first.width) + Number(second.width),
                startFirst: Number(first.width),
              };
            }
          }
        }
      }
    } catch (e) {
      // ignore coordinate errors
    }
    return null;
  }

  function getLaneDisplayLabel(lane: any) {
    const raw = lane?.text?.value ?? lane?.text ?? '';
    const text = String(raw).trim();
    return text || '泳道';
  }

  function buildLaneDividerHint(
    lf: LogicFlow,
    pool: any,
    first: any,
    second: any,
    axis: 'x' | 'y',
    dragging: boolean,
  ): LaneDividerHint | null {
    try {
      const transformModel: any = (lf as any).graphModel?.transformModel;
      if (!transformModel?.CanvasPointToHtmlPoint) return null;
      const poolModel: any = lf.getNodeModelById(pool?.id) || pool;
      const firstModel: any = lf.getNodeModelById(first?.id) || first;
      const secondModel: any = lf.getNodeModelById(second?.id) || second;
      if (!poolModel || !firstModel || !secondModel) return null;
      const content = getPoolContentBounds(poolModel);
      let point1: [number, number];
      let point2: [number, number];
      if (axis === 'y') {
        const boundaryY = getLaneBounds(firstModel).bottom;
        point1 = [content.left, boundaryY];
        point2 = [content.right, boundaryY];
      } else {
        const boundaryX = getLaneBounds(firstModel).right;
        point1 = [boundaryX, content.top];
        point2 = [boundaryX, content.bottom];
      }
      const html1 = transformModel.CanvasPointToHtmlPoint(point1);
      const html2 = transformModel.CanvasPointToHtmlPoint(point2);
      if (!html1 || !html2) return null;
      const [x1, y1] = html1;
      const [x2, y2] = html2;
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      const lineStyle =
        axis === 'y'
          ? {
              left: `${minX}px`,
              top: `${minY - 1}px`,
              width: `${Math.max(0, maxX - minX)}px`,
              height: '3px',
            }
          : {
              left: `${minX - 1}px`,
              top: `${minY}px`,
              width: '3px',
              height: `${Math.max(0, maxY - minY)}px`,
            };
      const firstSize = Math.round(
        axis === 'y' ? toFiniteNumber(firstModel.height) : toFiniteNumber(firstModel.width),
      );
      const secondSize = Math.round(
        axis === 'y' ? toFiniteNumber(secondModel.height) : toFiniteNumber(secondModel.width),
      );
      const actionText = axis === 'y' ? '上下拖动调整泳道高度' : '左右拖动调整泳道宽度';
      const tooltip = `${actionText}（${getLaneDisplayLabel(firstModel)} ${firstSize}px / ${getLaneDisplayLabel(secondModel)} ${secondSize}px）`;
      const wrapWidth = Math.max(200, canvasRef.value?.clientWidth || 0);
      const wrapHeight = Math.max(120, canvasRef.value?.clientHeight || 0);
      let tooltipLeft = axis === 'y' ? (minX + maxX) / 2 : minX + 12;
      let tooltipTop = axis === 'y' ? minY - 30 : (minY + maxY) / 2 - 12;
      tooltipLeft = Math.max(8, Math.min(tooltipLeft, wrapWidth - 8));
      tooltipTop = Math.max(4, Math.min(tooltipTop, wrapHeight - 28));
      const tooltipStyle: Record<string, string> =
        axis === 'y'
          ? {
              left: `${tooltipLeft}px`,
              top: `${tooltipTop}px`,
              transform: 'translateX(-50%)',
            }
          : {
              left: `${tooltipLeft}px`,
              top: `${tooltipTop}px`,
            };
      return { lineStyle, tooltipStyle, tooltip, axis, dragging };
    } catch (e) {
      return null;
    }
  }

  function clearLaneDividerHint() {
    laneDividerHint.value = null;
  }

  function setupLaneDividerInteractions(lf: LogicFlow) {
    const el = canvasRef.value;
    if (!el) return;
    laneDividerCleanup?.();
    laneDividerCleanup = undefined;
    laneDividerDragState = null;
    clearLaneDividerHint();

    const setCursor = (cursor?: string) => {
      el.style.cursor = cursor || '';
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (laneDividerDragState) return;
      if (!props.editable) {
        setCursor();
        clearLaneDividerHint();
        return;
      }
      const divider = getLaneDividerAt(lf, event.clientX, event.clientY);
      if (!divider) {
        setCursor();
        clearLaneDividerHint();
        return;
      }
      setCursor(divider.cursor);
      laneDividerHint.value = buildLaneDividerHint(
        lf,
        divider.pool,
        divider.first,
        divider.second,
        divider.axis,
        false,
      );
    };

    const handlePointerLeave = () => {
      if (!laneDividerDragState) {
        setCursor();
        clearLaneDividerHint();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !props.editable) return;
      const divider = getLaneDividerAt(lf, event.clientX, event.clientY);
      if (!divider) return;
      event.preventDefault();
      event.stopPropagation();
      const state = {
        ...divider,
        startClientX: event.clientX,
        startClientY: event.clientY,
      };
      laneDividerDragState = state;
      poolResizeHandles.value = [];
      setCursor(divider.cursor);
      document.body.style.cursor = divider.cursor;
      laneDividerHint.value = buildLaneDividerHint(
        lf,
        divider.pool,
        divider.first,
        divider.second,
        divider.axis,
        true,
      );

      const handleDragMove = (moveEvent: PointerEvent) => {
        const active = laneDividerDragState;
        if (!active) return;
        moveEvent.preventDefault();
        const transform = lf.getTransform?.() || ({} as any);
        const scaleX = Math.max(0.1, Number(transform.SCALE_X) || 1);
        const scaleY = Math.max(0.1, Number(transform.SCALE_Y) || 1);
        const rawDelta =
          active.axis === 'x'
            ? (moveEvent.clientX - active.startClientX) / scaleX
            : (moveEvent.clientY - active.startClientY) / scaleY;
        const minSize = active.axis === 'x' ? MIN_LANE_WIDTH : MIN_LANE_HEIGHT;
        const firstSize = Math.max(
          minSize,
          Math.min(active.total - minSize, active.startFirst + rawDelta),
        );
        const secondSize = active.total - firstSize;
        const firstModel: any = lf.getNodeModelById(active.first.id);
        const secondModel: any = lf.getNodeModelById(active.second.id);
        const poolModel: any = lf.getNodeModelById(active.pool.id);
        if (!firstModel || !secondModel || !poolModel) return;
        if (active.axis === 'x') {
          setLaneSize(firstModel, firstSize, Number(firstModel.height) || 0);
          setLaneSize(secondModel, secondSize, Number(secondModel.height) || 0);
        } else {
          setLaneSize(firstModel, Number(firstModel.width) || 0, firstSize);
          setLaneSize(secondModel, Number(secondModel.width) || 0, secondSize);
        }
        refreshPoolLayout(lf, poolModel);
        // 拖动过程中实时夹紧泳池内节点，避免节点因泳道收缩而越出泳池边界
        repairPoolNodes(lf, poolModel);
        laneDividerHint.value = buildLaneDividerHint(
          lf,
          poolModel,
          firstModel,
          secondModel,
          active.axis,
          true,
        );
        nextTick(updateQuickAddPosition);
      };

      const finishDrag = (upEvent?: PointerEvent) => {
        if (!laneDividerDragState) return;
        const active = laneDividerDragState;
        laneDividerDragState = null;
        document.removeEventListener('pointermove', handleDragMove, true);
        document.removeEventListener('pointerup', finishDrag, true);
        document.removeEventListener('pointercancel', finishDrag, true);
        document.body.style.cursor = '';
        setCursor();
        const poolModel: any = lf.getNodeModelById(active.pool.id);
        if (poolModel) {
          const horizontal = normalizePoolDirection(poolModel) === 'horizontal';
          const ordered = getOrderedLanes(poolModel.getLanes?.() || [], horizontal);
          refreshPoolLayout(lf, poolModel, ordered);
          repairPoolNodes(lf, poolModel);
        }
        clearLaneDividerHint();
        if (upEvent && props.editable) {
          const divider = getLaneDividerAt(lf, upEvent.clientX, upEvent.clientY);
          if (divider) {
            setCursor(divider.cursor);
            laneDividerHint.value = buildLaneDividerHint(
              lf,
              divider.pool,
              divider.first,
              divider.second,
              divider.axis,
              false,
            );
          }
        }
        updateSelectionState(lf);
        nextTick(updateQuickAddPosition);
        scheduleEmit();
      };

      document.addEventListener('pointermove', handleDragMove, true);
      document.addEventListener('pointerup', finishDrag, true);
      document.addEventListener('pointercancel', finishDrag, true);
    };

    el.addEventListener('pointermove', handlePointerMove);
    el.addEventListener('pointerleave', handlePointerLeave);
    el.addEventListener('pointerdown', handlePointerDown, true);
    laneDividerCleanup = () => {
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerleave', handlePointerLeave);
      el.removeEventListener('pointerdown', handlePointerDown, true);
      document.body.style.cursor = '';
      setCursor();
      clearLaneDividerHint();
    };
  }

  function observeCanvasResize(lf: LogicFlow) {
    if (typeof ResizeObserver === 'undefined' || !canvasRef.value) return;
    resizeObserver = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        try {
          lf.resize();
          if (props.autoFitOnResize) {
            fitView();
          }
          nextTick(() => {
            updateQuickAddPosition();
            updatePoolResizeHandles();
            updateAttachmentBadges();
            scheduleMinimapRefresh();
          });
        } catch (e) {
          // ignore resize errors
        }
      }, 100);
    });
    resizeObserver.observe(canvasRef.value);
  }

  function isNodeInsideStageBounds(node: any, stage: any) {
    const halfWidth = Math.max(0, toFiniteNumber(stage?.width, 0) / 2);
    const halfHeight = Math.max(0, toFiniteNumber(stage?.height, 0) / 2);
    const left = toFiniteNumber(stage?.x, 0) - halfWidth;
    const right = toFiniteNumber(stage?.x, 0) + halfWidth;
    const top = toFiniteNumber(stage?.y, 0) - halfHeight;
    const bottom = toFiniteNumber(stage?.y, 0) + halfHeight;
    const x = toFiniteNumber(node?.x, 0);
    const y = toFiniteNumber(node?.y, 0);
    return x >= left - 1 && x <= right + 1 && y >= top - 1 && y <= bottom + 1;
  }

  function syncAttachedNodesOnDrag(lf: LogicFlow, source: any, deltaX: number, deltaY: number) {
    if (!source || (!deltaX && !deltaY)) return;
    const selectedIds = new Set<string>();
    try {
      (lf.getSelectElements().nodes || []).forEach((item: any) => selectedIds.add(item.id));
    } catch (e) {
      // ignore selection error
    }
    const allNodes: any[] = lf.graphModel?.nodes || [];
    if (isTaskLikeType(source.type)) {
      const attachedIds = allNodes
        .filter(
          (node: any) =>
            node.type === 'bpmn:boundaryEvent' &&
            node.properties?.attachedToRef === source.id &&
            node.id !== source.id &&
            !selectedIds.has(node.id),
        )
        .map((node: any) => node.id);
      if (attachedIds.length) {
        lf.graphModel.moveNodes(attachedIds, deltaX, deltaY, true);
      }
    }
    if (source.type === 'biz:stage') {
      // 以拖动前的阶段区域为准，只移动真正位于阶段内的节点，
      // 避免历史数据中残留的 parentStageId 把阶段外节点一起拖走
      const previousStageBounds = {
        x: toFiniteNumber(source.x, 0) - deltaX,
        y: toFiniteNumber(source.y, 0) - deltaY,
        width: source.width,
        height: source.height,
      };
      const directChildren = allNodes.filter(
        (node: any) =>
          node.properties?.parentStageId === source.id &&
          node.id !== source.id &&
          isNodeInsideStageBounds(node, previousStageBounds),
      );
      const childTaskIds = new Set(directChildren.map((node: any) => node.id));
      const boundaryChildren = allNodes.filter(
        (node: any) =>
          node.type === 'bpmn:boundaryEvent' && childTaskIds.has(node.properties?.attachedToRef),
      );
      const moveIds = [...directChildren, ...boundaryChildren]
        .filter((node: any) => node.id !== source.id && !selectedIds.has(node.id))
        .map((node: any) => node.id);
      if (moveIds.length) {
        lf.graphModel.moveNodes([...new Set(moveIds)], deltaX, deltaY, true);
      }
    }
  }

  function moveAttachedBoundaryNodes(lf: any, task: any, dx: number, dy: number) {
    if (!lf || !task?.id || (!dx && !dy)) return;
    const attached = (lf.graphModel?.nodes || []).filter(
      (node: any) => isBoundaryEventNode(node) && node.properties?.attachedToRef === task.id,
    );
    const taskLane = getNodeLaneModel(lf, task);
    attached.forEach((node: any) => {
      if (taskLane) reassignNodeToLane(lf, node, taskLane);
      lf.graphModel?.moveNodes?.([node.id], dx, dy, true);
    });
  }

  /**
   * 节点拖放结束后的泳道归属修正：
   * - 泳池内节点按中心点归属目标泳道，并夹紧在泳池内容区内，防止脱离泳池
   * - 边界事件跟随所属任务所在泳道
   */
  function syncNodeLaneAfterDrop(lf: any, model: any) {
    if (!lf || !model) return;
    const type = String(model.type || '');
    if (type === 'pool' || type === 'lane' || type === 'biz:stage' || model.isGroup) return;
    if (isBoundaryEventNode(model)) {
      const attachedId = model.properties?.attachedToRef;
      const task = attachedId ? lf.getNodeModelById(attachedId) : null;
      if (task) {
        const taskLane = getNodeLaneModel(lf, task);
        if (taskLane) reassignNodeToLane(lf, model, taskLane);
      }
      return;
    }
    const cx = toFiniteNumber(model.x, 0);
    const cy = toFiniteNumber(model.y, 0);
    let lane = getNodeLaneModel(lf, model);
    let pool = lane ? getPoolOfLane(lf, lane) : null;
    if (!pool) {
      pool = findPoolAtPoint(lf, cx, cy);
      if (!pool) return;
      lane = null;
    }
    const content = getPoolContentBounds(pool);
    let contentShift = { dx: 0, dy: 0 };
    if (!isPointInsideBounds(cx, cy, content, 0.5)) {
      if (!lane) return;
      contentShift = clampNodeModelToBounds(lf, model, content);
      if (contentShift.dx || contentShift.dy) {
        moveAttachedBoundaryNodes(lf, model, contentShift.dx, contentShift.dy);
      }
    }
    const nextX = toFiniteNumber(model.x, 0);
    const nextY = toFiniteNumber(model.y, 0);
    const targetLane = findLaneAtPoint(pool, nextX, nextY) || lane || (pool.getLanes?.() || [])[0];
    if (!targetLane) return;
    if (getPoolOfLane(lf, targetLane)?.id !== pool.id) return;
    const shift = clampNodeModelToBounds(lf, model, content);
    if (shift.dx || shift.dy) {
      moveAttachedBoundaryNodes(lf, model, shift.dx, shift.dy);
    }
    const finalLane =
      findLaneAtPoint(pool, toFiniteNumber(model.x, 0), toFiniteNumber(model.y, 0)) || targetLane;
    reassignNodeToLane(lf, model, finalLane);
    (lf.graphModel?.nodes || []).forEach((node: any) => {
      if (isBoundaryEventNode(node) && node.properties?.attachedToRef === model.id) {
        reassignNodeToLane(lf, node, finalLane);
      }
    });
  }

  function bindEvents(lf: LogicFlow) {
    lf.on('history:change', () => {
      updateHistoryState(lf);
      nextTick(() => {
        updateAttachmentBadges();
        updatePoolResizeHandles();
      });
      scheduleMinimapRefresh();
      scheduleEmit();
    });
    lf.on('blank:click', () => {
      selectedNode.value = null;
      selectedEdge.value = null;
      selectedCount.value = 0;
      hasSelection.value = false;
      quickAddMenuOpen.value = false;
      nodeMoreMenuOpen.value = false;
      convertMenuOpen.value = false;
      if (nodeSearchOpen.value) closeNodeSearch();
      nextTick(() => updateSelectionState(lf));
    });
    lf.on('edge:click', (payload: any) => {
      // LogicFlow 的 edge:click 会在 selectEdgeById 之前触发，此时直接读取 getSelectElements
      // 拿到的还是上一条连线，导致属性面板串到之前选中的元素上。
      // 先用事件里的当前连线数据同步属性，再等选中态更新后校准一次。
      if (payload?.data?.id) {
        syncEdgeSelection(payload.data);
      }
      nextTick(() => {
        updateSelectionState(lf);
        updateEdgeToolsPosition();
      });
    });
    lf.on('edge:dbclick', (payload: any) => {
      const edgeId = payload?.data?.id;
      if (!edgeId || !props.editable) return;
      (lf as any).editText?.(edgeId);
    });
    lf.on('node:mousedown', (payload: any) => {
      if (payload?.e?.shiftKey && props.editable) {
        shiftSelectionBaseIds = (lf.getSelectElements().nodes || []).map((node: any) => node.id);
      } else {
        shiftSelectionBaseIds = [];
      }
    });
    lf.on('node:click', (data: any) => {
      if (connectMode.value && props.editable) {
        handleConnectNodeClick(data);
        return;
      }
      if (data?.e?.shiftKey && props.editable) {
        const clickedId = data?.data?.id || data?.id;
        if (clickedId) {
          const baseIds = shiftSelectionBaseIds.length
            ? shiftSelectionBaseIds
            : (lf.getSelectElements().nodes || [])
                .map((node: any) => node.id)
                .filter((id: string) => id !== clickedId);
          const nextIds = baseIds.includes(clickedId)
            ? baseIds.filter((id: string) => id !== clickedId)
            : [...baseIds, clickedId];
          lf.clearSelectElements();
          nextIds.forEach((id: string) => lf.selectElementById(id, true));
          shiftSelectionBaseIds = [];
          quickAddMenuOpen.value = false;
          nodeMoreMenuOpen.value = false;
          convertMenuOpen.value = false;
          updateSelectionState(lf);
          nextTick(() => updateQuickAddPosition());
          return;
        }
      }
      updateSelectionState(lf);
      const nodeId = data?.data?.id || data?.id || selectedNode.value?.id;
      if (nodeId) {
        nextTick(() => {
          ensureNodeVisible(lf, nodeId);
          updateQuickAddPosition();
        });
      }
    });
    lf.on('selection:selected', () => {
      nextTick(() => updateSelectionState(lf));
    });
    lf.on('node:resize', (payload: any) => {
      const data = payload?.data;
      if (!data?.id) return;
      const model: any = lf.getNodeModelById(data.id);
      if (!model) return;
      nextTick(() => updateEdgeToolsPosition());
      if (isStageNode(model)) {
        const preData: any = payload?.preData || {};
        if (preData.x !== undefined && preData.y !== undefined) {
          const oldLeft = Number(preData.x) - Number(preData.width || model.width || 0) / 2;
          const oldTop = Number(preData.y) - Number(preData.height || model.height || 0) / 2;
          const newLeft = Number(model.x) - Number(model.width || 0) / 2;
          const newTop = Number(model.y) - Number(model.height || 0) / 2;
          const dx = newLeft - oldLeft;
          const dy = newTop - oldTop;
          if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
            const childIds = new Set<string>();
            (lf.graphModel?.nodes || []).forEach((node: any) => {
              if (node?.properties?.parentStageId === model.id) {
                childIds.add(node.id);
              }
            });
            Array.from(childIds).forEach((id) => {
              const child: any = lf.getNodeModelById(id);
              if (child && isTaskLikeType(child.type)) {
                (lf.graphModel?.nodes || []).forEach((candidate: any) => {
                  if (
                    isBoundaryEventNode(candidate) &&
                    candidate.properties?.attachedToRef === id
                  ) {
                    childIds.add(candidate.id);
                  }
                });
              }
            });
            if (childIds.size) {
              lf.graphModel?.moveNodes?.(Array.from(childIds), dx, dy, true);
            }
          }
        }
        nextTick(() => {
          syncAllStageMembershipStrict(lf);
          updateSelectionState(lf);
          updateQuickAddPosition();
          updateAttachmentBadges();
          scheduleMinimapRefresh();
          scheduleEmit();
        });
      }
    });
    lf.on('graph:transform', () => {
      clearLaneDividerHint();
      updateZoomPercent(lf);
      updateQuickAddPosition();
      updateEdgeToolsPosition();
      updatePoolResizeHandles();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
    lf.on('node:drag', (payload: any) => {
      const data = payload?.data || payload;
      const source: any = data?.id ? lf.getNodeModelById(data.id) : null;
      if (source) {
        const prevX = Number(data?.x ?? source.x);
        const prevY = Number(data?.y ?? source.y);
        const deltaX = Number(source.x) - prevX;
        const deltaY = Number(source.y) - prevY;
        syncAttachedNodesOnDrag(lf, source, deltaX, deltaY);
      }
      nextTick(() => {
        updateQuickAddPosition();
        updateEdgeToolsPosition();
        updatePoolResizeHandles();
        updateAttachmentBadges();
      });
    });
    lf.on('node:drop', (payload: any) => {
      const data = payload?.data || payload;
      if (data?.id) {
        const model: any = lf.getNodeModelById(data.id);
        if (isBoundaryEventNode(model)) {
          const task = findNearestTaskForPoint(lf, model.x, model.y, 100);
          if (task) {
            attachBoundaryEventToTask(lf, model, task);
            syncNodeLaneAfterDrop(lf, model);
          } else {
            clearNodeProperty(lf, model.id, 'attachedToRef');
            clearNodeProperty(lf, model.id, 'parentStageId');
          }
        } else if (isStageNode(model)) {
          syncAllStageMembershipStrict(lf);
        } else if (model?.type === 'pool') {
          const horizontal = normalizePoolDirection(model) === 'horizontal';
          const ordered = getOrderedLanes(model.getLanes?.() || [], horizontal);
          refreshPoolLayout(lf, model, ordered);
          repairPoolNodes(lf, model);
        } else if (model?.type !== 'lane') {
          syncNodeLaneAfterDrop(lf, model);
          updateStageMembership(lf, model.id);
          // 多选拖动时 LogicFlow 只会对主节点触发 drop，这里统一重新核对所有节点阶段归属
          syncAllStageMembershipStrict(lf);
        }
      }
      nextTick(() => {
        updateQuickAddPosition();
        updateEdgeToolsPosition();
        updatePoolResizeHandles();
        updateAttachmentBadges();
      });
      scheduleEmit();
    });
    lf.on('edge:adjust', () => {
      nextTick(() => updateEdgeToolsPosition());
    });
    lf.on('node:dnd-add', (payload: any) => {
      const data = payload?.data || payload;
      if (!data?.id) return;
      const model: any = lf.getNodeModelById(data.id);
      if (!model) return;
      if (isBoundaryEventNode(model)) {
        const task = findNearestTaskForPoint(lf, model.x, model.y, 180);
        if (task) {
          attachBoundaryEventToTask(lf, model, task);
          syncNodeLaneAfterDrop(lf, model);
        }
      } else if (model.type === 'pool') {
        initializeNewPoolWithLanes(lf, model);
      } else if (model.type !== 'lane') {
        syncNodeLaneAfterDrop(lf, model);
        updateStageMembership(lf, model.id);
      }
      nextTick(updateAttachmentBadges);
      scheduleEmit();
    });
    lf.on('node:delete', (payload: any) => {
      const data = payload?.data || payload;
      const deletedId = data?.id;
      if (!deletedId) return;
      if (!deleteToastSuppressed && data?.type !== 'pool' && data?.type !== 'lane') {
        showUndoToast('已删除节点');
      }
      const deletedType = data?.type;
      if (isTaskLikeType(deletedType)) {
        const attachedEvents = (lf.graphModel?.nodes || []).filter(
          (node: any) =>
            node.type === 'bpmn:boundaryEvent' && node.properties?.attachedToRef === deletedId,
        );
        attachedEvents.forEach((node: any) => lf.deleteNode(node.id));
      }
      if (isStageNode(data)) {
        (lf.graphModel?.nodes || []).forEach((node: any) => {
          if (node.properties?.parentStageId === deletedId) {
            clearNodeProperty(lf, node.id, 'parentStageId');
          }
        });
      }
      if (selectedNode.value?.id === deletedId) {
        selectedNode.value = null;
        selectedEdge.value = null;
        selectedCount.value = 0;
        hasSelection.value = false;
        multiSelectedBusinessNodeIds.value = [];
        quickAddMenuOpen.value = false;
        quickAddKeyword.value = '';
        convertMenuOpen.value = false;
      }
      nextTick(() => {
        updateSelectionState(lf);
        updatePoolResizeHandles();
        normalizePoolLayout(lf);
        updateQuickAddPosition();
        updateAttachmentBadges();
        scheduleMinimapRefresh();
        scheduleEmit();
      });
    });
    lf.on('edge:delete', () => {
      if (!deleteToastSuppressed) {
        showUndoToast('已删除连线');
      }
      nextTick(() => {
        updateSelectionState(lf);
        updateQuickAddPosition();
        scheduleMinimapRefresh();
        scheduleEmit();
        syncCanvasEmptyState(lf);
      });
    });
  }

  function updateZoomPercent(lf?: LogicFlow) {
    const target = lf || lfInstance.value;
    if (!target) return;
    try {
      const transform = target.getTransform();
      zoomPercent.value = Math.round((transform?.SCALE_X || 1) * 100);
    } catch (e) {
      // ignore
    }
  }

  function updateHistoryState(lf: LogicFlow) {
    const history = (lf as any).history;
    if (!history) return;
    if (typeof history.canUndo === 'function') {
      canUndo.value = history.canUndo();
      canRedo.value = history.canRedo();
    } else if (history.undoAble !== undefined || history.redoAble !== undefined) {
      canUndo.value = !!history.undoAble;
      canRedo.value = !!history.redoAble;
    }
  }

  function getNodeTypeLabel(type?: string) {
    if (!type) return '-';
    if (isArchitectureMode.value) {
      if (type === 'biz:activity') return '架构模块';
      if (type === 'biz:stage') return '架构分组';
      if (type === 'biz:kpi') return 'KPI/绩效指标';
      if (type === 'biz:rule') return '业务规则/约束';
    }
    return BUSINESS_NODE_TYPE_LABELS[type] || type;
  }

  function getNodeProperties(data: any) {
    return data?.properties || {};
  }

  // 同步当前选中连线的属性，避免使用上一次选中状态导致属性串线
  function syncEdgeSelection(data: any) {
    selectedNode.value = null;
    selectedEdge.value = data;
    selectedCount.value = 1;
    hasSelection.value = true;
    const text = data?.text?.value ?? data?.text ?? '';
    propText.value = typeof text === 'string' ? text : '';
    propEdgeType.value = data?.type || 'polyline';
    const style = data?.properties?.style || {};
    propStroke.value = style.stroke || '#0096F5';
    const rawFlowType = data?.properties?.flowType;
    propFlowType.value = isArchitectureMode.value
      ? normalizeArchitectureEdgeType(rawFlowType)
      : rawFlowType || 'normal';
    propCondition.value = data?.properties?.condition || '';
  }

  function getSelectedNodeInfos(lf: LogicFlow = lfInstance.value) {
    if (!lf) return [] as Array<{ id: string; text: string; type: string }>;
    try {
      const { nodes } = lf.getSelectElements();
      return (nodes || [])
        .map((item: any) => {
          const model: any = lf.getNodeModelById?.(item.id) || item;
          const data = model?.getData?.() || item || {};
          const rawText = data?.text?.value ?? data?.text ?? '';
          const text =
            typeof rawText === 'string'
              ? rawText
              : rawText && typeof rawText === 'object' && 'value' in rawText
                ? String(rawText.value ?? '')
                : String(rawText ?? '');
          return {
            id: String(data?.id || item?.id || ''),
            text,
            type: String(data?.type || model?.type || ''),
          };
        })
        .filter((node: any) => !!node.id);
    } catch (e) {
      return [] as Array<{ id: string; text: string; type: string }>;
    }
  }

  function emitSelectionChange(lf: LogicFlow = lfInstance.value) {
    const nodes = getSelectedNodeInfos(lf);
    emit('selectionChange', {
      nodeIds: nodes.map((node) => node.id),
      nodes,
    });
  }

  function updateSelectionState(lf: LogicFlow) {
    const previousSelectedNodeId = selectedNode.value?.id;
    try {
      const { nodes, edges } = lf.getSelectElements();
      const nodeCount = nodes?.length || 0;
      const edgeCount = edges?.length || 0;
      selectedCount.value = nodeCount + edgeCount;
      hasSelection.value = selectedCount.value > 0;
      if (nodeCount === 1 && edgeCount === 0) {
        selectedEdge.value = null;
        const nodeModel: any = lf.getNodeModelById(nodes[0].id);
        const data = nodeModel?.getData?.() || nodes[0];
        selectedNode.value = data;
        const text = data?.text?.value ?? data?.text ?? '';
        propText.value = typeof text === 'string' ? text : '';
        propWidth.value = Math.round(nodeModel?.width ?? data?.properties?.width ?? 100);
        propHeight.value = Math.round(nodeModel?.height ?? data?.properties?.height ?? 60);
        const style = data?.properties?.style || {};
        propFill.value = style.fill || '#ffffff';
        propStroke.value = style.stroke || '#0096F5';
        const bizProps = getNodeProperties(data);
        propArrowDirection.value = normalizeArrowDirection(bizProps.arrowDirection);
        propExecutorType.value = (bizProps.executorType || inferExecutorType(data.type)) as
          'human' | 'system' | 'hybrid';
        propOwnerId.value = bizProps.ownerId || '';
        propOwnerCode.value = bizProps.ownerCode || '';
        propOwnerName.value = bizProps.ownerName || bizProps.owner || '';
        propOwnerRoleId.value = bizProps.ownerRoleId || '';
        propOwnerRoleCode.value = bizProps.ownerRoleCode || '';
        propOwnerRoleName.value = bizProps.ownerRoleName || '';
        propDeptId.value = bizProps.deptId || '';
        propDeptCode.value = bizProps.deptCode || '';
        propDeptName.value = bizProps.deptName || bizProps.dept || '';
        propDeptFullName.value = bizProps.deptFullName || bizProps.deptName || bizProps.dept || '';
        propSystemId.value = bizProps.systemId || '';
        propSystemCode.value = bizProps.systemCode || '';
        propSystemName.value = bizProps.systemName || bizProps.system || '';
        if (
          data.type === 'biz:system' &&
          !bizProps.systemId &&
          !bizProps.systemName &&
          !bizProps.system
        ) {
          propSystemName.value = propText.value || '';
        }
        propSla.value = bizProps.sla || '';
        propRemark.value = bizProps.remark || '';
        propArchParticipantType.value = bizProps.archParticipantType === 'role' ? 'role' : 'org';
        propArchParticipantId.value = bizProps.archParticipantId || bizProps.participantId || '';
        propArchParticipantCode.value =
          bizProps.archParticipantCode || bizProps.participantCode || '';
        propArchParticipantName.value =
          bizProps.archParticipantName || bizProps.participantName || '';
        propRuleType.value = bizProps.ruleType || 'business';
        propRuleSource.value = bizProps.ruleSource || '';
        propRuleSourceId.value = bizProps.ruleSourceId || '';
        propRuleSourceCode.value = bizProps.ruleSourceCode || '';
        propRuleCondition.value = bizProps.ruleCondition || '';
        propDecisionResult.value = bizProps.decisionResult || '';
        propRiskType.value = bizProps.riskType === 'control' ? 'control' : 'risk';
        propRiskLevel.value = bizProps.riskLevel || 'medium';
        propControlMode.value = bizProps.controlMode || 'manual';
        propControlOwnerId.value = bizProps.controlOwnerId || '';
        propControlOwnerCode.value = bizProps.controlOwnerCode || '';
        propControlOwnerName.value = bizProps.controlOwnerName || bizProps.controlOwner || '';
        propControlRoleId.value = bizProps.controlRoleId || '';
        propControlRoleCode.value = bizProps.controlRoleCode || '';
        propControlRoleName.value = bizProps.controlRoleName || '';
        propControlFrequency.value = bizProps.controlFrequency || 'perEvent';
        propInstitutionId.value = bizProps.institutionId || '';
        propInstitutionName.value = bizProps.institutionName || '';
        propInstitutionCode.value = bizProps.institutionCode || '';
        propClauseRef.value = bizProps.clauseRef || '';
        propControlRequirement.value = bizProps.controlRequirement || '';
        propControlEvidence.value = bizProps.controlEvidence || '';
        propEventType.value =
          bizProps.eventType || (data.type === 'bpmn:boundaryEvent' ? 'timer' : 'message');
        propBoundFlowId.value = bizProps.boundFlowId || '';
        propBoundFlowCode.value = bizProps.boundFlowCode || '';
        propBoundFlowName.value = bizProps.boundFlowName || '';
        propReviewType.value = bizProps.reviewType || 'business';
        propReviewMethod.value = bizProps.reviewMethod || 'meeting';
        if (Array.isArray(bizProps.reviewDeliverables)) {
          propReviewDeliverables.value = bizProps.reviewDeliverables.map(String);
        } else if (typeof bizProps.reviewDeliverables === 'string' && bizProps.reviewDeliverables) {
          try {
            const parsed = JSON.parse(bizProps.reviewDeliverables);
            propReviewDeliverables.value = Array.isArray(parsed) ? parsed.map(String) : [];
          } catch (e) {
            propReviewDeliverables.value = [bizProps.reviewDeliverables];
          }
        } else {
          propReviewDeliverables.value = [];
        }
        propReviewCriteria.value = bizProps.reviewCriteria || '';
        propFormCode.value = bizProps.formCode || '';
        propFormScene.value = bizProps.formScene || '';
        propDeliverableType.value = bizProps.deliverableType || 'document';
        propDeliverableAcceptance.value = bizProps.acceptanceCriteria || '';
        propKpiTargetValue.value = bizProps.kpiTargetValue || '';
        propKpiFrequency.value = bizProps.kpiFrequency || 'monthly';
        propKpiFormula.value = bizProps.kpiFormula || '';
        propDataFlow.value = bizProps.dataFlow || '';
        propDataFields.value = bizProps.dataFields || '';
        propDataLocation.value = bizProps.dataLocation || '';
        propDataAccessMode.value = bizProps.dataAccessMode || '';
        propRiskImpact.value = bizProps.riskImpact || '';
        propRiskResponse.value = bizProps.riskResponse || '';
        propPoolParticipantType.value = bizProps.participantType || 'department';
        propPoolOwnerDeptId.value = bizProps.poolDeptId || bizProps.ownerDeptId || '';
        propPoolOwnerDeptCode.value = bizProps.poolDeptCode || bizProps.ownerDeptCode || '';
        propPoolOwnerDeptName.value =
          bizProps.poolDeptName || bizProps.ownerDeptName || bizProps.deptName || '';
        propPoolOwnerRoleId.value = bizProps.poolRoleId || '';
        propPoolOwnerRoleCode.value = bizProps.poolRoleCode || '';
        propPoolOwnerRoleName.value = bizProps.poolRoleName || '';
        propPoolRemark.value = bizProps.remark || '';
        propDictItemId.value = bizProps.dictItemId || '';
        propDictCode.value = bizProps.dictCode || '';
        propDictName.value = bizProps.dictName || '';
        if (data.type === 'lane') {
          const laneModel: any = lf.getNodeModelById(data.id);
          const parentPool = laneModel?.getPoolModel?.() || findPoolByLaneId(lf, data.id);
          propPoolDirection.value =
            parentPool?.properties?.direction === 'vertical' ? 'vertical' : 'horizontal';
        } else {
          propPoolDirection.value = bizProps.direction === 'vertical' ? 'vertical' : 'horizontal';
        }
      } else if (edgeCount === 1 && nodeCount === 0) {
        const edgeModel: any = lf.getEdgeModelById(edges[0].id);
        const data = edgeModel?.getData?.() || edges[0];
        syncEdgeSelection(data);
      } else {
        selectedNode.value = null;
        selectedEdge.value = null;
      }
      if (nodeCount + edgeCount > 1) {
        multiSelectedBusinessNodeIds.value = isArchitectureMode.value
          ? []
          : (nodes || [])
              .map((item: any) => lf.getNodeModelById(item.id))
              .filter((model: any) => model && BUSINESS_ACTIVITY_TYPES.has(String(model.type)))
              .map((model: any) => String(model.id));
      } else {
        multiSelectedBusinessNodeIds.value = [];
      }
    } catch (e) {
      hasSelection.value = false;
      selectedNode.value = null;
      selectedEdge.value = null;
      selectedCount.value = 0;
      multiSelectedBusinessNodeIds.value = [];
    }
    if (previousSelectedNodeId !== selectedNode.value?.id) {
      quickAddMenuOpen.value = false;
      quickAddKeyword.value = '';
      nodeMoreMenuOpen.value = false;
      convertMenuOpen.value = false;
    }
    updatePoolResizeHandles();
    nextTick(() => {
      updateQuickAddPosition();
      updateEdgeToolsPosition();
    });
    emitSelectionChange(lf);
  }

  function handleDictNodeSelect(item: any) {
    if (!item) {
      // 清空选择仅解除业务字典绑定，保留节点已有文本
      propDictItemId.value = '';
      propDictCode.value = '';
      propDictName.value = '';
      applyNodeBizProps();
      return;
    }
    const dictName = String(item.name || '').trim();
    propDictItemId.value = item.id === undefined || item.id === null ? '' : String(item.id);
    propDictCode.value = String(item.code || '').trim();
    propDictName.value = dictName;
    if (dictName) {
      propText.value = dictName;
      applyText();
    } else {
      applyNodeBizProps();
    }
  }

  function handleFlowKpiNodeSelect(value: any) {
    const option = flowKpiNodeOptions.value.find((item) => item.value === String(value));
    const row = option?.row;
    if (!row) return;
    const dictName = String(row.name || '').trim();
    propDictItemId.value = String(row.dictItemId || row.id || '');
    propDictCode.value = String(row.code || '').trim();
    propDictName.value = dictName;
    propKpiTargetValue.value = String(row.targetValue || '').trim();
    propKpiFrequency.value = String(row.frequency || 'monthly').trim();
    propKpiFormula.value = String(row.formula || '').trim();
    if (dictName) {
      propText.value = dictName;
      applyText();
    } else {
      applyNodeBizProps();
    }
  }

  function handleReviewDeliverablesChange(items: any) {
    const list = Array.isArray(items) ? items : [];
    propReviewDeliverables.value = list
      .map((item: any) =>
        String(typeof item === 'string' ? item : item?.name || item?.label || '').trim(),
      )
      .filter(Boolean);
    applyNodeBizProps();
  }

  function handleRiskInstitutionSelect(item: any) {
    if (!item) {
      propInstitutionId.value = '';
      propInstitutionName.value = '';
      propInstitutionCode.value = '';
    } else {
      propInstitutionId.value = String(item.id || '');
      propInstitutionName.value = item.name || '';
      propInstitutionCode.value = item.code || '';
    }
    applyNodeBizProps();
  }

  function handleRuleSourceSelect(item: any) {
    if (!item) {
      propRuleSource.value = '';
      propRuleSourceId.value = '';
      propRuleSourceCode.value = '';
    } else {
      propRuleSource.value = item.name || '';
      propRuleSourceId.value = String(item.id || '');
      propRuleSourceCode.value = item.code || '';
    }
    applyNodeBizProps();
  }

  function applyText() {
    const lf = lfInstance.value;
    const target = selectedNode.value || selectedEdge.value;
    if (!lf || !target?.id) return;
    lf.updateText(target.id, propText.value);
    if (selectedNode.value?.id === target.id) {
      const model: any = lf.getNodeModelById(target.id);
      selectedNode.value = model?.getData?.() || { ...selectedNode.value, text: propText.value };
      if (isDictNode.value && propText.value !== propDictName.value) {
        propDictItemId.value = '';
        propDictCode.value = '';
        propDictName.value = '';
      }
    } else if (selectedEdge.value?.id === target.id) {
      const model: any = lf.getEdgeModelById(target.id);
      selectedEdge.value = model?.getData?.() || { ...selectedEdge.value, text: propText.value };
    }
    if (isDictNode.value) {
      applyNodeBizProps();
    }
    scheduleEmit();
  }

  function selectArchitectureParticipantType(value: 'org' | 'role') {
    if (propArchParticipantType.value === value) return;
    const previousName = String(propArchParticipantName.value || '').trim();
    propArchParticipantType.value = value;
    propArchParticipantId.value = '';
    propArchParticipantCode.value = '';
    propArchParticipantName.value = '';
    if (value === 'role') {
      propOwnerId.value = '';
      propOwnerCode.value = '';
      propOwnerName.value = '';
    }
    const currentText = String(propText.value || '').trim();
    if (
      !currentText ||
      ['组织/角色', '组织', '角色'].includes(currentText) ||
      (previousName && currentText === previousName)
    ) {
      propText.value = value === 'role' ? '角色' : '组织';
      applyText();
    }
    applyNodeBizProps();
  }

  function handleArchParticipantChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    const previousName = String(propArchParticipantName.value || '').trim();
    const currentText = String(propText.value || '').trim();
    const defaultTexts = ['', '组织/角色', '组织', '角色'];
    if (!item) {
      propArchParticipantId.value = '';
      propArchParticipantCode.value = '';
      propArchParticipantName.value = '';
      if (!currentText || defaultTexts.includes(currentText) || currentText === previousName) {
        propText.value = propArchParticipantType.value === 'role' ? '角色' : '组织';
        applyText();
      }
      applyNodeBizProps();
      return;
    }
    if (isLegacySelectorKey(item.id)) {
      propArchParticipantId.value = '';
      propArchParticipantCode.value = '';
      propArchParticipantName.value = item.shortName || item.name || item.label || previousName;
    } else {
      propArchParticipantId.value = item.id || '';
      propArchParticipantCode.value = String(item.sn || item.code || '').trim();
      propArchParticipantName.value = String(
        item.shortName || item.name || item.label || item.fullDeptName || '',
      ).trim();
    }
    const nextName = propArchParticipantName.value.trim();
    if (
      nextName &&
      (!currentText || defaultTexts.includes(currentText) || currentText === previousName)
    ) {
      propText.value = nextName;
      applyText();
    }
    applyNodeBizProps();
  }

  function applyNodeBizProps() {
    const lf = lfInstance.value;
    if (!lf || !selectedNode.value?.id) return;
    const ownerName = propOwnerName.value?.trim() || '';
    const ownerRoleName = propOwnerRoleName.value?.trim() || '';
    const ownerDisplay = [ownerName, ownerRoleName].filter(Boolean).join(' / ');
    const deptName = propDeptName.value?.trim() || '';
    const deptFullName = propDeptFullName.value?.trim() || deptName;
    const systemName = propSystemName.value?.trim() || '';
    const controlOwnerName = propControlOwnerName.value?.trim() || '';
    const controlRoleName = propControlRoleName.value?.trim() || '';
    const controlOwnerDisplay = [controlOwnerName, controlRoleName].filter(Boolean).join(' / ');
    const ownerFields = {
      owner: ownerDisplay,
      ownerId: propOwnerId.value || '',
      ownerCode: propOwnerCode.value || '',
      ownerName,
      ownerRoleId: propOwnerRoleId.value || '',
      ownerRoleCode: propOwnerRoleCode.value || '',
      ownerRoleName,
    };
    const deptFields = {
      dept: deptName,
      deptId: propDeptId.value || '',
      deptCode: propDeptCode.value || '',
      deptName,
      deptFullName,
    };
    const systemFields = {
      system: systemName,
      systemId: propSystemId.value || '',
      systemCode: propSystemCode.value || '',
      systemName,
    };
    let bizProps: Record<string, any>;
    if (isArchitectureRuleNode.value) {
      bizProps = {
        ...ownerFields,
        ...deptFields,
        remark: propRemark.value?.trim() || '',
        ruleType: 'architecture',
        ruleSource: propRuleSource.value?.trim() || '',
        ruleSourceId: propRuleSourceId.value || '',
        ruleSourceCode: propRuleSourceCode.value || '',
        ruleCondition: propRuleCondition.value?.trim() || '',
      };
    } else if (isRuleNode.value) {
      bizProps = {
        ...ownerFields,
        ...deptFields,
        remark: propRemark.value?.trim() || '',
        ruleType: propRuleType.value || 'business',
        ruleSource: propRuleSource.value?.trim() || '',
        ruleSourceId: propRuleSourceId.value || '',
        ruleSourceCode: propRuleSourceCode.value || '',
        ruleCondition: propRuleCondition.value?.trim() || '',
        decisionResult: propDecisionResult.value?.trim() || '',
      };
    } else if (isRiskControlNode.value) {
      const riskType = propRiskType.value === 'control' ? 'control' : 'risk';
      bizProps = {
        ...deptFields,
        remark: propRemark.value?.trim() || '',
        riskType,
        riskLevel: propRiskLevel.value || 'medium',
        riskImpact: propRiskImpact.value?.trim() || '',
        riskResponse: propRiskResponse.value?.trim() || '',
        controlMode: propControlMode.value || 'manual',
        controlOwner: controlOwnerDisplay,
        controlOwnerId: propControlOwnerId.value || '',
        controlOwnerCode: propControlOwnerCode.value || '',
        controlOwnerName,
        controlRoleId: propControlRoleId.value || '',
        controlRoleCode: propControlRoleCode.value || '',
        controlRoleName,
        controlFrequency: propControlFrequency.value || 'perEvent',
        institutionId: propInstitutionId.value || '',
        institutionName: propInstitutionName.value || '',
        institutionCode: propInstitutionCode.value || '',
        clauseRef: propClauseRef.value?.trim() || '',
        controlRequirement: propControlRequirement.value?.trim() || '',
        controlEvidence: propControlEvidence.value?.trim() || '',
      };
    } else if (isArchitectureCoreNode.value) {
      bizProps = {
        ...ownerFields,
        ...deptFields,
        ...systemFields,
        remark: propRemark.value?.trim() || '',
        ...(selectedNode.value?.type === 'biz:archProcess'
          ? {
              boundFlowId: propBoundFlowId.value || '',
              boundFlowCode: propBoundFlowCode.value || '',
              boundFlowName: propBoundFlowName.value || '',
            }
          : {}),
      };
    } else if (isArchitectureOrgNode.value) {
      const isRoleParticipant = propArchParticipantType.value === 'role';
      bizProps = {
        ...(isRoleParticipant ? {} : ownerFields),
        archParticipantType: isRoleParticipant ? 'role' : 'org',
        archParticipantId: propArchParticipantId.value || '',
        archParticipantCode: propArchParticipantCode.value || '',
        archParticipantName: propArchParticipantName.value || '',
        remark: propRemark.value?.trim() || '',
      };
    } else if (showBusinessFields.value) {
      bizProps = {
        executorType: propExecutorType.value,
        ...ownerFields,
        ...deptFields,
        ...systemFields,
        sla: propSla.value?.trim() || '',
        remark: propRemark.value?.trim() || '',
        boundFlowId: propBoundFlowId.value || '',
        boundFlowCode: propBoundFlowCode.value || '',
        boundFlowName: propBoundFlowName.value || '',
        reviewType: isReviewNode.value ? propReviewType.value : undefined,
        reviewMethod: isReviewNode.value ? propReviewMethod.value : undefined,
        reviewDeliverables: isReviewNode.value ? [...propReviewDeliverables.value] : undefined,
        reviewCriteria: isReviewNode.value ? propReviewCriteria.value?.trim() || '' : undefined,
      };
    } else if (isFormNode.value) {
      bizProps = {
        ...ownerFields,
        ...deptFields,
        remark: propRemark.value?.trim() || '',
        formCode: propFormCode.value?.trim() || '',
        formScene: propFormScene.value?.trim() || '',
        dictItemId: propDictItemId.value,
        dictCode: propDictCode.value,
        dictName: propDictName.value || '',
      };
    } else if (isDeliverableNode.value) {
      bizProps = {
        ...ownerFields,
        ...deptFields,
        remark: propRemark.value?.trim() || '',
        deliverableType: propDeliverableType.value || 'document',
        acceptanceCriteria: propDeliverableAcceptance.value?.trim() || '',
        dictItemId: propDictItemId.value,
        dictCode: propDictCode.value,
        dictName: propDictName.value || '',
      };
    } else if (isKpiNode.value) {
      const kpiRow = selectedFlowKpiRow.value;
      bizProps = {
        ...ownerFields,
        ...deptFields,
        remark: propRemark.value?.trim() || '',
        kpiTargetValue: kpiRow
          ? String(kpiRow.targetValue || '').trim()
          : propKpiTargetValue.value?.trim() || '',
        kpiFrequency: kpiRow ? kpiRow.frequency || 'monthly' : propKpiFrequency.value || 'monthly',
        kpiFormula: kpiRow ? kpiRow.formula || '' : propKpiFormula.value?.trim() || '',
        dictItemId: propDictItemId.value,
        dictCode: propDictCode.value,
        dictName: propDictName.value || '',
      };
    } else if (isDataObjectNode.value) {
      bizProps = {
        ...deptFields,
        ...systemFields,
        remark: propRemark.value?.trim() || '',
        dataFlow: propDataFlow.value?.trim() || '',
        dataFields: propDataFields.value?.trim() || '',
      };
    } else if (isDataStoreNode.value) {
      bizProps = {
        ...deptFields,
        ...systemFields,
        remark: propRemark.value?.trim() || '',
        dataLocation: propDataLocation.value?.trim() || '',
        dataAccessMode: propDataAccessMode.value?.trim() || '',
      };
    } else if (isSystemNode.value) {
      bizProps = {
        ...systemFields,
        remark: propRemark.value?.trim() || '',
      };
    } else {
      bizProps = {
        remark: propRemark.value?.trim() || '',
      };
    }
    lf.setProperties(selectedNode.value.id, bizProps);
    selectedNode.value = {
      ...selectedNode.value,
      properties: {
        ...(selectedNode.value.properties || {}),
        ...bizProps,
      },
    };
    scheduleEmit();
  }

  function handleBoundFlowTriggerClick(event: MouseEvent) {
    if (!props.editable) return;
    const target = event.target as HTMLElement | null;
    if (
      target?.closest('.ant-select-clear') ||
      target?.closest('.ant-select-selection-item-remove')
    ) {
      return;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    loadBusinessFlowOptions();
    boundFlowPickerOpen.value = true;
  }

  function handleBoundFlowTriggerChange(value: any) {
    if (value === undefined || value === null || value === '') {
      handleBoundFlowChange('');
    }
  }

  function handleBoundFlowPickerConfirm(ids: any) {
    const nextId = Array.isArray(ids) && ids.length ? String(ids[0] || '') : '';
    handleBoundFlowChange(nextId);
    boundFlowPickerOpen.value = false;
  }

  function handleBoundFlowChange(value: any) {
    const flowId = value ? String(value) : '';
    const previousName = String(propBoundFlowName.value || '').trim();
    propBoundFlowId.value = flowId;
    const option = businessFlowOptions.value.find((item) => item.value === flowId);
    propBoundFlowCode.value = option?.code || '';
    propBoundFlowName.value = option?.name || option?.label || '';
    if (flowId && option) {
      const currentText = String(propText.value || '').trim();
      const defaultTexts = ['子流程', '调用活动', '子流程（内嵌流程）', '调用活动（调用外部流程）'];
      if (isArchProcessNode.value) {
        // 架构业务流程关联后以流程台账名称为准
        propText.value = option.name || option.label || '';
        applyText();
      } else if (
        !currentText ||
        defaultTexts.includes(currentText) ||
        (previousName && currentText === previousName)
      ) {
        propText.value = option.name || option.label || '';
        applyText();
      }
    }
    applyNodeBizProps();
  }

  function handleBindRecommendedFlow() {
    const option = recommendedBoundFlowOption.value;
    if (!option) return;
    handleBoundFlowChange(option.value);
  }

  function syncBoundArchitectureFlowNodes() {
    if (!isArchitectureMode.value) return;
    const lf = lfInstance.value;
    if (!lf || !businessFlowOptions.value.length) return;
    const flowMap = new Map(businessFlowOptions.value.map((item) => [String(item.value), item]));
    (lf.graphModel?.nodes || []).forEach((node: any) => {
      if (node?.type !== 'biz:archProcess') return;
      const boundId = String(node.properties?.boundFlowId || '').trim();
      if (!boundId) return;
      const option = flowMap.get(boundId);
      if (!option) return;
      const nextCode = option.code || '';
      const nextName = option.name || '';
      const needProps =
        String(node.properties?.boundFlowCode || '') !== nextCode ||
        String(node.properties?.boundFlowName || '') !== nextName;
      if (needProps) {
        lf.setProperties(node.id, {
          ...node.properties,
          boundFlowId: boundId,
          boundFlowCode: nextCode,
          boundFlowName: nextName,
        });
      }
      const currentText = getNodeText(node.getData?.() || node);
      if (nextName && currentText !== nextName) {
        lf.updateText(node.id, nextName);
      }
      if (selectedNode.value?.id === node.id) {
        const nextModel: any = lf.getNodeModelById(node.id);
        selectedNode.value = nextModel?.getData?.() || selectedNode.value;
        propText.value = nextName || currentText;
        propBoundFlowCode.value = nextCode;
        propBoundFlowName.value = nextName;
      }
    });
  }

  function applyPoolSemanticProps() {
    const lf = lfInstance.value;
    if (!lf || !selectedNode.value?.id) return;
    const node = selectedNode.value;
    if (node.type !== 'pool' && node.type !== 'lane') return;
    const propsToApply = {
      participantType: propPoolParticipantType.value || 'department',
      ownerDeptId: propPoolOwnerDeptId.value || '',
      ownerDeptCode: propPoolOwnerDeptCode.value || '',
      ownerDeptName: propPoolOwnerDeptName.value || '',
      poolDeptId: propPoolOwnerDeptId.value || '',
      poolDeptCode: propPoolOwnerDeptCode.value || '',
      poolDeptName: propPoolOwnerDeptName.value || '',
      poolRoleId: propPoolOwnerRoleId.value || '',
      poolRoleCode: propPoolOwnerRoleCode.value || '',
      poolRoleName: propPoolOwnerRoleName.value || '',
      remark: propPoolRemark.value?.trim() || '',
    };
    lf.setProperties(node.id, propsToApply);
    selectedNode.value = {
      ...node,
      properties: {
        ...(node.properties || {}),
        ...propsToApply,
      },
    };
    scheduleEmit();
  }

  function handlePoolDeptChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propPoolOwnerDeptId.value = '';
      propPoolOwnerDeptCode.value = '';
      propPoolOwnerDeptName.value = '';
    } else if (isLegacySelectorKey(item.id)) {
      propPoolOwnerDeptId.value = '';
      propPoolOwnerDeptCode.value = '';
      propPoolOwnerDeptName.value = item.name || propPoolOwnerDeptName.value;
    } else {
      propPoolOwnerDeptId.value = item.id || '';
      propPoolOwnerDeptCode.value = item.code || '';
      propPoolOwnerDeptName.value =
        item.shortName || item.name || item.fullDeptName || item.label || '';
    }
    applyPoolSemanticProps();
  }

  function handlePoolRoleChange(items: any[]) {
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) {
      propPoolOwnerRoleId.value = '';
      propPoolOwnerRoleCode.value = '';
      propPoolOwnerRoleName.value = '';
    } else if (isLegacySelectorKey(item.id)) {
      propPoolOwnerRoleId.value = '';
      propPoolOwnerRoleCode.value = '';
      propPoolOwnerRoleName.value = item.name || propPoolOwnerRoleName.value;
    } else {
      propPoolOwnerRoleId.value = item.id || '';
      propPoolOwnerRoleCode.value = item.sn || item.code || '';
      propPoolOwnerRoleName.value = item.name || item.label || '';
    }
    applyPoolSemanticProps();
  }

  async function loadBusinessFlowOptions() {
    if (businessFlowOptionsLoaded || businessFlowOptionsLoading) return;
    businessFlowOptionsLoading = true;
    try {
      const res: any = await getBusinessFlowOptions();
      const data = res?.data ?? res;
      const rows = Array.isArray(data) ? data : Array.isArray(data?.rows) ? data.rows : [];
      businessFlowOptions.value = rows
        .filter((item: any) => item?.id)
        .map((item: any) => ({
          label: `${item.code ? `${item.code} ` : ''}${item.name || item.id}`,
          value: String(item.id),
          code: item.code || '',
          name: item.name || '',
          frameworkId: String(item.frameworkId || ''),
        }));
      businessFlowOptionsLoaded = true;
      syncBoundArchitectureFlowNodes();
    } catch (e) {
      console.error('加载业务流程选项失败', e);
    } finally {
      businessFlowOptionsLoading = false;
    }
  }

  function applyEventType() {
    const lf = lfInstance.value;
    if (!lf || !selectedNode.value?.id) return;
    const eventType = propEventType.value;
    lf.setProperties(selectedNode.value.id, { eventType });
    selectedNode.value = {
      ...selectedNode.value,
      properties: {
        ...(selectedNode.value.properties || {}),
        eventType,
      },
    };
    scheduleEmit();
  }

  type NodeBizChoiceField =
    | 'deliverableType'
    | 'reviewType'
    | 'reviewMethod'
    | 'ruleType'
    | 'riskType'
    | 'riskLevel'
    | 'controlMode';

  function selectNodeBizOption(field: NodeBizChoiceField, value: string) {
    const targets: Record<NodeBizChoiceField, { value: string }> = {
      deliverableType: propDeliverableType,
      reviewType: propReviewType,
      reviewMethod: propReviewMethod,
      ruleType: propRuleType,
      riskType: propRiskType,
      riskLevel: propRiskLevel,
      controlMode: propControlMode,
    };
    const target = targets[field];
    if (!target || target.value === value) return;
    target.value = value;
    applyNodeBizProps();
  }

  function selectEdgeType(value: string) {
    if (propEdgeType.value === value) return;
    propEdgeType.value = value;
    applyEdgeType();
  }

  watch(
    () => props.flowKpiRows,
    () => {
      if (isKpiNode.value) {
        applyNodeBizProps();
      }
      scheduleValidationRefresh();
    },
    { deep: true },
  );

  watch(
    () => props.flowMeta,
    () => {
      scheduleValidationRefresh();
    },
    { deep: true },
  );

  function selectExecutorType(value: 'human' | 'system' | 'hybrid') {
    if (propExecutorType.value === value) return;
    propExecutorType.value = value;
    applyNodeBizProps();
  }

  function selectPoolDirection(value: 'horizontal' | 'vertical') {
    if (propPoolDirection.value === value) return;
    propPoolDirection.value = value;
    applyPoolDirection();
  }

  function applyPoolDirection() {
    const lf = lfInstance.value;
    if (!lf || !selectedNode.value?.id) return;
    const direction = propPoolDirection.value === 'vertical' ? 'vertical' : 'horizontal';
    const selectedModel: any = lf.getNodeModelById(selectedNode.value.id);
    if (!selectedModel) return;
    const model: any = getPoolForLaneAction(lf, selectedModel);
    if (!model || model.type !== 'pool') return;
    const lanes: any[] = model.getLanes?.() || [];
    if (!lanes.length) return;
    const oldHorizontal = normalizePoolDirection(model) === 'horizontal';
    const ordered = getOrderedLanes(lanes, oldHorizontal);
    const prevWidth = Math.max(
      toFiniteNumber(model.width, 0),
      oldHorizontal ? MIN_LANE_WIDTH + POOL_TITLE_SIZE : ordered.length * MIN_LANE_WIDTH,
    );
    const prevHeight = Math.max(
      toFiniteNumber(model.height, 0),
      oldHorizontal ? ordered.length * MIN_LANE_HEIGHT : MIN_LANE_HEIGHT + POOL_TITLE_SIZE,
    );
    const horizontal = direction === 'horizontal';
    model.properties = {
      ...(model.properties || {}),
      direction,
      collapsible: false,
    };
    if (horizontal) {
      const laneWidth = Math.max(MIN_LANE_WIDTH, Math.round(prevWidth - POOL_TITLE_SIZE));
      const heights = distributeSizes(prevHeight, ordered.length, MIN_LANE_HEIGHT);
      ordered.forEach((lane: any, index: number) => setLaneSize(lane, laneWidth, heights[index]));
    } else {
      const widths = distributeSizes(prevWidth, ordered.length, MIN_LANE_WIDTH);
      const laneHeight = Math.max(MIN_LANE_HEIGHT, Math.round(prevHeight - POOL_TITLE_SIZE));
      ordered.forEach((lane: any, index: number) => setLaneSize(lane, widths[index], laneHeight));
    }
    refreshPoolLayout(lf, model, ordered);
    repairPoolNodes(lf, model);
    updateSelectionState(lf);
    nextTick(updateQuickAddPosition);
    scheduleEmit();
  }

  function applyArrowDirection(value?: string) {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || !node?.id) return;
    const direction = normalizeArrowDirection(value ?? propArrowDirection.value);
    const nodeModel: any = lf.getNodeModelById(node.id);
    const currentWidth = Math.round(
      Number(nodeModel?.width ?? node.properties?.width ?? propWidth.value) || 120,
    );
    const currentHeight = Math.round(
      Number(nodeModel?.height ?? node.properties?.height ?? propHeight.value) || 30,
    );
    const nextHorizontal = direction === 'right' || direction === 'left';
    const currentHorizontal = currentWidth >= currentHeight;
    const updates: Record<string, any> = { arrowDirection: direction };
    if (nextHorizontal !== currentHorizontal) {
      updates.width = currentHeight;
      updates.height = currentWidth;
      propWidth.value = currentHeight;
      propHeight.value = currentWidth;
    }
    propArrowDirection.value = direction;
    lf.setProperties(node.id, updates);
    selectedNode.value = {
      ...node,
      properties: {
        ...(node.properties || {}),
        ...updates,
      },
    };
    scheduleEmit();
  }

  function applySize() {
    const lf = lfInstance.value;
    if (!lf || !selectedNode.value?.id) return;
    const nodeType = selectedNode.value.type;
    const rawWidth = Math.max(1, toFiniteNumber(propWidth.value, 40));
    const rawHeight = Math.max(1, toFiniteNumber(propHeight.value, 30));
    let width = Math.max(nodeType === 'biz:arrow' ? 30 : 40, rawWidth);
    let height = Math.max(30, rawHeight);
    if (nodeType === 'pool') {
      const pool: any = lf.getNodeModelById(selectedNode.value.id);
      const lanes: any[] = pool?.getLanes?.() || [];
      if (pool && lanes.length) {
        const horizontal = normalizePoolDirection(pool) === 'horizontal';
        const ordered = getOrderedLanes(lanes, horizontal);
        if (horizontal) {
          const laneWidth = Math.max(MIN_LANE_WIDTH, Math.round(rawWidth - POOL_TITLE_SIZE));
          const heights = distributeSizes(rawHeight, ordered.length, MIN_LANE_HEIGHT);
          ordered.forEach((lane: any, index: number) =>
            setLaneSize(lane, laneWidth, heights[index]),
          );
        } else {
          const widths = distributeSizes(rawWidth, ordered.length, MIN_LANE_WIDTH);
          const laneHeight = Math.max(MIN_LANE_HEIGHT, Math.round(rawHeight - POOL_TITLE_SIZE));
          ordered.forEach((lane: any, index: number) =>
            setLaneSize(lane, widths[index], laneHeight),
          );
        }
        refreshPoolLayout(lf, pool, ordered);
        repairPoolNodes(lf, pool);
        updateSelectionState(lf);
        nextTick(updateQuickAddPosition);
        scheduleEmit();
        return;
      }
    }
    if (nodeType === 'lane') {
      width = Math.max(MIN_LANE_WIDTH, width);
      height = Math.max(MIN_LANE_HEIGHT, height);
      propWidth.value = width;
      propHeight.value = height;
      const lane: any = lf.getNodeModelById(selectedNode.value.id);
      const pool: any = lane?.getPoolModel?.() || findPoolByLaneId(lf, selectedNode.value.id);
      if (lane && pool) {
        const lanes: any[] = pool.getLanes?.() || [];
        const horizontal = normalizePoolDirection(pool) === 'horizontal';
        const ordered = getOrderedLanes(lanes, horizontal);
        ordered.forEach((item: any) => {
          if (horizontal) {
            setLaneSize(
              item,
              width,
              item.id === lane.id
                ? height
                : Math.max(MIN_LANE_HEIGHT, toFiniteNumber(item.height, MIN_LANE_HEIGHT)),
            );
          } else {
            setLaneSize(
              item,
              item.id === lane.id
                ? width
                : Math.max(MIN_LANE_WIDTH, toFiniteNumber(item.width, MIN_LANE_WIDTH)),
              height,
            );
          }
        });
        refreshPoolLayout(lf, pool, ordered);
        repairPoolNodes(lf, pool);
        updateSelectionState(lf);
        nextTick(updateQuickAddPosition);
        scheduleEmit();
        return;
      }
    }
    propWidth.value = width;
    propHeight.value = height;
    const updates: Record<string, any> = { width, height };
    if (nodeType === 'ellipse' || nodeType === 'biz:kpi') {
      updates.rx = Math.max(20, width / 2);
      updates.ry = Math.max(15, height / 2);
    }
    lf.setProperties(selectedNode.value.id, updates);
    selectedNode.value = {
      ...selectedNode.value,
      properties: {
        ...(selectedNode.value.properties || {}),
        ...updates,
      },
    };
    scheduleEmit();
  }

  function formatAttachmentSize(size?: number) {
    const value = Number(size) || 0;
    if (!value) return '0 B';
    if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
    if (value >= 1024) return `${Math.round(value / 1024)} KB`;
    return `${value} B`;
  }

  function updateAttachmentBadges() {
    const lf = lfInstance.value;
    const wrapEl = canvasRef.value?.parentElement;
    if (!lf || !wrapEl) {
      attachmentBadges.value = [];
      return;
    }
    const transformModel = (lf as any).graphModel?.transformModel;
    const nodes: any[] = (lf as any).graphModel?.nodes || [];
    const badges: Array<{ id: string; left: number; top: number; count: number; title: string }> =
      [];
    nodes.forEach((model: any) => {
      const attachments = model?.properties?.attachments;
      if (!Array.isArray(attachments) || !attachments.length) return;
      const point = transformModel?.CanvasPointToHtmlPoint?.([
        Number(model.x || 0) + Number(model.width || 0) / 2,
        Number(model.y || 0) - Number(model.height || 0) / 2,
      ]);
      if (!point) return;
      badges.push({
        id: model.id,
        left: Math.round(point[0] - 14),
        top: Math.round(point[1] - 8),
        count: attachments.length,
        title: `${attachments.length} 个附件`,
      });
    });
    attachmentBadges.value = badges;
    updatePoolResizeHandles();
  }

  function selectNodeById(nodeId: string) {
    const lf = lfInstance.value;
    if (!lf || !nodeId || !lf.getNodeModelById?.(nodeId)) return;
    lf.clearSelectElements();
    lf.selectElementById(nodeId);
    updateSelectionState(lf);
    ensureNodeVisible(lf, nodeId);
    nextTick(updateQuickAddPosition);
  }

  function triggerAttachmentUpload() {
    if (attachmentUploading.value) return;
    attachmentInputRef.value?.click();
  }

  async function handleAttachmentFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    input.value = '';
    if (!files.length) return;
    const lf = lfInstance.value;
    const nodeId = selectedNode.value?.id;
    if (!lf || !nodeId) return;
    attachmentUploading.value = true;
    const added: any[] = [];
    try {
      for (const file of files) {
        if (file.size > 50 * 1024 * 1024) {
          createMessage.warning(`${file.name} 超过 50MB，无法上传`);
          continue;
        }
        try {
          const res: any = await uploadNodeAttachment(file);
          const payload = res?.fileId ? res : res?.data || res;
          const fileId = payload?.fileId || payload?.id;
          if (!fileId) {
            throw new Error('上传失败，未返回附件编号');
          }
          added.push({
            id: fileId,
            name: payload?.fileName || file.name,
            size: payload?.fileSize ?? file.size,
            ext: payload?.fileExt || '',
            uploadTime: payload?.uploadTime || '',
            uploader: payload?.uploader || '',
          });
        } catch (e: any) {
          console.error(e);
          createMessage.error(e?.message || `上传失败：${file.name}`);
        }
      }
      if (added.length && lf.getNodeModelById(nodeId)) {
        const model: any = lf.getNodeModelById(nodeId);
        const existing = Array.isArray(model.properties?.attachments)
          ? model.properties.attachments
          : [];
        const next = [...existing, ...added];
        lf.setProperties(nodeId, { attachments: next });
        const nextModel: any = lf.getNodeModelById(nodeId);
        if (selectedNode.value?.id === nodeId) {
          selectedNode.value = nextModel?.getData?.() || {
            ...selectedNode.value,
            properties: { ...(selectedNode.value.properties || {}), attachments: next },
          };
        }
        scheduleEmit();
        nextTick(updateAttachmentBadges);
        createMessage.success(`已上传 ${added.length} 个附件`);
      }
    } finally {
      attachmentUploading.value = false;
    }
  }

  function removeNodeAttachment(file: any) {
    const lf = lfInstance.value;
    const nodeId = selectedNode.value?.id;
    if (!lf || !nodeId || !file?.id) return;
    const next = selectedNodeAttachments.value.filter((item: any) => item.id !== file.id);
    lf.setProperties(nodeId, { attachments: next });
    const nextModel: any = lf.getNodeModelById(nodeId);
    selectedNode.value = nextModel?.getData?.() || {
      ...selectedNode.value,
      properties: { ...(selectedNode.value.properties || {}), attachments: next },
    };
    scheduleEmit();
    nextTick(updateAttachmentBadges);
  }

  function previewNodeAttachment(file: any) {
    if (!file?.id) return;
    attachmentPreviewFileId.value = file.id;
    attachmentPreviewFileName.value = file.name || '附件';
    attachmentPreviewOpen.value = true;
  }

  async function downloadNodeAttachment(file: any) {
    if (!file?.id || attachmentDownloadingId.value) return;
    try {
      attachmentDownloadingId.value = file.id;
      const res: any = await downloadNodeAttachmentFile(file.id);
      const blob = res?.data;
      if (blob instanceof Blob) {
        downloadByData(blob, file.name || '附件');
      } else {
        createMessage.warning('下载失败，未获取到文件流');
      }
    } catch (e: any) {
      console.error(e);
      createMessage.error(e?.message || '下载失败');
    } finally {
      attachmentDownloadingId.value = '';
    }
  }

  function applyNodeStyle() {
    const lf = lfInstance.value;
    if (!lf || !selectedNode.value?.id) return;
    const currentStyle = selectedNode.value?.properties?.style || {};
    lf.setProperties(selectedNode.value.id, {
      style: {
        ...currentStyle,
        fill: propFill.value,
        stroke: propStroke.value,
      },
    });
    selectedNode.value = {
      ...selectedNode.value,
      properties: {
        ...(selectedNode.value.properties || {}),
        style: {
          ...currentStyle,
          fill: propFill.value,
          stroke: propStroke.value,
        },
      },
    };
    scheduleEmit();
  }

  function applyEdgeType() {
    const lf = lfInstance.value;
    if (!lf || !selectedEdge.value?.id) return;
    lf.changeEdgeType(selectedEdge.value.id, propEdgeType.value as any);
    scheduleEmit();
  }

  function selectEdgeFlowType(flowType: string) {
    if (propFlowType.value === flowType) return;
    propFlowType.value = flowType;
    applyFlowType();
  }

  function applyFlowType() {
    const lf = lfInstance.value;
    if (!lf || !selectedEdge.value?.id) return;
    const typeStyle = isArchitectureMode.value
      ? ARCHITECTURE_EDGE_TYPE_STYLES[propFlowType.value] ||
        ARCHITECTURE_EDGE_TYPE_STYLES.dependency
      : FLOW_TYPE_STYLES[propFlowType.value] || FLOW_TYPE_STYLES.normal;
    const currentStyle = selectedEdge.value?.properties?.style || {};
    const nextStyle = {
      ...currentStyle,
      ...typeStyle,
    };
    const nextProps = {
      flowType: propFlowType.value,
      style: nextStyle,
    };
    lf.setProperties(selectedEdge.value.id, nextProps);
    selectedEdge.value = {
      ...selectedEdge.value,
      properties: {
        ...(selectedEdge.value.properties || {}),
        ...nextProps,
      },
    };
    if (nextStyle.stroke) propStroke.value = nextStyle.stroke;
    scheduleEmit();
  }

  function applyEdgeCondition() {
    const lf = lfInstance.value;
    if (!lf || !selectedEdge.value?.id) return;
    const condition = propCondition.value?.trim() || '';
    lf.setProperties(selectedEdge.value.id, { condition });
    selectedEdge.value = {
      ...selectedEdge.value,
      properties: {
        ...(selectedEdge.value.properties || {}),
        condition,
      },
    };
    scheduleEmit();
  }

  function applyEdgeStyle() {
    const lf = lfInstance.value;
    if (!lf || !selectedEdge.value?.id) return;
    const currentStyle = selectedEdge.value?.properties?.style || {};
    const nextStyle = {
      ...currentStyle,
      stroke: propStroke.value,
    };
    lf.setProperties(selectedEdge.value.id, { style: nextStyle });
    selectedEdge.value = {
      ...selectedEdge.value,
      properties: {
        ...(selectedEdge.value.properties || {}),
        style: nextStyle,
      },
    };
    scheduleEmit();
  }

  function getSelectedNodeModels() {
    const lf = lfInstance.value;
    if (!lf) return [] as any[];
    try {
      const { nodes } = lf.getSelectElements();
      return (nodes || [])
        .map((item: any) => lf.getNodeModelById(item.id))
        .filter((item: any) => !!item);
    } catch (e) {
      return [] as any[];
    }
  }

  function getSelectedBusinessModels() {
    const lf = lfInstance.value;
    if (!lf) return [] as any[];
    return multiSelectedBusinessNodeIds.value
      .map((id) => lf.getNodeModelById(id))
      .filter((model: any) => model && BUSINESS_ACTIVITY_TYPES.has(String(model.type)));
  }

  function applyBatchBusinessProps(propsToApply: Record<string, any>) {
    const lf = lfInstance.value;
    const models = getSelectedBusinessModels();
    if (!lf || !models.length) return;
    models.forEach((model: any) => {
      lf.setProperties(model.id, propsToApply);
    });
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
    });
    scheduleEmit();
  }

  function handleBatchExecutorCardChange(value: string) {
    const nextValue = value || undefined;
    if ((batchExecutorType.value || '') === (nextValue || '')) return;
    batchExecutorType.value = nextValue;
    if (!nextValue) return;
    applyBatchBusinessProps({ executorType: nextValue });
  }

  function handleBatchOwnerChange(items: any[]) {
    batchOwnerSelected.value = Array.isArray(items) ? items : [];
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) return;
    const legacy = isLegacySelectorKey(item.id);
    const ownerName = item.name || item.label || '';
    applyBatchBusinessProps({
      owner: ownerName,
      ownerId: legacy ? '' : item.id || '',
      ownerCode: legacy ? '' : item.code || '',
      ownerName,
    });
  }

  function handleBatchSlaChange() {
    const value = batchSla.value?.trim() || '';
    if (!value) return;
    applyBatchBusinessProps({ sla: value });
  }

  function handleBatchDeptChange(items: any[]) {
    batchDeptSelected.value = Array.isArray(items) ? items : [];
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) return;
    const legacy = isLegacySelectorKey(item.id);
    const deptId = legacy ? '' : item.id || '';
    const deptCode = legacy ? '' : item.code || '';
    const deptName = item.shortName || item.name || item.fullDeptName || '';
    applyBatchBusinessProps({
      dept: deptName,
      deptId,
      deptCode,
      deptName,
      deptFullName: item.fullDeptName || item.name || deptName,
    });
  }

  function handleBatchRoleChange(items: any[]) {
    batchRoleSelected.value = Array.isArray(items) ? items : [];
    const item = Array.isArray(items) && items.length ? items[0] : null;
    if (!item) return;
    const legacy = isLegacySelectorKey(item.id);
    applyBatchBusinessProps({
      ownerRoleId: legacy ? '' : item.id || '',
      ownerRoleCode: legacy ? '' : item.sn || item.code || '',
      ownerRoleName: item.name || item.label || '',
    });
  }

  function handleBatchSystemSelect(item: any) {
    batchSystemSelected.value = item || null;
    if (!item) return;
    const systemName = item.name || '';
    applyBatchBusinessProps({
      system: systemName,
      systemId: String(item.id || ''),
      systemCode: item.code || '',
      systemName,
    });
  }

  function focusNodeTextInput() {
    if (propPanelCollapsed.value) return;
    nextTick(() => {
      const inputRef = propTextInputRef.value;
      const inputEl: any =
        inputRef?.input || inputRef?.$el?.querySelector?.('input') || inputRef?.$el || inputRef;
      if (inputEl && typeof inputEl.focus === 'function') {
        inputEl.focus();
        if (typeof inputEl.select === 'function') {
          inputEl.select();
        }
      }
    });
  }

  function getInheritedBusinessProps(sourceData: any, item: PaletteItem) {
    if (
      !sourceData ||
      !BUSINESS_ACTIVITY_TYPES.has(String(item.type)) ||
      !BUSINESS_ACTIVITY_TYPES.has(String(sourceData.type))
    ) {
      return {};
    }
    const sourceProps = sourceData.properties || {};
    const inherited: Record<string, any> = {};
    if (sourceProps.executorType) {
      inherited.executorType = sourceProps.executorType;
    }
    [
      'dept',
      'deptId',
      'deptCode',
      'deptName',
      'deptFullName',
      'ownerRoleId',
      'ownerRoleCode',
      'ownerRoleName',
      'system',
      'systemId',
      'systemCode',
      'systemName',
    ].forEach((key) => {
      const value = sourceProps[key];
      if (value !== undefined && value !== null && value !== '') {
        inherited[key] = value;
      }
    });
    return inherited;
  }

  function alignSelected(type: 'left' | 'centerX' | 'right' | 'top' | 'middleY' | 'bottom') {
    const lf = lfInstance.value;
    const models = getSelectedNodeModels();
    if (!lf || models.length < 2) return;
    const left = Math.min(...models.map((m) => m.x - m.width / 2));
    const right = Math.max(...models.map((m) => m.x + m.width / 2));
    const top = Math.min(...models.map((m) => m.y - m.height / 2));
    const bottom = Math.max(...models.map((m) => m.y + m.height / 2));
    const centerX = (left + right) / 2;
    const middleY = (top + bottom) / 2;
    models.forEach((m) => {
      let x = m.x;
      let y = m.y;
      if (type === 'left') x = left + m.width / 2;
      else if (type === 'centerX') x = centerX;
      else if (type === 'right') x = right - m.width / 2;
      else if (type === 'top') y = top + m.height / 2;
      else if (type === 'middleY') y = middleY;
      else if (type === 'bottom') y = bottom - m.height / 2;
      m.moveTo(x, y);
    });
    updateSelectionState(lf);
    scheduleEmit();
  }

  function distributeSelected(axis: 'horizontal' | 'vertical') {
    const lf = lfInstance.value;
    const models = getSelectedNodeModels();
    if (!lf || models.length < 3) return;
    const sorted = [...models].sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (axis === 'horizontal') {
      const step = (last.x - first.x) / (sorted.length - 1);
      sorted.forEach((m, index) => {
        if (index > 0 && index < sorted.length - 1) {
          m.moveTo(first.x + step * index, m.y);
        }
      });
    } else {
      const step = (last.y - first.y) / (sorted.length - 1);
      sorted.forEach((m, index) => {
        if (index > 0 && index < sorted.length - 1) {
          m.moveTo(m.x, first.y + step * index);
        }
      });
    }
    updateSelectionState(lf);
    scheduleEmit();
  }

  const TASK_OWNER_TYPES = new Set([
    'biz:activity',
    'bpmn:userTask',
    'bpmn:serviceTask',
    'bpmn:callActivity',
    'biz:review',
  ]);
  interface ValidationIssue {
    message: string;
    nodeId?: string;
    section?: string;
  }

  function collectArchitectureValidationIssues(lf: LogicFlow): ValidationIssue[] {
    const data: any = lf.getGraphRawData();
    const nodes: any[] = data?.nodes || [];
    const edges: any[] = data?.edges || [];
    const issues: ValidationIssue[] = [];
    const pushIssue = (message: string, nodeId?: string) => {
      issues.push({ message, nodeId, section: 'business' });
    };
    if (!nodes.length) {
      pushIssue('画布中尚未绘制任何节点');
      return issues;
    }
    const degree: Record<string, number> = {};
    edges.forEach((edge: any) => {
      if (edge.sourceNodeId) {
        degree[edge.sourceNodeId] = (degree[edge.sourceNodeId] || 0) + 1;
      }
      if (edge.targetNodeId) {
        degree[edge.targetNodeId] = (degree[edge.targetNodeId] || 0) + 1;
      }
    });
    const kpiRows = Array.isArray(props.flowKpiRows) ? props.flowKpiRows : [];
    const stageHasChild = new Set<string>();
    nodes.forEach((node: any) => {
      const parentStageId = String(node?.properties?.parentStageId || '').trim();
      if (parentStageId) stageHasChild.add(parentStageId);
    });
    const defaultNodeTexts = [
      '架构模块',
      '业务流程',
      '架构分组',
      '系统/应用',
      '数据对象',
      '数据存储',
      '绩效/KPI',
      'KPI',
      'KPI / 绩效指标',
      'KPI/绩效指标',
      '风险/控制点',
    ];
    const skipTypes = new Set<string>([
      ...Array.from(BASIC_SHAPE_TYPES),
      'biz:annotation',
      'pool',
      'lane',
    ]);
    nodes.forEach((node: any) => {
      const type = String(node?.type || '');
      if (skipTypes.has(type)) return;
      const nodeProps = node?.properties || {};
      const text = getNodeText(node);
      const label =
        text && !defaultNodeTexts.includes(text) ? text : getNodeTypeLabel(type) || node.id;
      if (type === 'biz:stage') {
        if (!text || text === '架构分组') {
          pushIssue(`【架构】架构分组「${label}」未命名`, node.id);
        }
        if (!stageHasChild.has(String(node.id))) {
          pushIssue(`【架构】架构分组「${label}」中暂无元素`, node.id);
        }
        return;
      }
      if (type === 'biz:archOrg') {
        const participantId = String(
          nodeProps.archParticipantId || nodeProps.participantId || '',
        ).trim();
        const participantName = String(
          nodeProps.archParticipantName || nodeProps.participantName || '',
        ).trim();
        if (!participantId && !participantName) {
          pushIssue(`【架构】组织/角色「${label}」尚未选择组织或角色`, node.id);
        } else if (!text || ['组织/角色', '组织', '角色'].includes(text)) {
          pushIssue(`【架构】组织/角色「${label}」未命名`, node.id);
        }
      } else if (!text || defaultNodeTexts.includes(text)) {
        pushIssue(`【架构】${getNodeTypeLabel(type)}「${label}」未命名或仍为默认名称`, node.id);
      }
      if (type === 'biz:activity' || type === 'biz:archProcess') {
        const hasOwner = !!String(
          nodeProps.ownerName || nodeProps.owner || nodeProps.ownerId || nodeProps.ownerCode || '',
        ).trim();
        const hasDept = !!String(
          nodeProps.deptName || nodeProps.dept || nodeProps.deptId || nodeProps.deptCode || '',
        ).trim();
        if (!hasOwner) {
          pushIssue(`【架构】${getNodeTypeLabel(type)}「${label}」未填写责任人`, node.id);
        }
        if (!hasDept) {
          pushIssue(`【架构】${getNodeTypeLabel(type)}「${label}」未填写责任部门`, node.id);
        }
      }
      if (type === 'biz:archProcess' && !String(nodeProps.boundFlowId || '').trim() && text) {
        const matched = currentArchitectureFlowOptions.value.filter(
          (item) =>
            String(item.name || '')
              .trim()
              .toLowerCase() === text.toLowerCase(),
        );
        if (matched.length === 1) {
          pushIssue(`【架构】业务流程「${label}」存在同名流程台账，可一键关联`, node.id);
        }
      }
      if (type === 'biz:system') {
        const hasSystem = !!String(
          nodeProps.systemId || nodeProps.systemName || nodeProps.system || '',
        ).trim();
        if (!hasSystem) {
          pushIssue(`【架构】系统/应用「${label}」未关联系统`, node.id);
        }
      }
      if (type === 'biz:dataObject' || type === 'biz:dataStore') {
        const hasSystem = !!String(
          nodeProps.systemId || nodeProps.systemName || nodeProps.system || '',
        ).trim();
        if (!hasSystem) {
          pushIssue(`【架构】${getNodeTypeLabel(type)}「${label}」未关联系统`, node.id);
        }
      }
      if (type === 'biz:rule' && !String(nodeProps.ruleCondition || '').trim()) {
        pushIssue(`【架构】业务规则/约束「${label}」未填写规则说明`, node.id);
      }
      if (type === 'biz:kpi') {
        const dictItemId = String(nodeProps.dictItemId || '').trim();
        const dictCode = String(nodeProps.dictCode || '').trim();
        const dictName = String(nodeProps.dictName || '').trim();
        const matched = kpiRows.some(
          (row: any) =>
            (dictItemId && String(row.dictItemId || row.id || '') === dictItemId) ||
            (dictCode && String(row.code || '') === dictCode) ||
            (!dictItemId && !dictCode && dictName && String(row.name || '') === dictName),
        );
        if (!dictItemId && !dictCode && !dictName) {
          pushIssue(`【架构】${props.kpiLabel}节点「${label}」未绑定指标`, node.id);
        } else if (!matched) {
          pushIssue(
            `【架构】${props.kpiLabel}节点「${label}」关联的指标尚未加入右侧${props.kpiLabel}`,
            node.id,
          );
        }
      }
      if (!degree[node.id]) {
        pushIssue(`【架构】节点「${label}」未连接任何关系`, node.id);
      }
    });
    return issues;
  }

  function collectValidationIssues(): ValidationIssue[] {
    const lf = lfInstance.value;
    if (!lf) return [];
    if (props.validationMode === 'architecture') {
      return collectArchitectureValidationIssues(lf);
    }
    if (props.validationMode !== 'business') {
      return [];
    }
    const data: any = lf.getGraphRawData();
    const nodes: any[] = data?.nodes || [];
    const edges: any[] = data?.edges || [];
    const issues: ValidationIssue[] = [];
    const pushIssue = (message: string, nodeId?: string) => {
      issues.push({ message, nodeId, section: getValidationIssueSection(message) });
    };
    if (!nodes.length) {
      pushIssue('画布中尚未绘制任何节点');
      return issues;
    }

    const degree: Record<string, number> = {};
    edges.forEach((edge: any) => {
      if (edge.sourceNodeId) {
        degree[edge.sourceNodeId] = (degree[edge.sourceNodeId] || 0) + 1;
      }
      if (edge.targetNodeId) {
        degree[edge.targetNodeId] = (degree[edge.targetNodeId] || 0) + 1;
      }
    });

    const placeholderTexts = [
      'text',
      '处理节点',
      '业务活动',
      '节点',
      '阶段名称',
      '输出物名称',
      '交付物名称',
      '表单/单据',
      '里程碑',
      '责任部门/角色',
      '评审活动',
      '泳池/流程参与方',
      '泳道',
      '泳道1',
      '用户任务',
      '服务任务',
      '排他网关',
      '网关',
      '并行网关',
      '包容网关',
      '子流程',
      '调用活动',
      '中间捕获事件',
      '中间抛出事件',
      '边界定时事件',
      '边界错误事件',
      '系统/应用',
      '数据对象',
      '数据存储',
      '业务规则/决策',
      '业务规则',
      '规则/决策',
      '风险/控制点',
      '业务规则/约束',
      '绩效/KPI',
      '注释说明',
    ];

    const nameMap = new Map<string, string[]>();
    nodes.forEach((node: any) => {
      const model: any = lf.getNodeModelById(node.id);
      const text = getNodeText(node);
      const label = text || node.id;
      const width = model?.width ?? node.properties?.width ?? 0;
      const height = model?.height ?? node.properties?.height ?? 0;
      if (!text) {
        pushIssue(`节点「${node.id}」未填写名称`, node.id);
      }
      if (!text && (width > 260 || height > 160)) {
        pushIssue(`节点「${node.id}」是超大空白节点，建议填写名称或删除/缩小`, node.id);
      }
      if (text && placeholderTexts.includes(text)) {
        pushIssue(`【命名】节点「${text}」仍为默认占位文案，请修改为业务名称`, node.id);
      }
      if (nodes.length > 1 && !degree[node.id] && !isNonFlowNode(node)) {
        pushIssue(`【连通性】节点「${label}」未连接任何连线，可能是孤立节点`, node.id);
      }
      if (text) {
        const list = nameMap.get(text) || [];
        list.push(node.id);
        nameMap.set(text, list);
      }
    });
    nameMap.forEach((ids, name) => {
      if (ids.length > 1) {
        pushIssue(`【命名】存在 ${ids.length} 个同名节点「${name}」，建议区分业务名称`, ids[0]);
      }
    });

    const hasBusinessActivity = nodes.some(
      (node: any) => node.type === 'biz:activity' || node.type === 'biz:review',
    );
    if (!hasBusinessActivity) {
      pushIssue('【结构】流程未使用业务活动元素，建议使用“业务活动/评审活动”表达业务流程');
    }

    const startNodes = nodes.filter(isStartNode);
    const endNodes = nodes.filter(isEndNode);
    // 业务流程不强制要求 BPMN 开始/结束事件，按业务活动连通性校验
    if (startNodes.length > 1) {
      pushIssue(`【结构】存在 ${startNodes.length} 个开始节点，建议只保留一个`, startNodes[0]?.id);
    }

    const flowEdges = edges.filter(isSequenceEdge);
    const adjacency: Record<string, string[]> = {};
    const reverseAdjacency: Record<string, string[]> = {};
    flowEdges.forEach((edge: any) => {
      if (edge.sourceNodeId && edge.targetNodeId) {
        (adjacency[edge.sourceNodeId] ||= []).push(edge.targetNodeId);
        (reverseAdjacency[edge.targetNodeId] ||= []).push(edge.sourceNodeId);
      }
    });
    const bfs = (starts: string[], graph: Record<string, string[]>) => {
      const visited = new Set<string>();
      const queue = [...starts];
      while (queue.length) {
        const current = queue.shift() as string;
        if (visited.has(current)) continue;
        visited.add(current);
        (graph[current] || []).forEach((next) => {
          if (!visited.has(next)) queue.push(next);
        });
      }
      return visited;
    };
    if (!startNodes.length && !endNodes.length && flowEdges.length) {
      const flowNodeIds = new Set<string>();
      flowEdges.forEach((edge: any) => {
        if (edge.sourceNodeId) flowNodeIds.add(edge.sourceNodeId);
        if (edge.targetNodeId) flowNodeIds.add(edge.targetNodeId);
      });
      const roots = Array.from(flowNodeIds).filter((id) => !(reverseAdjacency[id] || []).length);
      if (!roots.length) {
        pushIssue('【结构】业务流程缺少起始节点，建议从没有上游连线的业务活动开始');
      } else {
        const reachable = bfs(roots, adjacency);
        nodes.forEach((node: any) => {
          if (!flowNodeIds.has(node.id)) return;
          if (!reachable.has(node.id)) {
            pushIssue(
              `【连通性】节点「${getNodeText(node) || node.id}」无法从流程起始节点到达`,
              node.id,
            );
          }
        });
      }
    }
    if (startNodes.length) {
      const boundaryEventSeeds = nodes
        .filter(
          (n: any) =>
            n.type === 'bpmn:boundaryEvent' ||
            n.type === 'biz:boundaryTimerEvent' ||
            n.type === 'biz:boundaryErrorEvent',
        )
        .map((n: any) => n.id);
      const reachable = bfs(
        [...startNodes.map((n: any) => n.id), ...boundaryEventSeeds],
        adjacency,
      );
      nodes.forEach((node: any) => {
        if (isNonFlowNode(node) || isStartNode(node)) return;
        if (!reachable.has(node.id)) {
          pushIssue(`【连通性】节点「${getNodeText(node) || node.id}」无法从开始节点到达`, node.id);
        }
      });
    }
    if (endNodes.length) {
      const canReachEnd = bfs(
        endNodes.map((n: any) => n.id),
        reverseAdjacency,
      );
      nodes.forEach((node: any) => {
        if (isNonFlowNode(node) || isEndNode(node)) return;
        if (!canReachEnd.has(node.id)) {
          pushIssue(
            `【连通性】节点「${getNodeText(node) || node.id}」无法到达结束节点，可能存在死路或未结束的分支`,
            node.id,
          );
        }
      });
    }

    nodes.forEach((node: any) => {
      const label = getNodeText(node) || node.id;
      const props = node?.properties || {};
      if (isGatewayNode(node)) {
        const outgoing = flowEdges.filter((e: any) => e.sourceNodeId === node.id);
        const incoming = flowEdges.filter((e: any) => e.targetNodeId === node.id);
        if (outgoing.length < 2) {
          pushIssue(`【分支】网关「${label}」至少应有 2 条出线`, node.id);
        }
        if (isParallelGatewayNode(node)) {
          if (outgoing.length === 1 && incoming.length === 1) {
            pushIssue(`【分支】并行网关「${label}」只有一个入口和出口，未体现分流或汇聚`, node.id);
          }
        } else if (outgoing.length > 1) {
          const hasBranchDesc = outgoing.some(
            (e: any) => !!getEdgeText(e) || !!String(e?.properties?.condition || '').trim(),
          );
          if (!hasBranchDesc) {
            pushIssue(`【分支】网关「${label}」的多条分支缺少条件或分支说明`, node.id);
          }
        }
      }
      if (TASK_OWNER_TYPES.has(node.type)) {
        const executorType = String(props.executorType || inferExecutorType(node.type));
        const owner = String(props.ownerName || props.owner || '').trim();
        const ownerRole = String(props.ownerRoleName || '').trim();
        const system = String(props.systemName || props.system || '').trim();
        if (executorType !== 'system' && !owner && !ownerRole) {
          pushIssue(`【职责】${getNodeTypeLabel(node.type)}「${label}」未指定责任人/角色`, node.id);
        }
        if (executorType === 'system' && !system) {
          pushIssue(
            `【系统】${getNodeTypeLabel(node.type)}「${label}」为系统执行，请补充支撑系统`,
            node.id,
          );
        }
        if (executorType === 'hybrid' && !system) {
          pushIssue(
            `【协同】${getNodeTypeLabel(node.type)}「${label}」为人机协同，请补充支撑系统`,
            node.id,
          );
        }
      }
      if (
        ['bpmn:subProcess', 'biz:subProcess', 'bpmn:callActivity', 'biz:callActivity'].includes(
          String(node.type || ''),
        )
      ) {
        const isSubProcess = ['bpmn:subProcess', 'biz:subProcess'].includes(
          String(node.type || ''),
        );
        if (!String(props.boundFlowId || '').trim()) {
          pushIssue(
            `【流程绑定】${isSubProcess ? '子流程' : '调用活动'}「${label}」未关联${isSubProcess ? '子流程' : '被调用流程'}`,
            node.id,
          );
        }
      }
      if (
        node.type === 'biz:riskControl' &&
        String(props.riskType || '') === 'control' &&
        !String(props.controlOwnerName || props.controlOwner || '').trim() &&
        !String(props.controlRoleName || '').trim()
      ) {
        pushIssue(`【控制】风险控制点「${label}」未指定控制责任人/角色`, node.id);
      }
      if (node.type === 'biz:system') {
        const hasSystem = !!String(props.systemId || props.systemName || props.system || '').trim();
        if (!hasSystem) {
          pushIssue(`【系统】系统/应用「${label}」未关联实际系统`, node.id);
        }
      }
      if (node.type === 'biz:dataObject' || node.type === 'biz:dataStore') {
        const hasSystem = !!String(props.systemId || props.systemName || props.system || '').trim();
        if (!hasSystem) {
          pushIssue(`【数据】${getNodeTypeLabel(node.type)}「${label}」未关联系统`, node.id);
        }
      }
      if (node.type === 'bpmn:boundaryEvent') {
        const attachedTo = props.attachedToRef;
        const attachedTask = attachedTo
          ? nodes.find((item: any) => item.id === attachedTo && isTaskLikeType(item.type))
          : null;
        if (!attachedTask) {
          pushIssue(`【事件】边界事件「${label}」未挂载到任务/活动边界`, node.id);
        }
      }
      if (node.type === 'biz:archOrg') {
        const participantId = String(props.archParticipantId || props.participantId || '').trim();
        const participantName = String(
          props.archParticipantName || props.participantName || '',
        ).trim();
        if (!participantId && !participantName) {
          pushIssue(`【职责】组织/角色「${label}」尚未选择组织或角色`, node.id);
        } else if (
          !getNodeText(node) ||
          ['组织/角色', '组织', '角色'].includes(getNodeText(node))
        ) {
          pushIssue(`【职责】组织/角色「${label}」未命名`, node.id);
        }
      }
    });

    const reviewNodes = nodes.filter(
      (node: any) =>
        node.type === 'biz:review' ||
        node?.properties?.kind === 'review' ||
        (node.type === 'diamond' && /评审/.test(getNodeText(node))),
    );
    const deliverableNodes = nodes.filter(
      (node: any) => node.type === 'biz:deliverable' || node?.properties?.kind === 'deliverable',
    );
    if (reviewNodes.length > 0 && deliverableNodes.length === 0) {
      pushIssue('【评审】流程中存在评审活动，但未配置交付物节点', reviewNodes[0]?.id);
    }
    const deliverableNameSet = new Set(
      deliverableNodes.map((node: any) => getNodeText(node)).filter(Boolean),
    );
    reviewNodes.forEach((reviewNode: any) => {
      const props = reviewNode.properties || {};
      const label = getNodeText(reviewNode) || reviewNode.id;
      const linkedDeliverables = Array.isArray(props.reviewDeliverables)
        ? props.reviewDeliverables.map(String).filter(Boolean)
        : [];
      if (!linkedDeliverables.length) {
        pushIssue(`【评审】评审活动「${label}」未关联交付物`, reviewNode.id);
      } else {
        const missingDeliverables = linkedDeliverables.filter(
          (name: string) => !deliverableNameSet.has(name),
        );
        if (missingDeliverables.length) {
          pushIssue(
            `【评审】评审活动「${label}」关联的交付物「${missingDeliverables.join('、')}」未在流程图中配置`,
            reviewNode.id,
          );
        }
      }
      if (!String(props.reviewCriteria || '').trim()) {
        pushIssue(`【评审】评审活动「${label}」未填写评审通过标准`, reviewNode.id);
      }
    });
    // 普通节点多条出线分支条件校验
    nodes.forEach((node: any) => {
      if (isNonFlowNode(node) || isGatewayNode(node)) return;
      const outgoing = flowEdges.filter((edge: any) => edge.sourceNodeId === node.id);
      if (outgoing.length <= 1) return;
      const missingConditionEdges = outgoing.filter(
        (edge: any) => !getEdgeText(edge) && !String(edge?.properties?.condition || '').trim(),
      );
      if (missingConditionEdges.length) {
        pushIssue(
          `【分支】节点「${getNodeText(node) || node.id}」存在多条出线，其中 ${missingConditionEdges.length} 条缺少分支条件或连线说明`,
          node.id,
        );
      }
    });
    // 泳池重叠校验
    const pools: any[] = nodes.filter((node: any) => node?.type === 'pool');
    for (let i = 0; i < pools.length; i += 1) {
      for (let j = i + 1; j < pools.length; j += 1) {
        const a = pools[i];
        const b = pools[j];
        const modelA: any = lf.getNodeModelById(a.id);
        const modelB: any = lf.getNodeModelById(b.id);
        const aw = Number(modelA?.width ?? a.properties?.width ?? 0);
        const ah = Number(modelA?.height ?? a.properties?.height ?? 0);
        const bw = Number(modelB?.width ?? b.properties?.width ?? 0);
        const bh = Number(modelB?.height ?? b.properties?.height ?? 0);
        const ax = Number(modelA?.x ?? a.x ?? 0);
        const ay = Number(modelA?.y ?? a.y ?? 0);
        const bx = Number(modelB?.x ?? b.x ?? 0);
        const by = Number(modelB?.y ?? b.y ?? 0);
        const overlapX = Math.min(ax + aw / 2, bx + bw / 2) - Math.max(ax - aw / 2, bx - bw / 2);
        const overlapY = Math.min(ay + ah / 2, by + bh / 2) - Math.max(ay - ah / 2, by - bh / 2);
        if (overlapX > 8 && overlapY > 8) {
          pushIssue(
            `【泳池】泳池「${getNodeText(a) || a.id}」与泳池「${getNodeText(b) || b.id}」区域重叠，建议调整位置避免职责混淆`,
            a.id,
          );
        }
      }
    }
    nodes.forEach((node: any) => {
      if (node.type !== 'biz:riskControl') return;
      const props = node.properties || {};
      const label = getNodeText(node) || node.id;
      if (!props.institutionId && !props.clauseRef) {
        pushIssue(`【风险控制】控制点「${label}」未关联制度依据或条款`, node.id);
      }
    });
    nodes.forEach((node: any) => {
      if (node.type !== 'biz:rule') return;
      const props = node.properties || {};
      const label = getNodeText(node) || node.id;
      if (!String(props.ruleCondition || '').trim()) {
        pushIssue(`【业务规则】规则「${label}」未填写规则条件`, node.id);
      }
      if (!String(props.decisionResult || '').trim()) {
        pushIssue(`【业务规则】规则「${label}」未填写决策结果`, node.id);
      }
    });

    // 流程级治理校验：仅在业务流程编辑器传入表单快照时执行，避免只读预览产生误报
    const meta = props.flowMeta && typeof props.flowMeta === 'object' ? props.flowMeta : null;
    if (meta) {
      const metaText = (key: string) => String(meta[key] ?? '').trim();
      const metaDateText = (key: string) => {
        const value = meta[key];
        if (!value) return '';
        if (typeof value === 'object' && typeof value.format === 'function') {
          return value.format('YYYY-MM-DD');
        }
        return String(value).trim().slice(0, 10);
      };
      const pushFlowIssue = (message: string) => {
        issues.push({ message, section: 'business' });
      };
      const missingBasic: string[] = [];
      if (!metaText('descr')) missingBasic.push('流程描述');
      if (!metaText('objective')) missingBasic.push('流程目的');
      if (missingBasic.length) {
        pushFlowIssue(`【流程治理】${missingBasic.join('、')}未填写`);
      }
      const missingGovernance: string[] = [];
      if (!metaText('processType')) missingGovernance.push('流程类型');
      if (!metaText('processLevel')) missingGovernance.push('流程分级');
      if (!metaText('importance')) missingGovernance.push('重要程度');
      if (!metaText('maturity')) missingGovernance.push('流程成熟度');
      if (!metaDateText('effectiveDate')) missingGovernance.push('生效日期');
      if (missingGovernance.length) {
        pushFlowIssue(`【流程治理】流程分类与治理信息未完善：${missingGovernance.join('、')}`);
      }
      if (metaText('processLevel') === 'level3' && !metaText('nextProcess')) {
        pushFlowIssue('【流程治理】三级流程建议在“上下游流程说明”中标注所属上级流程');
      }
      if (!metaText('reviewCycleMonths') && !metaDateText('nextReviewDate')) {
        pushFlowIssue('【流程治理】评审周期和下次评审日期均未填写');
      }
      if (
        metaDateText('effectiveDate') &&
        metaDateText('nextReviewDate') &&
        metaDateText('nextReviewDate') < metaDateText('effectiveDate')
      ) {
        pushFlowIssue('【流程治理】下次评审日期早于生效日期');
      }
      const missingBoundary: string[] = [];
      if (!metaText('startActivity')) missingBoundary.push('开始活动');
      if (!metaText('endActivity')) missingBoundary.push('结束活动');
      if (!metaText('processStart')) missingBoundary.push('流程起点');
      if (!metaText('processEnd')) missingBoundary.push('流程终点');
      if (!metaText('inputInfo')) missingBoundary.push('流程输入信息');
      if (!metaText('outputInfo')) missingBoundary.push('流程输出信息');
      if (missingBoundary.length) {
        pushFlowIssue(`【流程边界】${missingBoundary.join('、')}未填写`);
      }

      const kpiRows = (Array.isArray(props.flowKpiRows) ? props.flowKpiRows : []).filter(
        (row: any) => row && (row.name || row.dictItemId || row.code),
      );
      if (metaText('processType') === 'core' && !kpiRows.length) {
        pushFlowIssue('【流程绩效】核心流程未配置流程 KPI');
      }
      kpiRows.forEach((row: any) => {
        const missingKpi: string[] = [];
        if (!String(row.targetValue || '').trim()) missingKpi.push('目标值');
        if (!String(row.frequency || '').trim()) missingKpi.push('统计频率');
        if (!String(row.owner || '').trim()) missingKpi.push('责任人');
        if (missingKpi.length) {
          const kpiName = String(row.name || row.code || '未命名 KPI').trim();
          pushFlowIssue(`【流程绩效】流程 KPI「${kpiName}」未填写：${missingKpi.join('、')}`);
        }
      });
      nodes.forEach((node: any) => {
        if (node.type !== 'biz:kpi') return;
        const nodeProps = node.properties || {};
        const label = getNodeText(node) || node.id;
        const dictItemId = String(nodeProps.dictItemId || '').trim();
        const dictCode = String(nodeProps.dictCode || '').trim();
        const dictName = String(nodeProps.dictName || '').trim();
        const matched = kpiRows.some(
          (row: any) =>
            (dictItemId && String(row.dictItemId || row.id || '') === dictItemId) ||
            (dictCode && String(row.code || '') === dictCode) ||
            (!dictItemId && !dictCode && dictName && String(row.name || '') === dictName),
        );
        if (!dictItemId && !dictCode && !dictName) {
          pushIssue(`【流程绩效】绩效/KPI 节点「${label}」未绑定 KPI`, node.id);
        } else if (!matched) {
          pushIssue(`【流程绩效】绩效/KPI 节点「${label}」关联的指标尚未加入右侧流程绩效`, node.id);
        }
      });

      const activityTypes = new Set([
        'biz:activity',
        'biz:review',
        'bpmn:userTask',
        'bpmn:serviceTask',
        'bpmn:subProcess',
        'bpmn:callActivity',
      ]);
      const activityNodes = nodes.filter((node: any) => activityTypes.has(String(node.type || '')));
      const activityIds = new Set(activityNodes.map((node: any) => node.id));
      const roots = activityNodes.filter(
        (node: any) =>
          !flowEdges.some(
            (edge: any) => edge.targetNodeId === node.id && activityIds.has(edge.sourceNodeId),
          ),
      );
      const leaves = activityNodes.filter(
        (node: any) =>
          !flowEdges.some(
            (edge: any) => edge.sourceNodeId === node.id && activityIds.has(edge.targetNodeId),
          ),
      );
      const namesOf = (list: any[]) => list.map((item) => getNodeText(item)).filter(Boolean);
      const matchesAny = (value: string, names: string[]) =>
        names.some((name) => name === value || name.includes(value) || value.includes(name));
      const startActivityText = metaText('startActivity');
      const endActivityText = metaText('endActivity');
      if (startActivityText) {
        const rootNames = namesOf(roots);
        if (rootNames.length && !matchesAny(startActivityText, rootNames)) {
          pushFlowIssue(
            `【流程边界】“开始活动”与画布起始活动不一致，当前起始活动：${rootNames.join('、')}`,
          );
        }
      }
      if (endActivityText) {
        const leafNames = namesOf(leaves);
        if (leafNames.length && !matchesAny(endActivityText, leafNames)) {
          pushFlowIssue(
            `【流程边界】“结束活动”与画布结束活动不一致，当前结束活动：${leafNames.join('、')}`,
          );
        }
      }
    }

    return issues;
  }

  function validateGraph(): string[] {
    return collectValidationIssues().map((item) => item.message);
  }

  function locateValidationIssue(issue: ValidationIssue) {
    const lf = lfInstance.value;
    if (!lf || !issue.nodeId) return;
    if (issue.section) {
      propSections.value = { ...propSections.value, [issue.section]: true };
      if (propPanelCollapsed.value) {
        propPanelCollapsed.value = false;
        setLfLocalStorage('propPanelCollapsed', false);
      }
    }
    selectNodeById(issue.nodeId);
    nextTick(() => {
      updateQuickAddPosition();
    });
  }

  function runValidation() {
    const issues = collectValidationIssues();
    validationIssueCount.value = issues.length;
    if (!issues.length) {
      Modal.success({
        title: isArchitectureMode.value ? '架构检查通过' : '规范检查通过',
        content: isArchitectureMode.value
          ? '未发现明显架构规范问题（命名、责任归属、流程台账关联、系统/KPI、分组与连通性）。'
          : '未发现明显规范问题（流程治理、边界、KPI、业务活动、执行方式、连通性、职责、命名、评审交付物）。',
      });
      return;
    }
    let modalInstance: any = null;
    const convertHandler = props.convertIssuesToImprovement;
    const content = h('div', { class: 'lf-validation-issue-wrap' }, [
      h(
        'div',
        { class: 'lf-validation-issue-tip' },
        issues.some((issue) => issue.nodeId)
          ? '点击带下划线的提示可定位并选中对应节点'
          : '请根据提示完善流程图',
      ),
      convertHandler
        ? h('div', { class: 'lf-validation-issue-actions' }, [
            h(
              Button,
              {
                size: 'small',
                type: 'primary',
                onClick: async () => {
                  try {
                    const result = await convertHandler(issues.map((issue) => ({ ...issue })));
                    if (result !== false) {
                      modalInstance?.destroy?.();
                    }
                  } catch (e) {
                    console.error('规范检查转改进项失败', e);
                  }
                },
              },
              () => '转为改进项',
            ),
          ])
        : null,
      h(
        'ul',
        { class: 'lf-validation-issue-list' },
        issues.map((issue, index) =>
          h('li', { key: index, class: { 'is-locatable': !!issue.nodeId } }, [
            issue.nodeId
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'lf-validation-issue-btn',
                    onClick: () => {
                      locateValidationIssue(issue);
                      modalInstance?.destroy?.();
                    },
                  },
                  issue.message,
                )
              : h('span', issue.message),
          ]),
        ),
      ),
    ]);
    modalInstance = Modal.info({
      title: `${isArchitectureMode.value ? '架构检查' : '流程规范检查'}（${issues.length} 项提示）`,
      width: 620,
      content,
    });
  }

  function applyGraphTemplate(title: string, template: { nodes: any[]; edges: any[] }) {
    const lf = lfInstance.value;
    if (!lf) return;
    const { nodes, edges } = lf.getGraphRawData();
    const doApply = () => {
      importNewData(template);
      nextTick(() => {
        emit('dataChanged', exportNewData());
      });
    };
    if (nodes?.length || edges?.length) {
      Modal.confirm({
        title: `应用${title}？`,
        content: '当前画布已有内容，应用模板将替换当前画布，是否继续？',
        okText: '应用模板',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: doApply,
      });
    } else {
      doApply();
    }
  }

  const quickTemplates = computed(() => {
    if (isArchitectureMode.value) return [];
    return [
      {
        title: '通用模板',
        icon: 'template-approval',
        tone: 'blue',
        action: () => applyGraphTemplate('通用模板', buildBusinessStarterTemplate()),
      },
      {
        title: '战略规划模板',
        icon: 'template-strategy',
        tone: 'blue',
        action: () => applyGraphTemplate('战略规划模板', buildStrategyBusinessTemplate()),
      },
      {
        title: '采购执行模板',
        icon: 'template-procurement',
        tone: 'indigo',
        action: () => applyGraphTemplate('采购执行模板', buildProcurementBusinessTemplate()),
      },
      {
        title: '问题整改模板',
        icon: 'template-rectification',
        tone: 'orange',
        action: () => applyGraphTemplate('问题整改模板', buildRectificationBusinessTemplate()),
      },
    ];
  });

  function scheduleEmit() {
    syncCanvasEmptyState();
    scheduleValidationRefresh();
    if (suppressEmit) return;
    if (emitTimer) clearTimeout(emitTimer);
    emitTimer = setTimeout(
      () => {
        const lf = lfInstance.value;
        if (!lf) return;
        const graphData = lf.getGraphRawData();
        emit('dataChanged', graphData);
        const globalDesigner = (window as any).lfDesigner;
        if (globalDesigner?.dataChangeCallback) {
          globalDesigner.dataChangeCallback(graphData);
        }
      },
      Math.max(0, props.timeout ?? 5000),
    );
  }

  function applyTheme(theme?: string) {
    const lf = lfInstance.value;
    const dark = getEffectiveTheme(theme) === 'dark';
    const mode = dark ? 'dark' : 'default';
    if (lf) {
      try {
        // bpmDark 供自定义节点模型在渲染时切换暗黑配色，不写入持久化节点数据；
        // edgeText 需显式覆盖 LogicFlow 暗黑主题的浅色背景，避免连线文字白底浅字看不清。
        lf.setTheme(
          {
            bpmDark: dark,
            edgeText: dark
              ? {
                  color: '#e5e6eb',
                  background: {
                    fill: '#2b2b2b',
                    stroke: '#3d3d3d',
                    strokeWidth: 1,
                    radius: 4,
                    wrapPadding: '2, 6',
                  },
                }
              : {
                  color: '#1d2129',
                  background: {
                    fill: '#ffffff',
                    stroke: '#e5e6eb',
                    strokeWidth: 1,
                    radius: 4,
                    wrapPadding: '2, 6',
                  },
                },
          } as any,
          mode,
        );
      } catch (e) {
        console.warn('set LogicFlow theme failed', e);
      }
    }
  }

  function applyEditable(editable: boolean) {
    const lf = lfInstance.value;
    if (!lf) return;
    if (!editable) {
      closeSelectionSelectMode();
      activeTool.value = 'select';
      resetConnectSource();
    }
    lf.updateEditConfig({
      isSilentMode: !editable,
      adjustEdge: editable,
      adjustEdgeStartAndEnd: editable,
      // false 表示允许拖动包括首尾在内的所有线段；true 会禁用首尾线段，导致单段直线（如驳回连线）无法拖动
      adjustEdgeMiddle: false,
      nodeTextEdit: editable,
      edgeTextEdit: editable,
      edgeTextDraggable: editable,
      hideAnchors: !editable,
      allowRotate: editable,
      allowResize: editable,
      stopMoveGraph: editable ? true : false,
    } as any);
    if (editable) {
      nextTick(() => setActiveTool(activeTool.value));
    }
  }

  function renderFromProps() {
    if (props.data) {
      importNewData(props.data);
    } else {
      importNewData({ nodes: [], edges: [] });
    }
  }

  function importNewData(data: any) {
    const lf = lfInstance.value;
    if (!lf) return;
    suppressEmit = true;
    try {
      const graphData = normalizeGraphData(data);
      lf.render(graphData as any);
      const fit = () => {
        const hasNodes = graphData.nodes && graphData.nodes.length > 0;
        if (hasNodes) {
          try {
            lf.fitView(40, 40);
          } catch (e) {
            lf.resetZoom();
            lf.translateCenter();
          }
        } else {
          lf.resetZoom();
          lf.translateCenter();
        }
        updateZoomPercent(lf);
      };
      fit();
      nextTick(() => {
        normalizePoolLayout(lf);
        syncAllStageMembershipStrict(lf);
        fit();
        syncBoundArchitectureFlowNodes();
        updateHistoryState(lf);
        updateSelectionState(lf);
        updateAttachmentBadges();
        scheduleMinimapSync();
        syncCanvasEmptyState(lf);
        scheduleValidationRefresh();
        suppressEmit = false;
      });
    } catch (e) {
      suppressEmit = false;
      console.error('import LogicFlow data failed', e);
    }
  }

  function exportNewData() {
    const lf = lfInstance.value;
    if (!lf) return { nodes: [], edges: [] };
    return lf.getGraphRawData();
  }

  function toggleTheme(theme?: string) {
    const nextTheme = theme || (isDark.value ? 'light' : 'dark');
    applyTheme(nextTheme);
  }

  function toggleLang(_lang?: string) {
    // LogicFlow 2.x 本身无内置多语言面板，保留方法兼容旧调用
  }

  function togglePanel(state?: boolean) {
    if (typeof state === 'boolean') {
      panelVisible.value = state;
    } else {
      panelVisible.value = !panelVisible.value;
    }
  }

  function toggleMinimap(status?: boolean) {
    if (typeof status === 'boolean') {
      minimapVisible.value = status;
    } else {
      minimapVisible.value = !minimapVisible.value;
    }
    setLfLocalStorage('minimap', minimapVisible.value);
    syncMinimap(minimapVisible.value);
  }

  function syncMinimap(show: boolean) {
    if (!show) {
      stopMinimapDrag();
      return;
    }
    nextTick(() => scheduleMinimapRefresh());
  }

  function stopMinimapDrag() {
    if (!minimapDragging) return;
    minimapDragging = false;
    minimapDragSnapshot = null;
    window.removeEventListener('pointermove', handleMinimapPointerMove);
    window.removeEventListener('pointerup', handleMinimapPointerUp);
    window.removeEventListener('pointercancel', handleMinimapPointerUp);
  }

  /**
   * 小地图使用轻量 SVG 直接绘制节点/连线缩略图，不再嵌套第二个 LogicFlow 实例，
   * 避免深色主题下画布背景与节点颜色互相覆盖导致看不清。
   */
  function getMinimapViewportBounds(lf: any) {
    const transform = lf.getTransform?.() || {};
    const scaleX = Math.max(Number(transform.SCALE_X) || 1, 0.001);
    const scaleY = Math.max(Number(transform.SCALE_Y) || 1, 0.001);
    const translateX = Number(transform.TRANSLATE_X) || 0;
    const translateY = Number(transform.TRANSLATE_Y) || 0;
    const graphWidth = Number(lf.graphModel?.width) || 0;
    const graphHeight = Number(lf.graphModel?.height) || 0;
    return {
      left: -translateX / scaleX,
      top: -translateY / scaleY,
      right: (-translateX + graphWidth) / scaleX,
      bottom: (-translateY + graphHeight) / scaleY,
    };
  }

  function collectMinimapGeometry(lf: any) {
    const graph = lf.graphModel;
    return collectMinimapWorldGeometry(graph?.nodes, graph?.edges);
  }

  function mapMinimapViewport(lf: any, snapshot: MinimapSnapshot) {
    const view = getMinimapViewportBounds(lf);
    const { bounds, scale, offsetX, offsetY } = snapshot;
    return {
      x: (view.left - bounds.left) * scale + offsetX,
      y: (view.top - bounds.top) * scale + offsetY,
      width: Math.max((view.right - view.left) * scale, 4),
      height: Math.max((view.bottom - view.top) * scale, 4),
    };
  }

  function refreshMinimap() {
    const lf: any = lfInstance.value;
    if (!lf || !minimapVisible.value || !minimapRef.value) return;
    // 拖动小地图期间固定映射关系，避免视口越界时缩略图整体跳动
    if (minimapDragging && minimapDragSnapshot) {
      minimapSnapshot.value = {
        ...minimapDragSnapshot,
        viewport: mapMinimapViewport(lf, minimapDragSnapshot),
      };
      return;
    }
    const view = getMinimapViewportBounds(lf);
    const { worldNodes, worldEdges } = collectMinimapGeometry(lf);
    const snapshot: MinimapSnapshotGeometry = buildMinimapSnapshot(
      worldNodes as any,
      worldEdges,
      view,
      MINIMAP_WIDTH,
      MINIMAP_HEIGHT,
    );
    minimapSnapshot.value = snapshot;
  }

  function scheduleMinimapRefresh() {
    if (!minimapVisible.value || minimapRefreshRaf !== undefined) return;
    minimapRefreshRaf = window.requestAnimationFrame(() => {
      minimapRefreshRaf = undefined;
      refreshMinimap();
    });
  }

  function focusMinimapAt(event: PointerEvent, snapshot: MinimapSnapshot) {
    const lf: any = lfInstance.value;
    const el = minimapRef.value;
    if (!lf || !el || !snapshot.scale) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const pointerX = ((event.clientX - rect.left) / rect.width) * MINIMAP_WIDTH;
    const pointerY = ((event.clientY - rect.top) / rect.height) * MINIMAP_HEIGHT;
    lf.focusOn({
      coordinate: {
        x: (pointerX - snapshot.offsetX) / snapshot.scale + snapshot.bounds.left,
        y: (pointerY - snapshot.offsetY) / snapshot.scale + snapshot.bounds.top,
      },
    });
  }

  function handleMinimapPointerDown(event: PointerEvent) {
    if (event.button !== 0 || !minimapSnapshot.value.scale) return;
    event.preventDefault();
    event.stopPropagation();
    const snapshot = minimapSnapshot.value;
    minimapDragging = true;
    minimapDragSnapshot = snapshot;
    window.addEventListener('pointermove', handleMinimapPointerMove);
    window.addEventListener('pointerup', handleMinimapPointerUp);
    window.addEventListener('pointercancel', handleMinimapPointerUp);
    focusMinimapAt(event, snapshot);
    scheduleMinimapRefresh();
  }

  function handleMinimapPointerMove(event: PointerEvent) {
    const snapshot = minimapDragSnapshot;
    if (!minimapDragging || !snapshot) return;
    event.preventDefault();
    focusMinimapAt(event, snapshot);
    scheduleMinimapRefresh();
  }

  function handleMinimapPointerUp() {
    if (!minimapDragging) return;
    stopMinimapDrag();
    scheduleMinimapRefresh();
  }

  // 延迟同步小地图，避免打开编辑弹窗时阻塞首屏渲染
  function scheduleMinimapSync() {
    if (minimapSyncTimer) {
      clearTimeout(minimapSyncTimer);
    }
    minimapSyncTimer = setTimeout(() => {
      minimapSyncTimer = undefined;
      syncMinimap(minimapVisible.value);
    }, 80);
  }

  function zoomIn() {
    // LogicFlow: zoom(true) 放大，zoom() / zoom(false) 缩小
    lfInstance.value?.zoom(true);
    updateZoomPercent();
  }

  function zoomOut() {
    lfInstance.value?.zoom();
    updateZoomPercent();
  }

  function resetZoom() {
    lfInstance.value?.resetZoom();
    lfInstance.value?.translateCenter();
    updateZoomPercent();
  }

  function fitView() {
    const lf = lfInstance.value;
    if (!lf) return;
    try {
      lf.fitView(40, 40);
    } catch (e) {
      lf.resetZoom();
      lf.translateCenter();
    }
    updateZoomPercent();
  }

  function undo() {
    const lf = lfInstance.value;
    if (!lf) return;
    lf.undo();
    nextTick(() => {
      updateSelectionState(lf);
      updateHistoryState(lf);
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
      syncCanvasEmptyState(lf);
    });
  }

  function redo() {
    const lf = lfInstance.value;
    if (!lf) return;
    lf.redo();
    nextTick(() => {
      updateSelectionState(lf);
      updateHistoryState(lf);
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
      syncCanvasEmptyState(lf);
    });
  }

  function showUndoToast(text: string) {
    undoToast.value = { text };
    if (undoToastTimer) clearTimeout(undoToastTimer);
    undoToastTimer = window.setTimeout(() => {
      undoToast.value = null;
      undoToastTimer = undefined;
    }, 5000);
  }

  function dismissUndoToast() {
    undoToast.value = null;
    if (undoToastTimer) {
      clearTimeout(undoToastTimer);
      undoToastTimer = undefined;
    }
  }

  function handleUndoFromToast() {
    dismissUndoToast();
    undo();
  }

  function syncCanvasEmptyState(lf = lfInstance.value) {
    if (!lf) return;
    const raw = lf.getGraphRawData?.();
    canvasEmpty.value = !(raw?.nodes?.length || raw?.edges?.length);
  }

  function applyStarterTemplateFromEmpty() {
    applyGraphTemplate('通用模板', buildBusinessStarterTemplate());
  }

  function addArchitectureModuleFromEmpty() {
    addNode(architectureModulePaletteItem);
  }

  function duplicateSelectedNodes() {
    const lf = lfInstance.value;
    if (!lf || !props.editable) return;
    const models = getSelectedNodeModels().filter(
      (model: any) =>
        model &&
        model.type !== 'pool' &&
        model.type !== 'lane' &&
        model.type !== 'bpmn:boundaryEvent' &&
        model.type !== 'biz:boundaryTimerEvent' &&
        model.type !== 'biz:boundaryErrorEvent' &&
        !isStageNode(model),
    );
    if (!models.length) return;
    nodeMoreMenuOpen.value = false;
    let lastId = '';
    models.forEach((model: any) => {
      const cloned: any = (lf as any).cloneNode?.(model.id);
      if (cloned?.id) lastId = cloned.id;
    });
    if (lastId) {
      ensureNodeVisible(lf, lastId);
    }
    updateSelectionState(lf);
    focusNodeTextInput();
    scheduleEmit();
    syncCanvasEmptyState(lf);
  }

  function deleteSelected() {
    const lf = lfInstance.value;
    if (!lf) return;
    closeQuickAddMenu();
    nodeMoreMenuOpen.value = false;
    convertMenuOpen.value = false;
    const { nodes, edges } = lf.getSelectElements();
    const protectedNodes = (nodes || []).filter(
      (node: any) => node?.type === 'pool' || node?.type === 'lane',
    );
    const deletableNodes = (nodes || []).filter(
      (node: any) => node?.type !== 'pool' && node?.type !== 'lane',
    );
    const deletedCount = (deletableNodes?.length || 0) + (edges?.length || 0);
    deleteToastSuppressed = true;
    try {
      edges?.forEach((edge: any) => lf.deleteEdge(edge.id));
      deletableNodes.forEach((node: any) => lf.deleteNode(node.id));
    } finally {
      deleteToastSuppressed = false;
    }
    if (deletedCount > 0) {
      lf.clearSelectElements?.();
      updateSelectionState(lf);
      updatePoolResizeHandles();
      nextTick(() => {
        updateQuickAddPosition();
        updateAttachmentBadges();
        scheduleMinimapRefresh();
        syncCanvasEmptyState(lf);
      });
      scheduleEmit();
      showUndoToast(`已删除 ${deletedCount} 项`);
    }
    if (protectedNodes.length > 0) {
      createMessage.info('泳池/泳道请在右侧“泳池/泳道设置”中确认删除');
    }
  }

  function handleQuickDelete() {
    nodeMoreMenuOpen.value = false;
    deleteSelected();
  }

  function clearCanvas() {
    const lf = lfInstance.value;
    if (!lf) return;
    const { nodes, edges } = lf.getGraphRawData();
    if (!nodes?.length && !edges?.length) return;
    Modal.confirm({
      title: '确认清空画布？',
      content: '清空后当前画布中的节点和连线将被删除（可撤销恢复）。',
      okText: '清空',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        deleteToastSuppressed = true;
        try {
          lf.clearData();
        } finally {
          deleteToastSuppressed = false;
        }
        nextTick(() => {
          syncCanvasEmptyState(lf);
          updateSelectionState(lf);
          updateAttachmentBadges();
        });
        showUndoToast('已清空画布');
      },
    });
  }

  function downloadBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function exportImage() {
    const lf = lfInstance.value;
    if (!lf) return;
    try {
      const fileType = 'png';
      const res: any = await (lf as any).getSnapshotBase64('#ffffff', fileType);
      if (res?.data) {
        const link = document.createElement('a');
        link.href = res.data;
        link.download = `${props.fileName || 'Process'}.${fileType}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (e) {
      console.error('export LogicFlow image failed', e);
    }
  }

  /**
   * 获取流程图完整快照（白底 PNG），供流程说明书导出 Word 使用
   */
  async function getDiagramSnapshot() {
    const lf = lfInstance.value;
    if (!lf || typeof (lf as any).getSnapshotBase64 !== 'function') return null;
    try {
      const res: any = await (lf as any).getSnapshotBase64('#ffffff', 'png', {
        fileType: 'png',
        backgroundColor: '#ffffff',
        padding: 40,
        safetyFactor: 1.1,
        safetyMargin: 20,
      });
      if (!res?.data) return null;
      return {
        data: String(res.data),
        width: Number(res.width) || 0,
        height: Number(res.height) || 0,
      };
    } catch (e) {
      console.error('get LogicFlow snapshot failed', e);
      return null;
    }
  }

  function exportJson() {
    const data = exportNewData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `${props.fileName || 'Process'}.json`);
  }

  function getCanvasCenterPoint() {
    const lf = lfInstance.value;
    const el = canvasRef.value;
    if (!lf || !el) return { x: 400, y: 250 };
    const rect = el.getBoundingClientRect();
    const point: any = lf.getPointByClient(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return point?.canvasOverlayPosition || point?.domOverlayPosition || { x: 400, y: 250 };
  }

  function toggleAutoConnectOnAdd() {
    autoConnectOnAdd.value = !autoConnectOnAdd.value;
    setLfLocalStorage('autoConnectOnAdd', autoConnectOnAdd.value);
  }

  function refreshValidationSummary() {
    if (props.validationMode !== 'business' && props.validationMode !== 'architecture') {
      validationIssueCount.value = 0;
      return;
    }
    validationIssueCount.value = collectValidationIssues().length;
  }

  function scheduleValidationRefresh() {
    if (validationRefreshTimer) clearTimeout(validationRefreshTimer);
    // 节点越多规范检查耗时越高，自动延长防抖，避免大图编辑时频繁触发
    const nodeCount = (lfInstance.value as any)?.graphModel?.nodes?.length || 0;
    const delay = nodeCount > 150 ? 520 : nodeCount > 80 ? 360 : 220;
    validationRefreshTimer = window.setTimeout(() => {
      validationRefreshTimer = undefined;
      refreshValidationSummary();
    }, delay);
  }

  function openNodeSearch() {
    const lf = lfInstance.value;
    if (!lf) return;
    const nodes: any[] = (lf as any).graphModel?.nodes || [];
    const stageNameMap = new Map<string, string>();
    nodes.forEach((node: any) => {
      if (isStageNode(node)) {
        stageNameMap.set(String(node.id), getNodeText(node) || String(node.id));
      }
    });
    nodeSearchCandidates.value = nodes
      .filter((node: any) => {
        const type = String(node?.type || '');
        return type !== 'pool' && type !== 'lane' && !!getNodeText(node);
      })
      .map((node: any) => {
        const parentStageId = String(node?.properties?.parentStageId || '');
        return {
          id: String(node.id),
          name: getNodeText(node),
          typeLabel: getNodeTypeLabel(node.type),
          stageName: parentStageId ? stageNameMap.get(parentStageId) || '' : '',
        };
      });
    nodeSearchKeyword.value = '';
    nodeSearchOpen.value = true;
    nextTick(() => {
      const inputRef = nodeSearchInputRef.value;
      const inputEl = inputRef?.input || inputRef?.$el?.querySelector?.('input') || inputRef?.$el;
      inputEl?.focus?.();
      inputEl?.select?.();
    });
  }

  function closeNodeSearch() {
    nodeSearchOpen.value = false;
    nodeSearchKeyword.value = '';
  }

  function locateFirstNodeSearchResult() {
    const first = nodeSearchResults.value[0];
    if (first) locateNodeSearchResult(first);
  }

  function locateNodeSearchResult(item: { id: string }) {
    if (!item?.id) return;
    closeNodeSearch();
    selectNodeById(item.id);
  }

  function getEdgeMidpointHtmlPoint(lf: LogicFlow, edgeId: string) {
    const model: any = lf.getEdgeModelById(edgeId);
    const transformModel: any = (lf as any).graphModel?.transformModel;
    if (!model || !transformModel?.CanvasPointToHtmlPoint) return null;
    const points: any[] = model.pointsList || model.getData?.()?.pointsList || [];
    let midPoint: any = null;
    if (points.length >= 2) {
      const segments: Array<{ start: any; end: any; length: number }> = [];
      let total = 0;
      for (let i = 0; i < points.length - 1; i += 1) {
        const start = points[i];
        const end = points[i + 1];
        const length = Math.hypot(Number(end.x) - Number(start.x), Number(end.y) - Number(start.y));
        segments.push({ start, end, length });
        total += length;
      }
      let remain = total / 2;
      for (const segment of segments) {
        if (remain <= segment.length || segment === segments[segments.length - 1]) {
          const ratio = segment.length > 0 ? remain / segment.length : 0;
          midPoint = {
            x: Number(segment.start.x) + (Number(segment.end.x) - Number(segment.start.x)) * ratio,
            y: Number(segment.start.y) + (Number(segment.end.y) - Number(segment.start.y)) * ratio,
          };
          break;
        }
        remain -= segment.length;
      }
    } else {
      const start = model.startPoint || points[0];
      const end = model.endPoint || points[points.length - 1];
      if (!start || !end) return null;
      midPoint = {
        x: (Number(start.x) + Number(end.x)) / 2,
        y: (Number(start.y) + Number(end.y)) / 2,
      };
    }
    if (!midPoint) return null;
    const [htmlX, htmlY] = transformModel.CanvasPointToHtmlPoint([midPoint.x, midPoint.y]);
    return { x: Number(htmlX), y: Number(htmlY), canvasX: midPoint.x, canvasY: midPoint.y };
  }

  function updateEdgeToolsPosition() {
    const lf = lfInstance.value;
    const edge = selectedEdge.value;
    if (!lf || !edge?.id) return;
    const mid = getEdgeMidpointHtmlPoint(lf, edge.id);
    const wrapEl = canvasRef.value?.parentElement;
    if (!mid || !wrapEl) return;
    const toolWidth = edgeToolsRef.value?.offsetWidth || 118;
    const toolHeight = edgeToolsRef.value?.offsetHeight || 32;
    const visibleRight = getCanvasVisibleRight(wrapEl);
    const maxLeft = Math.max(8, visibleRight - toolWidth);
    const maxTop = Math.max(8, wrapEl.clientHeight - toolHeight - 8);
    const left = Math.min(Math.max(8, mid.x - toolWidth / 2), maxLeft);
    const top = Math.min(Math.max(8, mid.y - toolHeight / 2), maxTop);
    edgeToolsPosition.value = { left, top };
    edgeToolsMenuLeft.value = left + 180 > visibleRight;
  }

  function insertNodeOnSelectedEdge(edgeId?: string) {
    const targetEdgeId = edgeId || selectedEdge.value?.id;
    if (!targetEdgeId) return;
    insertNodeOnEdgeById(targetEdgeId);
  }

  function insertNodeOnEdgeById(edgeId: string) {
    const lf = lfInstance.value;
    if (!lf || !props.editable) return;
    const edgeModel: any = lf.getEdgeModelById(edgeId);
    if (!edgeModel) return;
    const edgeData: any = edgeModel.getData?.() || edgeModel;
    const sourceNodeId = edgeData.sourceNodeId;
    const targetNodeId = edgeData.targetNodeId;
    if (!sourceNodeId || !targetNodeId) return;
    const mid = getEdgeMidpointHtmlPoint(lf, edgeId);
    if (!mid) return;
    const sourceModel: any = lf.getNodeModelById(sourceNodeId);
    const sourceProps = sourceModel?.properties || {};
    const parentStageId =
      sourceProps.parentStageId || lf.getNodeModelById(targetNodeId)?.properties?.parentStageId;
    const newNode: any = lf.addNode({
      type: 'biz:activity',
      x: mid.canvasX,
      y: mid.canvasY,
      text: '业务活动',
      properties: {
        width: 140,
        height: 56,
        radius: 6,
        executorType: sourceProps.executorType || 'human',
        owner: '',
        dept: sourceProps.dept || '',
        system: '',
        sla: sourceProps.sla || '',
        remark: '',
        parentStageId: parentStageId || undefined,
        style: {
          fill: '#ffffff',
          stroke: '#0096F5',
          strokeWidth: 1.6,
        },
      },
    });
    if (!newNode?.id) return;
    const edgeProps = {
      ...(edgeData.properties || {}),
      id: undefined,
      startPoint: undefined,
      endPoint: undefined,
      pointsList: undefined,
      sourceAnchorId: undefined,
      targetAnchorId: undefined,
    };
    const oldToastState = deleteToastSuppressed;
    deleteToastSuppressed = true;
    try {
      lf.deleteEdge(edgeId);
    } finally {
      deleteToastSuppressed = oldToastState;
    }
    lf.addEdge({
      type: edgeData.type || 'polyline',
      sourceNodeId: sourceNodeId,
      targetNodeId: newNode.id,
      properties: { ...edgeProps },
    });
    lf.addEdge({
      type: edgeData.type || 'polyline',
      sourceNodeId: newNode.id,
      targetNodeId: targetNodeId,
      properties: { ...edgeProps },
    });
    updateStageMembership(lf, newNode.id);
    lf.clearSelectElements();
    lf.selectElementById(newNode.id);
    updateSelectionState(lf);
    ensureNodeVisible(lf, newNode.id);
    focusNodeTextInput();
    scheduleEmit();
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
  }

  function updateQuickAddPosition() {
    const lf = lfInstance.value;
    const node = selectedNode.value;
    if (!lf || !node?.id) return;
    const model: any = lf.getNodeModelById(node.id);
    const transformModel = (lf as any).graphModel?.transformModel;
    if (!model || !transformModel?.CanvasPointToHtmlPoint) return;
    const [rightAnchorX, htmlY] = transformModel.CanvasPointToHtmlPoint([
      model.x + model.width / 2,
      model.y,
    ]);
    const [leftAnchorX] = transformModel.CanvasPointToHtmlPoint([
      model.x - model.width / 2,
      model.y,
    ]);
    const wrapEl = canvasRef.value?.parentElement;
    // 节点快捷操作栏：主要按钮 + 更多菜单，横排轻量胶囊
    const toolWidth = quickAddRef.value?.offsetWidth || 112;
    const toolHeight = quickAddRef.value?.offsetHeight || 30;
    const visibleRight = wrapEl ? getCanvasVisibleRight(wrapEl) : Number.MAX_SAFE_INTEGER;
    const maxLeft = wrapEl ? Math.max(8, visibleRight - toolWidth) : Number.MAX_SAFE_INTEGER;
    const maxTop = wrapEl
      ? Math.max(8, wrapEl.clientHeight - toolHeight - 8)
      : Number.MAX_SAFE_INTEGER;
    const gap = 12;
    let left = Number(rightAnchorX) + gap;
    if (wrapEl && left + toolWidth > visibleRight) {
      // 右侧空间不足时，优先移到节点左侧，避免压在属性面板上
      const leftSide = Number(leftAnchorX) - gap - toolWidth;
      left = leftSide >= 8 ? leftSide : maxLeft;
    }
    left = Math.min(Math.max(8, left), maxLeft);
    const top = Math.min(Math.max(8, Number(htmlY) - toolHeight / 2), maxTop);
    quickAddPosition.value = { left, top };
    quickAddMenuLeft.value = wrapEl ? left + 200 > visibleRight : false;
  }

  function closeQuickAddMenu() {
    quickAddMenuOpen.value = false;
    quickAddKeyword.value = '';
  }

  function toggleQuickAddMenu() {
    if (!quickAddVisible.value) return;
    nodeMoreMenuOpen.value = false;
    convertMenuOpen.value = false;
    quickAddMenuOpen.value = !quickAddMenuOpen.value;
    quickAddKeyword.value = '';
    if (quickAddMenuOpen.value) {
      nextTick(() => {
        const inputRef = quickAddSearchRef.value;
        const inputEl = inputRef?.input || inputRef?.$el?.querySelector?.('input') || inputRef?.$el;
        inputEl?.focus?.();
      });
    }
  }

  function toggleNodeMoreMenu() {
    if (!nodeToolsVisible.value) return;
    closeQuickAddMenu();
    convertMenuOpen.value = false;
    nodeMoreMenuOpen.value = !nodeMoreMenuOpen.value;
  }

  function openConvertMenuFromMore() {
    nodeMoreMenuOpen.value = false;
    if (!canConvertSelectedNode.value) return;
    closeQuickAddMenu();
    convertMenuOpen.value = true;
  }

  function handleDuplicateNodeFromMenu() {
    nodeMoreMenuOpen.value = false;
    duplicateSelectedNodes();
  }

  function editSelectedNodeText() {
    nodeMoreMenuOpen.value = false;
    const lf = lfInstance.value;
    const nodeId = selectedNode.value?.id;
    if (!lf || !nodeId) return;
    (lf as any).graphModel?.editText?.(nodeId);
  }

  function addQuickNextNode(option: PaletteItem) {
    const sourceNodeId = selectedNode.value?.id;
    if (!sourceNodeId) return;
    closeQuickAddMenu();
    addNode(option, { sourceNodeId, autoConnect: true });
  }

  function addFirstQuickNextOption() {
    const option = filteredQuickAddOptions.value[0];
    if (option) {
      addQuickNextNode(option);
    }
  }

  function convertSelectedNode(option: PaletteItem) {
    const lf = lfInstance.value;
    const current = selectedNode.value;
    convertMenuOpen.value = false;
    if (!lf || !current?.id) return;
    if (option.type === current.type) return;
    const nodeId = current.id;
    const graphModel: any = (lf as any).graphModel;
    const oldModel: any = lf.getNodeModelById(nodeId);
    if (!oldModel || oldModel.type === 'pool' || oldModel.type === 'lane') return;
    const Model = graphModel?.getModel?.(option.type);
    if (!Model) {
      console.warn('未找到目标组件模型', option.type);
      return;
    }
    const oldData = oldModel.getData?.() || current;
    const oldProps: Record<string, any> = { ...(oldModel.properties || {}) };
    const textValue = getNodeText(oldData);

    const targetProps: Record<string, any> = { ...(option.properties || {}) };
    [
      'owner',
      'ownerId',
      'ownerCode',
      'ownerName',
      'ownerRoleId',
      'ownerRoleCode',
      'ownerRoleName',
      'dept',
      'deptId',
      'deptCode',
      'deptName',
      'deptFullName',
      'system',
      'systemId',
      'systemCode',
      'systemName',
      'controlOwner',
      'controlOwnerId',
      'controlOwnerCode',
      'controlOwnerName',
      'controlRoleId',
      'controlRoleCode',
      'controlRoleName',
      'institutionId',
      'institutionName',
      'institutionCode',
      'clauseRef',
      'controlRequirement',
      'controlEvidence',
      'sla',
      'remark',
      'parent',
      'ruleType',
      'ruleSource',
      'ruleSourceId',
      'ruleSourceCode',
      'ruleCondition',
      'decisionResult',
      'riskType',
      'riskLevel',
      'controlMode',
      'controlFrequency',
      'attachments',
    ].forEach((key) => {
      if (oldProps[key] !== undefined && oldProps[key] !== '') {
        targetProps[key] = oldProps[key];
      }
    });
    if (
      option.type === 'bpmn:intermediateCatchEvent' ||
      option.type === 'bpmn:intermediateThrowEvent'
    ) {
      targetProps.eventType = oldProps.eventType || option.properties?.eventType || 'message';
    }
    if (oldProps.parentStageId && option.type !== 'biz:stage') {
      targetProps.parentStageId = oldProps.parentStageId;
    }
    const activityTypes = new Set([
      'biz:activity',
      'bpmn:userTask',
      'bpmn:serviceTask',
      'bpmn:subProcess',
      'bpmn:callActivity',
    ]);
    if (activityTypes.has(option.type) && activityTypes.has(String(oldModel.type))) {
      targetProps.width = Math.max(40, Math.round(Number(oldModel.width) || 140));
      targetProps.height = Math.max(30, Math.round(Number(oldModel.height) || 60));
    }

    if (oldModel.type === 'biz:stage') {
      (graphModel.nodes || []).forEach((node: any) => {
        if (node.id !== nodeId && node.properties?.parentStageId === nodeId) {
          clearNodeProperty(lf, node.id, 'parentStageId');
        }
      });
    }

    const targetIsTaskLike = isTaskLikeType(option.type);
    if (!targetIsTaskLike) {
      (graphModel.nodes || []).forEach((node: any) => {
        if (node.type === 'bpmn:boundaryEvent' && node.properties?.attachedToRef === nodeId) {
          clearNodeProperty(lf, node.id, 'attachedToRef');
          clearNodeProperty(lf, node.id, 'parentStageId');
        }
      });
    }

    const nodeData: any = {
      id: nodeId,
      type: option.type,
      x: oldData.x,
      y: oldData.y,
      text: textValue,
      properties: targetProps,
    };
    if (oldData.rotate) nodeData.rotate = oldData.rotate;

    const newNodeModel = new Model(nodeData, graphModel);
    const index = (graphModel.nodes || []).findIndex((node: any) => node.id === nodeId);
    if (index < 0) return;
    graphModel.nodes.splice(index, 1, newNodeModel);
    if (graphModel.nodeModelMap?.set) graphModel.nodeModelMap.set(nodeId, newNodeModel);
    if (graphModel.elementsModelMap?.set) graphModel.elementsModelMap.set(nodeId, newNodeModel);

    const edges: any[] =
      graphModel.getNodeEdges?.(nodeId) ||
      (graphModel.edges || []).filter(
        (edge: any) => edge.sourceNodeId === nodeId || edge.targetNodeId === nodeId,
      );
    edges.forEach((edge: any) => {
      if (edge.sourceNodeId === nodeId && edge.startPoint) {
        const point = getNodeAnchorPosition(
          newNodeModel,
          edge.startPoint,
          newNodeModel.width,
          newNodeModel.height,
        );
        edge.updateStartPoint?.(point);
      }
      if (edge.targetNodeId === nodeId && edge.endPoint) {
        const point = getNodeAnchorPosition(
          newNodeModel,
          edge.endPoint,
          newNodeModel.width,
          newNodeModel.height,
        );
        edge.updateEndPoint?.(point);
      }
    });

    if (option.type !== 'biz:stage') {
      updateStageMembership(lf, nodeId);
    }
    lf.clearSelectElements();
    lf.selectElementById(nodeId);
    if (option.type === 'biz:stage') {
      nextTick(() => syncAllStageMembership(lf));
    }
    updateSelectionState(lf);
    ensureNodeVisible(lf, nodeId);
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
    });
    scheduleEmit();
  }

  function resetConnectSource() {
    connectSourceNodeId.value = null;
    connectSourceLabel.value = '';
  }

  function closeSelectionSelectMode() {
    const lf: any = lfInstance.value;
    if (!lf) return;
    lf.closeSelectionSelect?.();
  }

  function openSelectionSelectPlugin() {
    const lf: any = lfInstance.value;
    if (!lf || !props.editable) return;
    // 非独占框选依赖画布的 blank:mousedown 事件，画布平移由手型工具 / 空格 / 中键接管
    lf.updateEditConfig({ stopMoveGraph: true });
    lf.setSelectionSelectMode?.(false);
    lf.openSelectionSelect?.();
  }

  function setActiveTool(tool: 'select' | 'hand' | 'connect') {
    if (!props.editable) {
      activeTool.value = 'select';
      resetConnectSource();
      closeSelectionSelectMode();
      return;
    }
    const prev = activeTool.value;
    activeTool.value = tool;
    closeQuickAddMenu();
    nodeMoreMenuOpen.value = false;
    convertMenuOpen.value = false;
    if (tool !== 'connect') {
      resetConnectSource();
    }
    const lf: any = lfInstance.value;
    if (!lf) return;
    if (tool === 'select') {
      openSelectionSelectPlugin();
    } else if (tool === 'hand') {
      closeSelectionSelectMode();
      lf.updateEditConfig({ stopMoveGraph: true });
    } else {
      closeSelectionSelectMode();
      lf.updateEditConfig({ stopMoveGraph: true });
    }
    if (prev !== tool) {
      scheduleMinimapRefresh();
    }
  }

  function toggleConnectMode(force?: boolean) {
    if (!props.editable) {
      resetConnectSource();
      setActiveTool('select');
      return;
    }
    const next = typeof force === 'boolean' ? force : activeTool.value !== 'connect';
    setActiveTool(next ? 'connect' : 'select');
  }

  function handleConnectNodeClick(payload: any) {
    const lf = lfInstance.value;
    if (!lf) return;
    const nodeData = payload?.data || payload;
    const nodeId = nodeData?.id;
    if (!nodeId) return;
    const nodeType = String(nodeData?.type || lf.getNodeModelById(nodeId)?.type || '');
    if (nodeType === 'biz:arrow') {
      createMessage.warning('辅助箭头仅用于标注，不能作为流程连线节点');
      return;
    }
    if (!connectSourceNodeId.value) {
      connectSourceNodeId.value = nodeId;
      connectSourceLabel.value = getNodeText(nodeData) || nodeId;
      lf.clearSelectElements();
      lf.selectElementById(nodeId);
      updateSelectionState(lf);
      return;
    }
    if (connectSourceNodeId.value === nodeId) {
      resetConnectSource();
      updateSelectionState(lf);
      return;
    }
    const sourceNodeId = connectSourceNodeId.value;
    const exists = (lf.getGraphRawData().edges || []).some(
      (edge: any) => edge.sourceNodeId === sourceNodeId && edge.targetNodeId === nodeId,
    );
    if (!exists) {
      lf.addEdge({
        type: 'polyline',
        sourceNodeId,
        targetNodeId: nodeId,
      });
      scheduleEmit();
    }
    resetConnectSource();
    updateSelectionState(lf);
  }

  function isAutoConnectableItem(item: PaletteItem) {
    const kind = item.properties?.kind;
    if (
      kind === 'stage' ||
      kind === 'lane' ||
      kind === 'laneAction' ||
      kind === 'deliverable' ||
      kind === 'form' ||
      kind === 'rule' ||
      kind === 'annotation'
    ) {
      return false;
    }
    if (
      item.type === 'pool' ||
      item.type === 'lane' ||
      item.type === 'bpmn:boundaryEvent' ||
      item.type === 'biz:deliverable' ||
      item.type === 'biz:form' ||
      item.type === 'biz:annotation' ||
      item.type === 'biz:stage'
    ) {
      return false;
    }
    return !NON_FLOW_NODE_TYPES.has(item.type);
  }

  function getItemSize(item: PaletteItem) {
    const propsWidth = Number(item.properties?.width);
    const propsHeight = Number(item.properties?.height);
    if (propsWidth > 0 && propsHeight > 0) {
      return { width: propsWidth, height: propsHeight };
    }
    if (
      [
        'bpmn:startEvent',
        'bpmn:endEvent',
        'bpmn:intermediateCatchEvent',
        'bpmn:intermediateThrowEvent',
        'bpmn:boundaryEvent',
        'biz:intermediateCatchEvent',
        'biz:intermediateThrowEvent',
        'biz:boundaryTimerEvent',
        'biz:boundaryErrorEvent',
      ].includes(item.type)
    ) {
      return { width: 40, height: 40 };
    }
    if (
      [
        'diamond',
        'bpmn:exclusiveGateway',
        'bpmn:parallelGateway',
        'bpmn:inclusiveGateway',
        'biz:parallelGateway',
        'biz:inclusiveGateway',
      ].includes(item.type)
    ) {
      return { width: 60, height: 60 };
    }
    if (item.type === 'circle') return { width: 48, height: 48 };
    if (item.type === 'ellipse') return { width: 120, height: 50 };
    if (item.type === 'text') return { width: 80, height: 30 };
    if (item.type === 'biz:arrow') return { width: 120, height: 30 };
    return { width: 140, height: 60 };
  }

  function isPositionFree(lf: LogicFlow, x: number, y: number, width: number, height: number) {
    // 泳池/泳道/阶段分区是容器节点，不应作为节点放置的碰撞障碍
    const nodes: any[] = ((lf as any).graphModel?.nodes || []).filter(
      (node: any) => node.type !== 'pool' && node.type !== 'lane' && !isStageNode(node),
    );
    const margin = 16;
    return !nodes.some((node: any) => {
      const nodeWidth = node.width || 0;
      const nodeHeight = node.height || 0;
      const overlapX = Math.abs(x - node.x) < (width + nodeWidth) / 2 + margin;
      const overlapY = Math.abs(y - node.y) < (height + nodeHeight) / 2 + margin;
      return overlapX && overlapY;
    });
  }

  function getOverlappingNodes(lf: LogicFlow, x: number, y: number, width: number, height: number) {
    const margin = 16;
    return ((lf as any).graphModel?.nodes || []).filter((node: any) => {
      if (node.type === 'pool' || node.type === 'lane' || isStageNode(node)) return false;
      const nodeWidth = node.width || 0;
      const nodeHeight = node.height || 0;
      const overlapX = Math.abs(x - node.x) < (width + nodeWidth) / 2 + margin;
      const overlapY = Math.abs(y - node.y) < (height + nodeHeight) / 2 + margin;
      return overlapX && overlapY;
    });
  }

  function prepareInsertAfterSource(
    lf: LogicFlow,
    sourceModel: any,
    size: { width: number; height: number },
  ) {
    const raw: any = lf.getGraphRawData();
    const sourceX = Number(sourceModel.x);
    const sourceY = Number(sourceModel.y);
    const sourceRight = sourceX + Number(sourceModel.width || 120) / 2;
    const desired = {
      x: sourceRight + 40 + size.width / 2,
      y: sourceY,
    };
    const isRealFlowNode = (node: any) =>
      !!node &&
      node.id !== sourceModel.id &&
      node.type !== 'pool' &&
      node.type !== 'lane' &&
      !isStageNode(node);
    const sourceOutgoing = (raw?.edges || []).filter(
      (edge: any) => edge.sourceNodeId === sourceModel.id && edge.targetNodeId,
    );
    let primaryTarget: any = null;
    let primaryEdge: any = null;
    sourceOutgoing.forEach((edge: any) => {
      const target: any = lf.getNodeModelById(edge.targetNodeId);
      if (!isRealFlowNode(target) || Number(target.x) <= sourceX) return;
      if (!primaryTarget) {
        primaryTarget = target;
        primaryEdge = edge;
        return;
      }
      const targetDistance = Math.abs(Number(target.y) - sourceY);
      const bestDistance = Math.abs(Number(primaryTarget.y) - sourceY);
      if (
        targetDistance < bestDistance ||
        (targetDistance === bestDistance && Number(target.x) < Number(primaryTarget.x))
      ) {
        primaryTarget = target;
        primaryEdge = edge;
      }
    });
    const blockers = getOverlappingNodes(lf, desired.x, desired.y, size.width, size.height).filter(
      isRealFlowNode,
    );
    let shift = 0;
    const newRight = desired.x + size.width / 2;
    if (primaryTarget) {
      const targetLeft = Number(primaryTarget.x) - Number(primaryTarget.width || 0) / 2;
      shift = Math.max(shift, Math.ceil(newRight + 40 - targetLeft));
    }
    if (blockers.length) {
      const minLeft = Math.min(
        ...blockers.map((node: any) => Number(node.x) - Number(node.width || 0) / 2),
      );
      shift = Math.max(shift, Math.ceil(newRight + 40 - minLeft));
    }
    const rerouteEdges: any[] = [];
    if (primaryEdge) {
      rerouteEdges.push({ ...primaryEdge });
    }
    blockers.forEach((blocker: any) => {
      sourceOutgoing.forEach((edge: any) => {
        if (edge.targetNodeId === blocker.id && !rerouteEdges.some((e: any) => e.id === edge.id)) {
          rerouteEdges.push({ ...edge });
        }
      });
    });
    if (shift > 0) {
      // 将所有位于当前节点右侧的节点整体右移，保证不互相重叠
      const rightNodeIds = ((lf as any).graphModel?.nodes || [])
        .filter((node: any) => isRealFlowNode(node) && Number(node.x) > sourceX)
        .map((node: any) => node.id);
      if (rightNodeIds.length) {
        if (typeof (lf as any).graphModel?.moveNodes === 'function') {
          (lf as any).graphModel.moveNodes(rightNodeIds, shift, 0, true);
        } else {
          rightNodeIds.forEach((id: string) => {
            const model: any = lf.getNodeModelById(id);
            model?.moveTo?.(Number(model.x) + shift, Number(model.y), true);
          });
        }
      }
    }
    let position = desired;
    let attempts = 0;
    while (!isPositionFree(lf, position.x, position.y, size.width, size.height) && attempts < 12) {
      position = { x: position.x + size.width + 32, y: position.y };
      attempts += 1;
    }
    return { position, rerouteEdges };
  }

  function findAvailablePosition(
    lf: LogicFlow,
    startX: number,
    startY: number,
    size: { width: number; height: number },
  ) {
    const stepX = size.width + 32;
    const stepY = size.height + 40;
    const candidates = [
      { x: startX, y: startY },
      { x: startX, y: startY + stepY },
      { x: startX, y: startY - stepY },
      { x: startX + stepX, y: startY },
      { x: startX + stepX, y: startY + stepY },
      { x: startX + stepX, y: startY - stepY },
    ];
    for (const candidate of candidates) {
      if (isPositionFree(lf, candidate.x, candidate.y, size.width, size.height)) {
        return candidate;
      }
    }
    for (let attempt = 0; attempt < 24; attempt++) {
      const column = attempt % 4;
      const row = Math.floor(attempt / 4);
      const x = startX + column * stepX;
      const y = startY + row * stepY;
      if (isPositionFree(lf, x, y, size.width, size.height)) {
        return { x, y };
      }
    }
    return { x: startX, y: startY };
  }

  /**
   * 计算画布当前未被右侧属性面板遮挡的可见右边界（相对 canvas-wrap）
   */
  function getCanvasVisibleRight(wrapEl: HTMLElement) {
    const panelEl = propsPanelRef.value;
    if (panelEl) {
      const wrapRect = wrapEl.getBoundingClientRect();
      const panelRect = panelEl.getBoundingClientRect();
      if (panelRect.width > 0) {
        return Math.max(0, panelRect.left - wrapRect.left - 8);
      }
    }
    // 首次选中时属性面板尚未挂载，按面板宽度 + 右侧间距预留守卫
    if (props.editable && selectedNode.value) {
      return Math.max(0, wrapEl.clientWidth - 304 - 24);
    }
    return wrapEl.clientWidth;
  }

  function ensureNodeVisible(lf: LogicFlow, nodeId: string) {
    const model: any = lf.getNodeModelById(nodeId);
    const transformModel = (lf as any).graphModel?.transformModel;
    const wrapEl = canvasRef.value?.parentElement;
    if (!model || !transformModel?.CanvasPointToHtmlPoint || !wrapEl) return;
    const halfWidth = (Number(model.width) || 0) / 2;
    const halfHeight = (Number(model.height) || 0) / 2;
    const [leftX, topY] = transformModel.CanvasPointToHtmlPoint([
      model.x - halfWidth,
      model.y - halfHeight,
    ]);
    const [rightX, bottomY] = transformModel.CanvasPointToHtmlPoint([
      model.x + halfWidth,
      model.y + halfHeight,
    ]);
    const visibleLeft = 12;
    const visibleRight = getCanvasVisibleRight(wrapEl) - 12;
    const visibleTop = 12;
    const visibleBottom = wrapEl.clientHeight - 12;
    const availableWidth = Math.max(0, visibleRight - visibleLeft);
    const availableHeight = Math.max(0, visibleBottom - visibleTop);
    const nodeWidth = rightX - leftX;
    const nodeHeight = bottomY - topY;
    let deltaX = 0;
    let deltaY = 0;
    if (nodeWidth > availableWidth) {
      deltaX = (visibleLeft + visibleRight) / 2 - (leftX + rightX) / 2;
    } else if (rightX > visibleRight) {
      deltaX = visibleRight - rightX;
    } else if (leftX < visibleLeft) {
      deltaX = visibleLeft - leftX;
    }
    if (nodeHeight > availableHeight) {
      deltaY = (visibleTop + visibleBottom) / 2 - (topY + bottomY) / 2;
    } else if (bottomY > visibleBottom) {
      deltaY = visibleBottom - bottomY;
    } else if (topY < visibleTop) {
      deltaY = visibleTop - topY;
    }
    if (!deltaX && !deltaY) return;
    try {
      // 仅做最小平移，避免选中节点时整张画布突然重定位
      transformModel.translate(deltaX, deltaY);
      updateQuickAddPosition();
      updateZoomPercent(lf);
    } catch (e) {
      // ignore focus errors
    }
  }

  function addNode(
    item: PaletteItem,
    options: { sourceNodeId?: string; autoConnect?: boolean } = {},
  ) {
    if (!props.editable) return;
    const lf = lfInstance.value;
    if (!lf) return;

    // 泳道只能添加到已有泳池或选中泳池内的泳道，不能独立创建
    if (item.properties?.kind === 'laneAction') {
      const selectedId = selectedNode.value?.id;
      const selectedModel: any = selectedId ? lf.getNodeModelById(selectedId) : null;
      const pool = getPoolForLaneAction(lf, selectedModel);
      if (!pool) {
        createMessage.warning('请先选中泳池，再添加泳道');
        return;
      }
      const referenceLane = selectedModel?.type === 'lane' ? selectedModel : undefined;
      const newLane: any = addLaneToPool(lf, pool, referenceLane);
      if (newLane?.id) {
        lf.clearSelectElements();
        lf.selectElementById(newLane.id);
        updateSelectionState(lf);
        nextTick(updateQuickAddPosition);
        focusNodeTextInput();
      }
      scheduleEmit();
      return;
    }

    const explicitSourceId = options.sourceNodeId;
    const sourceId = explicitSourceId || selectedNode.value?.id;
    const sourceModel: any = sourceId ? lf.getNodeModelById(sourceId) : null;
    const sourceData = sourceModel?.getData?.() || null;
    const sourceConnectable = !!sourceModel && !isNonFlowNode(sourceData);
    const isBoundary = item.type === 'bpmn:boundaryEvent';
    const shouldConnect =
      !isBoundary &&
      options.autoConnect !== false &&
      sourceConnectable &&
      isAutoConnectableItem(item) &&
      (!!explicitSourceId || autoConnectOnAdd.value);
    const size = getItemSize(item);
    const isQuickAdd =
      !!explicitSourceId && sourceConnectable && !isBoundary && isAutoConnectableItem(item);
    const isSupportQuickAdd =
      !!explicitSourceId &&
      sourceConnectable &&
      !isBoundary &&
      !isAutoConnectableItem(item) &&
      isNonFlowNode(item) &&
      item.type !== 'biz:stage' &&
      item.type !== 'biz:annotation';
    let position: { x: number; y: number };
    let quickAddRerouteEdges: any[] = [];
    if (isSupportQuickAdd) {
      // 支撑类元素（规则/风险/表单/系统等）从“添加下一步”加入时，放到源节点下方并建立关联线
      const startX = sourceModel.x;
      const startY = sourceModel.y + Number(sourceModel.height || 60) / 2 + 76 + size.height / 2;
      position = findAvailablePosition(lf, startX, startY, size);
    } else if (isQuickAdd) {
      // 「添加下一步」：紧跟在当前组件正后方（右侧）；右侧空间不足时将右侧节点整体右移后插入
      const prepared = prepareInsertAfterSource(lf, sourceModel, size);
      position = prepared.position;
      quickAddRerouteEdges = prepared.rerouteEdges;
    } else if (sourceConnectable && !isBoundary && isAutoConnectableItem(item)) {
      const startX = sourceModel.x + sourceModel.width / 2 + 40 + size.width / 2;
      const startY = sourceModel.y;
      const isContainerItem =
        item.type === 'pool' || item.type === 'lane' || item.properties?.kind === 'stage';
      position = isContainerItem
        ? { x: startX, y: startY }
        : findAvailablePosition(lf, startX, startY, size);
    } else {
      const center = getCanvasCenterPoint();
      const isContainerItem =
        item.type === 'pool' || item.type === 'lane' || item.properties?.kind === 'stage';
      position = isContainerItem
        ? { x: center.x, y: center.y }
        : findAvailablePosition(lf, center.x, center.y, size);
    }
    let boundaryTask: any = null;
    if (isBoundary) {
      boundaryTask = findTaskModelForBoundary(lf, sourceModel);
      if (boundaryTask) {
        position = {
          x: Number(boundaryTask.x),
          y: Number(boundaryTask.y) + Number(boundaryTask.height || 60) / 2,
        };
      }
    }
    const properties: Record<string, any> = { ...(item.properties || {}) };
    if (sourceData && (shouldConnect || isQuickAdd)) {
      Object.assign(properties, getInheritedBusinessProps(sourceData, item));
    }
    if (isBoundary && boundaryTask) {
      properties.attachedToRef = boundaryTask.id;
      properties.boundaryOffsetX = 0;
      properties.boundaryOffsetY = Number(boundaryTask.height || 60) / 2;
      properties.parentStageId = boundaryTask.properties?.parentStageId;
    }
    const model: any = lf.addNode({
      type: item.type,
      x: position.x,
      y: position.y,
      text: item.text ?? item.label,
      properties,
    } as any);
    if (model?.id) {
      const addedModel: any = lf.getNodeModelById(model.id) || model;
      if (isBoundary && boundaryTask) {
        attachBoundaryEventToTask(lf, addedModel, boundaryTask);
      } else if (
        !isStageNode(addedModel) &&
        addedModel.type !== 'pool' &&
        addedModel.type !== 'lane'
      ) {
        updateStageMembership(lf, addedModel.id);
      }
      if ((shouldConnect || isSupportQuickAdd) && sourceModel?.id) {
        const exists = (lf.getGraphRawData().edges || []).some(
          (edge: any) => edge.sourceNodeId === sourceModel.id && edge.targetNodeId === model.id,
        );
        if (!exists) {
          if (isSupportQuickAdd) {
            lf.addEdge({
              type: 'polyline',
              sourceNodeId: sourceModel.id,
              targetNodeId: model.id,
              properties: {
                flowType: 'association',
                style: { stroke: '#86909c', strokeDasharray: '2 4' },
              },
            } as any);
          } else {
            const inheritedEdge = quickAddRerouteEdges[0];
            const nextEdge: any = {
              type: 'polyline',
              sourceNodeId: sourceModel.id,
              targetNodeId: model.id,
            };
            if (inheritedEdge?.properties && Object.keys(inheritedEdge.properties).length) {
              nextEdge.properties = { ...inheritedEdge.properties };
            }
            const inheritedText =
              typeof inheritedEdge?.text === 'object'
                ? inheritedEdge?.text?.value
                : inheritedEdge?.text;
            if (inheritedText) {
              nextEdge.text = inheritedText;
            }
            lf.addEdge(nextEdge);
            quickAddRerouteEdges.forEach((edge: any) => {
              if (!edge?.id || !edge?.targetNodeId) return;
              if (lf.getEdgeModelById(edge.id)) {
                lf.deleteEdge(edge.id);
              }
              lf.addEdge({
                type: 'polyline',
                sourceNodeId: model.id,
                targetNodeId: edge.targetNodeId,
              });
            });
          }
        }
      }
      lf.clearSelectElements();
      lf.selectElementById(model.id);
      if (addedModel.type === 'pool') {
        initializeNewPoolWithLanes(lf, addedModel);
        ensureNodeVisible(lf, model.id);
        focusNodeTextInput();
      } else {
        updateSelectionState(lf);
        ensureNodeVisible(lf, model.id);
        focusNodeTextInput();
        if (isStageNode(addedModel)) {
          nextTick(() => {
            syncAllStageMembership(lf);
            updateQuickAddPosition();
            scheduleEmit();
          });
        }
      }
    }
    nextTick(updateQuickAddPosition);
    scheduleEmit();
  }

  function confirmAutoLayout(direction: 'horizontal' | 'vertical') {
    const lf = lfInstance.value;
    if (!lf) return;
    const raw: any = lf.getGraphRawData();
    const nodes = (raw?.nodes || []).filter((node: any) => {
      if (isStageNode(node) || node.type === 'pool' || node.type === 'lane') return false;
      return !isNonFlowNode(node);
    });
    if (nodes.length < 2) {
      autoLayout(direction);
      return;
    }
    Modal.confirm({
      title: '自动布局',
      content:
        '将根据流程连线重新排列流程节点位置，不会调整泳池、泳道和阶段容器。当前手工布局会被重新排列，是否继续？',
      okText: '开始布局',
      cancelText: '取消',
      onOk: () => {
        autoLayout(direction);
        showUndoToast('已完成自动布局');
      },
    });
  }

  function autoLayout(direction: 'horizontal' | 'vertical') {
    const lf = lfInstance.value;
    if (!lf) return;
    const raw: any = lf.getGraphRawData();
    const allNodes: any[] = raw?.nodes || [];
    const allEdges: any[] = raw?.edges || [];
    if (!allNodes.length) return;
    const layoutNodes = allNodes.filter((node: any) => {
      if (isStageNode(node) || node.type === 'pool' || node.type === 'lane') return false;
      return !isNonFlowNode(node);
    });
    if (!layoutNodes.length) return;
    const layoutIds = new Set(layoutNodes.map((node: any) => node.id));
    const edges = allEdges.filter(
      (edge: any) =>
        layoutIds.has(edge.sourceNodeId) &&
        layoutIds.has(edge.targetNodeId) &&
        edge.sourceNodeId !== edge.targetNodeId,
    );
    const sizes = new Map<string, { width: number; height: number }>();
    layoutNodes.forEach((node: any) => {
      const model: any = lf.getNodeModelById(node.id);
      sizes.set(node.id, {
        width: Number(model?.width ?? node.properties?.width ?? 140),
        height: Number(model?.height ?? node.properties?.height ?? 60),
      });
    });
    const positions = new Map<string, { x: number; y: number }>();
    const startX = 120;
    const startY = 120;
    const gapX = 80;
    const gapY = 48;
    if (!edges.length) {
      if (direction === 'horizontal') {
        let left = startX;
        const maxHeight = Math.max(...layoutNodes.map((node: any) => sizes.get(node.id)!.height));
        layoutNodes.forEach((node: any) => {
          const size = sizes.get(node.id)!;
          positions.set(node.id, {
            x: left + size.width / 2,
            y: startY + maxHeight / 2,
          });
          left += size.width + gapX;
        });
      } else {
        let top = startY;
        const maxWidth = Math.max(...layoutNodes.map((node: any) => sizes.get(node.id)!.width));
        layoutNodes.forEach((node: any) => {
          const size = sizes.get(node.id)!;
          positions.set(node.id, {
            x: startX + maxWidth / 2,
            y: top + size.height / 2,
          });
          top += size.height + gapY;
        });
      }
    } else {
      const adjacency: Record<string, string[]> = {};
      const indegree: Record<string, number> = {};
      layoutNodes.forEach((node: any) => {
        adjacency[node.id] = [];
        indegree[node.id] = 0;
      });
      edges.forEach((edge: any) => {
        if (!adjacency[edge.sourceNodeId].includes(edge.targetNodeId)) {
          adjacency[edge.sourceNodeId].push(edge.targetNodeId);
          indegree[edge.targetNodeId] += 1;
        }
      });
      const levels: Record<string, number> = {};
      const queue: string[] = [];
      layoutNodes.forEach((node: any) => {
        if (indegree[node.id] === 0) {
          levels[node.id] = 0;
          queue.push(node.id);
        }
      });
      if (!queue.length) {
        levels[layoutNodes[0].id] = 0;
        queue.push(layoutNodes[0].id);
      }
      const remainingIndegree = { ...indegree };
      while (queue.length) {
        const current = queue.shift() as string;
        const currentLevel = levels[current] ?? 0;
        (adjacency[current] || []).forEach((next) => {
          levels[next] = Math.max(levels[next] ?? 0, currentLevel + 1);
          remainingIndegree[next] = (remainingIndegree[next] || 0) - 1;
          if (remainingIndegree[next] <= 0) {
            queue.push(next);
          }
        });
      }
      let maxLevel = 0;
      Object.values(levels).forEach((value) => {
        if (value > maxLevel) maxLevel = value;
      });
      layoutNodes.forEach((node: any) => {
        if (levels[node.id] === undefined) {
          maxLevel += 1;
          levels[node.id] = maxLevel;
        }
      });
      const groupMap = new Map<number, any[]>();
      layoutNodes.forEach((node: any) => {
        const level = levels[node.id] ?? 0;
        const group = groupMap.get(level) || [];
        group.push(node);
        groupMap.set(level, group);
      });
      const sortedLevels = Array.from(groupMap.keys()).sort((a, b) => a - b);
      if (direction === 'horizontal') {
        const columns = sortedLevels.map((level) =>
          (groupMap.get(level) || []).slice().sort((a: any, b: any) => a.y - b.y),
        );
        const colWidths = columns.map((col) =>
          Math.max(...col.map((node: any) => sizes.get(node.id)!.width)),
        );
        const colHeights = columns.map((col) =>
          col.reduce(
            (sum, node: any, index: number) =>
              sum + sizes.get(node.id)!.height + (index > 0 ? gapY : 0),
            0,
          ),
        );
        const maxColHeight = Math.max(...colHeights);
        let left = startX;
        columns.forEach((col, colIndex) => {
          const width = colWidths[colIndex];
          let top = startY + (maxColHeight - colHeights[colIndex]) / 2;
          col.forEach((node: any) => {
            const size = sizes.get(node.id)!;
            positions.set(node.id, {
              x: left + width / 2,
              y: top + size.height / 2,
            });
            top += size.height + gapY;
          });
          left += width + gapX;
        });
      } else {
        const rows = sortedLevels.map((level) =>
          (groupMap.get(level) || []).slice().sort((a: any, b: any) => a.x - b.x),
        );
        const rowHeights = rows.map((row) =>
          Math.max(...row.map((node: any) => sizes.get(node.id)!.height)),
        );
        const rowWidths = rows.map((row) =>
          row.reduce(
            (sum, node: any, index: number) =>
              sum + sizes.get(node.id)!.width + (index > 0 ? gapX : 0),
            0,
          ),
        );
        const maxRowWidth = Math.max(...rowWidths);
        let top = startY;
        rows.forEach((row, rowIndex) => {
          const height = rowHeights[rowIndex];
          let left = startX + (maxRowWidth - rowWidths[rowIndex]) / 2;
          row.forEach((node: any) => {
            const size = sizes.get(node.id)!;
            positions.set(node.id, {
              x: left + size.width / 2,
              y: top + height / 2,
            });
            left += size.width + gapX;
          });
          top += height + gapY;
        });
      }
    }
    positions.forEach((position, id) => {
      const model: any = lf.getNodeModelById(id);
      if (model?.moveTo) {
        model.moveTo(position.x, position.y);
      }
    });
    try {
      lf.fitView(40, 40);
    } catch (e) {
      lf.resetZoom();
      lf.translateCenter();
    }
    updateZoomPercent(lf);
    updateSelectionState(lf);
    updateQuickAddPosition();
    scheduleEmit();
  }

  function startDragNode(event: PointerEvent, item: PaletteItem) {
    if (!props.editable) return;
    const lf = lfInstance.value;
    if (!lf) return;
    // 阻止默认文本选择
    event.preventDefault();
    // 「泳道」拖拽与点击行为保持一致：只能添加到选中泳池
    if (item.properties?.kind === 'laneAction') {
      addNode(item);
      return;
    }
    const payload = {
      type: item.type,
      text: item.text ?? item.label,
      properties: { ...(item.properties || {}) },
    };
    (lf as any).dnd?.startDrag(payload);
  }

  watch(
    () => props.data,
    (value) => {
      if (value) {
        importNewData(value);
      }
    },
  );

  watch(
    () => props.theme,
    (theme) => {
      applyTheme(theme);
    },
  );

  watch(
    () => props.editable,
    (editable) => {
      applyEditable(editable);
      if (!editable) {
        toggleConnectMode(false);
        quickAddMenuOpen.value = false;
        convertMenuOpen.value = false;
      }
    },
  );

  watch(selectedNode, () => {
    nextTick(updateQuickAddPosition);
  });

  watch(selectedEdge, () => {
    nextTick(updateEdgeToolsPosition);
  });

  watch(quickAddVisible, (visible) => {
    if (!visible) {
      quickAddMenuOpen.value = false;
    } else {
      nextTick(updateQuickAddPosition);
    }
  });

  watch(nodeToolsVisible, (visible) => {
    if (!visible) {
      quickAddMenuOpen.value = false;
      convertMenuOpen.value = false;
    } else {
      nextTick(updateQuickAddPosition);
    }
  });

  function isEditableKeyboardTarget(target: EventTarget | null) {
    const el = target as HTMLElement | null;
    if (!el || typeof el.closest !== 'function') return false;
    if (el.isContentEditable) return true;
    const tag = String(el.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    return !!el.closest(
      'input, textarea, select, [contenteditable="true"], .ant-select, .ant-input-number, .ant-input',
    );
  }

  function nudgeSelectedNodesWithKeyboard(dx: number, dy: number) {
    const lf = lfInstance.value;
    if (!lf) return false;
    const selectedNodes = (lf.getSelectElements().nodes || [])
      .map((item: any) => (item?.id ? lf.getNodeModelById(item.id) : null))
      .filter(Boolean);
    if (!selectedNodes.length) return false;
    const selectedIds = selectedNodes.map((item: any) => item.id);
    const beforeMap = new Map<string, { x: number; y: number }>();
    selectedNodes.forEach((model: any) => {
      beforeMap.set(model.id, {
        x: toFiniteNumber(model.x, 0),
        y: toFiniteNumber(model.y, 0),
      });
    });
    // 使用 moveNodes 复用现有移动规则：泳池整体带动泳道/节点/连线，泳池内节点受泳池边界约束
    (lf as any).graphModel?.moveNodes?.(selectedIds, dx, dy);
    const movedModels: Array<{ model: any; dx: number; dy: number }> = [];
    selectedNodes.forEach((model: any) => {
      const before = beforeMap.get(model.id);
      if (!before) return;
      const actualDx = toFiniteNumber(model.x, 0) - before.x;
      const actualDy = toFiniteNumber(model.y, 0) - before.y;
      if (Math.abs(actualDx) > 0.001 || Math.abs(actualDy) > 0.001) {
        movedModels.push({ model, dx: actualDx, dy: actualDy });
        if (model.type !== 'pool' && model.type !== 'lane') {
          syncAttachedNodesOnDrag(lf, model, actualDx, actualDy);
        }
      }
    });
    if (!movedModels.length) return false;
    movedModels.forEach(({ model }) => {
      if (model.type === 'pool' || model.type === 'lane' || isStageNode(model)) return;
      syncNodeLaneAfterDrop(lf, model);
      updateStageMembership(lf, model.id);
    });
    if (
      movedModels.some(
        ({ model }) => isStageNode(model) || (model.type !== 'pool' && model.type !== 'lane'),
      )
    ) {
      syncAllStageMembershipStrict(lf);
    }
    updateSelectionState(lf);
    nextTick(() => {
      updateQuickAddPosition();
      updateAttachmentBadges();
      scheduleMinimapRefresh();
    });
    scheduleEmit();
    return true;
  }

  function handleGlobalKeyup(event: KeyboardEvent) {
    if (event.code === 'Space' || event.key === ' ') {
      spacePressed.value = false;
    }
  }

  function clearSpacePanState() {
    spacePressed.value = false;
    if (!canvasPanState) return;
    stopCanvasPan();
  }

  function handleCanvasClickCapture(event: MouseEvent) {
    if (performance.now() < suppressCanvasClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
    }
  }

  function handleCanvasPanPointerDown(event: PointerEvent) {
    if (!props.editable) return;
    if (event.button !== 0 && event.button !== 1) return;
    const isMiddle = event.button === 1;
    const isHand = activeTool.value === 'hand' && event.button === 0;
    const isSpace = spacePressed.value && event.button === 0;
    if (!isMiddle && !isHand && !isSpace) return;
    const target = event.target as HTMLElement | null;
    if (
      target?.closest?.(
        '.lf-designer-props, .lf-designer-quick-add, .lf-minimap, .lf-attachment-badges, .lf-pool-resize-handles, .lf-lane-divider-hint, .lf-designer-empty-guide, .lf-designer-undo-toast',
      )
    ) {
      return;
    }
    const lf: any = lfInstance.value;
    if (!lf) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    closeQuickAddMenu();
    nodeMoreMenuOpen.value = false;
    convertMenuOpen.value = false;
    canvasPanState = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      moved: false,
    };
    isPanning.value = true;
    window.addEventListener('pointermove', handleCanvasPanPointerMove, true);
    window.addEventListener('pointerup', stopCanvasPan, true);
    window.addEventListener('pointercancel', stopCanvasPan, true);
  }

  function handleCanvasPanPointerMove(event: PointerEvent) {
    if (!canvasPanState || event.pointerId !== canvasPanState.pointerId) return;
    const dx = event.clientX - canvasPanState.lastX;
    const dy = event.clientY - canvasPanState.lastY;
    if (!dx && !dy) return;
    canvasPanState.lastX = event.clientX;
    canvasPanState.lastY = event.clientY;
    if (Math.abs(dx) > 0 || Math.abs(dy) > 0) {
      canvasPanState.moved = true;
    }
    event.preventDefault();
    const lf: any = lfInstance.value;
    lf?.graphModel?.transformModel?.translate?.(dx, dy);
  }

  function stopCanvasPan(event?: PointerEvent) {
    if (event && canvasPanState && event.pointerId !== canvasPanState.pointerId) return;
    const moved = !!canvasPanState?.moved;
    canvasPanState = null;
    isPanning.value = false;
    window.removeEventListener('pointermove', handleCanvasPanPointerMove, true);
    window.removeEventListener('pointerup', stopCanvasPan, true);
    window.removeEventListener('pointercancel', stopCanvasPan, true);
    if (moved) {
      suppressCanvasClickUntil = performance.now() + 220;
    }
  }

  function handleClipboardKeydownCapture(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return;
    const key = String(event.key || '').toLowerCase();
    if (!props.editable) return;
    if (
      isEditableKeyboardTarget(event.target) ||
      isEditableKeyboardTarget(document.activeElement)
    ) {
      return;
    }
    const lf = lfInstance.value;
    if (!lf) return;
    const graphModel: any = (lf as any).graphModel;
    if (graphModel?.textEditElement) return;
    if (key === 'delete' || key === 'backspace') {
      const { nodes, edges } = lf.getSelectElements();
      const selectedNodes = nodes || [];
      const protectedNodes = selectedNodes.filter(
        (node: any) => node?.type === 'pool' || node?.type === 'lane',
      );
      if (!protectedNodes.length) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      if (selectedNodes.length === protectedNodes.length && !(edges || []).length) {
        createMessage.warning('泳池/泳道请在右侧“泳池/泳道设置”或右键菜单中确认删除');
        return;
      }
      deleteSelected();
      return;
    }
    const isModifier = event.ctrlKey || event.metaKey;
    if (!isModifier || event.altKey || event.shiftKey) return;
    if (key !== 'c' && key !== 'v') return;
    if (key === 'c') {
      const { nodes } = lf.getSelectElements();
      const selectedNodes = nodes || [];
      const groupNodes = selectedNodes.filter(
        (node: any) =>
          node?.type === 'pool' ||
          node?.type === 'lane' ||
          node?.type === 'biz:stage' ||
          node?.properties?.kind === 'stage',
      );
      if (!groupNodes.length) {
        // 普通节点继续交给 LogicFlow 默认复制逻辑
        designerGroupClipboard = null;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      if (selectedNodes.length !== 1 || groupNodes.length !== 1) {
        createMessage.info('请单独选中一个泳池、泳道或阶段后复制');
        return;
      }
      designerGroupClipboard = {
        kind:
          groupNodes[0].type === 'pool' ? 'pool' : groupNodes[0].type === 'lane' ? 'lane' : 'stage',
        sourceId: groupNodes[0].id,
        pasteCount: 0,
      };
      return;
    }
    // Ctrl/Cmd + V
    if (!designerGroupClipboard) {
      // 普通节点继续交给 LogicFlow 默认粘贴逻辑
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    const clipboard = designerGroupClipboard;
    const source: any = lf.getNodeModelById(clipboard.sourceId);
    if (!source) {
      createMessage.warning('原对象已不存在，无法粘贴');
      designerGroupClipboard = null;
      return;
    }
    if (clipboard.kind === 'pool' && source.type === 'pool') {
      const copied = clonePoolWithContents(source.id, 40 * (clipboard.pasteCount + 1));
      if (copied) clipboard.pasteCount += 1;
      return;
    }
    if (clipboard.kind === 'lane' && source.type === 'lane') {
      const copied = cloneLaneWithContents(source.id);
      if (copied) clipboard.pasteCount += 1;
      return;
    }
    if (clipboard.kind === 'stage' && isStageNode(source)) {
      const copied = cloneStageWithContents(source.id, 40 * (clipboard.pasteCount + 1));
      if (copied) clipboard.pasteCount += 1;
      return;
    }
    designerGroupClipboard = null;
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (nodeSearchOpen.value) {
        closeNodeSearch();
      } else if (nodeMoreMenuOpen.value) {
        nodeMoreMenuOpen.value = false;
      } else if (quickAddMenuOpen.value) {
        closeQuickAddMenu();
      } else if (convertMenuOpen.value) {
        convertMenuOpen.value = false;
      } else if (activeTool.value !== 'select') {
        setActiveTool('select');
      }
      return;
    }
    if (
      event.isComposing ||
      isEditableKeyboardTarget(event.target) ||
      isEditableKeyboardTarget(document.activeElement)
    ) {
      return;
    }
    const modifier = event.ctrlKey || event.metaKey;
    const lowerKey = String(event.key || '').toLowerCase();
    if (modifier && !event.altKey && !event.shiftKey && lowerKey === 'f') {
      event.preventDefault();
      if (nodeSearchOpen.value) closeNodeSearch();
      else openNodeSearch();
      return;
    }
    if (modifier && !event.altKey && !event.shiftKey && lowerKey === 'a') {
      if (!props.editable) return;
      const lf = lfInstance.value;
      if (!lf) return;
      event.preventDefault();
      const nodeIds = ((lf as any).graphModel?.nodes || [])
        .filter((node: any) => node?.type !== 'pool' && node?.type !== 'lane')
        .map((node: any) => String(node.id));
      lf.clearSelectElements();
      nodeIds.forEach((id: string) => lf.selectElementById(id, true));
      quickAddMenuOpen.value = false;
      nodeMoreMenuOpen.value = false;
      convertMenuOpen.value = false;
      updateSelectionState(lf);
      return;
    }
    if (event.key === 'F2') {
      if (!props.editable) return;
      const lf = lfInstance.value;
      const targetId = selectedNode.value?.id || selectedEdge.value?.id;
      if (!lf || !targetId) return;
      event.preventDefault();
      (lf as any).editText?.(targetId);
      return;
    }
    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.shiftKey &&
      props.editable &&
      !isEditableKeyboardTarget(event.target) &&
      !isEditableKeyboardTarget(document.activeElement)
    ) {
      const key = String(event.key || '').toLowerCase();
      if (key === 'v') {
        event.preventDefault();
        setActiveTool('select');
        return;
      }
      if (key === 'h') {
        event.preventDefault();
        setActiveTool('hand');
        return;
      }
      if (key === 'c') {
        event.preventDefault();
        setActiveTool(connectMode.value ? 'select' : 'connect');
        return;
      }
    }
    if (
      (event.code === 'Space' || event.key === ' ') &&
      props.editable &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !isEditableKeyboardTarget(event.target) &&
      !isEditableKeyboardTarget(document.activeElement)
    ) {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('button, a, .ant-btn, .ant-select, .ant-modal')) return;
      event.preventDefault();
      spacePressed.value = true;
      return;
    }
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'd'
    ) {
      if (!props.editable) return;
      if (
        isEditableKeyboardTarget(event.target) ||
        isEditableKeyboardTarget(document.activeElement)
      ) {
        return;
      }
      const models = getSelectedNodeModels().filter(
        (model: any) =>
          model &&
          model.type !== 'pool' &&
          model.type !== 'lane' &&
          model.type !== 'bpmn:boundaryEvent' &&
          model.type !== 'biz:boundaryTimerEvent' &&
          model.type !== 'biz:boundaryErrorEvent' &&
          !isStageNode(model),
      );
      if (!models.length) return;
      event.preventDefault();
      duplicateSelectedNodes();
      return;
    }
    if (
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'ArrowDown'
    ) {
      return;
    }
    if (event.defaultPrevented || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!props.editable) return;
    if (
      isEditableKeyboardTarget(event.target) ||
      isEditableKeyboardTarget(document.activeElement)
    ) {
      return;
    }
    const lf = lfInstance.value;
    if (!lf) return;
    const graphModel: any = (lf as any).graphModel;
    if (graphModel?.textEditElement) return;
    const selectedNodes = lf.getSelectElements().nodes || [];
    if (!selectedNodes.length) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -step;
    else if (event.key === 'ArrowRight') dx = step;
    else if (event.key === 'ArrowUp') dy = -step;
    else if (event.key === 'ArrowDown') dy = step;
    if (!dx && !dy) return;
    nudgeSelectedNodesWithKeyboard(dx, dy);
  }

  watch(
    () => props.minimap,
    (value) => {
      if (typeof value === 'boolean') {
        minimapVisible.value = value;
        nextTick(() => syncMinimap(value));
      }
    },
  );

  const provideInstance: ShallowRef<LogicFlow | undefined> = lfInstance;

  defineExpose({
    provideInstance,
    toggleTheme,
    toggleLang,
    togglePanel,
    importNewData,
    exportNewData,
    selectNodeById,
    getSelectedNodeIds: () => getSelectedNodeInfos().map((node) => node.id),
    getSelectedNodeInfos,
    toggleMinimap,
    fitView,
    exportImage,
    getDiagramSnapshot,
    exportJson,
    validateGraph,
    runValidation,
    autoLayout,
    toggleConnectMode,
    getInstance: () => lfInstance.value,
  });

  onMounted(() => {
    // 显式传入 minimap=false 的场景（如详情弹框/只读预览）不能被本地缓存重新打开小地图
    minimapVisible.value =
      typeof props.minimap === 'boolean' ? props.minimap : getLfLocalStorage('minimap') === true;
    window.addEventListener('keydown', handleClipboardKeydownCapture, true);
    window.addEventListener('keydown', handleGlobalKeydown);
    window.addEventListener('keyup', handleGlobalKeyup);
    window.addEventListener('blur', clearSpacePanState);
    setupLogicFlow();
    if (props.editable) {
      loadBusinessFlowOptions();
    }
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleClipboardKeydownCapture, true);
    window.removeEventListener('keydown', handleGlobalKeydown);
    window.removeEventListener('keyup', handleGlobalKeyup);
    window.removeEventListener('blur', clearSpacePanState);
    stopCanvasPan();
    if (undoToastTimer) clearTimeout(undoToastTimer);
    window.removeEventListener('pointermove', onPaletteResizeMove);
    window.removeEventListener('pointerup', stopPaletteResize);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    if (emitTimer) clearTimeout(emitTimer);
    if (resizeTimer) clearTimeout(resizeTimer);
    if (minimapSyncTimer) clearTimeout(minimapSyncTimer);
    if (minimapRefreshRaf !== undefined) {
      window.cancelAnimationFrame(minimapRefreshRaf);
      minimapRefreshRaf = undefined;
    }
    stopMinimapDrag();
    laneDividerCleanup?.();
    laneDividerCleanup = undefined;
    poolResizeCleanup?.();
    poolResizeCleanup = undefined;
    poolResizeHandles.value = [];
    poolResizeTooltip.value = null;
    resizeObserver?.disconnect();
    (lfInstance.value as any)?.closeSelectionSelect?.();
    (lfInstance.value as any)?.destroy?.();
    lfInstance.value = undefined;
  });
</script>
