import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { journeyRuntime, publishExperienceProgress } from '../app/journeyRuntime'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export const useMasterTimeline = (documentMode: boolean) => {
  useGSAP(
    () => {
      if (documentMode) return
      const root = document.getElementById('experience')
      if (!root) return

      const lenis = new Lenis({
        // Lerp tracks the wheel. A long duration ease kept moving after the hand stopped.
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1,
        autoRaf: false,
      })
      journeyRuntime.lenis = lenis
      lenis.on('scroll', ScrollTrigger.update)

      const onTick = (time: number) => {
        lenis.raf(time * 1000)
      }
      gsap.ticker.add(onTick)
      gsap.ticker.lagSmoothing(0)

      const trigger = ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          // Progress is the live scroll fraction. Lenis already smooths the wheel.
          // A scrub delay here would leave the figure behind the scrollbar.
          publishExperienceProgress(self.progress)
          journeyRuntime.invalidate?.()
        },
      })
      const onNativeScroll = () => ScrollTrigger.update()
      window.addEventListener('scroll', onNativeScroll, { passive: true })

      publishExperienceProgress(trigger.progress)
      journeyRuntime.invalidate?.()

      return () => {
        window.removeEventListener('scroll', onNativeScroll)
        gsap.ticker.remove(onTick)
        journeyRuntime.lenis = null
        lenis.destroy()
      }
    },
    { dependencies: [documentMode] },
  )
}
