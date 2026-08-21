import * as THREE from 'three'
import { RGBELoader } from 'three-stdlib'
import gsap from 'gsap'

// From red1-for-hek/portfolio-website lighting.ts (MIT) + soft fill so
// the model is readable before the HDR fade-in.
const setLighting = (scene: THREE.Scene) => {
  const directionalLight = new THREE.DirectionalLight(0xc7a9ff, 0)
  directionalLight.intensity = 0
  directionalLight.position.set(-0.47, -0.32, -1)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 1024
  directionalLight.shadow.mapSize.height = 1024
  directionalLight.shadow.camera.near = 0.5
  directionalLight.shadow.camera.far = 50
  scene.add(directionalLight)

  const pointLight = new THREE.PointLight(0xc2a4ff, 0, 100, 3)
  pointLight.position.set(3, 12, 4)
  pointLight.castShadow = true
  scene.add(pointLight)

  // Soft fill so silhouette is visible on black before turnOnLights
  const ambient = new THREE.AmbientLight(0xc8d0dc, 0.55)
  scene.add(ambient)
  const hemi = new THREE.HemisphereLight(0xe8eef6, 0x1a1e28, 0.65)
  scene.add(hemi)

  new RGBELoader().setPath('/models/').load('char_enviorment.hdr', (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping
    scene.environment = texture
    scene.environmentIntensity = 0
    scene.environmentRotation.set(5.76, 85.85, 1)
  })

  function setPointLight(screenLight: THREE.Mesh | null) {
    if (!screenLight) return
    const mat = screenLight.material as THREE.MeshStandardMaterial
    if (mat?.opacity > 0.9 && mat.emissiveIntensity != null) {
      pointLight.intensity = mat.emissiveIntensity * 20
    } else {
      pointLight.intensity = 0
    }
  }

  function turnOnLights() {
    const duration = 2
    const ease = 'power2.inOut'
    gsap.to(scene, { environmentIntensity: 0.64, duration, ease })
    gsap.to(directionalLight, { intensity: 1, duration, ease })
    gsap.to(ambient, { intensity: 0.2, duration, ease })
    gsap.to('.character-rim', {
      y: '55%',
      opacity: 1,
      delay: 0.2,
      duration: 2,
    })
  }

  return { setPointLight, turnOnLights }
}

export default setLighting
