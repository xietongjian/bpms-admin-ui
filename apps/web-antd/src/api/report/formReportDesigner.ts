import { requestClient } from '#/api/request';

enum Api {
  GetAllMainTables = '/flow/form/custom/formInfoSql/reportDesigner/getAllMainTables',
  GetColumnsByTableName = '/flow/form/custom/formInfoSql/reportDesigner/getColumnsByTableName',
  SaveFormInfoSql = '/flow/form/custom/formInfoSql/reportDesigner/saveFormInfoSql',
  GetFormInfoSqlById = '/flow/form/custom/formInfoSql/reportDesigner/getFormInfoSqlById',
  GetReportDesignerPagerModel = '/flow/form/custom/formInfoSql/reportDesigner/getPagerModel',
  UpdateStatus = '/flow/form/custom/formInfoSql/reportDesigner/updateStatus',
  GenerateReportColumns = '/flow/form/custom/formInfoSql/reportDesigner/generateReportColumns',
  GenerateReportDataByPagerModel = '/flow/form/custom/formInfoSql/reportDesigner/generateReportDataByPagerModel',
}

/** 组装分页参数：后端要求 { query, entity } */
function buildPageParams(params: any) {
  const query = {
    pageNum: params?.pageNum || 1,
    pageSize: params?.pageSize || 10,
  };
  const entity = { ...(params || {}) };
  delete entity.pageNum;
  delete entity.pageSize;
  return { entity, query };
}

/** 获取所有主表 */
export const getAllMainTables = async (params?: any) => {
  const res = await requestClient.get<any[]>(Api.GetAllMainTables, {
    params,
  });
  return (res || []).map((item: any) => ({
    ...item,
    tableComment: item.tableComment || item.tableName,
  }));
};

/** 获取表字段 */
export const getColumnsByTableName = async (tableName: string) => {
  const res = await requestClient.get<any[]>(Api.GetColumnsByTableName, {
    params: { tableName },
  });
  return (res || []).map((item: any) => ({
    ...item,
    columnComment: item.columnComment || item.columnName,
  }));
};

/** 报表设计器分页 */
export const getReportDesignerPagerModel = (params: any) => {
  return requestClient.post<any>(
    Api.GetReportDesignerPagerModel,
    buildPageParams(params),
  );
};

/** 保存报表配置 */
export const saveFormInfoSql = (params: any) => {
  return requestClient.post<any>(Api.SaveFormInfoSql, params, {
    responseReturn: 'body',
  });
};

/** 根据 ID 获取报表配置 */
export const getFormInfoSqlById = (params: { id: string }) => {
  return requestClient.get<any>(Api.GetFormInfoSqlById, { params });
};

/** 启用/停用报表 */
export const updateReportStatus = (params: any) => {
  return requestClient.post<any>(Api.UpdateStatus, params, {
    responseReturn: 'body',
  });
};

/** 删除报表 */
export const deleteReportById = (params: any) => {
  return requestClient.post<any>(Api.UpdateStatus, params, {
    responseReturn: 'body',
  });
};

/** 生成报表列 */
export const generateReportColumns = (params: any) => {
  return requestClient.post<any>(Api.GenerateReportColumns, params);
};

/** 分页生成报表数据 */
export const generateReportDataByPagerModel = (params: any) => {
  return requestClient.post<any>(Api.GenerateReportDataByPagerModel, params);
};
