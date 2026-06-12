import { useMemo } from 'react';
import * as THREE from 'three';

export default function ContainerBox({ length, width, height, opacity = 0.06 }) {
  const L = length / 100;
  const W = width / 100;
  const H = height / 100;

  const boxGeo = useMemo(() => new THREE.BoxGeometry(L, H, W), [L, H, W]);

  return (
    <group position={[L / 2, H / 2, W / 2]}>
      <lineSegments>
        <edgesGeometry args={[boxGeo]} />
        <lineBasicMaterial color="#94a3b8" transparent opacity={Math.min(0.5 + opacity * 2, 0.9)} />
      </lineSegments>
      <mesh>
        <boxGeometry args={[L, H, W]} />
        <meshStandardMaterial
          color="#1e3a8a"
          transparent
          opacity={opacity}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}
