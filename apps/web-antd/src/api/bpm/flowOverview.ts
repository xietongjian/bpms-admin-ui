import { requestClient } from '#/api/request';

export interface FlowOverviewFramework {
  id: string;
  name: string;
  code?: string;
  orderNo?: number;
  systemId?: string;
  ownerName?: string;
  businessFlowCount: number;
  publishedCount: number;
  linkedFlowCount: number;
  legacyDiagramCount: number;
  emptyDiagramCount: number;
}

export interface FlowOverviewSystem {
  id: string;
  name: string;
  code?: string;
  descr?: string;
  orderNo?: number;
  frameworkCount: number;
  frameworkWithFlowCount: number;
  businessFlowCount: number;
  publishedCount: number;
  reviewingCount: number;
  draftCount: number;
  linkedFlowCount: number;
  legacyDiagramCount: number;
  emptyDiagramCount: number;
  frameworks: FlowOverviewFramework[];
}

export interface FlowOverviewFlowGap {
  id: string;
  name: string;
  code?: string;
  frameworkId?: string;
  frameworkName?: string;
  systemName?: string;
  ownerName?: string;
  deptId?: string;
  deptName?: string;
  status?: number;
  linkedCount?: number;
  diagramState?: string;
  gapReasons?: string[];
}

export interface FlowOverviewFrameworkGap {
  id: string;
  name: string;
  code?: string;
  systemId?: string;
  systemName?: string;
}

export interface FlowOverviewData {
  statistics: {
    systemCount: number;
    frameworkCount: number;
    frameworkWithFlowCount: number;
    unconfiguredFrameworkCount: number;
    businessFlowCount: number;
    publishedCount: number;
    reviewingCount: number;
    rejectedCount: number;
    draftCount: number;
    linkedFlowCount: number;
    unlinkedFlowCount: number;
    associationCount: number;
    legacyDiagramCount: number;
    emptyDiagramCount: number;
    ownerCoveredFlowCount: number;
  };
  systems: FlowOverviewSystem[];
  gaps: {
    unlinkedFlows: FlowOverviewFlowGap[];
    unpublishedFlows: FlowOverviewFlowGap[];
    legacyFlows: FlowOverviewFlowGap[];
    emptyDiagramFlows: FlowOverviewFlowGap[];
    unconfiguredFrameworks: FlowOverviewFrameworkGap[];
    responsibilityFlows?: FlowOverviewFlowGap[];
    institutionReviewFlows?: FlowOverviewFlowGap[];
    reviewOverdueFlows?: FlowOverviewFlowGap[];
  };
  departmentStatistics?: Array<{
    deptId?: string;
    deptName?: string;
    totalCount: number;
    publishedCount: number;
  }>;
  publishTrend?: Array<{
    month: string;
    count: number;
  }>;
}

export interface FlowOverviewPublishedFlow {
  id: string;
  name: string;
  code?: string;
  frameworkId: string;
  frameworkName?: string;
  systemId: string;
  systemName?: string;
  ownerCode?: string;
  ownerName?: string;
  deptId?: string;
  deptName?: string;
  modelKey?: string;
  modelName?: string;
  versionId: string;
  versionNo?: number;
  publishTime?: string;
  diagramState?: string;
  linkedCount?: number;
  descr?: string;
  relatedModels?: Array<{
    id?: string;
    name?: string;
    modelKey?: string;
    appSn?: string;
    status?: number;
  }>;
}

export interface FlowOverviewPublishedFramework {
  id: string;
  name: string;
  code?: string;
  orderNo?: number;
  systemId?: string;
  ownerName?: string;
  publishedFlowCount: number;
  flows: FlowOverviewPublishedFlow[];
}

export interface FlowOverviewPublishedSystem {
  id: string;
  name: string;
  code?: string;
  descr?: string;
  orderNo?: number;
  frameworkCount: number;
  publishedFlowCount: number;
  linkedFlowCount: number;
  frameworks: FlowOverviewPublishedFramework[];
}

export interface FlowOverviewPublishedData {
  statistics: {
    systemCount: number;
    coveredSystemCount: number;
    frameworkCount: number;
    coveredFrameworkCount: number;
    publishedFlowCount: number;
    linkedFlowCount: number;
    unlinkedFlowCount: number;
    ownerCoveredFlowCount: number;
    recentPublishedCount: number;
  };
  systems: FlowOverviewPublishedSystem[];
}

export interface FlowOverviewPublishedRelatedModel {
  id?: string;
  name?: string;
  modelKey?: string;
  appSn?: string;
  status?: number;
}

export interface FlowOverviewPublishedRelatedInstitution {
  institutionId?: string;
  institutionCode?: string;
  institutionName?: string;
  relationType?: string;
  inherited?: boolean;
  inheritedFromName?: string;
  clauseRef?: string;
  requirementSummary?: string;
  versionId?: string;
  versionName?: string;
  relationStatus?: string;
}

export interface FlowOverviewPublishedVersion {
  id: string;
  versionNo?: number;
  name?: string;
  status?: number;
  publishTime?: string;
  reviewer?: string;
  reviewComment?: string;
  current?: boolean;
}

