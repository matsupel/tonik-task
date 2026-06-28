import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Mesh } from 'three'
import { ATMOSPHERE } from './atmosphere'

const vertexShader = /* glsl */ `
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

const fragmentShader = /* glsl */ `
uniform vec3 uBackgroundColor;
uniform float uDensity;
uniform float uPower;

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;

void main() {
  vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
  float viewDot = max(dot(vWorldNormal, viewDirection), 0.0);
  float rim = pow(1.0 - viewDot, uPower);
  float alpha = rim * uDensity;

  if (alpha < 0.001) {
    discard;
  }

  gl_FragColor = vec4(uBackgroundColor, alpha);
}
`

export type AtmosphereShellProps = {
  radius: number
}

export function AtmosphereShell({ radius }: AtmosphereShellProps) {
  const meshRef = useRef<Mesh>(null)

  const uniforms = useMemo(
    () => ({
      uBackgroundColor: { value: new Color(ATMOSPHERE.backgroundColor) },
      uDensity: { value: ATMOSPHERE.shellDensity },
      uPower: { value: ATMOSPHERE.shellPower },
    }),
    [],
  )

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    mesh.raycast = () => {}
  }, [])

  return (
    <mesh ref={meshRef} scale={radius * ATMOSPHERE.shellScale} renderOrder={2}>
      <sphereGeometry args={[1, 64, 64]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  )
}
