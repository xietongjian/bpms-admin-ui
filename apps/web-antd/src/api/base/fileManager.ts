import { requestClient } from '#/api/request';

enum Api {
  Delete = '/flow/base/flowFileInfo/deleteFileById',
  DeleteBatch = '/flow/base/flowFileInfo/deleteFileByIdList',
  PageList = '/flow/base/flowFileInfo/getPagerModel',
}

/**
 * 获取文件列表
 * @param params
 */
export async function getFlowFileList(params: any) {
  const query = params?.query || {
    pageNum: (params?.pageIndex ?? params?.pageNum ?? 0) + 1,
    pageSize: params?.pageSize || 20,
  };
  const entity = { ...(params?.entity || params) };
  delete entity.pageIndex;
  delete entity.pageNum;
  delete entity.pageSize;
  delete entity.entity;
  delete entity.query;
  return requestClient.post(Api.PageList, { query, entity });
}

/**
 * 删除文件
 * @param params
 */
export async function deleteFileById(params: { id: string }) {
  return requestClient.post(
    `${Api.Delete}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );
}

/**
 * 批量删除文件
 * @param ids
 */
export async function batchDeleteFileByIdList(ids: string[]) {
  return requestClient.post(Api.DeleteBatch, ids, { responseReturn: 'body' });
}
