import { requestClient } from '#/api/request';

enum Api {
  DeptEfficiencyNode = '/flow/mongo/bpr/dept/efficiency/getDeptEfficiencyNode',
  DeptEfficiencyMetrics = '/flow/mongo/bpr/dept/efficiency/getDeptEfficiencyMetrics',
  DeptProcessEfficiency = '/flow/mongo/bpr/dept/efficiency/getDeptProcessEfficiency',
  Top20ProcessCategories = '/flow/mongo/bpr/dept/efficiency/getTop20ProcessCategories',
  Top10DeptProcessSummary = '/flow/mongo/bpr/dept/efficiency/getTop10DeptProcessSummary',
  DeptProcessAnalysis = '/flow/mongo/bpr/dept/efficiency/getDeptProcessAnalysis',

  DeptEfficiencySharding = '/flow/mongo/bpr/task/getDeptEfficiencySharding',
  DeptProcessStats = '/flow/mongo/bpr/task/getDeptProcessStats',
  DeptMonthlyStats = '/flow/mongo/bpr/task/getDeptMonthlyStats',
  FishedCompletedStats = '/flow/mongo/bpr/task/getFishedCompletedStats',

  CurrentMonthAverageDuration = '/flow/mongo/bpr/procInst/getCurrentMonthAverageDuration',
  CurrentMonthEfficiencyData = '/flow/mongo/bpr/procInst/getCurrentMonthEfficiencyData',
  TopProcDefByCompletionRate = '/flow/mongo/bpr/procInst/getTopProcDefByCompletionRate',
}

export interface EfficiencyRangeParams {
  startOfMonth: string;
  startOfNextMonth: string;
}

export interface DeptEfficiencyItem {
  avgDuration: number | null;
  nodeCount: number | null;
  topDeptId: string;
  topDeptName: string;
}

export interface DeptEfficiencyResult {
  deptStats: DeptEfficiencyItem[];
  overallAvg: number;
}

export interface EfficiencyData {
  approvedCount: number;
  averageDuration: number;
  averagePreDuration: number;
  efficiencyIndex: number;
  rejectionRate: number;
}

export interface TopProcDefItem {
  completedCount: number;
  completionRate: number;
  processDefinitionKey: string;
  processDefinitionName: string;
  startedCount: number;
}

export interface DeptProcessStatsItem {
  launchProcessCount: number;
  rejectCount: number;
  topDeptId: string;
  topDeptName: string;
}

export interface DeptProcessStatsResult {
  deptStats: DeptProcessStatsItem[];
  overallRejectAvg: number;
}

export interface DeptMonthlyStatsItem {
  completedProcessCount: number;
  completedTaskCount: number;
  launchProcessCount: number;
  launchTaskCount: number;
  month: string;
  processCompletionRate: number;
  taskCompletionRate: number;
}

export interface FishedCompletedStatsItem {
  avgNodesPerProcess: number;
  avgProcessDurationHours: number;
  avgTaskDurationHours: number;
  completedProcessCount: number;
  topDeptId: string;
  topDeptName: string;
}

export interface SubDeptEfficiencyItem {
  avgDuration: number | null;
  nodeCount: number | null;
  subDeptId: string;
  subDeptName: string;
}

export interface SubDeptEfficiencyResult {
  companyAvgDuration: number;
  subDeptStats: SubDeptEfficiencyItem[];
}

export interface Top20DeptStatsItem {
  deptId: string;
  deptName: string;
  finishedCount: number;
}

export interface SubDeptMetricsItem {
  currentMonthAvgDuration: number;
  efficiencyIndex: number;
  rejectRate: number;
  subDeptId: string;
  subDeptName: string;
}

export interface SubDeptMetricsResult {
  companyAvgDuration: number;
  subDeptStats: SubDeptMetricsItem[];
}

export interface DeptProcessEfficiencyItem {
  deptId: string;
  deptName: string;
  finishedProc: number;
  finishedTask: number;
  procFinishRate: number;
  taskFinishRate: number;
  totalProc: number;
  totalTask: number;
}

export interface DeptProcessAnalysisItem {
  procCount: number;
  rejectCount: number;
  topDeptId: string;
  topDeptName: string;
}

export interface Top10DeptProcessItem {
  avgNodeCountPerProc: number;
  avgNodeDurationHours: number;
  avgProcDurationHours: number;
  deptId: string;
  deptName: string;
  finishedProcCount: number;
}

/** 部门流程效率 */
export const getDeptEfficiencySharding = (data: EfficiencyRangeParams) => {
  return requestClient.post<DeptEfficiencyResult>(Api.DeptEfficiencySharding, data);
};

/** 当前月平均耗时 */
export const getCurrentMonthAverageDuration = (data: EfficiencyRangeParams) => {
  return requestClient.post<number>(Api.CurrentMonthAverageDuration, data);
};

/** 当前月效率总览 */
export const getCurrentMonthEfficiencyData = (data: EfficiencyRangeParams) => {
  return requestClient.post<EfficiencyData>(Api.CurrentMonthEfficiencyData, data);
};

/** 流程完成率 TOP */
export const getTopProcDefByCompletionRate = (data: EfficiencyRangeParams) => {
  return requestClient.post<TopProcDefItem[]>(Api.TopProcDefByCompletionRate, data);
};

/** 部门流程质量（驳回） */
export const getDeptProcessStats = (data: EfficiencyRangeParams) => {
  return requestClient.post<DeptProcessStatsResult>(Api.DeptProcessStats, data);
};

/** 部门月度统计 */
export const getDeptMonthlyStats = (data: EfficiencyRangeParams) => {
  return requestClient.post<DeptMonthlyStatsItem[]>(Api.DeptMonthlyStats, data);
};

/** 已完成流程统计 TOP */
export const getFishedCompletedStats = (data: EfficiencyRangeParams) => {
  return requestClient.post<FishedCompletedStatsItem[]>(Api.FishedCompletedStats, data);
};

/** 节点时效监控 */
export const getDeptEfficiencyNode = (data: EfficiencyRangeParams & { deptId: string }) => {
  return requestClient.post<SubDeptEfficiencyResult>(Api.DeptEfficiencyNode, data);
};

/** 部门效率指标 */
export const getDeptEfficiencyMetrics = (data: EfficiencyRangeParams & { deptId: string }) => {
  return requestClient.post<SubDeptMetricsResult>(Api.DeptEfficiencyMetrics, data);
};

/** TOP20 流程分类 */
export const getTop20ProcessCategories = (data: EfficiencyRangeParams & { deptId: string }) => {
  return requestClient.post<{ top20DeptStats: Top20DeptStatsItem[] }>(Api.Top20ProcessCategories, data);
};

/** TOP10 部门流程汇总 */
export const getTop10DeptProcessSummary = (data: EfficiencyRangeParams & { deptId: string }) => {
  return requestClient.post<{ top10DeptStats: Top10DeptProcessItem[] }>(Api.Top10DeptProcessSummary, data);
};

/** 部门流程分析 */
export const getDeptProcessAnalysis = (data: EfficiencyRangeParams & { deptId: string }) => {
  return requestClient.post<{ deptStats: DeptProcessAnalysisItem[] }>(Api.DeptProcessAnalysis, data);
};

/** 部门流程效率（流程/任务发起与办结） */
export const getDeptProcessEfficiency = (data: EfficiencyRangeParams & { deptId: string }) => {
  return requestClient.post<{ deptStats: DeptProcessEfficiencyItem[] }>(Api.DeptProcessEfficiency, data);
};
