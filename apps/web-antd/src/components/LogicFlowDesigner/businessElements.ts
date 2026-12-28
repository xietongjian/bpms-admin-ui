import {
  CircleNode,
  CircleNodeModel,
  ElementState,
  EllipseNode,
  EllipseNodeModel,
  Polygon,
  PolygonNode,
  PolygonNodeModel,
  RectNode,
  RectNodeModel,
  h,
} from '@logicflow/core';
import type LogicFlow from '@logicflow/core';
import { PoolNode, LaneNode } from '@logicflow/extension';
import { BPM_DESIGNER_DARK_TOKENS } from './designerTheme';
import { buildArrowGeometry, normalizeArrowDirection } from './arrowGeometry';

const DEFAULT_STROKE = '#0096F5';

const DARK_FILL_MAP: Record<string, string> = BPM_DESIGNER_DARK_TOKENS.nodeFillMap;

function isDarkDesignerModel(model: any) {
  const theme = model?.graphModel?.theme;
  if (!theme) return false;
  if (typeof theme.bpmDark === 'boolean') return theme.bpmDark;
  return theme?.baseNode?.fill === '#33353A' || theme?.nodeText?.color === '#EAEAEA';
}

function hexToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h / 6, s, l };
}

function hslToHex(h: number, s: number, l: number) {
  const hue2rgb = (p: number, q: number, t: number) => {
    let next = t;
    if (next < 0) next += 1;
    if (next > 1) next -= 1;
    if (next < 1 / 6) return p + (q - p) * 6 * next;
    if (next < 1 / 2) return q;
    if (next < 2 / 3) return p + (q - p) * (2 / 3 - next) * 6;
    return p;
  };
  let r: number;
  let g: number;
  let b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (n: number) =>
    Math.round(n * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function darkenLightHex(raw: string) {
  const match = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return raw;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((ch) => `${ch}${ch}`)
      .join('');
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const { h, s, l } = hexToHsl(r, g, b);
  if (l < 0.62) return raw;
  // 将任意浅色自动转为保留色相的暗色，避免自定义浅色节点在暗黑下刺眼
  return hslToHex(h, Math.min(s, 0.42), 0.16 + Math.min(0.05, (l - 0.62) * 0.04));
}

function themedFill(model: any, fill: any) {
  if (!isDarkDesignerModel(model)) return fill;
  const raw = String(fill ?? '').trim();
  if (!raw || raw === 'none' || raw === 'transparent' || raw.startsWith('rgba(')) {
    return fill;
  }
  const key = raw.toLowerCase();
  if (DARK_FILL_MAP[key]) return DARK_FILL_MAP[key];
  return darkenLightHex(raw);
}

function patchDarkAwareNodePrototype(proto: any) {
  if (!proto || proto.__bpmDarkAware) return;
  const originalGetNodeStyle = proto.getNodeStyle;
  if (typeof originalGetNodeStyle === 'function') {
    proto.getNodeStyle = function () {
      const style = originalGetNodeStyle.call(this) || {};
      if (!isDarkDesignerModel(this)) return style;
      return { ...style, fill: themedFill(this, style.fill) };
    };
  }
  const originalGetTextStyle = proto.getTextStyle;
  if (typeof originalGetTextStyle === 'function') {
    proto.getTextStyle = function () {
      const style = originalGetTextStyle.call(this) || {};
      if (!isDarkDesignerModel(this)) return style;
      const fill = String(style.fill || '').toLowerCase();
      if (fill === '#0096f5') {
        return { ...style, fill: BPM_DESIGNER_DARK_TOKENS.primary };
      }
      if (fill === BPM_DESIGNER_DARK_TOKENS.laneText) {
        return { ...style, fill: BPM_DESIGNER_DARK_TOKENS.laneTextDark };
      }
      if (fill === BPM_DESIGNER_DARK_TOKENS.rootText) {
        return { ...style, fill: BPM_DESIGNER_DARK_TOKENS.rootTextDark };
      }
      return style;
    };
  }
  proto.__bpmDarkAware = true;
}

type NodeDefaults = {
  width?: number;
  height?: number;
  radius?: number;
  rx?: number;
  ry?: number;
  r?: number;
  style?: Record<string, any>;
};

function prepareBelowText(data: any, offset = 40) {
  const next = { ...data };
  if (!next.text) next.text = '';
  if (next.text && typeof next.text === 'string') {
    next.text = { value: next.text, x: next.x, y: next.y + offset };
  }
  return next;
}

function mergeNodeProps(data: any, defaults: NodeDefaults) {
  const incoming = data.properties || {};
  const props: Record<string, any> = { ...incoming };
  if (defaults.width != null && props.width == null) props.width = defaults.width;
  if (defaults.height != null && props.height == null) props.height = defaults.height;
  if (defaults.radius != null && props.radius == null) props.radius = defaults.radius;
  if (defaults.rx != null && props.rx == null) props.rx = defaults.rx;
  if (defaults.ry != null && props.ry == null) props.ry = defaults.ry;
  if (defaults.r != null && props.r == null) props.r = defaults.r;
  props.style = { ...(defaults.style || {}), ...(incoming.style || {}) };
  return props;
}

function createRectNode(type: string, defaults: NodeDefaults, ViewClass: any = RectNode) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      super({ ...data, properties: mergeNodeProps(data, defaults) }, graphModel);
    }
  }
  return { type, view: ViewClass, model: Model };
}

