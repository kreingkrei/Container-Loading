import { useRef, useState, useMemo } from 'react';
import { Html } from '@react-three/drei';
import { BoxGeometry } from 'three';
import { weightToHeatColor } from '../../lib/planUtils';

export default function ItemBox({
  planItem,
  itemColor,
  itemName,
  itemWeight,
  selected,
  onSelect,
  showLabels,
  wireframe,
  heatmapMode,
  heatmapRange,   // { min, max }
  highlighted,    // sequence highlight
}) {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);

  const x = planItem.posX / 100;
  const y = planItem.posY / 100;
  const z = planItem.posZ / 100;
  const l = planItem.placedLength / 100;
  const w = planItem.placedWidth / 100;
  const h = planItem.placedHeight / 100;

  const baseColor = useMemo(() => {
    if (heatmapMode && heatmapRange && itemWeight != null) {
      return weightToHeatColor(itemWeight, heatmapRange.min, heatmapRange.max);
    }
    return itemColor || '#4F8EF7';
  }, [heatmapMode, heatmapRange, itemWeight, itemColor]);

  const isActive = hovered || selected || highlighted;

  const edgesGeo = useMemo(() => new BoxGeometry(l, h, w), [l, h, w]);

  return (
    <group position={[x + l / 2, y + h / 2, z + w / 2]}>
      <mesh
        ref={meshRef}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => { e.stopPropagation(); onSelect?.(); }}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[l, h, w]} />
        <meshStandardMaterial
          color={baseColor}
          transparent
          opacity={wireframe ? 0 : selected ? 1 : highlighted ? 0.95 : 0.82}
          roughness={0.35}
          metalness={0.08}
          emissive={isActive ? baseColor : '#000000'}
          emissiveIntensity={highlighted ? 0.3 : isActive ? 0.12 : 0}
          wireframe={wireframe}
        />
      </mesh>

      {/* Edge lines */}
      <lineSegments>
        <edgesGeometry args={[edgesGeo]} />
        <lineBasicMaterial
          color={isActive ? '#ffffff' : baseColor}
          transparent
          opacity={highlighted ? 1 : isActive ? 0.9 : wireframe ? 0.6 : 0.25}
        />
      </lineSegments>

      {/* Label */}
      {(showLabels || hovered || selected || highlighted) && (
        <Html distanceFactor={10} center>
          <div style={{
            background: 'rgba(15,23,42,0.92)',
            border: `1px solid ${highlighted ? '#f59e0b' : 'rgba(51,65,85,0.8)'}`,
            borderRadius: '6px',
            padding: '4px 8px',
            fontSize: '11px',
            color: 'white',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
          }}>
            <div style={{ fontWeight: 600 }}>{itemName}</div>
            <div style={{ color: '#94a3b8', fontSize: '10px', marginTop: '1px' }}>
              {planItem.placedLength}×{planItem.placedWidth}×{planItem.placedHeight} cm
              {itemWeight != null && ` · ${itemWeight} kg`}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
