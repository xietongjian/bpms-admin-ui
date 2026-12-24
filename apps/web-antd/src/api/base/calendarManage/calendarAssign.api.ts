import { requestClient } from '#/api/request';

enum Api {
  CalendarTypeList = '/flow/common/calendarType/list',
  CalendarYearList = '/flow/common/calendarYear/list',
  CalendarYearOrgDeleteById = '/flow/common/calendarYearOrg/deleteById/',
  CalendarYearOrgPage = '/flow/common/calendarYearOrg/page',
  CalendarYearOrgSaveOrUpdate = '/flow/common/calendarYearOrg/saveOrUpdate',
  CalendarYearOrgUpdateRemark = '/flow/common/calendarYearOrg/updateRemark',
}

/**
 * 组装分页参数：后端要求 { query, entity }
 */
function buildPageParams(params: any, extraEntity: Record<string, any> = {}) {
  const query = {
    pageNum: params?.pageNum || 1,
    pageSize: params?.pageSize || 10,
  };
  const entity = { ...params, ...extraEntity };
  delete entity.pageNum;
  delete entity.pageSize;
  return { entity, query };
}

/**
 * 日历分配分页
 * @param params
 */
export async function getCalendarYearOrgPage(params: any) {
  const { orgId, ...rest } = params || {};
  return requestClient.post(
    Api.CalendarYearOrgPage,
    buildPageParams(rest, { orgId }),
  );
}

/**
 * 保存日历分配
 * @param params
 */
export async function saveCalendarYearOrg(params: any) {
  return requestClient.post(Api.CalendarYearOrgSaveOrUpdate, params, {
    responseReturn: 'body',
  });
}

/**
 * 更新日历分配备注
 * @param params
 */
export async function updateCalendarYearOrgRemark(params: any) {
  return requestClient.post(Api.CalendarYearOrgUpdateRemark, params, {
    responseReturn: 'body',
  });
}

/**
 * 删除日历分配
 * @param id
 */
export async function deleteCalendarYearOrgById(id: string) {
  return requestClient.post(
    `${Api.CalendarYearOrgDeleteById}${id}`,
    {},
    { responseReturn: 'body' },
  );
}

/**
 * 获取日历类型列表
 */
export async function getCalendarTypeList(keyword = '') {
  return requestClient.post(Api.CalendarTypeList, { keyword });
}

/**
 * 获取可用日历列表
 */
export async function getAvailableCalendarList(params: {
  keyword?: string;
  typeCode?: string;
  year?: string;
}) {
  return requestClient.post(Api.CalendarYearList, params);
}