function buildEventMarker(
  eventType: string,
  x: number,
  y: number,
  r: number,
  stroke: string,
  filled: boolean,
) {
  const s = r / 18;
  switch (eventType) {
    case 'message': {
      const fill = filled ? stroke : 'none';
      const innerStroke = filled ? '#ffffff' : stroke;
      return h('g', {}, [
        h('rect', {
          x: x - 7.5 * s,
          y: y - 5.5 * s,
          width: 15 * s,
          height: 11 * s,
          rx: 1.2 * s,
          ry: 1.2 * s,
          fill,
          stroke,
          strokeWidth: 1.3,
        }),
        h('path', {
          d: `M ${x - 7.5 * s} ${y - 5.5 * s} L ${x} ${y + s} L ${x + 7.5 * s} ${y - 5.5 * s}`,
          fill: 'none',
          stroke: innerStroke,
          strokeWidth: 1.3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ]);
    }
    case 'timer':
      return h('g', {}, [
        h('circle', {
          cx: x,
          cy: y,
          r: 7.2 * s,
          fill: 'none',
          stroke,
          strokeWidth: 1.3,
        }),
        h('path', {
          d: `M ${x} ${y - 4.5 * s} V ${y} L ${x + 3.8 * s} ${y + 2.2 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ]);
    case 'error':
      return h('path', {
        d: `M ${x + 2 * s} ${y - 9.5 * s} L ${x - 5 * s} ${y + s} L ${x - 1 * s} ${y + s} L ${x - 3 * s} ${y + 9.5 * s} L ${x + 5 * s} ${y - s} L ${x + s} ${y - s} Z`,
        fill: stroke,
        stroke,
        strokeWidth: 0.6,
        strokeLinejoin: 'round',
      });
    case 'signal':
      return h('polygon', {
        points: `${x},${y - 7 * s} ${x + 7 * s},${y + 5 * s} ${x - 7 * s},${y + 5 * s}`,
        fill: filled ? stroke : 'none',
        stroke,
        strokeWidth: 1.3,
        strokeLinejoin: 'round',
      });
    default:
      return null;
  }
}

function createEventNode(
  type: string,
  options: { defaultEventType: string; throwing?: boolean; boundary?: boolean },
) {
  class Model extends CircleNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        r: 18,
        style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.8 },
      });
      if (!props.eventType) props.eventType = options.defaultEventType;
      super(prepareBelowText({ ...data, properties: props }, 40), graphModel);
    }

    override setAttributes() {
      super.setAttributes();
      if (!this.r) this.r = 18;
    }

    override getConnectedTargetRules() {
      const rules = super.getConnectedTargetRules();
      if (options.boundary) {
        rules.push({
          message: '边界事件不能作为连线终点',
          validate: () => false,
        });
      }
      return rules;
    }
  }

  class View extends CircleNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, r } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || DEFAULT_STROKE;
      const props = model.properties || {};
      const eventType = props.eventType || options.defaultEventType;
      const dash = options.boundary && props.isInterrupting === false ? '4 3' : undefined;
      const shapes: any[] = [
        h('circle', {
          ...style,
          cx: x,
          cy: y,
          r,
          stroke,
          strokeWidth: style.strokeWidth || 1.8,
          strokeDasharray: dash,
        }),
        h('circle', {
          cx: x,
          cy: y,
          r: Math.max(r - 4, 4),
          fill: 'none',
          stroke,
          strokeWidth: style.strokeWidth || 1.8,
          strokeDasharray: dash,
        }),
      ];
      const marker = buildEventMarker(
        String(eventType),
        x,
        y,
        r,
        stroke,
        !!options.throwing || eventType === 'error',
      );
      if (marker) shapes.push(marker);
      return h('g', {}, shapes);
    }
  }

  return { type, view: View, model: Model };
}

function createDiamondGateway(type: string, marker: 'parallel' | 'inclusive' | null) {
  class Model extends PolygonNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 50,
        height: 50,
        style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.8 },
      });
      const width = Number(props.width) || 50;
      const height = Number(props.height) || 50;
      const nextData = prepareBelowText(
        { ...data, properties: props },
        Math.max(40, height / 2 + 15),
      );
      super(nextData, graphModel);
      this.points = [
        [width / 2, 0],
        [width, height / 2],
        [width / 2, height],
        [0, height / 2],
      ];
    }

    override setAttributes() {
      const props = (this as any).properties || {};
      const width = Number(props.width) || 50;
      const height = Number(props.height) || 50;
      super.setAttributes();
      this.points = [
        [width / 2, 0],
        [width, height / 2],
        [width / 2, height],
        [0, height / 2],
      ];
    }
  }

  class View extends PolygonNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, points } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || DEFAULT_STROKE;
      const scaleX = width / 50;
      const scaleY = height / 50;
      const markerShape =
        marker === 'parallel'
          ? h('path', {
              d: 'M 15 25 H 35 M 25 15 V 35',
              fill: 'none',
              stroke,
              strokeWidth: 2.5,
              strokeLinecap: 'round',
            })
          : marker === 'inclusive'
            ? h('circle', { cx: 25, cy: 25, r: 9, fill: 'none', stroke, strokeWidth: 2.5 })
            : null;
      const children: any[] = [h(Polygon, { ...style, x, y, points })];
      if (markerShape) {
        children.push(h('g', { transform: `scale(${scaleX} ${scaleY})` }, markerShape));
      }
      return h('g', { transform: `matrix(1 0 0 1 ${x - width / 2} ${y - height / 2})` }, children);
    }
  }

  return { type, view: View, model: Model };
}

function createArrowNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 120,
        height: 30,
        style: { fill: 'transparent', stroke: DEFAULT_STROKE, strokeWidth: 1.6 },
      });
      props.arrowDirection = normalizeArrowDirection(props.arrowDirection);
      super({ ...data, properties: props }, graphModel);
      this.radius = 0;
    }

    override getDefaultAnchor() {
      return [];
    }

    override getConnectedSourceRules() {
      const rules = super.getConnectedSourceRules();
      rules.push({
        message: '辅助箭头仅用于标注，不能作为流程连线起点',
        validate: () => false,
      });
      return rules;
    }

    override getConnectedTargetRules() {
      const rules = super.getConnectedTargetRules();
      rules.push({
        message: '辅助箭头仅用于标注，不能作为流程连线终点',
        validate: () => false,
      });
      return rules;
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || DEFAULT_STROKE;
      const strokeWidth = Number(style.strokeWidth) || 1.6;
      const geometry = buildArrowGeometry({
        x,
        y,
        width,
        height,
        direction: model.properties?.arrowDirection,
        strokeWidth,
      });
      return h('g', { class: 'lf-biz-arrow' }, [
        h('rect', {
          x: geometry.hitX,
          y: geometry.hitY,
          width: geometry.hitWidth,
          height: geometry.hitHeight,
          fill: 'rgba(255, 255, 255, 0.01)',
          stroke: 'none',
        }),
        h('line', {
          x1: geometry.startX,
          y1: geometry.startY,
          x2: geometry.notchX,
          y2: geometry.notchY,
          stroke,
          strokeWidth,
          strokeLinecap: 'round',
          fill: 'none',
        }),
        h('path', {
          d: geometry.headPath,
          fill: stroke,
          stroke,
          strokeWidth: Math.min(strokeWidth, 1.2),
          strokeLinejoin: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

class SubProcessView extends RectNode {
  override getShape() {
    const model: any = this.props.model;
    const { x, y, width, height, radius } = model;
    const style = model.getNodeStyle();
    const stroke = style.stroke || DEFAULT_STROKE;
    const size = 14;
    const markerX = x - size / 2;
    const markerY = y + height / 2 - size - 4;
    return h('g', {}, [
      h('rect', {
        ...style,
        x: x - width / 2,
        y: y - height / 2,
        width,
        height,
        rx: radius || 8,
        ry: radius || 8,
      }),
      h('rect', {
        x: markerX,
        y: markerY,
        width: size,
        height: size,
        fill: themedFill(model, '#ffffff'),
        stroke,
        strokeWidth: 1.4,
      }),
      h('path', {
        d: `M ${markerX + 3} ${markerY + size / 2} H ${markerX + size - 3} M ${markerX + size / 2} ${markerY + 3} V ${markerY + size - 3}`,
        fill: 'none',
        stroke,
        strokeWidth: 1.4,
        strokeLinecap: 'round',
      }),
    ]);
  }
}

function createStageNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 340,
        height: 220,
        radius: 8,
        style: {
          fill: '#f2f9ff',
          stroke: DEFAULT_STROKE,
          strokeWidth: 1.6,
          strokeDasharray: '6 4',
        },
      });
      if (!props.kind) props.kind = 'stage';
      super({ ...data, properties: props }, graphModel);
      this.autoToFront = false;
      this.rotatable = false;
      this.zIndex = 0;
      this.updateStageTextPosition();
    }

    updateStageTextPosition() {
      if (this.x == null || this.y == null) return;
      const height = Number(this.height) || 220;
      const text: any = this.text;
      if (text) {
        // overflowMode=ellipsis 使用 foreignObject 渲染，x/y 是文本区域中心点；
        // 文本区域宽度为 width - 36，因此中心点就是节点中心 x。
        text.x = this.x;
        text.y = this.y - height / 2 + 15;
      }
    }

    override setAttributes() {
      super.setAttributes();
      this.autoToFront = false;
      this.zIndex = 0;
      this.updateStageTextPosition();
    }

    override getTextStyle(): any {
      const style: any = super.getTextStyle();
      const width = Number(this.width) || 340;
      return {
        ...style,
        textAlign: 'left',
        textAnchor: 'start',
        dominantBaseline: 'central',
        fontSize: 13,
        fontWeight: 600,
        fill: '#0096F5',
        textWidth: Math.max(width - 36, 40),
        textHeight: 22,
        overflowMode: 'ellipsis',
      };
    }

    override getDefaultAnchor() {
      return [];
    }

    override getConnectedTargetRules() {
      const rules = super.getConnectedTargetRules();
      rules.push({ message: '阶段分区不允许作为连线终点', validate: () => false });
      return rules;
    }

    override getConnectedSourceRules() {
      const rules = super.getConnectedSourceRules();
      rules.push({ message: '阶段分区不允许作为连线起点', validate: () => false });
      return rules;
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, radius } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || DEFAULT_STROKE;
      const left = x - width / 2;
      const top = y - height / 2;
      const headerHeight = 30;
      const r = radius || 8;
      return h('g', {}, [
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: r,
          ry: r,
          fill: style.fill || '#f2f9ff',
        }),
        h('path', {
          d: `M ${left + r} ${top} H ${left + width - r} Q ${left + width} ${top} ${left + width} ${top + r} V ${top + headerHeight} H ${left} V ${top + r} Q ${left} ${top} ${left + r} ${top} Z`,
          fill: themedFill(model, '#e6f4ff'),
          stroke: 'none',
        }),
        h('line', {
          x1: left,
          y1: top + headerHeight,
          x2: left + width,
          y2: top + headerHeight,
          stroke,
          strokeWidth: 1,
          strokeDasharray: '4 3',
        }),
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: r,
          ry: r,
          fill: 'none',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createReviewNode(type: string) {
  class Model extends PolygonNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 120,
        height: 64,
        style: { fill: '#fff7e8', stroke: '#fa8c16', strokeWidth: 1.8 },
      });
      if (!props.kind) props.kind = 'review';
      const width = Number(props.width) || 120;
      const height = Number(props.height) || 64;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 18), graphModel);
      const cut = Math.min(width * 0.24, height * 0.5);
      this.points = [
        [cut, 0],
        [width - cut, 0],
        [width, height / 2],
        [width - cut, height],
        [cut, height],
        [0, height / 2],
      ];
    }
  }

  class View extends PolygonNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, points } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#fa8c16';
      const cx = width / 2;
      const cy = height / 2;
      const s = Math.min(width / 120, height / 64);
      return h(
        'g',
        { transform: `matrix(1 0 0 1 ${x - width / 2} ${y - height / 2})` },
        h(Polygon, { ...style, x, y, points }),
        h('path', {
          d: `M ${cx - 11 * s} ${cy} L ${cx - 3 * s} ${cy + 8 * s} L ${cx + 12 * s} ${cy - 8 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 2.6 * s,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      );
    }
  }

  return { type, view: View, model: Model };
}

function createMilestoneNode(type: string) {
  class Model extends PolygonNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 92,
        height: 60,
        style: { fill: '#e6fffb', stroke: '#13c2c2', strokeWidth: 1.8 },
      });
      if (!props.kind) props.kind = 'milestone';
      const width = Number(props.width) || 92;
      const height = Number(props.height) || 60;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 18), graphModel);
      this.points = [
        [width / 2, 0],
        [width, height / 2],
        [width / 2, height],
        [0, height / 2],
      ];
    }
  }

  class View extends PolygonNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, points } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#13c2c2';
      const s = Math.max(0.75, Math.min(width / 92, height / 60));
      return h(
        'g',
        { transform: `matrix(1 0 0 1 ${x - width / 2} ${y - height / 2})` },
        h(Polygon, { ...style, x, y, points }),
        h(
          'g',
          { transform: `translate(${width / 2 - 9 * s} ${height / 2 - 12 * s}) scale(${s})` },
          h('path', {
            d: 'M 4 2 V 24',
            fill: 'none',
            stroke,
            strokeWidth: 1.8,
            strokeLinecap: 'round',
          }),
          h('path', {
            d: 'M 4 3 H 19 L 15 8.5 L 19 14 H 4 Z',
            fill: stroke,
            fillOpacity: 0.18,
            stroke,
            strokeWidth: 1.6,
            strokeLinejoin: 'round',
          }),
        ),
      );
    }
  }

  return { type, view: View, model: Model };
}

function createFormNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 136,
        height: 64,
        style: { fill: '#f6ffed', stroke: '#00b42a', strokeWidth: 1.5 },
      });
      if (!props.kind) props.kind = 'form';
      const height = Number(props.height) || 64;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 18), graphModel);
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#00b42a';
      const left = x - width / 2;
      const right = x + width / 2;
      const top = y - height / 2;
      const bottom = y + height / 2;
      const fold = Math.min(12, width / 4, height / 4);
      return h('g', {}, [
        h('path', {
          ...style,
          d: `M ${left} ${top} H ${right - fold} L ${right} ${top + fold} V ${bottom} H ${left} Z`,
          stroke,
        }),
        h('path', {
          d: `M ${right - fold} ${top} V ${top + fold} H ${right}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.2,
        }),
        h('path', {
          d: `M ${left + 10} ${top + 17} H ${right - 12} M ${left + 10} ${top + 27} H ${right - 16} M ${left + 10} ${top + 37} H ${right - 20}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createDeliverableNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 156,
        height: 62,
        style: { fill: '#fffbe6', stroke: '#d4b106', strokeWidth: 1.5 },
      });
      if (!props.kind) props.kind = 'deliverable';
      const height = Number(props.height) || 62;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 18), graphModel);
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#d4b106';
      const left = x - width / 2;
      const right = x + width / 2;
      const top = y - height / 2;
      const bottom = y + height / 2;
      const fold = Math.min(14, width / 4, height / 4);
      const s = Math.min(width / 156, height / 62);
      return h('g', {}, [
        h('path', {
          ...style,
          d: `M ${left} ${top} H ${right - fold} L ${right} ${top + fold} V ${bottom} H ${left} Z`,
          stroke,
        }),
        h('path', {
          d: `M ${right - fold} ${top} V ${top + fold} H ${right}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.2,
        }),
        h('path', {
          d: `M ${x - 13 * s} ${y} L ${x - 4 * s} ${y + 9 * s} L ${x + 14 * s} ${y - 9 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 2.4 * s,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createSystemNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 96,
        height: 60,
        radius: 6,
        style: { fill: '#f0f5ff', stroke: '#2f54eb', strokeWidth: 1.6 },
      });
      const height = Number(props.height) || 60;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 16), graphModel);
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, radius } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#2f54eb';
      const left = x - width / 2;
      const top = y - height / 2;
      const s = Math.min(width, height) / 60;
      return h('g', {}, [
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: radius || 6,
          ry: radius || 6,
          stroke,
        }),
        h('rect', {
          x: x - 13 * s,
          y: y - 12 * s,
          width: 26 * s,
          height: 18 * s,
          rx: 2 * s,
          ry: 2 * s,
          fill: 'none',
          stroke,
          strokeWidth: 1.6,
        }),
        h('path', {
          d: `M ${x - 7 * s} ${y + 9 * s} H ${x + 7 * s} M ${x} ${y + 6 * s} V ${y + 9 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.6,
          strokeLinecap: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createArchProcessNode(type: string) {
  const ICON_AREA = 46;
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 176,
        height: 56,
        radius: 10,
        style: { fill: '#f6ffed', stroke: '#52c41a', strokeWidth: 1.5 },
      });
      super({ ...data, properties: props }, graphModel);
      this.updateArchTextPosition();
    }

    updateArchTextPosition() {
      if (this.x == null || this.y == null) return;
      const width = Number(this.width) || 176;
      const textWidth = Math.max(width - ICON_AREA - 12, 40);
      const text: any = this.text;
      if (text) {
        text.x = this.x - width / 2 + ICON_AREA + textWidth / 2;
        text.y = this.y;
      }
    }

    override setAttributes() {
      super.setAttributes();
      this.updateArchTextPosition();
    }

    override getTextStyle(): any {
      const style: any = super.getTextStyle();
      const width = Number(this.width) || 176;
      return {
        ...style,
        textAlign: 'left',
        textAnchor: 'start',
        dominantBaseline: 'central',
        fontSize: 13,
        fontWeight: 500,
        textWidth: Math.max(width - ICON_AREA - 12, 40),
        textHeight: 22,
        overflowMode: 'ellipsis',
      };
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#52c41a';
      const left = x - width / 2;
      const top = y - height / 2;
      const props = model.properties || {};
      const radius = Number(props.radius ?? style.radius ?? model.radius ?? 10);
      const r = Math.min(Number.isFinite(radius) && radius > 0 ? radius : 10, height / 2);
      const badgeSize = 30;
      const iconCx = left + 25;
      return h('g', {}, [
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: r,
          ry: r,
          stroke,
        }),
        h('rect', {
          x: iconCx - badgeSize / 2,
          y: y - badgeSize / 2,
          width: badgeSize,
          height: badgeSize,
          rx: 8,
          ry: 8,
          fill: themedFill(model, '#e8f8ee'),
          stroke: 'none',
        }),
        h('path', {
          d: `M ${iconCx - 8} ${y - 5} H ${iconCx - 3} M ${iconCx - 8} ${y} H ${iconCx - 1} M ${iconCx - 8} ${y + 5} H ${iconCx - 4}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.6,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: `M ${iconCx + 2} ${y - 4.5} L ${iconCx + 7.5} ${y} L ${iconCx + 2} ${y + 4.5}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createArchOrgNode(type: string) {
  const ICON_AREA = 44;
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 156,
        height: 48,
        radius: 24,
        style: { fill: '#fff7e6', stroke: '#fa8c16', strokeWidth: 1.5 },
      });
      if (!props.archParticipantType) props.archParticipantType = 'org';
      super({ ...data, properties: props }, graphModel);
      this.updateArchTextPosition();
    }

    updateArchTextPosition() {
      if (this.x == null || this.y == null) return;
      const width = Number(this.width) || 156;
      const textWidth = Math.max(width - ICON_AREA - 12, 36);
      const text: any = this.text;
      if (text) {
        text.x = this.x - width / 2 + ICON_AREA + textWidth / 2;
        text.y = this.y;
      }
    }

    override setAttributes() {
      super.setAttributes();
      this.updateArchTextPosition();
    }

    override getTextStyle(): any {
      const style: any = super.getTextStyle();
      const width = Number(this.width) || 156;
      return {
        ...style,
        textAlign: 'left',
        textAnchor: 'start',
        dominantBaseline: 'central',
        fontSize: 13,
        fontWeight: 500,
        textWidth: Math.max(width - ICON_AREA - 12, 36),
        textHeight: 22,
        overflowMode: 'ellipsis',
      };
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#fa8c16';
      const left = x - width / 2;
      const top = y - height / 2;
      const props = model.properties || {};
      const radius = Number(props.radius ?? style.radius ?? model.radius ?? 24);
      const r = Math.min(Number.isFinite(radius) && radius > 0 ? radius : 24, height / 2);
      const ix = left + 22;
      const s = Math.min(width / 156, height / 48, 1.15);
      const isRole = String(props.archParticipantType || 'org') === 'role';
      const iconShapes = isRole
        ? [
            h('circle', {
              cx: ix - 1 * s,
              cy: y - 5.5 * s,
              r: 4.2 * s,
              fill: 'none',
              stroke,
              strokeWidth: 1.6,
            }),
            h('path', {
              d: `M ${ix - 10 * s} ${y + 9 * s} C ${ix - 9.5 * s} ${y + 1.8 * s} ${ix - 6 * s} ${y - 0.2 * s} ${ix - 1 * s} ${y - 0.2 * s} C ${ix + 4 * s} ${y - 0.2 * s} ${ix + 7.5 * s} ${y + 1.8 * s} ${ix + 8 * s} ${y + 9 * s}`,
              fill: 'none',
              stroke,
              strokeWidth: 1.6,
              strokeLinecap: 'round',
            }),
            h('path', {
              d: `M ${ix + 5 * s} ${y + 2.5 * s} V ${y + 9 * s}`,
              fill: 'none',
              stroke,
              strokeWidth: 1.3,
              strokeLinecap: 'round',
              strokeDasharray: '2 2',
            }),
          ]
        : [
            h('circle', {
              cx: ix - 5 * s,
              cy: y - 5 * s,
              r: 3.2 * s,
              fill: 'none',
              stroke,
              strokeWidth: 1.5,
            }),
            h('path', {
              d: `M ${ix - 12 * s} ${y + 8 * s} C ${ix - 11.5 * s} ${y + 2.2 * s} ${ix - 8.8 * s} ${y - 0.2 * s} ${ix - 5 * s} ${y - 0.2 * s} C ${ix - 1.2 * s} ${y - 0.2 * s} ${ix + 1.5 * s} ${y + 2.2 * s} ${ix + 2 * s} ${y + 8 * s}`,
              fill: 'none',
              stroke,
              strokeWidth: 1.5,
              strokeLinecap: 'round',
            }),
            h('circle', {
              cx: ix + 6.5 * s,
              cy: y - 3.5 * s,
              r: 2.4 * s,
              fill: 'none',
              stroke,
              strokeWidth: 1.3,
            }),
            h('path', {
              d: `M ${ix + 2.8 * s} ${y + 8 * s} C ${ix + 3.2 * s} ${y + 3.4 * s} ${ix + 4.6 * s} ${y + 1.5 * s} ${ix + 6.5 * s} ${y + 1.5 * s} C ${ix + 8.4 * s} ${y + 1.5 * s} ${ix + 9.8 * s} ${y + 3.4 * s} ${ix + 10.2 * s} ${y + 8 * s}`,
              fill: 'none',
              stroke,
              strokeWidth: 1.3,
              strokeLinecap: 'round',
            }),
          ];
      return h('g', {}, [
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: r,
          ry: r,
          stroke,
        }),
        ...iconShapes,
      ]);
    }
  }

  return { type, view: View, model: Model };
}

class DataObjectView extends RectNode {
  override getShape() {
    const model: any = this.props.model;
    const { x, y, width, height } = model;
    const style = model.getNodeStyle();
    const stroke = style.stroke || DEFAULT_STROKE;
    const left = x - width / 2;
    const right = x + width / 2;
    const top = y - height / 2;
    const bottom = y + height / 2;
    const fold = Math.min(14, width / 4, height / 4);
    return h('g', {}, [
      h('path', {
        ...style,
        d: `M ${left} ${top} H ${right - fold} L ${right} ${top + fold} V ${bottom} H ${left} Z`,
      }),
      h('path', {
        d: `M ${right - fold} ${top} V ${top + fold} H ${right}`,
        fill: 'none',
        stroke,
        strokeWidth: 1.2,
      }),
    ]);
  }
}

class DataStoreView extends RectNode {
  override getShape() {
    const model: any = this.props.model;
    const { x, y, width, height } = model;
    const style = model.getNodeStyle();
    const stroke = style.stroke || '#86909c';
    const fill = style.fill || '#f2f3f5';
    const left = x - width / 2;
    const right = x + width / 2;
    const top = y - height / 2;
    const bottom = y + height / 2;
    const cap = Math.min(10, height / 4);
    return h('g', {}, [
      h('path', {
        d: `M ${left} ${top + cap} V ${bottom - cap} A ${width / 2} ${cap} 0 0 0 ${right} ${bottom - cap} V ${top + cap} Z`,
        fill,
        stroke,
        strokeWidth: style.strokeWidth || 1.5,
      }),
      h('ellipse', {
        cx: x,
        cy: top + cap,
        rx: width / 2,
        ry: cap,
        fill,
        stroke,
        strokeWidth: style.strokeWidth || 1.5,
      }),
      h('path', {
        d: `M ${left} ${bottom - cap * 2.2} A ${width / 2} ${cap} 0 0 0 ${right} ${bottom - cap * 2.2}`,
        fill: 'none',
        stroke,
        strokeWidth: 1.2,
      }),
    ]);
  }
}

function createRiskNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 88,
        height: 62,
        radius: 6,
        style: { fill: '#fff1f0', stroke: '#f53f3f', strokeWidth: 1.6 },
      });
      const height = Number(props.height) || 62;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 16), graphModel);
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, radius } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#f53f3f';
      const left = x - width / 2;
      const top = y - height / 2;
      const s = Math.min(width / 88, height / 62);
      return h('g', {}, [
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: radius || 6,
          ry: radius || 6,
          stroke,
        }),
        h('path', {
          d: `M ${x} ${y - 13 * s} L ${x + 11 * s} ${y - 8 * s} V ${y + 1 * s} C ${x + 11 * s} ${y + 8 * s} ${x + 5 * s} ${y + 12 * s} ${x} ${y + 15 * s} C ${x - 5 * s} ${y + 12 * s} ${x - 11 * s} ${y + 8 * s} ${x - 11 * s} ${y + 1 * s} V ${y - 8 * s} Z`,
          fill: 'none',
          stroke,
          strokeWidth: 1.7,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: `M ${x} ${y - 5 * s} V ${y + 5 * s} M ${x} ${y + 8 * s} V ${y + 9 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.8,
          strokeLinecap: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createRuleNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 120,
        height: 62,
        radius: 6,
        style: { fill: '#f9f0ff', stroke: '#722ed1', strokeWidth: 1.6 },
      });
      if (!props.kind) props.kind = 'rule';
      const height = Number(props.height) || 62;
      super(prepareBelowText({ ...data, properties: props }, height / 2 + 16), graphModel);
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height, radius } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#722ed1';
      const left = x - width / 2;
      const top = y - height / 2;
      const s = Math.min(width / 120, height / 62);
      return h('g', {}, [
        h('rect', {
          ...style,
          x: left,
          y: top,
          width,
          height,
          rx: radius || 6,
          ry: radius || 6,
          stroke,
        }),
        h('path', {
          d: `M ${x - 34 * s} ${y} L ${x - 22 * s} ${y - 10 * s} L ${x - 10 * s} ${y} L ${x - 22 * s} ${y + 10 * s} Z`,
          fill: 'none',
          stroke,
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: `M ${x - 22 * s} ${y - 3 * s} V ${y + 3 * s} M ${x - 22 * s} ${y + 5.5 * s} V ${y + 6.2 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.5,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: `M ${x - 4 * s} ${y - 7 * s} H ${x + 34 * s} M ${x - 4 * s} ${y} H ${x + 26 * s} M ${x - 4 * s} ${y + 7 * s} H ${x + 18 * s}`,
          fill: 'none',
          stroke,
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createKpiNode(type: string) {
  class Model extends EllipseNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        rx: 52,
        ry: 26,
        width: 104,
        height: 52,
        style: { fill: '#e6fffb', stroke: '#13c2c2', strokeWidth: 1.6 },
      });
      const ry = Number(props.ry) || 26;
      super(prepareBelowText({ ...data, properties: props }, ry + 18), graphModel);
    }
  }

  class View extends EllipseNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, rx, ry } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#13c2c2';
      return h('g', {}, [
        h('ellipse', { ...style, cx: x, cy: y, rx, ry, stroke }),
        h('ellipse', {
          cx: x,
          cy: y,
          rx: rx * 0.58,
          ry: ry * 0.58,
          fill: 'none',
          stroke,
          strokeWidth: 1.4,
        }),
        h('ellipse', {
          cx: x,
          cy: y,
          rx: Math.max(rx * 0.18, 2),
          ry: Math.max(ry * 0.18, 2),
          fill: stroke,
          stroke: 'none',
        }),
      ]);
    }
  }

  return { type, view: View, model: Model };
}

function createAnnotationNode(type: string) {
  class Model extends RectNodeModel {
    constructor(data: any, graphModel: any) {
      const props = mergeNodeProps(data, {
        width: 160,
        height: 52,
        style: { fill: 'transparent', stroke: '#d4b106', strokeWidth: 1.4 },
      });
      if (!props.kind) props.kind = 'annotation';
      super({ ...data, properties: props }, graphModel);
    }
  }

  class View extends RectNode {
    override getShape() {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#d4b106';
      const left = x - width / 2;
      const right = x + width / 2;
      const top = y - height / 2;
      const bottom = y + height / 2;
      return h('path', {
        d: `M ${left + 14} ${top} V ${bottom} M ${left + 14} ${top} H ${right} M ${left + 14} ${bottom} H ${right}`,
        fill: 'none',
        stroke,
        strokeWidth: 1.4,
        strokeLinecap: 'round',
      });
    }
  }

  return { type, view: View, model: Model };
}

export const BUSINESS_NODE_TYPE_LABELS: Record<string, string> = {
  rect: '处理节点',
  circle: '圆形',
  ellipse: '椭圆',
  diamond: '判断',
  text: '文本',
  pool: '泳池',
  lane: '泳道',
  'bpmn:startEvent': '开始事件',
  'bpmn:endEvent': '结束事件',
  'bpmn:userTask': '用户任务',
  'bpmn:serviceTask': '服务任务',
  'bpmn:exclusiveGateway': '排他网关',
  'bpmn:parallelGateway': '并行网关',
  'bpmn:inclusiveGateway': '包容网关',
  'bpmn:subProcess': '子流程',
  'bpmn:callActivity': '调用活动',
  'bpmn:intermediateCatchEvent': '中间捕获事件',
  'bpmn:intermediateThrowEvent': '中间抛出事件',
  'bpmn:boundaryEvent': '边界事件',
  'biz:basicRect': '矩形',
  'biz:roundedRect': '圆角矩形',
  'biz:basicDiamond': '菱形',
  'biz:arrow': '辅助箭头',
  'biz:activity': '业务活动',
  'biz:archProcess': '业务流程',
  'biz:archOrg': '组织/角色',
  'biz:stage': '阶段分区',
  'biz:review': '评审活动',
  'biz:milestone': '里程碑',
  'biz:deliverable': '交付物',
  'biz:form': '表单/单据',
  'biz:rule': '业务规则/决策',
  'biz:system': '系统/应用',
  'biz:dataObject': '数据对象',
  'biz:dataStore': '数据存储',
  'biz:riskControl': '风险/控制点',
  'biz:kpi': '绩效/KPI',
  'biz:annotation': '注释',
  // 历史类型兼容
  'biz:parallelGateway': '并行网关',
  'biz:inclusiveGateway': '包容网关',
  'biz:subProcess': '子流程',
  'biz:callActivity': '调用活动',
  'biz:intermediateCatchEvent': '中间捕获事件',
  'biz:intermediateThrowEvent': '中间抛出事件',
  'biz:boundaryTimerEvent': '边界定时事件',
  'biz:boundaryErrorEvent': '边界错误事件',
};

let poolElementsPatched = false;

/**
 * 修正 @logicflow/extension 2.x PoolElements 的文本与外观问题：
 * 1. 禁用泳池/泳道的折叠图标（它们不支持折叠）
 * 2. 修正标题文字位置计算（原实现会覆盖为整池居中）
 * 3. 泳道标题统一放在泳道顶部标题栏，避免旋转文本越界
 * 4. 泳池横向标题使用 SVG rotate 变换，而不是无效的 CSS rotate(-90deg)
 */
export function patchPoolElements() {
  if (poolElementsPatched) return;
  poolElementsPatched = true;

  const laneModelProto: any = (LaneNode as any)?.model?.prototype;
  const laneViewProto: any = (LaneNode as any)?.view?.prototype;
  const poolModelProto: any = (PoolNode as any)?.model?.prototype;
  const poolViewProto: any = (PoolNode as any)?.view?.prototype;

  if (laneModelProto) {
    const originalLaneInit = laneModelProto.initNodeData;
    laneModelProto.initNodeData = function (data: any) {
      if (data?.properties) {
        data.properties.collapsible = false;
        if (data.properties.isHorizontal === undefined) {
          data.properties.isHorizontal = false;
        }
      }
      originalLaneInit.call(this, data);
      this.collapsible = false;
      this.isRestrict = false;
      // 泳道统一由泳池控制：禁止直接拖拽，也禁用官方缩放控制点；
      // 泳道尺寸只允许通过自定义分隔线拖拽或属性面板调整
      this.draggable = false;
      this.resizable = false;
      this.rotatable = false;
      if (this.text) this.text.draggable = false;
    };

    const originalLaneTextStyle = laneModelProto.getTextStyle;
    laneModelProto.getTextStyle = function () {
      const style: any = originalLaneTextStyle ? originalLaneTextStyle.call(this) : {};
      return {
        ...style,
        overflowMode: 'default',
        textAlign: 'left',
        textAnchor: 'start',
        dominantBaseline: 'central',
        fontSize: 12,
        fontWeight: 500,
        fill: '#4e5969',
        textWidth: undefined,
        textHeight: undefined,
        transform: undefined,
        wrapPadding: '0, 0',
      };
    };

    laneModelProto.updateTextPosition = function () {
      if (!this.text) return;
      this.text.x = this.x - this.width / 2 + 12;
      this.text.y = this.y - this.height / 2 + 11;
    };

    laneModelProto.setTextPosition = function () {
      this.updateTextPosition();
    };

    const originalLaneSetAttributes = laneModelProto.setAttributes;
    laneModelProto.setAttributes = function () {
      originalLaneSetAttributes.call(this);
      this.collapsible = false;
      this.isRestrict = false;
      this.draggable = false;
      this.resizable = false;
      this.rotatable = false;
      if (this.properties) {
        this.properties.collapsible = false;
      }
      if (this.text) this.text.draggable = false;
      this.updateTextPosition();
    };
  }

  if (poolModelProto) {
    const originalPoolInit = poolModelProto.initNodeData;
    poolModelProto.initNodeData = function (data: any) {
      if (data?.properties) {
        data.properties.collapsible = false;
      }
      originalPoolInit.call(this, data);
      this.collapsible = false;
      // 泳池是唯一可拖拽的容器，始终保持限制模式且不显示官方缩放控制点
      this.draggable = true;
      this.resizable = false;
      this.rotatable = false;
      this.isRestrict = true;
      this.autoResize = false;
      this.transformWithContainer = true;
    };

    const originalPoolTextStyle = poolModelProto.getTextStyle;
    poolModelProto.getTextStyle = function () {
      const style: any = originalPoolTextStyle ? originalPoolTextStyle.call(this) : {};
      const base = {
        ...style,
        overflowMode: 'default',
        textAlign: 'center',
        textAnchor: 'middle',
        dominantBaseline: 'central',
        fontSize: 12,
        fontWeight: 600,
        fill: '#0096F5',
        textWidth: undefined,
        textHeight: undefined,
        wrapPadding: '0, 0',
      };
      if (this.isHorizontal) {
        const tx = this.text?.x ?? this.x;
        const ty = this.text?.y ?? this.y;
        return { ...base, transform: `rotate(-90 ${tx} ${ty})` };
      }
      return { ...base, transform: undefined };
    };

    poolModelProto.updateTextPosition = function () {
      if (!this.text) return;
      if (this.isHorizontal) {
        this.text.x = this.x - this.width / 2 + 30;
        this.text.y = this.y;
      } else {
        this.text.x = this.x;
        this.text.y = this.y - this.height / 2 + 30;
      }
    };

    poolModelProto.setTextPosition = function () {
      this.updateTextPosition();
    };

    // 标记泳池自身正在整体移动，供外部移动规则放行所属泳道
    const originalPoolGetMoveDistance = poolModelProto.getMoveDistance;
    if (originalPoolGetMoveDistance) {
      poolModelProto.getMoveDistance = function (
        deltaX: number,
        deltaY: number,
        isIgnoreRule?: boolean,
      ) {
        const hadFlag = !!(this as any).__movingWithChildren;
        (this as any).__movingWithChildren = true;
        try {
          return originalPoolGetMoveDistance.call(this, deltaX, deltaY, isIgnoreRule);
        } finally {
          (this as any).__movingWithChildren = hadFlag;
        }
      };
    }

    const originalPoolSetAttributes = poolModelProto.setAttributes;
    poolModelProto.setAttributes = function () {
      originalPoolSetAttributes.call(this);
      this.collapsible = false;
      this.draggable = true;
      this.resizable = false;
      this.rotatable = false;
      this.isRestrict = true;
      this.autoResize = false;
      this.transformWithContainer = true;
      if (this.properties) {
        this.properties.collapsible = false;
      }
      this.updateTextPosition();
    };

    const POOL_TITLE_SIZE = 60;
    const LANE_MIN_WIDTH = 120;
    const LANE_MIN_HEIGHT = 80;

    const setLaneGeometry = (lane: any, width: number, height: number) => {
      lane.width = width;
      lane.height = height;
      lane.properties = {
        ...(lane.properties || {}),
        width,
        height,
      };
      lane.updateTextPosition?.();
      lane.setTextPosition?.();
    };

    /**
     * 泳道拖拽调整大小：
     * - 竖向泳池（泳道左右排列）只允许调整宽度；横向泳池（泳道上下排列）只允许调整高度
     * - 拖动泳道内侧边框时，相邻泳道同步反向调整，泳池外框保持不变
     * - 拖动首/尾泳道外侧边框时，泳池外框跟随伸缩
     * - 始终保证每条泳道不小于最小宽高，避免重叠或压扁
     */
    poolModelProto.addEventListeners = function () {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      const pool: any = this;
      if (!pool?.graphModel?.eventCenter?.on) return;
      pool.graphModel.eventCenter.on('node:resize', function (payload: any) {
        const data = payload?.data;
        if (!data?.id || !pool.children?.has?.(data.id)) return;
        const resizedNode: any = pool.graphModel.getNodeModelById(data.id);
        if (!resizedNode || String(resizedNode.type) !== 'lane') return;

        const preData = payload?.preData || {};
        const index = typeof payload?.index === 'number' ? payload.index : 2;
        const horizontal = !!pool.isHorizontal;
        const lanes: any[] = pool.getLanes?.() || [];
        if (!lanes.length) return;

        const ordered = lanes.slice().sort((a: any, b: any) => {
          const ax = a.id === resizedNode.id ? Number(preData.x) : Number(a.x);
          const ay = a.id === resizedNode.id ? Number(preData.y) : Number(a.y);
          const bx = b.id === resizedNode.id ? Number(preData.x) : Number(b.x);
          const by = b.id === resizedNode.id ? Number(preData.y) : Number(b.y);
          return horizontal ? ay - by : ax - bx;
        });
        const currentIndex = ordered.findIndex((lane: any) => lane.id === resizedNode.id);
        if (currentIndex < 0) return;

        const isLeftHandle = index === 0 || index === 3;
        const isTopHandle = index === 0 || index === 1;
        const poolWidthBefore = Number(pool.width) || 0;
        const poolHeightBefore = Number(pool.height) || 0;
        const poolLeftBefore = Number(pool.x) - poolWidthBefore / 2;
        const poolTopBefore = Number(pool.y) - poolHeightBefore / 2;

        const layoutPool = (newPoolLeft: number, newPoolTop: number) => {
          const laneWidth = Math.max(LANE_MIN_WIDTH, Number(pool.width) - POOL_TITLE_SIZE);
          const laneHeight = Math.max(LANE_MIN_HEIGHT, Number(pool.height) - POOL_TITLE_SIZE);
          if (horizontal) {
            let cursorY = newPoolTop;
            ordered.forEach((lane: any) => {
              const height = Number(lane.height) || LANE_MIN_HEIGHT;
              setLaneGeometry(lane, laneWidth, height);
              lane.moveTo?.(
                newPoolLeft + POOL_TITLE_SIZE + laneWidth / 2,
                cursorY + height / 2,
                true,
              );
              cursorY += height;
            });
          } else {
            let cursorX = newPoolLeft;
            ordered.forEach((lane: any) => {
              const width = Number(lane.width) || LANE_MIN_WIDTH;
              setLaneGeometry(lane, width, laneHeight);
              lane.moveTo?.(
                cursorX + width / 2,
                newPoolTop + POOL_TITLE_SIZE + laneHeight / 2,
                true,
              );
              cursorX += width;
            });
          }
          pool.properties = {
            ...(pool.properties || {}),
            width: pool.width,
            height: pool.height,
            collapsible: false,
          };
          pool.updateTextPosition?.();
          ordered.forEach((lane: any) => {
            lane.updateTextPosition?.();
            lane.setTextPosition?.();
          });
        };

        if (horizontal) {
          const preHeight = Number(preData.height) || Number(resizedNode.height) || 0;
          const curHeight = Number(resizedNode.height) || preHeight;
          const deltaRaw = curHeight - preHeight;
          const heights = ordered.map((lane: any) =>
            lane.id === resizedNode.id ? preHeight : Number(lane.height) || 0,
          );
          const neighborIndex = isTopHandle ? currentIndex - 1 : currentIndex + 1;
          const hasNeighbor = neighborIndex >= 0 && neighborIndex < ordered.length;
          let delta = deltaRaw;
          if (hasNeighbor) {
            const maxGrow = Math.max(0, heights[neighborIndex] - LANE_MIN_HEIGHT);
            const maxShrink = Math.max(0, heights[currentIndex] - LANE_MIN_HEIGHT);
            delta = Math.max(-maxShrink, Math.min(maxGrow, delta));
            heights[currentIndex] += delta;
            heights[neighborIndex] -= delta;
          } else {
            const maxShrink = Math.max(0, heights[currentIndex] - LANE_MIN_HEIGHT);
            delta = Math.max(-maxShrink, delta);
            heights[currentIndex] += delta;
          }
          ordered.forEach((lane: any, i: number) => {
            lane.height = heights[i];
          });
          const totalHeight = heights.reduce((sum: number, h: number) => sum + h, 0);
          let newPoolTop = poolTopBefore;
          if (!hasNeighbor && isTopHandle) {
            const bottom = poolTopBefore + poolHeightBefore;
            newPoolTop = bottom - totalHeight;
          }
          pool.height = totalHeight;
          pool.x = poolLeftBefore + poolWidthBefore / 2;
          pool.y = newPoolTop + totalHeight / 2;
          layoutPool(poolLeftBefore, newPoolTop);
        } else {
          const preWidth = Number(preData.width) || Number(resizedNode.width) || 0;
          const curWidth = Number(resizedNode.width) || preWidth;
          const deltaRaw = curWidth - preWidth;
          const widths = ordered.map((lane: any) =>
            lane.id === resizedNode.id ? preWidth : Number(lane.width) || 0,
          );
          const neighborIndex = isLeftHandle ? currentIndex - 1 : currentIndex + 1;
          const hasNeighbor = neighborIndex >= 0 && neighborIndex < ordered.length;
          let delta = deltaRaw;
          if (hasNeighbor) {
            const maxGrow = Math.max(0, widths[neighborIndex] - LANE_MIN_WIDTH);
            const maxShrink = Math.max(0, widths[currentIndex] - LANE_MIN_WIDTH);
            delta = Math.max(-maxShrink, Math.min(maxGrow, delta));
            widths[currentIndex] += delta;
            widths[neighborIndex] -= delta;
          } else {
            const maxShrink = Math.max(0, widths[currentIndex] - LANE_MIN_WIDTH);
            delta = Math.max(-maxShrink, delta);
            widths[currentIndex] += delta;
          }
          ordered.forEach((lane: any, i: number) => {
            lane.width = widths[i];
          });
          const totalWidth = widths.reduce((sum: number, w: number) => sum + w, 0);
          let newPoolLeft = poolLeftBefore;
          if (!hasNeighbor && isLeftHandle) {
            const right = poolLeftBefore + poolWidthBefore;
            newPoolLeft = right - totalWidth;
          }
          pool.width = totalWidth;
          pool.x = newPoolLeft + totalWidth / 2;
          pool.y = poolTopBefore + poolHeightBefore / 2;
          layoutPool(newPoolLeft, poolTopBefore);
        }
      });
    };

    const refreshLaneTexts = (pool: any) => {
      const lanes = pool.getLanes?.() || [];
      lanes.forEach((lane: any) => {
        lane.collapsible = false;
        if (lane.properties) {
          lane.properties.collapsible = false;
        }
        lane.updateTextPosition?.();
      });
      pool.updateTextPosition?.();
    };

    const originalResizeChildren = poolModelProto.resizeChildren;
    if (originalResizeChildren) {
      poolModelProto.resizeChildren = function () {
        const result = originalResizeChildren.call(this);
        refreshLaneTexts(this);
        return result;
      };
    }

    const originalResizeChildrenWithNewLane = poolModelProto.resizeChildrenWithNewLane;
    if (originalResizeChildrenWithNewLane) {
      poolModelProto.resizeChildrenWithNewLane = function (...args: any[]) {
        const result = originalResizeChildrenWithNewLane.apply(this, args);
        refreshLaneTexts(this);
        return result;
      };
    }

    const originalDeleteChild = poolModelProto.deleteChild;
    if (originalDeleteChild) {
      poolModelProto.deleteChild = function (...args: any[]) {
        const result = originalDeleteChild.apply(this, args);
        refreshLaneTexts(this);
        return result;
      };
    }
  }

  if (laneViewProto) {
    // 隐藏官方自带的微小操作图标，统一通过属性面板的泳道操作按钮管理泳道
    laneViewProto.getOperateIcons = function () {
      return [];
    };
    // 隐藏官方角点缩放手柄，泳道仅通过自定义分隔线或属性面板调整尺寸
    laneViewProto.getResizeControl = function () {
      return null;
    };
    laneViewProto.getRotateControl = function () {
      return null;
    };
    laneViewProto.getText = function () {
      // 泳道标题改由自定义 shape 统一绘制，避免 DynamicGroupText 与自定义标题栏错位
      return null;
    };
    laneViewProto.getShape = function () {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#0096F5';
      const strokeWidth = Math.min(1.2, Number(style.strokeWidth) || 1.2);
      const left = x - width / 2;
      const top = y - height / 2;
      const titleHeight = 22;
      const appended = this.getAppendAreaShape?.();
      const icons = this.getOperateIcons?.() || [];
      const rawText = model?.text?.value ?? model?.text ?? '';
      const textValue = String(rawText || '').trim();
      const dark = isDarkDesignerModel(model);
      const titleChildren: any[] = [
        appended,
        h('rect', {
          x: left,
          y: top,
          width,
          height,
          fill: 'rgba(255, 255, 255, 0.01)',
          stroke: 'none',
        }),
        h('rect', {
          x: left,
          y: top,
          width,
          height,
          fill: 'none',
          stroke,
          strokeWidth,
        }),
        h('rect', {
          x: left,
          y: top,
          width,
          height: titleHeight,
          fill: themedFill(model, '#e6f4ff'),
          stroke: 'none',
        }),
        h('line', {
          x1: left,
          y1: top + titleHeight,
          x2: left + width,
          y2: top + titleHeight,
          stroke,
          strokeWidth: 1,
        }),
      ];
      if (textValue) {
        titleChildren.push(
          h(
            'text',
            {
              x: left + 12,
              y: top + titleHeight / 2,
              fill: dark
                ? BPM_DESIGNER_DARK_TOKENS.laneTextDark
                : BPM_DESIGNER_DARK_TOKENS.laneText,
              fontSize: 12,
              fontWeight: 500,
              textAnchor: 'start',
              dominantBaseline: 'central',
              style: { userSelect: 'none', cursor: 'text' },
              onDblClick: (event: any) => {
                event?.stopPropagation?.();
                model?.setElementState?.(ElementState.TEXT_EDIT);
              },
            },
            textValue,
          ),
        );
      }
      titleChildren.push(...icons);
      return h('g', {}, titleChildren);
    };
  }

  if (poolViewProto) {
    poolViewProto.getResizeControl = function () {
      return null;
    };
    poolViewProto.getRotateControl = function () {
      return null;
    };
    poolViewProto.getShape = function () {
      const model: any = this.props.model;
      const { x, y, width, height } = model;
      const style = model.getNodeStyle();
      const stroke = style.stroke || '#0096F5';
      const strokeWidth = Math.max(1.8, Number(style.strokeWidth) || 1.5);
      const fill = style.fill || '#ffffff';
      const left = x - width / 2;
      const top = y - height / 2;
      const isHorizontal = model.isHorizontal;
      const titleSize = 60;
      const titleRect = isHorizontal
        ? { x: left, y: top, width: titleSize, height }
        : { x: left, y: top, width, height: titleSize };
      const contentRect = isHorizontal
        ? { x: left + titleSize, y: top, width: width - titleSize, height }
        : { x: left, y: top + titleSize, width, height: height - titleSize };
      return h('g', {}, [
        this.getAppendAreaShape?.(),
        h('rect', {
          ...titleRect,
          fill: themedFill(model, '#e6f4ff'),
          stroke,
          strokeWidth,
        }),
        h('rect', {
          ...contentRect,
          fill,
          stroke,
          strokeWidth,
        }),
      ]);
    };
  }

  patchDarkAwareNodePrototype(laneModelProto);
  patchDarkAwareNodePrototype(poolModelProto);
}

export function registerBusinessElements(lf: LogicFlow) {
  const elements = [
    createDiamondGateway('bpmn:parallelGateway', 'parallel'),
    createDiamondGateway('bpmn:inclusiveGateway', 'inclusive'),
    createDiamondGateway('biz:parallelGateway', 'parallel'),
    createDiamondGateway('biz:inclusiveGateway', 'inclusive'),
    createDiamondGateway('biz:basicDiamond', null),
    createRectNode('biz:basicRect', {
      width: 120,
      height: 60,
      radius: 0,
      style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.6 },
    }),
    createRectNode('biz:roundedRect', {
      width: 120,
      height: 60,
      radius: 16,
      style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.6 },
    }),
    createArrowNode('biz:arrow'),
    createRectNode(
      'bpmn:subProcess',
      {
        width: 150,
        height: 80,
        radius: 8,
        style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.8 },
      },
      SubProcessView,
    ),
    createRectNode(
      'biz:subProcess',
      {
        width: 150,
        height: 80,
        radius: 8,
        style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.8 },
      },
      SubProcessView,
    ),
    createRectNode('bpmn:callActivity', {
      width: 140,
      height: 64,
      radius: 8,
      style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 3 },
    }),
    createRectNode('biz:callActivity', {
      width: 140,
      height: 64,
      radius: 8,
      style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 3 },
    }),
    createEventNode('bpmn:intermediateCatchEvent', {
      defaultEventType: 'message',
    }),
    createEventNode('bpmn:intermediateThrowEvent', {
      defaultEventType: 'message',
      throwing: true,
    }),
    createEventNode('biz:intermediateCatchEvent', {
      defaultEventType: 'message',
    }),
    createEventNode('biz:intermediateThrowEvent', {
      defaultEventType: 'message',
      throwing: true,
    }),
    createEventNode('bpmn:boundaryEvent', {
      defaultEventType: 'timer',
      boundary: true,
    }),
    createEventNode('biz:boundaryTimerEvent', {
      defaultEventType: 'timer',
      boundary: true,
    }),
    createEventNode('biz:boundaryErrorEvent', {
      defaultEventType: 'error',
      boundary: true,
    }),
    createRectNode('biz:activity', {
      width: 140,
      height: 60,
      radius: 6,
      style: { fill: '#ffffff', stroke: DEFAULT_STROKE, strokeWidth: 1.6 },
    }),
    createArchProcessNode('biz:archProcess'),
    createArchOrgNode('biz:archOrg'),
    createStageNode('biz:stage'),
    createReviewNode('biz:review'),
    createMilestoneNode('biz:milestone'),
    createDeliverableNode('biz:deliverable'),
    createFormNode('biz:form'),
    createSystemNode('biz:system'),
    createRectNode(
      'biz:dataObject',
      {
        width: 120,
        height: 56,
        style: { fill: '#e6f4ff', stroke: DEFAULT_STROKE, strokeWidth: 1.5 },
      },
      DataObjectView,
    ),
    createRectNode(
      'biz:dataStore',
      {
        width: 120,
        height: 60,
        style: { fill: '#f2f3f5', stroke: '#86909c', strokeWidth: 1.5 },
      },
      DataStoreView,
    ),
    createRiskNode('biz:riskControl'),
    createRuleNode('biz:rule'),
    createKpiNode('biz:kpi'),
    createAnnotationNode('biz:annotation'),
  ];
  elements.forEach((item: any) => {
    patchDarkAwareNodePrototype(item?.model?.prototype);
    lf.register(item as any);
  });
}
