export interface FlowGraphTemplate {
  nodes: any[];
  edges: any[];
}

type ExecutorKey = 'h' | 's' | 'm';

interface ActivityDef {
  text: string;
  exec: ExecutorKey;
  owner?: string;
  dept?: string;
  system?: string;
  sla?: string;
}

interface SupportDef {
  kind:
    | 'form'
    | 'rule'
    | 'deliverable'
    | 'system'
    | 'riskControl'
    | 'kpi'
    | 'milestone'
    | 'dataObject'
    | 'dataStore';
  text: string;
}

interface StageDef {
  t: string;
  a: ActivityDef[];
  s: SupportDef[];
}

const A = (
  text: string,
  exec: ExecutorKey,
  owner: string,
  dept: string,
  system: string,
  sla: string,
): ActivityDef => ({ text, exec, owner, dept, system, sla });
const S = (kind: SupportDef['kind'], text: string): SupportDef => ({ kind, text });

const EXEC_MAP: Record<ExecutorKey, string> = { h: 'human', s: 'system', m: 'hybrid' };
const SLOT = 190;
const STAGE_Y = 290;
const STAGE_HEIGHT = 380;

const SUPPORT_META: Record<
  SupportDef['kind'],
  { type: string; width: number; height: number; kind?: string; rx?: number; ry?: number }
> = {
  form: { type: 'biz:form', width: 136, height: 64, kind: 'form' },
  rule: { type: 'biz:rule', width: 120, height: 62, kind: 'rule' },
  deliverable: { type: 'biz:deliverable', width: 156, height: 62, kind: 'deliverable' },
  system: { type: 'biz:system', width: 110, height: 60 },
  riskControl: { type: 'biz:riskControl', width: 100, height: 62 },
  kpi: { type: 'biz:kpi', width: 104, height: 52, rx: 52, ry: 26 },
  milestone: { type: 'biz:milestone', width: 92, height: 60, kind: 'milestone' },
  dataObject: { type: 'biz:dataObject', width: 120, height: 56 },
  dataStore: { type: 'biz:dataStore', width: 120, height: 60 },
};

const SUPPORT_STYLES: Record<SupportDef['kind'], Record<string, any>> = {
  form: { fill: '#f6ffed', stroke: '#00b42a', strokeWidth: 1.5 },
  rule: { fill: '#f9f0ff', stroke: '#722ed1', strokeWidth: 1.6 },
  deliverable: { fill: '#fffbe6', stroke: '#d4b106', strokeWidth: 1.5 },
  system: { fill: '#f0f5ff', stroke: '#2f54eb', strokeWidth: 1.5 },
  riskControl: { fill: '#fff1f0', stroke: '#f53f3f', strokeWidth: 1.6 },
  kpi: { fill: '#e6fffb', stroke: '#13c2c2', strokeWidth: 1.6 },
  milestone: { fill: '#e6fffb', stroke: '#13c2c2', strokeWidth: 1.8 },
  dataObject: { fill: '#e6f4ff', stroke: '#0096F5', strokeWidth: 1.5 },
  dataStore: { fill: '#f2f3f5', stroke: '#86909c', strokeWidth: 1.5 },
};

function createTemplateEdge(
  id: string,
  sourceNodeId: string,
  targetNodeId: string,
  flowType = 'normal',
) {
  const edge: any = { id, type: 'polyline', sourceNodeId, targetNodeId };
  if (flowType !== 'normal') {
    edge.properties = {
      flowType,
      style:
        flowType === 'association'
          ? { stroke: '#86909c', strokeDasharray: '4 4', strokeWidth: 1.2 }
          : { stroke: '#0096F5' },
    };
  }
  return edge;
}

