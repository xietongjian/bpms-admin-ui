import { requestClient } from '#/api/request';

enum Api {
  /** 分页执行生成的 SQL 并返回结果 */
  AiExecuteSql = '/flow/aiReport/pagerModel',
  /** AI 生成 ECharts 图表配置 */
  AiGenerateEchart = '/flow/aiReport/generateEchart',
  /** AI 根据用户输入生成 SQL */
  AiGenerateSql = '/flow/aiReport/generateSql',
  /** 查询报表数据列表（不分页，上限1000条） */
  AiQueryList = '/flow/aiReport/queryList',
  /** 导出报表数据为 Excel */
  AiReportExportExcel = '/flow/aiReport/exportReport',
  /** 保存或更新 AI 报表 SQL */
  AiReportSaveOrUpdate = '/flow/aiReport/sql/saveOrUpdate',
  /** 删除 AI 报表 SQL */
  AiReportSqlDeleteById = '/flow/aiReport/sql/deleteById',
  /** 获取报表SQL分页列表 */
  GetReportSqlPagerModel = '/flow/aiReport/sql/getReportSqlPagerModel',
}

export interface PagerModel<T> {
  pageNum: number;
  pageSize: number;
  rows: T[];
  total: number;
}

export interface SqlResult {
  sql: string;
  summary?: string;
  tables?: string[];
}

/** AI 报表 SQL 分页列表 */
export const getReportSqlPagerModel = (params: any) => {
  const query = params && {
    pageNum: params.pageNum,
    pageSize: params.pageSize,
  };
  const entity = { ...params };
  delete entity.pageNum;
  delete entity.pageSize;
  return requestClient.post<any>(Api.GetReportSqlPagerModel, { entity, query });
};

/** AI 根据用户自然语言生成 SQL */
export const aiGenerateSql = (prompt: string) => {
  return requestClient.post<SqlResult>(Api.AiGenerateSql, { input: prompt });
};

/** 分页执行 SQL */
export const aiExecuteSql = (sql: string, pageNum = 1, pageSize = 20) => {
  return requestClient.post<PagerModel<Record<string, any>>>(Api.AiExecuteSql, {
    entity: { sql },
    query: { pageNum, pageSize },
  });
};

/** 查询报表数据列表（不分页） */
export const aiQueryList = (sql: string) => {
  return requestClient.post<Record<string, any>[]>(Api.AiQueryList, { sql });
};

/** AI 生成 ECharts 图表配置 */
export const aiGenerateEchart = (input: string, sql: string, id?: string) => {
  return requestClient.post<string>(Api.AiGenerateEchart, { id, input, sql });
};

/** 保存或更新报表 */
export const aiReportSaveOrUpdate = (params: {
  echartData?: string;
  id?: string;
  name: string;
  sql: string;
}) => {
  return requestClient.post<any>(Api.AiReportSaveOrUpdate, params);
};

/** 删除报表 */
export const deleteAiReportSqlById = (id: string) => {
  return requestClient.post<any>(`${Api.AiReportSqlDeleteById}/${id}`, {});
};

/** 导出报表数据为 Excel（后端返回二进制流） */
export const exportAiReportExcel = async (
  sql: string,
  fileName: string = '报表',
) => {
  const blob = await requestClient.post<any>(
    Api.AiReportExportExcel,
    { sql },
    { responseReturn: 'body', responseType: 'blob' },
  );
  const url = window.URL.createObjectURL(blob as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.xlsx`;
  document.body.append(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
