import { requestClient } from '#/api/request';

enum Api {
  ListByUserNo = '/flow/ai/personModelApply/listByUserNo',
  ListByGroupSn = '/flow/ai/personModelApply/listByGroupSn',
  BatchSaveByUser = '/flow/ai/personModelApply/batchSaveByUser',
  BatchSaveByGroup = '/flow/ai/personModelApply/batchSaveByGroup',
}

export interface PersonModelApply {
  id?: string;
  modelId?: string;
  modelKey?: string;
  modelName?: string;
  similarity?: number;
  userNo?: string;
  groupSn?: string;
  createTime?: string;
}

export interface ModelTemplate {
  modelId: string;
  modelKey: string;
  modelName: string;
}

export interface BatchSaveParams {
  userNo?: string;
  groupSn?: string;
  similarity: number;
  templates: ModelTemplate[];
}

export const getPersonModelApplyByUserNo = (userNo: string) =>
  requestClient.get<PersonModelApply[]>(Api.ListByUserNo, { params: { userNo } });

export const getPersonModelApplyByGroupSn = (groupSn: string) =>
  requestClient.get<PersonModelApply[]>(Api.ListByGroupSn, { params: { groupSn } });

export const batchSaveByUser = (params: BatchSaveParams) =>
  requestClient.post<any>(Api.BatchSaveByUser, params, { responseReturn: 'body' });

export const batchSaveByGroup = (params: BatchSaveParams) =>
  requestClient.post<any>(Api.BatchSaveByGroup, params, { responseReturn: 'body' });
