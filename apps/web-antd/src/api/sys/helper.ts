import { requestClient } from '#/api/request';
import { listToTree } from '#/utils/helper/treeHelper';

enum Api {
  GetApiCateTree = '/flow/helper/doc/getApiCateTree',
  GetApiCategories = '/flow/helper/doc/getAllApiCategory',
  GetApiInfoById = '/flow/helper/doc/getApiInfoById',
  GetDocById = '/flow/helper/doc/getDocById',
  GetDocCateTree = '/flow/helper/doc/getDocCateTree',
  GetDocSearchVoByPagerModel = '/flow/helper/doc/getDocSearchVoByPagerModel',
}

/** 帮助中心接口均为公开接口，走默认 requestClient（有 token 时会带上，无 token 也可访问） */
export function getApiCategories() {
  return requestClient.post<any[]>(Api.GetApiCategories, {});
}

export async function getDocCateTree() {
  const list = await requestClient.get<any[]>(Api.GetDocCateTree);
  return list
    ? listToTree(list, { id: 'id', children: 'children', pid: 'parentId' })
    : [];
}

export async function getApiCateTree() {
  const list = await requestClient.get<any[]>(Api.GetApiCateTree);
  return list
    ? listToTree(list, { id: 'id', children: 'children', pid: 'parentId' })
    : [];
}

export function getDocById(id: string) {
  return requestClient.get(`${Api.GetDocById}/${id}`);
}

export function getApiInfoById(id: string) {
  return requestClient.get(`${Api.GetApiInfoById}/${id}`);
}

/** 后端要求 { query: { pageNum, pageSize }, entity } 的分页形态 */
export function getDocSearchVoByPagerModel(params: Record<string, any> = {}) {
  const { pageNum = 1, pageSize = 15, ...entity } = params;
  return requestClient.post<{ rows: any[]; total: number }>(
    Api.GetDocSearchVoByPagerModel,
    { query: { pageNum, pageSize }, entity },
  );
}
