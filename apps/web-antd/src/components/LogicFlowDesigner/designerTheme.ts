/**
 * 流程梳理 - 设计器暗黑主题令牌（与 src/design/dark/bpm-pages.less 中 CSS 变量保持同一套色板）
 */
export const BPM_DESIGNER_DARK_TOKENS = {
  background: '#151515',
  nodeFillMap: {
    '#ffffff': '#1f2a37',
    '#fff': '#1f2a37',
    '#f2f9ff': '#162433',
    '#e6f4ff': '#18344f',
    '#fff7e8': '#3a2a17',
    '#e6fffb': '#123238',
    '#fffbe6': '#332b15',
    '#f6ffed': '#17321e',
    '#f9f0ff': '#2c1f3c',
    '#f0f5ff': '#1c2440',
    '#fff1f0': '#3b1b1c',
    '#f2f3f5': '#2b2b2b',
  } as Record<string, string>,
  primary: '#4db8ff',
  primaryStroke: '#0096f5',
  laneText: '#4e5969',
  laneTextDark: '#c9cdd4',
  rootText: '#1d2129',
  rootTextDark: '#e5e6eb',
} as const;
