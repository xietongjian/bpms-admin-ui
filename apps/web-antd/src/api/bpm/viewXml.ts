import { baseRequestClient } from '#/api/request';

/**
 * 通过 modelKey 获取流程模型的 BPMN XML。
 * 对应旧项目 src/api/bpm/viewXml.ts 的 GET /viewXml/bpmn/{modelKey}，
 * 供免登录公开流程图预览页使用。
 */
export async function getBpmnXmlByModelKey(modelKey: string): Promise<string> {
  const body = await baseRequestClient.get(
    `/viewXml/bpmn/${encodeURIComponent(modelKey)}`,
    { responseReturn: 'body' },
  );

  // 旧接口直接返回 XML 字符串；兼容 JSON 包装形式
  if (typeof body === 'string') {
    return body;
  }
  if (body && typeof body === 'object') {
    if (typeof body.data === 'string') {
      return body.data;
    }
    if (typeof body.modelXml === 'string') {
      return body.modelXml;
    }
  }
  return '';
}
