import { Html } from '@react-three/drei';

export default function CenterOfGravityMarker({ plan, container, visible }) {
  if (!visible) return null;
  if (!plan?.centerX == null || plan?.centerX === undefined) return null;
  if (!container) return null;

  const hasCoG = plan.centerX != null && plan.centerY != null && plan.centerZ != null;
  if (!hasCoG) return null;

  // Convert cm → three.js units (÷100)
  const x = plan.centerX / 100;
  const y = plan.centerY / 100;
  const z = plan.centerZ / 100;

  return (
    <group>
      {/* CoG sphere */}
      <mesh position={[x, y, z]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={0.7}
          transparent
          opacity={0.95}
        />
      </mesh>

      {/* Vertical line to floor (thin cylinder) */}
      {y > 0.05 && (
        <mesh position={[x, y / 2, z]}>
          <cylinderGeometry args={[0.005, 0.005, y, 6]} />
          <meshStandardMaterial color="#f59e0b" transparent opacity={0.4} />
        </mesh>
      )}

      {/* Floor projection dot */}
      <mesh position={[x, 0.005, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.09, 16]} />
        <meshStandardMaterial color="#f59e0b" transparent opacity={0.45} />
      </mesh>

      {/* Label */}
      <Html position={[x, y + 0.22, z]} center distanceFactor={12}>
        <div style={{
          background: 'rgba(245,158,11,0.92)',
          color: 'white',
          fontSize: '10px',
          fontWeight: 700,
          padding: '2px 7px',
          borderRadius: '4px',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          letterSpacing: '0.5px',
        }}>
          CoG · {plan.centerX.toFixed(0)}, {plan.centerY.toFixed(0)}, {plan.centerZ.toFixed(0)}
        </div>
      </Html>
    </group>
  );
}
