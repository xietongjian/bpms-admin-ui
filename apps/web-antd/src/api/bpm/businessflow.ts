import { Base64 } from 'js-base64';

import { requestClient } from '#/api/request';
import { processTreeNodes } from '#/utils/helper/treeHelper';

enum Api {
  GetBusinessFlowListByPage = '/flow/bpm/businessFlow/getPagerModel',
  SaveOrUpdate = '/flow/bpm/businessFlow/saveOrUpdate',
  DeleteBusinessFlow = '/flow/bpm/businessFlow/deleteBusinessFlowById',
  CheckEntityExist = '/flow/bpm/businessFlow/checkEntityExist',
  Delete = '/flow/bpm/businessFlow/delete',
  GetBusinessFlowDetailById = '/flow/bpm/businessFlow/getBusinessFlowById',
  GetLeftTreeNodes = '/flow/bpm/framework/getFrameworkList',
  GetOneTwoLeftTreeNodes = '/flow/bpm/framework/getOneTwoLeftTreeNodes',
  GetChildrenTreeNodes = '/flow/bpm/framework/getChildrenTreeNodeAndBusinessFlowsByPid',
  GetChildrenBusinessFlow = '/flow/bpm/framework/getBfsByFrameworkId',
  GetChildrenBpmnFlow = '/flow/bpm/businessFlowModelinfo/getbfmsByBusinessFlowId',
  MoveBusinessFlowToFrame = '/flow/bpm/businessFlow/updateFrameworkIdById',

  GetBusinessFlowBandTreeNodes = '/flow/bpm/businessFlowModelinfo/getLeftTree',
  GetBusinessFlowTreeNodes = '/flow/bpm/businessFlow/getLeftTreeNodes',
  GetBpmnFlowById = '/flow/bpm/businessFlowModelinfo/getModelInfoById',
}

// 体系架构树
export const getLeftTreeNodes = async () => {
  const res = await requestClient.get(Api.GetLeftTreeNodes);
  return processTreeNodes(res);
};
// 体系架构树（一级和二级）
export const getOneTwoLeftTreeNodes = async () => {
  const res = await requestClient.get(Api.GetOneTwoLeftTreeNodes);
  const treeData = processTreeNodes(res, 'parentId');
  for (const treeDatum of treeData) {
    if (!treeDatum.children?.length) {
      treeDatum.isLeaf = true;
    }
  }
  return treeData;
};
// 体系架构树（三级及其他子级, 以及业务流程）
export const getChildrenTreeNodes = async (type, pid) => {
  const url = `${Api.GetChildrenTreeNodes}/${type}/${pid}`;
  return requestClient.get(url);
};
// 体系架构树绑定的下级业务流程模型
export const getChildrenBusinessFlow = async (frameworkId) => {
  const url = `${Api.GetChildrenBusinessFlow}/${frameworkId}`;
  return requestClient.get(url);
};
// 体系架构树下级业务流程模型绑定的具体bpmn流程
export const getChildrenBpmnFlow = async (businessFlowId) => {
  const url = `${Api.GetChildrenBpmnFlow}/${businessFlowId}`;
  return requestClient.get(url);
};

// 移动业务流程
export const moveBusinessFlowToFrame = async (pid, id) => {
  const url = `${Api.MoveBusinessFlowToFrame}/${pid}/${id}`;
  return requestClient.post(url);
};

// 业务流程树
export const getBusinessFlowTreeNodes = async () => {
  const res = await requestClient.get(Api.GetBusinessFlowTreeNodes);
  return processTreeNodes(res, 'parentId');
};

// 关联流程树
export const getBusinessFlowBandTreeNodes = async () => {
  const res = await requestClient.get(Api.GetBusinessFlowBandTreeNodes);
  return processTreeNodes(res, 'parentId');
};

// 关联的 bpmn 流程内容
export const getBpmnFlowById = async (id) => {
  return requestClient.get(`${Api.GetBpmnFlowById}/${id}`);
};

// 调用方已组装 { query, entity }，这里直接透传
export const getBusinessFlowListByPage = (params: any) => {
  return requestClient.post(Api.GetBusinessFlowListByPage, params);
};

export const saveOrUpdate = (params: any) => {
  // 将html/xml内容进行转成Base64编码传入后端 - 避免xss防攻击拦截
  params.diagramsInfoXml = Base64.encode(params.diagramsInfoXml);
  return requestClient.post(Api.SaveOrUpdate, params, {
    responseReturn: 'body',
  });
};

export const checkEntityExist = (params: any) =>
  requestClient.post<boolean>(Api.CheckEntityExist, params);

export const deleteByIds = (params: Array<string>) =>
  requestClient.post(Api.Delete, params);

export const deleteBusinessFlowById = (params: any) =>
  requestClient.post(
    `${Api.DeleteBusinessFlow}/${params.id}`,
    {},
    {
      successMessageMode: 'message',
    },
  );

export const getBusinessFlowDetailById = (params: any) =>
  requestClient.get(`${Api.GetBusinessFlowDetailById}/${params.id}`);

export const getBusinessFlowOptions = () =>
  requestClient.get('/flow/bpm/businessFlow/options');

export interface BusinessFlowRelationNode {
  id: string;
  name?: string;
  code?: string;
  status?: number;
  processType?: string;
  processLevel?: string;
  importance?: string;
  ownerName?: string;
  deptName?: string;
  frameworkId?: string;
  frameworkName?: string;
  systemName?: string;
  publishedVersionId?: string;
  upstreamFlowIds?: string[];
  downstreamFlowIds?: string[];
}

export interface BusinessFlowRelationEdge {
  source: string;
  target: string;
}

export interface BusinessFlowRelationGraph {
  nodes: BusinessFlowRelationNode[];
  edges: BusinessFlowRelationEdge[];
  cycles: string[][];
  orphanFlowIds: string[];
}

export const getBusinessFlowRelationGraph = () =>
  requestClient.get<BusinessFlowRelationGraph>(
    '/flow/bpm/businessFlow/relationGraph',
  );
