import { requestClient } from '#/api/request';

enum Api {
  GetInfo = '/flow/flowable/serviceErrorLogInfo/getById',
  GetProcessInfo = '/flow/query/getHighLightedNodeVoByProcessInstanceId',
  PageList = '/flow/flowable/serviceErrorLogInfo/getPagerModel',
  TryAgain = '/flow/flowable/serviceErrorLogInfo/execute',
}

/** 组装分页参数：后端要求 { query: { pageNum, pageSize }, entity } */
function buildPageParams(params: any) {
  const query = {
    pageNum: params?.query?.pageNum ?? params?.pageNum ?? 1,
    pageSize: params?.query?.pageSize ?? params?.pageSize ?? 20,
  };
  const entity = { ...(params?.entity || params) };
  delete entity.pageIndex;
  delete entity.pageNum;
  delete entity.pageSize;
  delete entity.entity;
  delete entity.query;
  return { entity, query };
}

/** 获取错误日志分页列表 */
export async function getPageList(params: any) {
  const res = await requestClient.post(Api.PageList, buildPageParams(params));
  const rows = res?.rows || res?.data?.rows || [];
  rows.forEach((item: any) => {
    if (item.requestInfo) {
      try {
        item.requestInfoJson = JSON.parse(item.requestInfo);
      } catch {
        delete item.requestInfoJson;
      }
    }
    if (item.errorInfo) {
      try {
        item.errorInfoJson = JSON.parse(item.errorInfo);
      } catch {
        delete item.errorInfoJson;
      }
    }
  });
  return res;
}

/** 重新执行 */
export async function tryAgain(params: { id: string }) {
  return requestClient.post(
    `${Api.TryAgain}/${params.id}`,
    {},
    { responseReturn: 'body' },
  );
}

/** 获取错误日志详情 */
export async function getInfo(params: { id: string }) {
  return requestClient.get(`${Api.GetInfo}/${params.id}`);
}

/** 获取流程高亮节点信息 */
export async function getProcessInfo(params: { processInstanceId: string }) {
  return requestClient.get(`${Api.GetProcessInfo}/${params.processInstanceId}`);
}
