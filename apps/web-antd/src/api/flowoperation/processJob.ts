import { requestClient } from '#/api/request';

enum Api {
  QueryDeadLetterJobPagerModel = '/flow/flowoperation/job/queryDeadLetterJobPagerModel',
  QueryTimerJobPagerModel = '/flow/flowoperation/job/queryTimerJobPagerModel',
  MoveDeadLetterJobToExecutableJobByJobIds = '/flow/flowoperation/job/moveDeadLetterJobToExecutableJobByJobIds',
  UpdateDuedateById = '/flow/flowoperation/job/updateDuedateById',
}

/**
 * 查询分页
 * @param params
 */
export const queryDeadLetterJobPagerModel = (params: any) => {
  return requestClient.post(Api.QueryDeadLetterJobPagerModel, params);
};

/**
 * 查询分页
 * @param params
 */
export const queryTimerJobPagerModel = (params: any) => {
  // 调用方已组装 { query, entity }，这里直接透传
  return requestClient.post(Api.QueryTimerJobPagerModel, params);
};

/**
 * 获取流程的审批记录
 * @param params
 * /queryTimerJobPagerModel
 */
export const getJobsCount = () => {
  return Promise.all([
    queryTimerJobPagerModel({ query: { pageNum: 1, pageSize: 0 }, entity: {} }),
    queryDeadLetterJobPagerModel({
      query: { pageNum: 1, pageSize: 0 },
      entity: {},
    }),
  ]).then((res) => {
    return { timerJobCount: res[0].total, deadLetterJobCount: res[1].total };
  });
};

/**
 * 批量执行
 * @param params
 * /moveDeadLetterJobToExecutableJobByJobIds
 */
export const moveDeadLetterJobToExecutableJobByJobIds = (jobIds: any) => {
  return requestClient.post(
    Api.MoveDeadLetterJobToExecutableJobByJobIds,
    jobIds,
    { responseReturn: 'body' },
  );
};

/**
 * 修改执行时间
 * @param params
 * /UpdateDuedateById
 */
export const updateDuedateById = (params: any) => {
  return requestClient.post(Api.UpdateDuedateById, params, {
    responseReturn: 'body',
  });
};
