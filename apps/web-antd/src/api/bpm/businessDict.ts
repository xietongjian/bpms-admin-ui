import { requestClient } from '#/api/request';

export type BusinessDictType =
  | 'form'
  | 'deliverable'
  | 'kpi'
  | 'system'
  | 'dept'
  | 'position'
  | 'role'
  | 'person';

export interface BusinessDictItem {
  id?: string;
  dictType: BusinessDictType | string;
  code?: string;
  name: string;
  categoryId?: string;
  categoryName?: string;
  ownerDeptId?: string;
  ownerDeptName?: string;
  ownerUserCode?: string;
  ownerUserName?: string;
  versionNo?: string;
  effectiveDate?: string;
  expireDate?: string;
  formType?: string;
  formKey?: string;
  formUsageScene?: string;
  formFillRole?: string;
  formTemplateUrl?: string;
  systemId?: string;
  systemName?: string;
  deliverableType?: string;
  acceptanceCriteria?: string;
  archiveRequired?: number;
  kpiFormula?: string;
  kpiUnit?: string;
  kpiTargetValue?: string;
  kpiFrequency?: string;
  kpiDataSource?: string;
  status?: number;
  sortNo?: number;
  remark?: string;
  creator?: string;
  createTime?: string;
  updateTime?: string;
}

export interface BusinessDictCategoryItem {
  category: string;
  count: number;
}

enum Api {
  List = '/flow/bpm/businessDict/list',
  Page = '/flow/bpm/businessDict/page',
  Counts = '/flow/bpm/businessDict/counts',
  Options = '/flow/bpm/businessDict/options',
  SaveOrUpdate = '/flow/bpm/businessDict/saveOrUpdate',
  DeleteById = '/flow/bpm/businessDict/deleteById',
}

export const getBusinessDictList = (params: {
  dictType?: string;
  status?: number;
  keyword?: string;
  categoryId?: string;
}) => requestClient.get<any>(Api.List, { params });

export const getBusinessDictPage = (params: {
  dictType?: string;
  status?: number;
  keyword?: string;
  categoryId?: string;
  pageNum?: number;
  pageSize?: number;
}) => requestClient.get<any>(Api.Page, { params });

export const getBusinessDictCounts = () => requestClient.get<any>(Api.Counts);

export const getBusinessDictOptions = (
  dictType?: string,
  params?: { keyword?: string; limit?: number },
) =>
  requestClient.get<any>(Api.Options, {
    params: {
      ...(dictType ? { dictType } : {}),
      ...(params || {}),
    },
  });

export const saveBusinessDict = (params: BusinessDictItem) =>
  requestClient.post<any>(Api.SaveOrUpdate, params);

export const deleteBusinessDict = (id: string) =>
  requestClient.post<any>(`${Api.DeleteById}/${id}`);
