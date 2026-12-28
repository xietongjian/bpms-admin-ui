import { requestClient } from '#/api/request';

export interface BusinessCategoryNode {
  id: string;
  parentId?: string;
  name: string;
  sortNo?: number;
  dictCount?: number;
  children?: BusinessCategoryNode[];
}

export interface BusinessCategoryItem {
  id?: string;
  parentId?: string;
  name: string;
  sortNo?: number;
}

enum Api {
  Tree = '/flow/bpm/businessCategory/tree',
  SaveOrUpdate = '/flow/bpm/businessCategory/saveOrUpdate',
  DeleteById = '/flow/bpm/businessCategory/deleteById',
}

export const getBusinessCategoryTree = (dictType?: string) =>
  requestClient.get<any>(Api.Tree, {
    params: dictType ? { dictType } : undefined,
  });

export const saveBusinessCategory = (params: BusinessCategoryItem) =>
  requestClient.post<any>(Api.SaveOrUpdate, params);

export const deleteBusinessCategory = (id: string) =>
  requestClient.post<any>(`${Api.DeleteById}/${id}`);
