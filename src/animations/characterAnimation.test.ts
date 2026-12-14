import { describe, expect, it } from 'vitest'
import { dampAngle, legFoot, poseCharacter, solveLeg, STEP_LENGTH, walkWeight } from './characterAnimation'

describe('character motion', () => {
  it('holds a neutral pose when movement stops', () => {
    const standing = poseCharacter(12, 0)
    const elsewhere = poseCharacter(3.4, 0)
    expect(standing.bob).toBe(0)
    expect(standing.sway).toBe(0)
    expect(standing.thighL).toBeCloseTo(elsewhere.thighL)
    expect(standing.kneeL).toBeCloseTo(elsewhere.kneeL)
    expect(standing.armL).toBeCloseTo(standing.armR)
    expect(standing.kneeL).toBeGreaterThan(0.15)
    expect(standing.kneeL).toBeLessThan(1.2)
  })

  it('swings opposite limbs while walking', () => {
    const pose = poseCharacter(STEP_LENGTH * 0.25, 1)
    expect(pose.armL).not.toBeCloseTo(pose.armR)
    expect(Math.sign(pose.armL)).not.toBe(Math.sign(pose.armR))
    expect(pose.thighL).not.toBeCloseTo(pose.thighR)
    const leftForward = pose.thighL < pose.thighR
    if (leftForward) expect(pose.armR).toBeLessThan(pose.armL)
    else expect(pose.armL).toBeLessThan(pose.armR)
    expect(pose.kneeL).toBeGreaterThan(0.05)
    expect(pose.kneeR).toBeGreaterThan(0.05)
  })

  it('keeps the solved foot on the plant', () => {
    for (const targetZ of [0.18, 0, -0.2]) {
      const solved = solveLeg(targetZ, -0.66)
      const foot = legFoot(solved.thigh, solved.knee)
      expect(foot.z).toBeCloseTo(targetZ, 1)
      expect(foot.y).toBeCloseTo(-0.66, 1)
      expect(solved.knee).toBeGreaterThan(0)
    }
  })

  it('eases into a walk instead of switching on', () => {
    expect(walkWeight(0)).toBe(0)
    expect(walkWeight(0.04)).toBe(0)
    const slow = walkWeight(0.25)
    expect(slow).toBeGreaterThan(0)
    expect(slow).toBeLessThan(walkWeight(0.6))
    expect(walkWeight(2)).toBe(1)
  })

  it('turns through the short angle', () => {
    const next = dampAngle(0.1, Math.PI * 2 - 0.05, 12, 0.05)
    expect(next).toBeLessThan(0.4)
    expect(next).toBeGreaterThan(-0.2)
  })
})
