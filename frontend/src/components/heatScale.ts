// one hue, light to dark; no plays is a neutral gray so that it is not read as a few
export const NO_PLAYS = '#EBEBE6'
export const RAMP = ['#C5CBF5', '#8F9AEC', '#5A6AE0', '#2E3DB0']

/** 0 for no plays, 1 to RAMP.length by the share of the maximum */
export function level(plays: number, max: number) {
  if (plays <= 0) return 0
  if (max <= RAMP.length) return plays
  return Math.max(1, Math.ceil((plays / max) * RAMP.length))
}

export function heatColor(plays: number, max: number) {
  return plays <= 0 ? NO_PLAYS : RAMP[level(plays, max) - 1]
}