export interface FlowOverviewPublishedDetail {
  flowId: string;
  versionId: string;
  versionNo?: number;
  latestPublished?: boolean;
  name?: string;
  code?: string;
  ownerCode?: string;
  ownerName?: string;
  deptId?: string;
  deptName?: string;
  modelKey?: string;
  modelName?: string;
  frameworkId?: string;
  frameworkName?: string;
  systemId?: string;
  systemName?: string;
  descr?: string;
  objective?: string;
  startActivity?: string;
  endActivity?: string;
  inputInfo?: string;
  outputInfo?: string;
  roles?: number;
  activities?: number;
  nextProcess?: string;
  processStart?: string;
  processEnd?: string;
  processKpi?: string;
  processType?: string;
  processLevel?: string;
  importance?: string;
  maturity?: string;
  reviewCycleMonths?: number;
  nextReviewDate?: string;
  effectiveDate?: string;
  kpiTarget?: string;
  kpiFrequency?: string;
  kpiOwner?: string;
  upstreamFlows?: Array<{
    id: string;
    name?: string;
    code?: string;
    published?: boolean;
    versionId?: string;
  }>;
  downstreamFlows?: Array<{
    id: string;
    name?: string;
    code?: string;
    published?: boolean;
    versionId?: string;
  }>;
  diagramsInfoXml?: string;
  diagramState?: string;
  publishTime?: string;
  submitTime?: string;
  reviewTime?: string;
  reviewer?: string;
  reviewComment?: string;
  publisher?: string;
  submitter?: string;
  relatedModels: FlowOverviewPublishedRelatedModel[];
  relatedInstitutions: FlowOverviewPublishedRelatedInstitution[];
  publishedVersions: FlowOverviewPublishedVersion[];
}

export const getFlowOverview = () =>
  requestClient.get<FlowOverviewData>('/flow/bpm/flowOverview/governance');

export const getFlowGovernanceOverview = () =>
  requestClient.get<FlowOverviewData>('/flow/bpm/flowOverview/governance');

export const getPublishedFlowOverview = () =>
  requestClient.get<FlowOverviewPublishedData>('/flow/bpm/flowOverview/published');

export const getPublishedFlowDetail = (flowId: string, versionId?: string) =>
  requestClient.get<FlowOverviewPublishedDetail>(`/flow/bpm/flowOverview/published/${flowId}`, { params: versionId ? { versionId } : undefined });

export interface FlowOverviewPublishedArchitecture {
  id: string;
  type: 'system' | 'framework';
  pid?: string;
  systemId?: string;
  systemName?: string;
  name?: string;
  code?: string;
  descr?: string;
  objective?: string;
  ownerCode?: string;
  ownerName?: string;
  deptId?: string;
  deptName?: string;
  level?: string;
  nextProcess?: string;
  inputInfo?: string;
  outputInfo?: string;
  processStart?: string;
  processEnd?: string;
  processKpi?: string;
  diagramsInfoXml?: string;
  diagramState?: string;
}

export const getPublishedArchitecture = (frameworkId: string) =>
  requestClient.get<FlowOverviewPublishedArchitecture>(`/flow/bpm/flowOverview/published/architecture/${frameworkId}`);

export interface FlowOverviewPublishedRelatedModel {
  id?: string;
  name?: string;
  modelKey?: string;
  appSn?: string;
  status?: number;
  categoryName?: string;
  modelEditorXml?: string;
}

export const getPublishedRelatedModel = (flowId: string, modelId: string) =>
  requestClient.get<FlowOverviewPublishedRelatedModel>(`/flow/bpm/flowOverview/published/relatedModel/${flowId}/${modelId}`);

export interface FlowOverviewPublishedInstitutionFile {
  id?: string;
  fileId: string;
  fileName?: string;
  fileSize?: number;
  fileExt?: string;
  fileType?: string;
  sortNo?: number;
}

export interface FlowOverviewPublishedInstitutionDetail {
  institutionId?: string;
  institutionCode?: string;
  institutionName?: string;
  level?: string;
  status?: number;
  effectiveDate?: string;
  expiryDate?: string;
  summary?: string;
  currentVersionId?: string;
  currentVersionName?: string;
  linkedVersionId?: string;
  linkedVersionName?: string;
  linkedVersionSummary?: string;
  linkedVersionEffectiveDate?: string;
  linkedVersionExpiryDate?: string;
  linkedVersionChangeSummary?: string;
  versionMismatch?: boolean;
  linkedFiles?: FlowOverviewPublishedInstitutionFile[];
}

export interface FlowOverviewPublishedInstitutionPreview {
  url?: string;
  fileName?: string;
  fileExt?: string;
  previewMode?: string;
  process?: string;
}

export const getPublishedInstitutionDetail = (
  flowId: string,
  institutionId: string,
  versionId?: string,
) =>
  requestClient.get<FlowOverviewPublishedInstitutionDetail>(`/flow/bpm/flowOverview/published/institution/${flowId}/${institutionId}`, { params: versionId ? { versionId } : undefined });

export const getPublishedInstitutionFilePreviewUrl = (
  flowId: string,
  institutionId: string,
  fileId: string,
  versionId?: string,
) =>
  requestClient.get<FlowOverviewPublishedInstitutionPreview>(
    `/flow/bpm/flowOverview/published/institution/${flowId}/${institutionId}/file/${fileId}/previewUrl`,
    { params: versionId ? { versionId } : undefined },
  );

export const downloadPublishedInstitutionFile = async (
  flowId: string,
  institutionId: string,
  fileId: string,
  versionId?: string,
) => {
  const res: any = await requestClient.get<any>(
    `/flow/bpm/flowOverview/published/institution/${flowId}/${institutionId}/file/${fileId}/download`,
    {
      params: versionId ? { versionId } : undefined,
      responseType: 'blob',
      responseReturn: 'raw',
      timeout: 1_800_000,
    },
  );
  const blob = res?.data;
  const contentType = String(res?.headers?.['content-type'] || blob?.type || '');
  if (blob instanceof Blob && contentType.includes('application/json')) {
    const text = await blob.text();
    let msg = '文件下载失败';
    try {
      const json = JSON.parse(text);
      msg = json?.msg || json?.message || msg;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  return res;
};
