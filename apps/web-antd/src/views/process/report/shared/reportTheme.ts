import type { CSSProperties } from 'vue';

import { computed } from 'vue';

import { usePreferences } from '@vben/preferences';

export type ProcessReportTheme = ReturnType<typeof getProcessReportTheme>;

export function getProcessReportTheme(isDark: boolean) {
  if (isDark) {
    return {
      isDark,
      pageBg: '#0f1724',
      headerBg: '#131d2b',
      cardBg: '#162233',
      cardBgSoft: '#1b2a3d',
      border: '#24364d',
      divider: '#25384f',
      shadow: '0 16px 32px rgba(0, 0, 0, 0.22)',
      textPrimary: '#eef4ff',
      textSecondary: '#b1bfd4',
      textMuted: '#7f8ea6',
      tooltipBg: 'rgba(19, 29, 43, 0.96)',
      axis: '#36506d',
      splitLine: '#223248',
      track: '#2a3c52',
      primary: '#2da8ff',
      primarySoft: '#7fcfff',
      success: '#4ab39b',
      successSoft: '#87d4c3',
      warning: '#d7ab57',
      warningSoft: '#e7c98d',
      orange: '#d58d5a',
      orangeSoft: '#e2b287',
      danger: '#d97886',
      dangerSoft: '#e4a4ae',
      accent: '#6d8df4',
      accentSoft: '#a6bcff',
      magenta: '#7394d8',
      magentaSoft: '#aac0ef',
      cyan: '#4aa9ba',
      cyanSoft: '#8acddb',
      badgeBg: 'rgba(45, 168, 255, 0.16)',
      badgeBorder: 'rgba(45, 168, 255, 0.32)',
      dangerBg: 'rgba(217, 120, 134, 0.14)',
      dangerBorder: 'rgba(217, 120, 134, 0.28)',
      highlightBg: 'rgba(215, 171, 87, 0.14)',
      highlightBorder: 'rgba(215, 171, 87, 0.28)',
    };
  }

  return {
    isDark,
    pageBg: '#f2f6fb',
    headerBg: '#ffffff',
    cardBg: '#ffffff',
    cardBgSoft: '#f7fbff',
    border: '#dce7f2',
    divider: '#e8eef5',
    shadow: '0 12px 28px rgba(15, 23, 36, 0.08)',
    textPrimary: '#223042',
    textSecondary: '#5d6b80',
    textMuted: '#8c97a8',
    tooltipBg: 'rgba(255, 255, 255, 0.96)',
    axis: '#ced8e3',
    splitLine: '#ebf1f6',
    track: '#e6edf5',
    primary: '#0096f5',
    primarySoft: '#6dc8ff',
    success: '#2ea58a',
    successSoft: '#7fd0bc',
    warning: '#c99843',
    warningSoft: '#e4c37c',
    orange: '#d38a4a',
    orangeSoft: '#e8b682',
    danger: '#d46b7a',
    dangerSoft: '#e4a4ae',
    accent: '#5d7ff2',
    accentSoft: '#9eb4ff',
    magenta: '#6e8fd2',
    magentaSoft: '#a6bbe8',
    cyan: '#2d9db0',
    cyanSoft: '#82cddb',
    badgeBg: 'rgba(0, 150, 245, 0.10)',
    badgeBorder: 'rgba(0, 150, 245, 0.22)',
    dangerBg: 'rgba(212, 107, 122, 0.10)',
    dangerBorder: 'rgba(212, 107, 122, 0.22)',
    highlightBg: 'rgba(201, 152, 67, 0.12)',
    highlightBorder: 'rgba(201, 152, 67, 0.24)',
  };
}

export function useProcessReportTheme() {
  const { isDark } = usePreferences();
  const theme = computed(() => getProcessReportTheme(isDark.value));

  const cssVars = computed<CSSProperties>(() => ({
    '--report-page-bg': theme.value.pageBg,
    '--report-header-bg': theme.value.headerBg,
    '--report-card-bg': theme.value.cardBg,
    '--report-card-bg-soft': theme.value.cardBgSoft,
    '--report-border': theme.value.border,
    '--report-divider': theme.value.divider,
    '--report-shadow': theme.value.shadow,
    '--report-text-primary': theme.value.textPrimary,
    '--report-text-secondary': theme.value.textSecondary,
    '--report-text-muted': theme.value.textMuted,
    '--report-primary': theme.value.primary,
    '--report-success': theme.value.success,
    '--report-warning': theme.value.warning,
    '--report-danger': theme.value.danger,
    '--report-badge-bg': theme.value.badgeBg,
    '--report-badge-border': theme.value.badgeBorder,
    '--report-danger-bg': theme.value.dangerBg,
    '--report-danger-border': theme.value.dangerBorder,
    '--report-highlight-bg': theme.value.highlightBg,
    '--report-highlight-border': theme.value.highlightBorder,
  }));

  return {
    isDark,
    theme,
    cssVars,
  };
}

export function createVerticalGradient(
  echarts: any,
  startColor: string,
  endColor: string,
) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: startColor },
    { offset: 1, color: endColor },
  ]);
}

export function toAlpha(color: string, alpha: number) {
  const hex = color.replace('#', '');
  const normalized = hex.length === 3 ? hex.split('').map((item) => item + item).join('') : hex;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