function buildBusinessTemplate(stages: StageDef[]): FlowGraphTemplate {
  const nodes: any[] = [];
  const edges: any[] = [];
  let cursorX = 40;
  let prevStageLastActId = '';
  let seq = 0;

  stages.forEach((stage, stageIndex) => {
    const maxCols = Math.max(stage.a.length, Math.min(stage.s.length, 2), 1);
    const stageWidth = Math.max(300, maxCols * SLOT + 20);
    const stageId = `biz-stage-${stageIndex + 1}`;
    const stageX = cursorX + stageWidth / 2;

    nodes.push({
      id: stageId,
      type: 'biz:stage',
      x: stageX,
      y: STAGE_Y,
      text: stage.t,
      properties: {
        width: stageWidth,
        height: STAGE_HEIGHT,
        kind: 'stage',
        style: {
          fill: '#f2f9ff',
          stroke: '#0096F5',
          strokeWidth: 1.5,
          strokeDasharray: '6 4',
        },
      },
    });

    const stageActs: any[] = [];
    stage.a.forEach((act, i) => {
      seq += 1;
      const id = `biz-act-${seq}`;
      const node = {
        id,
        type: 'biz:activity',
        x: cursorX + 95 + i * SLOT,
        y: 235,
        text: act.text,
        properties: {
          width: 140,
          height: 56,
          radius: 6,
          executorType: EXEC_MAP[act.exec] || 'human',
          owner: act.owner || '',
          dept: act.dept || '',
          system: act.system || '',
          sla: act.sla || '',
          remark: '',
          parentStageId: stageId,
          style: { fill: '#ffffff', stroke: '#0096F5', strokeWidth: 1.6 },
        },
      };
      nodes.push(node);
      stageActs.push(node);
      if (i > 0) {
        edges.push(createTemplateEdge(`biz-edge-${seq}`, stageActs[i - 1].id, id));
      }
    });

    if (prevStageLastActId && stageActs.length) {
      edges.push(createTemplateEdge(`biz-edge-${seq}-cross`, prevStageLastActId, stageActs[0].id));
    }
    prevStageLastActId = stageActs[stageActs.length - 1]?.id || prevStageLastActId;

    const anchorNode = stageActs[stageActs.length - 1];
    stage.s.forEach((sup, i) => {
      const meta = SUPPORT_META[sup.kind] || SUPPORT_META.form;
      const id = `biz-sup-${stageIndex + 1}-${i + 1}`;
      const row = Math.floor(i / 2);
      const col = i % 2;
      const props: Record<string, any> = {
        width: meta.width,
        height: meta.height,
        style: SUPPORT_STYLES[sup.kind] || SUPPORT_STYLES.form,
        remark: '',
        parentStageId: stageId,
      };
      if (meta.kind) props.kind = meta.kind;
      if (meta.rx) props.rx = meta.rx;
      if (meta.ry) props.ry = meta.ry;
      nodes.push({
        id,
        type: meta.type,
        x: cursorX + 95 + col * SLOT,
        y: row === 0 ? 355 : 430,
        text: sup.text,
        properties: props,
      });
      if (anchorNode) {
        edges.push(
          createTemplateEdge(
            `biz-assoc-${stageIndex + 1}-${i + 1}`,
            anchorNode.id,
            id,
            'association',
          ),
        );
      }
    });

    cursorX += stageWidth + 50;
  });

  return { nodes, edges };
}

export function buildBusinessStarterTemplate(): FlowGraphTemplate {
  return buildBusinessTemplate([
    {
      t: '需求受理',
      a: [
        A('需求受理与登记', 'h', '业务经办人', '业务部门', '', '1个工作日'),
        A('需求分类与规则校验', 's', '', '业务部门', '业务支撑系统', '实时'),
      ],
      s: [S('form', '业务申请单'), S('milestone', '受理确认')],
    },
    {
      t: '协同执行',
      a: [
        A('业务方案制定', 'm', '业务专员', '业务部门', '业务支撑系统', '3个工作日'),
        A('业务处理与协同', 'm', '业务执行岗', '业务部门', '业务支撑系统', '5个工作日'),
      ],
      s: [
        S('deliverable', '业务方案'),
        S('system', '业务支撑系统'),
        S('riskControl', '关键节点风险'),
      ],
    },
    {
      t: '评审闭环',
      a: [
        A('结果评审与确认', 'h', '业务评审组', '业务部门', '', '2个工作日'),
        A('归档与复盘', 'm', '业务管理岗', '综合管理部', '档案管理系统', '2个工作日'),
      ],
      s: [S('deliverable', '业务成果台账'), S('kpi', '流程按期完成率')],
    },
  ]);
}

