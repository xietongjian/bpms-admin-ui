import { requestClient } from '#/api/request';

enum Api {
  GetBusinessModelInfoByBusinessFlowId = '/flow/bpm/businessFlowModelinfo/getBusinessModelInfoByBusinessFlowId',
  SaveOrUpdate = '/flow/bpm/businessFlowModelinfo/saveOrUpdate',
  Delete = '/flow/bpm/businessFlowModelinfo/delete',
  ListAll = '/flow/bpm/businessFlowModelinfo/listAll',
  Stats = '/flow/bpm/businessFlowModelinfo/stats',
}

export const getAllBusinessFlowModelinfo = () => requestClient.get(Api.ListAll);

export const getBusinessFlowModelinfoStats = () =>
  requestClient.get<{
    linkedFlows: number;
    totalAssociations: number;
    totalFlows: number;
    unlinkedFlows: number;
  }>(Api.Stats);

// 获取子表单列表数据
export function getBusinessModelInfoByBusinessFlowId(params: any) {
  return requestClient.get(
    `${Api.GetBusinessModelInfoByBusinessFlowId}/${params.businessFlowId}`,
  );
}

export const saveOrUpdate = (params: any) => {
  return requestClient.post(
    `${Api.SaveOrUpdate}/${params.businessFlowId}`,
    params.modelInfoIds,
    {
      responseReturn: 'body',
    },
  );
};

export const deleteByIds = (params?: Array<string>) =>
  requestClient.post(Api.Delete, params, { responseReturn: 'body' });
