export type ArrowDirection = 'right' | 'left' | 'up' | 'down';

export const ARROW_DIRECTIONS: ArrowDirection[] = ['right', 'left', 'up', 'down'];

export interface ArrowGeometryInput {
  x: number;
  y: number;
  width: number;
  height: number;
  direction?: string;
  strokeWidth?: number;
}

export interface ArrowGeometry {
  direction: ArrowDirection;
  horizontal: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  notchX: number;
  notchY: number;
  wing1X: number;
  wing1Y: number;
  wing2X: number;
  wing2Y: number;
  headPath: string;
  hitX: number;
  hitY: number;
  hitWidth: number;
  hitHeight: number;
}

export function normalizeArrowDirection(value: any): ArrowDirection {
  const direction = String(value || '') as ArrowDirection;
  return ARROW_DIRECTIONS.includes(direction) ? direction : 'right';
}

export function buildArrowGeometry(input: ArrowGeometryInput): ArrowGeometry {
  const { x, y, width, height } = input;
  const direction = normalizeArrowDirection(input.direction);
  const horizontal = direction === 'right' || direction === 'left';
  const strokeWidth = Number(input.strokeWidth) || 1.6;
  const pad = Math.max(3, Math.min(6, strokeWidth + 2));
  const span = Math.max(horizontal ? width - pad * 2 : height - pad * 2, 10);
  const cross = Math.max(horizontal ? height : width, 10);
  const headLength = Math.max(5, Math.min(16, Math.min(span * 0.32, cross * 0.55)));
  const headHalf = Math.max(3.5, Math.min(11, cross / 2 - 2));
  const notchRatio = 0.2;

  let startX: number;
  let startY: number;
  let endX: number;
  let endY: number;
  let neckX: number;
  let neckY: number;
  let notchX: number;
  let notchY: number;
  let wing1X: number;
  let wing1Y: number;
  let wing2X: number;
  let wing2Y: number;

  if (horizontal) {
    const left = x - width / 2 + pad;
    const right = x + width / 2 - pad;
    const sign = direction === 'right' ? 1 : -1;
    startX = direction === 'right' ? left : right;
    endX = direction === 'right' ? right : left;
    startY = y;
    endY = y;
    neckX = endX - sign * headLength;
    neckY = y;
    notchX = neckX + sign * headLength * notchRatio;
    notchY = y;
    wing1X = neckX;
    wing1Y = y - headHalf;
    wing2X = neckX;
    wing2Y = y + headHalf;
  } else {
    const top = y - height / 2 + pad;
    const bottom = y + height / 2 - pad;
    const sign = direction === 'down' ? 1 : -1;
    startX = x;
    endX = x;
    startY = direction === 'down' ? top : bottom;
    endY = direction === 'down' ? bottom : top;
    neckX = x;
    neckY = endY - sign * headLength;
    notchX = x;
    notchY = neckY + sign * headLength * notchRatio;
    wing1X = x - headHalf;
    wing1Y = neckY;
    wing2X = x + headHalf;
    wing2Y = neckY;
  }

  return {
    direction,
    horizontal,
    startX,
    startY,
    endX,
    endY,
    notchX,
    notchY,
    wing1X,
    wing1Y,
    wing2X,
    wing2Y,
    headPath: `M ${endX} ${endY} L ${wing1X} ${wing1Y} L ${notchX} ${notchY} L ${wing2X} ${wing2Y} Z`,
    hitX: x - Math.max(width, 16) / 2,
    hitY: y - Math.max(height, 16) / 2,
    hitWidth: Math.max(width, 16),
    hitHeight: Math.max(height, 16),
  };
}