export function buildStrategyBusinessTemplate(): FlowGraphTemplate {
  return buildBusinessTemplate([
    {
      t: '战略洞察',
      a: [
        A('外部环境与行业趋势分析', 'h', '战略研究岗', '战略规划部', '', '3个工作日'),
        A('内部经营能力诊断', 'm', '战略规划岗', '战略规划部', '经营分析系统', '3个工作日'),
      ],
      s: [S('deliverable', '战略洞察报告'), S('kpi', '洞察覆盖维度数')],
    },
    {
      t: '规划编制',
      a: [
        A('战略目标与举措制定', 'h', '战略规划负责人', '战略规划部', '', '5个工作日'),
        A('战略举措资源测算', 'm', '财务分析师', '财务部', '经营分析系统', '3个工作日'),
      ],
      s: [
        S('form', '战略规划方案模板'),
        S('riskControl', '战略目标与资源脱节风险'),
        S('system', '经营分析系统'),
      ],
    },
    {
      t: '评审发布',
      a: [
        A('战略规划评审', 'h', '战略委员会', '战略与治理委员会', '', '2个工作日'),
        A('规划发布宣贯', 'h', '综合管理岗', '综合管理部', '', '2个工作日'),
      ],
      s: [
        S('milestone', '战略规划发布'),
        S('deliverable', '战略规划方案'),
        S('kpi', '战略举措按期完成率'),
      ],
    },
  ]);
}

export function buildProcurementBusinessTemplate(): FlowGraphTemplate {
  return buildBusinessTemplate([
    {
      t: '采购需求',
      a: [
        A('采购需求提报', 'h', '需求专员', '需求部门', '', '1个工作日'),
        A('预算与库存校验', 's', '', '采购部门', '采购管理系统', '实时'),
      ],
      s: [S('form', '采购申请单'), S('milestone', '需求确认')],
    },
    {
      t: '采购执行',
      a: [
        A('询价比价与定标', 'h', '采购专员', '采购部', '', '3个工作日'),
        A('采购订单执行', 'm', '采购专员', '采购部', '采购管理系统', '5个工作日'),
      ],
      s: [
        S('deliverable', '采购定标记录'),
        S('system', '采购管理系统'),
        S('rule', '供应商准入与比价规则'),
        S('riskControl', '供应商履约风险'),
      ],
    },
    {
      t: '验收结算',
      a: [
        A('到货验收', 'h', '库管员', '仓储部', '', '2个工作日'),
        A('对账结算', 'm', '采购专员', '采购部', '采购管理系统', '2个工作日'),
      ],
      s: [S('deliverable', '验收结算单'), S('milestone', '订单关闭'), S('kpi', '采购按期交付率')],
    },
  ]);
}

export function buildRectificationBusinessTemplate(): FlowGraphTemplate {
  return buildBusinessTemplate([
    {
      t: '问题移交',
      a: [
        A('审计检查问题确认', 'h', '审计经理', '审计部', '', '1个工作日'),
        A('整改责任分解', 'h', '整改责任人', '责任部门', '', '1个工作日'),
      ],
      s: [S('form', '整改通知单'), S('system', '整改管理系统')],
    },
    {
      t: '整改执行',
      a: [
        A('整改措施制定', 'h', '整改责任人', '责任部门', '', '3个工作日'),
        A('整改证据上传', 'm', '整改经办人', '责任部门', '整改管理系统', '5个工作日'),
      ],
      s: [
        S('deliverable', '整改报告'),
        S('riskControl', '整改不彻底风险'),
        S('system', '整改管理系统'),
      ],
    },
    {
      t: '验证销号',
      a: [
        A('整改验证与销号', 'h', '审计经理', '审计部', '', '3个工作日'),
        A('复盘与制度优化', 'h', '内控负责人', '内控部', '', '2个工作日'),
      ],
      s: [S('milestone', '问题销号'), S('kpi', '整改按期完成率')],
    },
  ]);
}
