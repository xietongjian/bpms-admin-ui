<template>
  <span class="lf-palette-icon" :class="toneClass" v-html="svgMarkup"></span>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  defineOptions({ name: 'PaletteIcon' });

  const props = defineProps<{
    name: string;
    tone?: string;
  }>();

  const toneClass = computed(() => (props.tone ? `tone-${props.tone}` : 'tone-blue'));

  const ICONS: Record<string, string> = {
    start: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
    `,
    end: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="2" />
      <circle cx="14" cy="12" r="5" fill="none" stroke-width="2" />
    `,
    activity: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="3" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <path d="M8 9.5 H20 M8 13.5 H16.5" stroke-width="1.3" />
    `,
    archProcess: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="3" fill="currentColor" fill-opacity="0.06" stroke-width="1.6" />
      <path d="M8 9 H13 M8 12 H16 M8 15 H13" stroke-width="1.3" />
      <path d="M17.5 10.2 L20.5 12 L17.5 13.8" fill="none" stroke-width="1.4" />
    `,
    archOrg: `
      <circle cx="10" cy="9" r="2.6" fill="currentColor" fill-opacity="0.1" stroke-width="1.4" />
      <path d="M5.8 17.5 C6.3 14.7 7.8 13.3 10 13.3 C12.2 13.3 13.7 14.7 14.2 17.5" stroke-width="1.4" />
      <circle cx="18.4" cy="10.2" r="2.1" fill="currentColor" fill-opacity="0.06" stroke-width="1.3" />
      <path d="M15.2 17.5 C15.5 15.2 16.6 14.1 18.4 14.1 C20.2 14.1 21.3 15.2 21.6 17.5" stroke-width="1.3" />
    `,
    form: `
      <path d="M6 4 H17 L22 9 V20 H6 Z" fill="currentColor" fill-opacity="0.1" stroke-width="1.6" />
      <path d="M17 4 V9 H22" stroke-width="1.3" />
      <path d="M9.5 12 H18.5 M9.5 15 H15.5" stroke-width="1.2" />
    `,
    milestone: `
      <path d="M14 3.5 L24 12 L14 20.5 L4 12 Z" fill="currentColor" fill-opacity="0.08" stroke-width="1.8" />
      <path d="M11.8 8.6 V15.4" stroke-width="1.5" />
      <path d="M11.8 8.8 H18.2 L16.2 11 L18.2 13.2 H11.8 Z" fill="currentColor" fill-opacity="0.22" stroke-width="1.3" />
    `,
    userTask: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="3" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <circle cx="8" cy="8.4" r="1.5" stroke-width="1.2" />
      <path d="M5.7 13.4 C5.9 11.4 6.8 10.6 8 10.6 C9.2 10.6 10.1 11.4 10.3 13.4" stroke-width="1.2" />
    `,
    serviceTask: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="3" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <circle cx="8.4" cy="8.6" r="2" stroke-width="1.2" />
      <path d="M8.4 5.2 V6 M8.4 11.2 V12 M5 8.6 H5.8 M11 8.6 H11.8 M6 6.2 L6.6 6.8 M10.2 10.4 L10.8 11 M10.8 6.2 L10.2 6.8 M6.6 10.4 L6 11" stroke-width="1" />
    `,
    exclusiveGateway: `
      <path d="M14 4 L24 12 L14 20 L4 12 Z" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <path d="M10.8 8.8 L17.2 15.2 M17.2 8.8 L10.8 15.2" stroke-width="1.8" />
    `,
    parallelGateway: `
      <path d="M14 4 L24 12 L14 20 L4 12 Z" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <path d="M14 8 V16 M10 12 H18" stroke-width="1.8" />
    `,
    inclusiveGateway: `
      <path d="M14 4 L24 12 L14 20 L4 12 Z" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <circle cx="14" cy="12" r="3.2" fill="none" stroke-width="1.8" />
    `,
    subProcess: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="3" fill="currentColor" fill-opacity="0.04" stroke-width="1.8" />
      <rect x="11" y="15" width="6" height="6" rx="1" fill="#fff" stroke-width="1.3" />
      <path d="M14 16.5 V19.5 M12.5 18 H15.5" stroke-width="1.2" />
    `,
    callActivity: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="3" fill="currentColor" fill-opacity="0.04" stroke-width="3" />
    `,
    intermediateCatchEvent: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="1.5" />
      <circle cx="14" cy="12" r="5" fill="none" stroke-width="1.4" />
      <rect x="10.8" y="9.8" width="6.4" height="4.6" rx="0.6" fill="none" stroke-width="1" />
      <path d="M10.8 10.2 L14 12.4 L17.2 10.2" stroke-width="1" />
    `,
    intermediateThrowEvent: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="1.5" />
      <circle cx="14" cy="12" r="5" fill="none" stroke-width="1.4" />
      <rect x="10.8" y="9.8" width="6.4" height="4.6" rx="0.6" fill="currentColor" stroke="none" />
      <path d="M10.8 10.2 L14 12.4 L17.2 10.2" stroke="#fff" stroke-width="1" />
    `,
    boundaryTimer: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="1.7" />
      <circle cx="14" cy="12" r="5" fill="none" stroke-width="1.4" />
      <circle cx="14" cy="12" r="3" fill="none" stroke-width="1" />
      <path d="M14 10 V12 L15.8 13.2" stroke-width="1.2" />
    `,
    boundaryError: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="1.7" />
      <circle cx="14" cy="12" r="5" fill="none" stroke-width="1.4" />
      <path d="M15 8.4 L11.8 12.4 H14.3 L13.1 16 L16.3 11.7 H13.8 Z" fill="currentColor" stroke="none" />
    `,
    boundaryEvent: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" stroke-width="1.7" />
      <circle cx="14" cy="12" r="5" fill="none" stroke-width="1.4" />
    `,
    pool: `
      <rect x="3" y="4" width="22" height="16" rx="1.5" fill="currentColor" fill-opacity="0.04" stroke-width="1.6" />
      <path d="M8 4 V20 M8 12 H25" stroke-width="1.4" />
      <path d="M5.5 8 V16" stroke-width="1.3" />
    `,
    lane: `
      <rect x="3" y="4.5" width="22" height="15" rx="1.5" fill="currentColor" fill-opacity="0.04" stroke-width="1.6" />
      <path d="M4.2 9 H23.8" stroke-width="1.3" />
      <path d="M6 6.75 H12" stroke-width="1.4" />
    `,
    stage: `
      <rect x="3" y="4" width="22" height="16" rx="2.5" fill="currentColor" fill-opacity="0.05" stroke-width="1.5" stroke-dasharray="3 2" />
      <path d="M4 9 H24" stroke-width="1.2" />
      <path d="M3.8 6.5 Q3.8 4.5 5.8 4.5 H22.2 Q24.2 4.5 24.2 6.5 V9 H3.8 Z" fill="currentColor" fill-opacity="0.16" stroke="none" />
    `,
    review: `
      <path d="M9 4 H19 L24 12 L19 20 H9 L4 12 Z" fill="currentColor" fill-opacity="0.12" stroke-width="1.7" />
      <path d="M10.4 12.1 L13 14.8 L17.8 9.4" stroke-width="1.8" />
    `,
    deliverable: `
      <path d="M6 4 H17 L22 9 V20 H6 Z" fill="currentColor" fill-opacity="0.12" stroke-width="1.6" />
      <path d="M17 4 V9 H22" stroke-width="1.3" />
      <path d="M10.2 13.2 L12.7 15.8 L17.8 10.6" stroke-width="1.8" />
    `,
    system: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="2.5" fill="currentColor" fill-opacity="0.06" stroke-width="1.5" />
      <rect x="9.5" y="7.5" width="9" height="6.4" rx="1" fill="none" stroke-width="1.3" />
      <path d="M11.8 16.4 H16.2 M14 14 V16.4" stroke-width="1.3" />
    `,
    dataObject: `
      <path d="M7 4 H17 L22 9 V20 H7 Z" fill="currentColor" fill-opacity="0.08" stroke-width="1.6" />
      <path d="M17 4 V9 H22" stroke-width="1.3" />
    `,
    dataStore: `
      <ellipse cx="14" cy="7.2" rx="8" ry="3" fill="currentColor" fill-opacity="0.1" stroke-width="1.5" />
      <path d="M6 7.2 V17 C6 18.7 9.6 20 14 20 C18.4 20 22 18.7 22 17 V7.2" stroke-width="1.5" />
      <path d="M6 12.1 C6 13.8 9.6 15.1 14 15.1 C18.4 15.1 22 13.8 22 12.1" stroke-width="1.2" />
    `,
    rule: `
      <rect x="3.5" y="4.5" width="21" height="15" rx="2.5" fill="currentColor" fill-opacity="0.06" stroke-width="1.5" />
      <path d="M10.2 7.4 L13.6 10.5 L10.2 13.6 L6.8 10.5 Z" fill="currentColor" fill-opacity="0.12" stroke-width="1.2" />
      <path d="M15.2 8.4 H20.4 M15.2 11.4 H19.2 M8.8 16.3 H19.2" stroke-width="1.2" />
    `,
    risk: `
      <rect x="3.5" y="4" width="21" height="16" rx="2.5" fill="currentColor" fill-opacity="0.05" stroke-width="1.5" />
      <path d="M14 7 L19 8.8 V12.8 C19 15.8 16.8 17.6 14 18.5 C11.2 17.6 9 15.8 9 12.8 V8.8 Z" fill="currentColor" fill-opacity="0.12" stroke-width="1.3" />
      <path d="M14 10 V14.2 M14 15.6 V16.2" stroke-width="1.5" />
    `,
    kpi: `
      <ellipse cx="14" cy="12" rx="10.5" ry="6.5" fill="currentColor" fill-opacity="0.06" stroke-width="1.5" />
      <ellipse cx="14" cy="12" rx="6" ry="3.7" fill="none" stroke-width="1.3" />
      <ellipse cx="14" cy="12" rx="1.9" ry="1.2" fill="currentColor" stroke="none" />
    `,
    annotation: `
      <path d="M8 4 V20 M8 4 H23 M8 20 H23" fill="none" stroke-width="1.6" />
      <path d="M12 9 H20 M12 12 H18 M12 15 H20" stroke-width="1.1" />
    `,
    rect: `
      <rect x="4" y="5.5" width="20" height="13" rx="1" fill="currentColor" fill-opacity="0.04" />
    `,
    roundedRect: `
      <rect x="4" y="5.5" width="20" height="13" rx="4.5" fill="currentColor" fill-opacity="0.04" />
    `,
    diamond: `
      <path d="M14 4 L24 12 L14 20 L4 12 Z" fill="currentColor" fill-opacity="0.04" />
    `,
    arrow: `
      <path d="M4 12 H22 M17 7 L22 12 L17 17" fill="none" />
    `,
    circle: `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.04" />
    `,
    ellipse: `
      <ellipse cx="14" cy="12" rx="11" ry="7" fill="currentColor" fill-opacity="0.04" />
    `,
    text: `
      <text x="14" y="18" text-anchor="middle" font-size="16" font-weight="700" font-family="Arial, sans-serif" fill="currentColor" stroke="none">T</text>
    `,
    'template-strategy': `
      <circle cx="14" cy="12" r="8" fill="currentColor" fill-opacity="0.06" />
      <circle cx="14" cy="12" r="4.4" stroke-width="1.4" />
      <circle cx="14" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M14 3.6 V5.4 M20.4 12 H22.4" stroke-width="1.3" />
    `,
    'template-approval': `
      <rect x="5" y="4.5" width="18" height="15" rx="2.4" fill="currentColor" fill-opacity="0.06" />
      <path d="M8.5 8.5 H18.5 M8.5 12 H14.5" stroke-width="1.3" />
      <path d="M12.2 16.2 L14.1 18.1 L17.8 13.8" stroke-width="1.7" />
    `,
    'template-procurement': `
      <path d="M4.5 6 H7.5 L10 15 H20.5 L22.5 9 H9" fill="currentColor" fill-opacity="0.05" stroke-width="1.6" />
      <circle cx="11.5" cy="18.2" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19" cy="18.2" r="1.4" fill="currentColor" stroke="none" />
    `,
    'template-rectification': `
      <path d="M7 11 A7 7 0 0 1 19.8 9.3 M19.8 9.3 V5.8 M19.8 9.3 H16.3" stroke-width="1.6" />
      <path d="M21 13 A7 7 0 0 1 8.2 14.7 M8.2 14.7 V18.2 M8.2 14.7 H11.7" stroke-width="1.6" />
    `,
  };

  const svgMarkup = computed(() => {
    const content = ICONS[props.name] || ICONS.circle;
    return `<svg viewBox="0 0 28 24" width="28" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  });
</script>

<style scoped>
  .lf-palette-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 24px;
    flex-shrink: 0;
    color: #0096f5;
  }

  .lf-palette-icon :deep(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .lf-palette-icon.tone-blue {
    color: #0096f5;
  }
  .lf-palette-icon.tone-green {
    color: #00b42a;
  }
  .lf-palette-icon.tone-indigo {
    color: #2f54eb;
  }
  .lf-palette-icon.tone-orange {
    color: #fa8c16;
  }
  .lf-palette-icon.tone-gold {
    color: #d4b106;
  }
  .lf-palette-icon.tone-cyan {
    color: #13c2c2;
  }
  .lf-palette-icon.tone-red {
    color: #f53f3f;
  }
  .lf-palette-icon.tone-gray {
    color: #86909c;
  }
  .lf-palette-icon.tone-purple {
    color: #722ed1;
  }
</style>
