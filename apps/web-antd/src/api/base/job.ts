import { requestClient } from '#/api/request';

export interface JobInfoItem {
  id?: string;
  jobCode: string;
  jobName: string;
  cronExpression: string;
  status?: number;
  description?: string;
  jobParams?: string;
  lastRunTime?: string;
  lastRunStatus?: string;
  nextRunTime?: string;
  sort?: number;
  timeoutSeconds?: number;
  runHost?: string;
  remark?: string;
  createTime?: string;
  updateTime?: string;
}

export interface JobHandlerOption {
  jobCode: string;
  jobName?: string;
  description?: string;
  defaultSort?: number;
  configured: boolean;
}

enum Api {
  Page = '/flow/common/job/page',
  Handlers = '/flow/common/job/handlers',
  Detail = '/flow/common/job/detail',
  Create = '/flow/common/job/create',
  Update = '/flow/common/job/update',
  Delete = '/flow/common/job/deleteById',
  ChangeStatus = '/flow/common/job/changeStatus',
  Trigger = '/flow/common/job/trigger',
  Logs = '/flow/common/job/logs',
}

export function getJobPage(params: any) {
  return requestClient.get<any>(Api.Page, { params });
}

export function getJobHandlers() {
  return requestClient.get<JobHandlerOption[]>(Api.Handlers);
}

export function getJobDetail(id: string) {
  return requestClient.get<JobInfoItem>(`${Api.Detail}/${id}`);
}

export function createJob(data: JobInfoItem) {
  return requestClient.post<any>(Api.Create, data);
}

export function updateJob(id: string, data: JobInfoItem) {
  return requestClient.post<any>(`${Api.Update}/${id}`, data);
}

export function deleteJob(id: string) {
  return requestClient.post<any>(`${Api.Delete}/${id}`);
}

export function changeJobStatus(id: string, status: number) {
  return requestClient.post<any>(`${Api.ChangeStatus}/${id}?status=${status}`);
}

export function triggerJob(id: string) {
  return requestClient.post<any>(`${Api.Trigger}/${id}`);
}

export function getJobLogs(id: string, params: any) {
  return requestClient.get<any>(`${Api.Logs}/${id}`, { params });
}
