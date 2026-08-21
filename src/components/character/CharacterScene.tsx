'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as THREE from 'three'
import { GLTFLoader } from 'three-stdlib'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import setLighting from './utils/lighting'
import setAnimations from './utils/animationUtils'
import { handleHeadRotation, handleMouseMove } from './utils/mouseUtils'
import { setCharTimeline, setAllTimeline } from './utils/GsapScroll'

gsap.registerPlugin(ScrollTrigger)

/**
 * Imperative Three.js character scene — mirrored from
 * red1-for-hek/portfolio-website Character/Scene.tsx (MIT).
 * Portaled to document.body so fixed positioning is never broken
 * by parent opacity/filter/transform (e.g. unlock animation).
 */
export default function CharacterScene() {
  const canvasDiv = useRef<HTMLDivElement>(null)
  const hoverDivRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    let disposed = false
    let frame = 0
    let mixer: THREE.AnimationMixer | undefined
    let hoverCleanup: (() => void) | undefined
    let character: THREE.Object3D | null = null
    let ro: ResizeObserver | undefined
    let renderer: THREE.WebGLRenderer | undefined
    let scene: THREE.Scene | undefined

    // Portal refs attach after paint — wait one frame if needed
    const start = () => {
      const mount = canvasDiv.current
      if (!mount) {
        requestAnimationFrame(start)
        return
      }
      if (disposed) return

      window.scrollTo(0, 0)

      const rect = mount.getBoundingClientRect()
      const width = Math.max(rect.width || 0, window.innerWidth)
      const height = Math.max(
        rect.height || 0,
        Math.floor(window.innerHeight * 0.8),
      )

      scene = new THREE.Scene()
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: window.devicePixelRatio < 2,
        powerPreference: 'high-performance',
      })
      renderer.setSize(width, height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1
      renderer.setClearColor(0x000000, 0)
      mount.appendChild(renderer.domElement)

      const camera = new THREE.PerspectiveCamera(
        14.5,
        width / height,
        0.1,
        1000,
      )
      camera.position.set(0, 13.1, 24.7)
      camera.zoom = 1.1
      camera.updateProjectionMatrix()

      const light = setLighting(scene)
      const clock = new THREE.Clock()
      let headBone: THREE.Object3D | null = null
      let screenLight: THREE.Mesh | null = null
      let mouse = { x: 0, y: 0 }
      const interpolation = { x: 0.1, y: 0.2 }

      console.info('[character] mounting canvas', { width, height })

      const loader = new GLTFLoader()
      loader.load(
        '/models/character.glb',
        async (gltf) => {
          if (disposed || !renderer || !scene) return
          console.info(
            '[character] loaded',
            gltf.scene.children.length,
            'root children,',
            gltf.animations.length,
            'clips',
          )

          character = gltf.scene
          try {
            await renderer.compileAsync(character, camera, scene)
          } catch {
            /* optional */
          }

          character.traverse((child) => {
            if (!(child as THREE.Mesh).isMesh) return
            const mesh = child as THREE.Mesh
            mesh.castShadow = false
            mesh.receiveShadow = false
            mesh.frustumCulled = false
            mesh.visible = true
          })

          const footR = character.getObjectByName('footR')
          const footL = character.getObjectByName('footL')
          if (footR) footR.position.y = 3.36
          if (footL) footL.position.y = 3.36

          scene.add(character)
          headBone = character.getObjectByName('spine006') || null
          screenLight =
            (character.getObjectByName('screenlight') as THREE.Mesh) || null

          const animations = setAnimations(gltf)
          mixer = animations.mixer
          if (hoverDivRef.current) {
            hoverCleanup = animations.hover(hoverDivRef.current)
          }

          rootRef.current?.classList.add('character-loaded')

          const armScroll = () => {
            if (disposed || !character) return
            if (!document.querySelector('.landing-section')) {
              requestAnimationFrame(armScroll)
              return
            }
            window.scrollTo(0, 0)
            setCharTimeline(character, camera)
            setAllTimeline()
            ScrollTrigger.refresh()
          }
          armScroll()

          window.setTimeout(() => {
            if (disposed) return
            light.turnOnLights()
            animations.startIntro()
          }, 400)
        },
        undefined,
        (err) => console.error('[character] GLB load failed', err),
      )

      const onMouseMove = (e: MouseEvent) => {
        handleMouseMove(e, (x, y) => {
          mouse = { x, y }
        })
      }
      document.addEventListener('mousemove', onMouseMove)

      const onResize = () => {
        if (!mount || disposed || !renderer) return
        const r = mount.getBoundingClientRect()
        const w = Math.max(r.width, 1)
        const h = Math.max(r.height, 1)
        renderer.setSize(w, h)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        if (character) {
          // Never tear down the gallery pin — only refresh character timelines
          const gallery = ScrollTrigger.getById('gallery')
          ScrollTrigger.getAll().forEach((t) => {
            if (t === gallery || t.vars?.id === 'gallery') return
            // Keep career/edge character triggers? Rebuild them below.
            if (
              typeof t.vars?.id === 'string' &&
              (t.vars.id === 'gallery' || t.vars.id.startsWith('gallery'))
            ) {
              return
            }
            t.kill()
          })
          setCharTimeline(character, camera)
          setAllTimeline()
          ScrollTrigger.refresh()
        }
      }
      window.addEventListener('resize', onResize)

      ro = new ResizeObserver(() => onResize())
      ro.observe(mount)

      const animate = () => {
        if (disposed || !renderer || !scene) return
        frame = requestAnimationFrame(animate)
        if (headBone) {
          handleHeadRotation(
            headBone,
            mouse.x,
            mouse.y,
            interpolation.x,
            interpolation.y,
            THREE.MathUtils.lerp,
          )
          light.setPointLight(screenLight)
        }
        mixer?.update(clock.getDelta())
        renderer.render(scene, camera)
      }
      animate()

      // stash listeners for cleanup
      ;(mount as HTMLDivElement & { __cleanup?: () => void }).__cleanup = () => {
        document.removeEventListener('mousemove', onMouseMove)
        window.removeEventListener('resize', onResize)
      }
    }

    start()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      hoverCleanup?.()
      ro?.disconnect()
      const mount = canvasDiv.current as
        | (HTMLDivElement & { __cleanup?: () => void })
        | null
      mount?.__cleanup?.()
      if (character?.userData.flickerInterval) {
        clearInterval(character.userData.flickerInterval)
      }
      const gallery = ScrollTrigger.getById('gallery')
      ScrollTrigger.getAll().forEach((t) => {
        if (t === gallery || t.vars?.id === 'gallery') return
        t.kill()
      })
      scene?.clear()
      renderer?.dispose()
      if (mount && renderer && mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement)
      }
    }
  }, [mounted])

  if (!mounted) return null

  return createPortal(
    <div className="character-container" ref={rootRef} aria-hidden>
      <div className="character-model" ref={canvasDiv}>
        <div className="character-rim" />
        <div className="character-hover" ref={hoverDivRef} />
      </div>
    </div>,
    document.body,
  )
}
