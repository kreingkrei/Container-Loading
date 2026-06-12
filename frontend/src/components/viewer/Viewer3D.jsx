import { useRef, useState, useCallback, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Environment } from '@react-three/drei';
import ContainerBox from './ContainerBox';
import ItemBox from './ItemBox';
import ViewerControls from './ViewerControls';
import CenterOfGravityMarker from './CenterOfGravityMarker';

// Imperative camera zoom helper — lives inside Canvas
function CameraController({ controlsRef, zoomCmd }) {
  const { camera } = useThree();
  const lastCmd = useRef(null);

  if (zoomCmd && zoomCmd !== lastCmd.current) {
    lastCmd.current = zoomCmd;
    const dir = camera.position.clone().sub(
      controlsRef.current?.target?.clone() || { x: 0, y: 0, z: 0 }
    );
    const factor = zoomCmd.startsWith('in') ? 0.75 : 1.33;
    camera.position.copy(
      (controlsRef.current?.target?.clone() || camera.position.clone()).add(
        dir.multiplyScalar(factor)
      )
    );
    controlsRef.current?.update?.();
  }
  return null;
}

function Scene({
  container, planItems, selectedId, onSelect,
  showLabels, wireframe, containerOpacity,
  showCoG, plan,
  heatmapMode, heatmapRange,
  highlightId,
}) {
  const cL = container.length / 100;
  const cW = container.width / 100;
  const cH = container.height / 100;

  return (
    <>
      <Environment preset="city" />
      <ambientLight intensity={0.6} />
      <directionalLight position={[cL * 2, cH * 3, cW * 2]} intensity={1} castShadow />
      <directionalLight position={[-cL, cH, -cW]} intensity={0.3} />

      <Grid
        position={[cL / 2, 0, cW / 2]}
        args={[Math.max(cL, cW) * 2, Math.max(cL, cW) * 2]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#334155"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#475569"
        fadeDistance={30}
        infiniteGrid
      />

      <ContainerBox
        length={container.length}
        width={container.width}
        height={container.height}
        opacity={containerOpacity}
      />

      {planItems.map((pi) => (
        <ItemBox
          key={pi.id}
          planItem={pi}
          itemColor={pi.shipmentItem?.item?.color}
          itemName={pi.shipmentItem?.item?.name}
          itemWeight={pi.shipmentItem?.item?.weight}
          selected={selectedId === pi.id}
          onSelect={() => onSelect(pi.id === selectedId ? null : pi.id)}
          showLabels={showLabels}
          wireframe={wireframe}
          heatmapMode={heatmapMode}
          heatmapRange={heatmapRange}
          highlighted={highlightId === pi.id}
        />
      ))}

      {showCoG && (
        <CenterOfGravityMarker
          plan={plan}
          container={container}
          visible={showCoG}
        />
      )}
    </>
  );
}

export default function Viewer3D({
  container,
  planItems = [],
  selectedId: externalSelectedId,
  onSelect: externalOnSelect,
  plan,
  highlightId,
  sequenceMode,
  onToggleSequence,
}) {
  const controlsRef = useRef();
  const [internalSelectedId, setInternalSelectedId] = useState(null);
  const [showLabels, setShowLabels] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [transparent, setTransparent] = useState(false);
  const [showCoG, setShowCoG] = useState(false);
  const [heatmapMode, setHeatmapMode] = useState(false);
  const [zoomCmd, setZoomCmd] = useState(null);
  const [zoomSeq, setZoomSeq] = useState(0);

  const selectedId = externalSelectedId !== undefined ? externalSelectedId : internalSelectedId;
  const handleSelect = externalOnSelect || setInternalSelectedId;

  const resetCamera = useCallback(() => {
    controlsRef.current?.reset();
  }, []);

  const zoom = useCallback((dir) => {
    setZoomCmd(dir);
    setZoomSeq(s => s + 1);
  }, []);

  // Compute heatmap weight range from all visible items
  const heatmapRange = useMemo(() => {
    const weights = planItems
      .map(pi => pi.shipmentItem?.item?.weight || 0)
      .filter(w => w > 0);
    if (!weights.length) return { min: 0, max: 1 };
    return { min: Math.min(...weights), max: Math.max(...weights) };
  }, [planItems]);

  const containerOpacity = transparent ? 0.22 : 0.06;

  const cL = container.length / 100;
  const cW = container.width / 100;
  const cH = container.height / 100;
  const camDist = Math.max(cL, cW, cH) * 2;

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden rounded-xl"
      style={{ background: 'var(--c-bg)' }}>

      {/* Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 flex-wrap">
        <ViewerControls
          onZoomIn={() => zoom('in')}
          onZoomOut={() => zoom('out')}
          onReset={resetCamera}
          showLabels={showLabels}
          onToggleLabels={() => setShowLabels(v => !v)}
          wireframe={wireframe}
          onToggleWireframe={() => setWireframe(v => !v)}
          transparent={transparent}
          onToggleTransparent={() => setTransparent(v => !v)}
          showCoG={showCoG}
          onToggleCoG={() => setShowCoG(v => !v)}
          heatmapMode={heatmapMode}
          onToggleHeatmap={() => setHeatmapMode(v => !v)}
          sequenceMode={sequenceMode}
          onToggleSequence={onToggleSequence}
        />
      </div>

      {/* Heatmap legend */}
      {heatmapMode && heatmapRange.max > heatmapRange.min && (
        <div className="absolute top-14 right-3 z-10 bg-surface-card/90 backdrop-blur border border-surface-border rounded-lg px-3 py-2 text-xs pointer-events-none">
          <p className="text-slate-400 mb-1 font-medium">Weight (kg)</p>
          <div className="flex items-center gap-2">
            <div className="w-20 h-2 rounded" style={{
              background: 'linear-gradient(to right, #22c55e, #f97316, #ef4444)',
            }} />
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
            <span>{heatmapRange.min.toFixed(0)}</span>
            <span>{heatmapRange.max.toFixed(0)}</span>
          </div>
        </div>
      )}

      {/* 3D Canvas */}
      <div className="flex-1 min-h-0">
        <Canvas
          camera={{
            position: [cL * 1.5, cH * 2, cW * 2.5],
            fov: 50,
            near: 0.01,
            far: 1000,
          }}
          shadows
          gl={{ antialias: true }}
        >
          <CameraController controlsRef={controlsRef} zoomCmd={`${zoomCmd}-${zoomSeq}`} />
          <Scene
            container={container}
            planItems={planItems}
            selectedId={selectedId}
            onSelect={handleSelect}
            showLabels={showLabels}
            wireframe={wireframe}
            containerOpacity={containerOpacity}
            showCoG={showCoG}
            plan={plan}
            heatmapMode={heatmapMode}
            heatmapRange={heatmapRange}
            highlightId={highlightId}
          />
          <OrbitControls
            ref={controlsRef}
            target={[cL / 2, cH / 4, cW / 2]}
            enableDamping
            dampingFactor={0.05}
            minDistance={0.5}
            maxDistance={camDist * 5}
          />
        </Canvas>
      </div>

      {/* Status hint */}
      <div className="absolute bottom-3 left-3 bg-surface-card/80 backdrop-blur border border-surface-border rounded-lg px-3 py-1.5 text-xs text-slate-400 pointer-events-none">
        <span className="text-slate-300 font-medium">{planItems.length}</span> items ·
        Drag to orbit · Scroll to zoom
      </div>
    </div>
  );
}
