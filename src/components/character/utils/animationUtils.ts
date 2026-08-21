import * as THREE from 'three'
import type { GLTF } from 'three-stdlib'
import { eyebrowBoneNames, typingBoneNames } from './boneData'

// Adapted from red1-for-hek/portfolio-website (MIT)
const setAnimations = (gltf: GLTF) => {
  const character = gltf.scene
  const mixer = new THREE.AnimationMixer(character)

  if (gltf.animations?.length) {
    const introClip = gltf.animations.find((c) => c.name === 'introAnimation')
    if (introClip) {
      const introAction = mixer.clipAction(introClip)
      introAction.setLoop(THREE.LoopOnce, 1)
      introAction.clampWhenFinished = true
      introAction.play()
    }

    ;['key1', 'key2', 'key5', 'key6'].forEach((name) => {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name)
      if (!clip) return
      const action = mixer.clipAction(clip)
      action.play()
      action.timeScale = 1.2
    })

    const typingAction = createBoneAction(gltf, mixer, 'typing', typingBoneNames)
    if (typingAction) {
      typingAction.enabled = true
      typingAction.play()
      typingAction.timeScale = 1.2
    }
  }

  function startIntro() {
    const introClip = gltf.animations.find((c) => c.name === 'introAnimation')
    if (introClip) {
      const introAction = mixer.clipAction(introClip)
      introAction.clampWhenFinished = true
      introAction.reset().play()
    }
    setTimeout(() => {
      const blink = gltf.animations.find((c) => c.name === 'Blink')
      if (blink) mixer.clipAction(blink).play().fadeIn(0.5)
    }, 2500)
  }

  function hover(hoverDiv: HTMLDivElement) {
    const eyeBrowUpAction = createBoneAction(
      gltf,
      mixer,
      'browup',
      eyebrowBoneNames,
    )
    let isHovering = false
    if (eyeBrowUpAction) {
      eyeBrowUpAction.setLoop(THREE.LoopOnce, 1)
      eyeBrowUpAction.clampWhenFinished = true
      eyeBrowUpAction.enabled = true
    }

    const onHoverFace = () => {
      if (!eyeBrowUpAction || isHovering) return
      isHovering = true
      eyeBrowUpAction.reset()
      eyeBrowUpAction.enabled = true
      eyeBrowUpAction.setEffectiveWeight(4)
      eyeBrowUpAction.fadeIn(0.5).play()
    }

    const onLeaveFace = () => {
      if (!eyeBrowUpAction || !isHovering) return
      isHovering = false
      eyeBrowUpAction.fadeOut(0.6)
    }

    hoverDiv.addEventListener('mouseenter', onHoverFace)
    hoverDiv.addEventListener('mouseleave', onLeaveFace)
    return () => {
      hoverDiv.removeEventListener('mouseenter', onHoverFace)
      hoverDiv.removeEventListener('mouseleave', onLeaveFace)
    }
  }

  return { mixer, startIntro, hover }
}

const createBoneAction = (
  gltf: GLTF,
  mixer: THREE.AnimationMixer,
  clip: string,
  boneNames: string[],
): THREE.AnimationAction | null => {
  const animationClip = THREE.AnimationClip.findByName(gltf.animations, clip)
  if (!animationClip) return null
  const filteredTracks = animationClip.tracks.filter((track) =>
    boneNames.some((boneName) => track.name.includes(boneName)),
  )
  const filteredClip = new THREE.AnimationClip(
    `${clip}_filtered`,
    animationClip.duration,
    filteredTracks,
  )
  return mixer.clipAction(filteredClip)
}

export default setAnimations
