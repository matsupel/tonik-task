export const INTRO_ANIMATION = {
  avatarStagger: 0.05,
  avatarDuration: 0.8,
  avatarEase: 'power2.out',
} as const

/** When the last in-front avatar's reveal animation starts. */
export function getIntroArcsDelay(avatarCount: number) {
  if (avatarCount <= 0) return 0
  return (avatarCount - 1) * INTRO_ANIMATION.avatarStagger
}
