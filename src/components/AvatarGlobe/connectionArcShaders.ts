export const CONNECTION_ARC_GRADIENT = {
  start: '#E38DA6',
  end: '#6A2137',
} as const

export const CONNECTION_ARC_ANIMATION = {
  speed: 0.15,
  phaseOffset: 0.12,
  lineWidth: 3,
  maskFeather: 0.12,
} as const

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function easeInOutSine(t: number) {
  return 0.5 - 0.5 * Math.cos(Math.PI * t)
}

export function getArcMaskAlpha(progress: number, cycle: number) {
  const phase = ((cycle % 1) + 1) % 1
  const feather = CONNECTION_ARC_ANIMATION.maskFeather

  if (phase < 0.5) {
    const edge = easeInOutSine(phase / 0.5)
    return 1 - smoothstep(edge - feather, edge, progress)
  }

  const edge = easeInOutSine((phase - 0.5) / 0.5)
  return smoothstep(edge - feather, edge, progress)
}
