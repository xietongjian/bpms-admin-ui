/**
 * 兼容 vben 2.x 时期项目里使用的全局类型。
 *
 * vben5 把这些类型放进了 `@vben/types`，但迁移中的大量文件仍直接使用旧全局名称，
 * 这里统一声明，避免逐个文件补 import。
 */
declare global {
  /** 任意可索引对象 */
  type Recordable<T = any> = Record<string, T>;
  /** 可空类型 */
  type Nullable<T> = null | T;
  /** 任意函数 */
  type Fn<T = any> = (...args: any[]) => T;
  /** 链接打开目标 */
  type TargetContext = '_blank' | '_parent' | '_self' | '_top';
  /** Vue 的 PropType 类型（仅类型，不产生运行时依赖） */
  type PropType<T> = import('vue').PropType<T>;
  /** 深度可选 */
  type DeepPartial<T> = {
    [P in keyof T]?: DeepPartial<T[P]>;
  };
  /** 深度只读 */
  type DeepReadonly<T> = {
    readonly [P in keyof T]: DeepReadonly<T[P]>;
  };

  /** 旧版 BasicTree 的节点类型 */
  type TreeItem = Record<string, any>;
  /** 旧版 BasicTree 暴露的实例方法类型 */
  type TreeActionType = Record<string, any>;
  /** 组织机构数据类型 */
  type OrgDataType = Record<string, any>;
  /** 旧版表单校验规则 */
  type Rule = Record<string, any>;
  /** 导出的 Excel 数据结构 */
  type ExcelData = Record<string, any>;
}
export {};
