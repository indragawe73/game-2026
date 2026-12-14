/** The sticky experience stage is the only place the 3D scene is meant to draw. */
export const experienceStageVisible = () => {
  const node = document.querySelector('.experience-stage')
  if (!node) return false
  const box = node.getBoundingClientRect()
  return box.bottom > 0 && box.top < window.innerHeight
}
