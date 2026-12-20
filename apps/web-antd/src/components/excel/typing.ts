export interface ExcelData {
  header: string[];
  results: Record<string, any>[];
  meta: { sheetName: string };
}
