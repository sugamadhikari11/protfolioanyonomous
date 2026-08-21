import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Scroll timelines from red1-for-hek/portfolio-website GsapScroll.ts (MIT).
 * CSS centers with translateX(-50%); GSAP x starts at 0 (offset from center).
 */
export function setCharTimeline(
  character: THREE.Object3D | null,
  camera: THREE.PerspectiveCamera,
) {
  if (!character) return
  if (!document.querySelector('.landing-section')) return

  // Avoid duplicate Edge followers when timelines are re-armed
  ScrollTrigger.getById('edge-char-follow')?.kill()

  let intensity = 0
  const flicker = window.setInterval(() => {
    intensity = Math.random()
  }, 200)

  const tl1 = gsap.timeline({
    scrollTrigger: {
      trigger: '.landing-section',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
  const tl2 = gsap.timeline({
    scrollTrigger: {
      trigger: '.about-section',
      start: 'center 55%',
      end: 'bottom top',
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
  const tl3 = gsap.timeline({
    scrollTrigger: {
      trigger: '.whatIDO',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      invalidateOnRefresh: true,
    },
  })

  let screenLight: THREE.Mesh | undefined
  let monitor: THREE.Mesh | undefined

  character.children.forEach((object) => {
    if (object.name === 'Plane004') {
      object.children.forEach((child) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshStandardMaterial
        if (!mat || !('opacity' in mat)) return
        mat.transparent = true
        mat.opacity = 0
        if (mat.name === 'Material.027') {
          monitor = mesh
          mat.color.set('#FFFFFF')
        }
      })
    }
    if (object.name === 'screenlight') {
      const mesh = object as THREE.Mesh
      const mat = mesh.material as THREE.MeshStandardMaterial
      if (!mat || !('opacity' in mat)) return
      mat.transparent = true
      mat.opacity = 0
      mat.emissive?.set('#6FE3A1')
      gsap.timeline({ repeat: -1, repeatRefresh: true }).to(mat, {
        emissiveIntensity: () => intensity * 8,
        duration: () => Math.random() * 0.6,
        delay: () => Math.random() * 0.1,
      })
      screenLight = mesh
    }
  })

  const neckBone = character.getObjectByName('spine005')

  if (window.innerWidth > 1024) {
    tl1
      .fromTo(character.rotation, { y: 0 }, { y: 0.7, duration: 1 }, 0)
      .to(camera.position, { z: 22 }, 0)
      .fromTo('.character-model', { x: 0 }, { x: '-25%', duration: 1 }, 0)
      .to('.landing-container', { opacity: 0, duration: 0.4 }, 0)
      .to('.landing-container', { y: '40%', duration: 0.8 }, 0)
      .fromTo('.about-me', { y: '-50%' }, { y: '0%' }, 0)

    tl2
      .to(
        camera.position,
        { z: 75, y: 8.4, duration: 6, delay: 2, ease: 'power3.inOut' },
        0,
      )
      .to('.about-section', { y: '30%', duration: 6 }, 0)
      .to('.about-section', { opacity: 0, delay: 3, duration: 2 }, 0)
      .fromTo(
        '.character-model',
        { pointerEvents: 'inherit' },
        { pointerEvents: 'none', x: '-12%', delay: 2, duration: 5 },
        0,
      )
      .to(character.rotation, { y: 0.92, x: 0.12, delay: 3, duration: 3 }, 0)

    if (neckBone) {
      tl2.to(neckBone.rotation, { x: 0.6, delay: 2, duration: 3 }, 0)
    }
    if (monitor) {
      const mat = monitor.material as THREE.MeshStandardMaterial
      tl2
        .to(mat, { opacity: 1, duration: 0.8, delay: 3.2 }, 0)
        .fromTo(
          monitor.position,
          { y: -10, z: 2 },
          { y: 0, z: 0, delay: 1.5, duration: 3 },
          0,
        )
    }
    if (screenLight) {
      const mat = screenLight.material as THREE.MeshStandardMaterial
      tl2.to(mat, { opacity: 1, duration: 0.8, delay: 4.5 }, 0)
    }

    tl2
      .fromTo(
        '.what-box-in',
        { display: 'none' },
        { display: 'flex', duration: 0.1, delay: 6 },
        0,
      )
      .fromTo(
        '.character-rim',
        { opacity: 1, scaleX: 1.4 },
        { opacity: 0, scale: 0, y: '-70%', duration: 5, delay: 2 },
        0.3,
      )

    // Follow from the Edge stage composition (title · desk · cards in view).
    // y on .character-container so it doesn't fight x on .character-model.
    gsap.set('.character-container', { y: 0, autoAlpha: 1 })
    gsap.set('.character-model', { y: 0, opacity: 1 })

    ScrollTrigger.create({
      id: 'edge-char-follow',
      trigger: '.edge-stage',
      start: 'top top',
      end: () => {
        const section = document.querySelector('.whatIDO') as HTMLElement | null
        return section ? `bottom top` : 'bottom top'
      },
      endTrigger: '.whatIDO',
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const dist = self.end - self.start
        gsap.set('.character-container', {
          y: -self.progress * dist,
          autoAlpha: self.progress < 0.88 ? 1 : 1 - (self.progress - 0.88) / 0.12,
        })
      },
    })

    tl3.to(character.rotation, { x: -0.04, ease: 'none', duration: 1 }, 0)
  } else {
    gsap.set('.what-box-in', { display: 'flex' })
  }

  character.userData.flickerInterval = flicker
}

export function setAllTimeline() {
  if (!document.querySelector('.career-section')) return

  // Content stays readable: one-shot fade-in when Path enters —
  // do NOT scrub opacity (that made copy appear only as the section left).
  gsap.set(['.career-title', '.career-info-box', '.career-years'], {
    autoAlpha: 1,
    y: 0,
  })

  const reveal = gsap.timeline({
    scrollTrigger: {
      trigger: '.career-section',
      start: 'top 80%',
      toggleActions: 'play none none none',
      once: true,
    },
  })

  reveal
    .from(
      '.career-title',
      { autoAlpha: 0, y: 24, duration: 0.55, ease: 'power2.out' },
      0,
    )
    .from(
      '.career-info-box',
      { autoAlpha: 0, y: 18, stagger: 0.08, duration: 0.5, ease: 'power2.out' },
      0.12,
    )
    .from(
      '.career-years',
      { autoAlpha: 0, duration: 0.4, ease: 'power2.out' },
      0.2,
    )

  // Timeline grows; glowing tip rides the bottom edge downward (reference pattern)
  gsap.fromTo(
    '.career-timeline',
    { maxHeight: '0%', opacity: 0 },
    {
      maxHeight: '100%',
      opacity: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '.career-section',
        start: 'top 70%',
        end: 'bottom 25%',
        scrub: 1,
        invalidateOnRefresh: true,
        onLeave: () => {
          gsap.set('.career-dot', { animationIterationCount: '1' })
        },
      },
    },
  )
}
