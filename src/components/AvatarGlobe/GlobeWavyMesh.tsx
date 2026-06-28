import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Spherical,
  Vector2,
  Vector3,
} from 'three'
import { ORGANIC_SPHERE_DEFAULTS } from './organicSphereDefaults'
import {
  ORGANIC_SPHERE_FRAGMENT,
  ORGANIC_SPHERE_VERTEX,
} from './organicSphereShaders'

const LINE_TIME_SPEED = 0.12
const CONTROLS = ORGANIC_SPHERE_DEFAULTS

export type GlobeWavyMeshProps = {
  radius?: number
}

export function GlobeWavyMesh({ radius = 1 }: GlobeWavyMeshProps) {
  const meshRef = useRef<Mesh>(null)
  const lineAxis = useRef(new Vector3())

  const geometry = useMemo(() => {
    const geo = new SphereGeometry(1, CONTROLS.segments, CONTROLS.segments)
    geo.computeTangents()
    return geo
  }, [])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uSubdivision: {
            value: new Vector2(CONTROLS.segments, CONTROLS.segments),
          },
          uDistortionFrequency: { value: CONTROLS.distortionFrequency },
          uDistortionStrength: { value: CONTROLS.distortionStrength },
          uDisplacementFrequency: { value: CONTROLS.displacementFrequency },
          uDisplacementStrength: { value: CONTROLS.displacementStrength },
          uFresnelOffset: { value: CONTROLS.fresnelOffset },
          uFresnelMultiplier: { value: CONTROLS.fresnelMultiplier },
          uFresnelPower: { value: CONTROLS.fresnelPower },
          uLineDensity: { value: CONTROLS.lineDensity },
          uLineWidth: { value: CONTROLS.lineWidth },
          uLineOpacity: { value: CONTROLS.lineOpacity },
          uLineColor: { value: new Color(CONTROLS.lineColor) },
          uLineSeed: { value: CONTROLS.lineSeed },
          uLineFrequency: { value: CONTROLS.lineFrequency },
          uLineWarp: { value: CONTROLS.lineWarp },
          uLineAnimate: { value: CONTROLS.lineAnimate },
          uLineAxis: { value: new Vector3(1, 0, 0) },
          uLineTime: { value: 0 },
          uBackgroundColor: { value: new Color('#000000') },
          uFrontMaskStart: { value: CONTROLS.frontMaskStart },
          uFrontMaskEnd: { value: CONTROLS.frontMaskEnd },
          uRimFadeStart: { value: CONTROLS.rimFadeStart },
          uRimFadeEnd: { value: CONTROLS.rimFadeEnd },
          uRimFadeStrength: { value: CONTROLS.rimFadeStrength },
          uEdgeBlurSoftness: { value: CONTROLS.edgeBlurSoftness },
          uEdgeBackgroundMix: { value: CONTROLS.edgeBackgroundMix },
          uRevealProgress: { value: 1 },
          uRevealSoftness: { value: CONTROLS.revealSoftness },
          uRevealSunTilt: { value: CONTROLS.revealSunTilt },
        },
        defines: {
          USE_TANGENT: '',
        },
        vertexShader: ORGANIC_SPHERE_VERTEX,
        fragmentShader: ORGANIC_SPHERE_FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => {
    lineAxis.current.setFromSpherical(
      new Spherical(1, CONTROLS.lineAxisPhi, CONTROLS.lineAxisTheta),
    )
    material.uniforms.uLineAxis.value.copy(lineAxis.current)

    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame((_, delta) => {
    const mesh = meshRef.current
    if (!mesh) return

    const uniforms = (mesh.material as ShaderMaterial).uniforms

    if (CONTROLS.lineAnimate > 0) {
      uniforms.uLineTime.value += delta * CONTROLS.lineAnimate * LINE_TIME_SPEED
    }
  })

  return (
    <mesh ref={meshRef} geometry={geometry} material={material} scale={radius} />
  )
}
