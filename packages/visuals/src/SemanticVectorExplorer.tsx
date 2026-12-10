'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type VectorHighlightToken = 'vectorA' | 'vectorB' | 'angle' | 'magnitude' | null;

export interface SemanticVectorExplorerProps {
  title: string;
  initialAngleA?: number;
  initialAngleB?: number;
  initialMagA?: number;
  initialMagB?: number;
  labelA?: string;
  labelB?: string;
  highlightedToken?: VectorHighlightToken;
  onStateChange?: (summary: string) => void;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function computeVectorMetrics(angleA: number, magA: number, angleB: number, magB: number) {
  const radA = angleA * DEG_TO_RAD;
  const radB = angleB * DEG_TO_RAD;
  const ax = Math.cos(radA) * magA;
  const ay = Math.sin(radA) * magA;
  const bx = Math.cos(radB) * magB;
  const by = Math.sin(radB) * magB;

  const dot = ax * bx + ay * by;
  const normA = Math.hypot(ax, ay);
  const normB = Math.hypot(bx, by);
  const cosine = normA > 0 && normB > 0 ? Math.max(-1, Math.min(1, dot / (normA * normB))) : 0;
  const thetaDeg = Math.acos(cosine) * RAD_TO_DEG;
  const euclidean = Math.hypot(ax - bx, ay - by);

  return { ax, ay, bx, by, dot, cosine, thetaDeg, euclidean };
}

export function SemanticVectorExplorer({
  title,
  initialAngleA = 22,
  initialAngleB = 53,
  initialMagA = 0.88,
  initialMagB = 0.72,
  labelA = 'Query Vector A',
  labelB = 'Chunk Vector B',
  highlightedToken = null,
  onStateChange,
}: SemanticVectorExplorerProps) {
  const [angleA, setAngleA] = useState(initialAngleA);
  const [angleB, setAngleB] = useState(initialAngleB);
  const [magA, setMagA] = useState(initialMagA);
  const [magB, setMagB] = useState(initialMagB);
  const [dragging, setDragging] = useState<'A' | 'B' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const metrics = useMemo(
    () => computeVectorMetrics(angleA, magA, angleB, magB),
    [angleA, magA, angleB, magB]
  );

  useEffect(() => {
    onStateChange?.(
      `Semantic Vector Explorer: θ=${metrics.thetaDeg.toFixed(1)}°, cos(θ)=${metrics.cosine.toFixed(2)}, ‖A‖=${magA.toFixed(2)}, ‖B‖=${magB.toFixed(2)}, Euclidean=${metrics.euclidean.toFixed(2)}`
    );
  }, [metrics.thetaDeg, metrics.cosine, metrics.euclidean, magA, magB, onStateChange]);

  const cx = 220;
  const cy = 195;
  const radius = 122;

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number, which: 'A' | 'B') => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const scaleX = 440 / rect.width;
      const scaleY = 390 / rect.height;
      const px = (clientX - rect.left) * scaleX - cx;
      const py = cy - (clientY - rect.top) * scaleY;

      let deg = Math.atan2(py, px) * RAD_TO_DEG;
      if (deg < 0) deg += 360;
      const mag = Math.max(0.25, Math.min(1.0, Math.hypot(px, py) / radius));

      if (which === 'A') {
        setAngleA(Math.round(deg));
        setMagA(Number(mag.toFixed(2)));
      } else {
        setAngleB(Math.round(deg));
        setMagB(Number(mag.toFixed(2)));
      }
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!dragging) return;
      updateFromPointer(e.clientX, e.clientY, dragging);
    },
    [dragging, updateFromPointer]
  );

  const endA = {
    x: cx + Math.cos(angleA * DEG_TO_RAD) * magA * radius,
    y: cy - Math.sin(angleA * DEG_TO_RAD) * magA * radius,
  };
  const endB = {
    x: cx + Math.cos(angleB * DEG_TO_RAD) * magB * radius,
    y: cy - Math.sin(angleB * DEG_TO_RAD) * magB * radius,
  };

  // Build clean shortest-arc SVG path between angleA and angleB
  const arcRadius = 42;
  const radA = angleA * DEG_TO_RAD;
  const radB = angleB * DEG_TO_RAD;
  let diff = ((angleB - angleA + 540) % 360) - 180;
  const sweepFlag = diff >= 0 ? 0 : 1; // SVG y-axis inverted
  const arcStartX = cx + Math.cos(radA) * arcRadius;
  const arcStartY = cy - Math.sin(radA) * arcRadius;
  const arcEndX = cx + Math.cos(radB) * arcRadius;
  const arcEndY = cy - Math.sin(radB) * arcRadius;
  const midRad = (angleA + diff / 2) * DEG_TO_RAD;
  const thetaLabelX = cx + Math.cos(midRad) * (arcRadius + 20);
  const thetaLabelY = cy - Math.sin(midRad) * (arcRadius + 20);

  const applyPreset = (preset: 'negation' | 'scale' | 'orthogonal') => {
    if (preset === 'negation') {
      setAngleA(22);
      setMagA(0.88);
      setAngleB(53);
      setMagB(0.76);
    } else if (preset === 'scale') {
      setAngleA(30);
      setMagA(0.95);
      setAngleB(30);
      setMagB(0.32);
    } else {
      setAngleA(15);
      setMagA(0.84);
      setAngleB(105);
      setMagB(0.84);
    }
  };

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <span className="sn-visual-kicker">Interactive Instrument · Drag Vector Tips Directly</span>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-visual-presets" role="group" aria-label="Geometric scenarios">
          <button type="button" className="sn-chip-btn" onClick={() => applyPreset('negation')}>
            Severed Negation (0.86)
          </button>
          <button type="button" className="sn-chip-btn" onClick={() => applyPreset('scale')}>
            3× Length · Same Angle
          </button>
          <button type="button" className="sn-chip-btn" onClick={() => applyPreset('orthogonal')}>
            Orthogonal (90°)
          </button>
        </div>
      </div>

      <div className="sn-visual-split">
        <div className="sn-svg-stage">
          <svg
            ref={svgRef}
            viewBox="0 0 440 390"
            className="sn-polar-svg"
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
          >
            {/* Subtle polar calibration rings */}
            {[0.33, 0.66, 1].map((r) => (
              <circle
                key={r}
                cx={cx}
                cy={cy}
                r={radius * r}
                fill="none"
                stroke="var(--glass-hairline)"
                strokeWidth="1"
              />
            ))}
            <line x1={cx - radius - 14} y1={cy} x2={cx + radius + 14} y2={cy} stroke="var(--glass-hairline)" strokeWidth="1" />
            <line x1={cx} y1={cy - radius - 14} x2={cx} y2={cy + radius + 14} stroke="var(--glass-hairline)" strokeWidth="1" />

            {/* Unit sphere reference label */}
            <text x={cx + radius - 2} y={cy + 16} fontSize="12" fill="var(--ink-secondary)" textAnchor="end" className="sn-mono">
              ‖v‖ = 1.0
            </text>

            {/* Subtended angle wedge */}
            {Math.abs(diff) > 1 && (
              <path
                d={`M ${cx} ${cy} L ${arcStartX} ${arcStartY} A ${arcRadius} ${arcRadius} 0 0 ${sweepFlag} ${arcEndX} ${arcEndY} Z`}
                fill="var(--accent-primary)"
                fillOpacity={highlightedToken === 'angle' ? 0.24 : 0.11}
                stroke="var(--accent-primary)"
                strokeWidth={highlightedToken === 'angle' ? 2 : 1.25}
              />
            )}

            {/* Angle theta spatial label */}
            <text
              x={thetaLabelX}
              y={thetaLabelY}
              fontSize="13"
              fontWeight="600"
              fill="var(--ink-heading)"
              textAnchor="middle"
              dominantBaseline="middle"
              className="sn-mono"
            >
              θ={Math.round(metrics.thetaDeg)}°
            </text>

            {/* Vector A (Accent Spark) */}
            <line
              x1={cx}
              y1={cy}
              x2={endA.x}
              y2={endA.y}
              stroke="var(--accent-spark)"
              strokeWidth={highlightedToken === 'vectorA' || highlightedToken === 'magnitude' ? 4.5 : 3}
              strokeLinecap="round"
            />
            <circle
              cx={endA.x}
              cy={endA.y}
              r={dragging === 'A' ? 11 : 9}
              fill="var(--accent-spark)"
              stroke="var(--bg-surface)"
              strokeWidth="2.5"
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('A');
              }}
            />
            <text
              x={endA.x + (endA.x >= cx ? 14 : -14)}
              y={endA.y + (endA.y <= cy ? -10 : 18)}
              fontSize="13"
              fontWeight="600"
              fill="var(--accent-spark)"
              textAnchor={endA.x >= cx ? 'start' : 'end'}
            >
              {labelA}
            </text>

            {/* Vector B (Accent Primary) */}
            <line
              x1={cx}
              y1={cy}
              x2={endB.x}
              y2={endB.y}
              stroke="var(--accent-primary)"
              strokeWidth={highlightedToken === 'vectorB' || highlightedToken === 'magnitude' ? 4.5 : 3}
              strokeLinecap="round"
            />
            <circle
              cx={endB.x}
              cy={endB.y}
              r={dragging === 'B' ? 11 : 9}
              fill="var(--accent-primary)"
              stroke="var(--bg-surface)"
              strokeWidth="2.5"
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('B');
              }}
            />
            <text
              x={endB.x + (endB.x >= cx ? 14 : -14)}
              y={endB.y + (endB.y <= cy ? -10 : 18)}
              fontSize="13"
              fontWeight="600"
              fill="var(--accent-primary)"
              textAnchor={endB.x >= cx ? 'start' : 'end'}
            >
              {labelB}
            </text>

            {/* Origin anchor */}
            <circle cx={cx} cy={cy} r="4" fill="var(--ink-heading)" />
          </svg>
        </div>

        <div className="sn-visual-controls">
          <div className="sn-metric-grid">
            <div className="sn-metric-tile">
              <span className="sn-metric-label">Cosine cos(θ)</span>
              <strong
                className="sn-metric-value sn-mono"
                style={{ color: metrics.cosine >= 0.8 ? 'var(--semantic-success)' : 'var(--ink-heading)' }}
              >
                {metrics.cosine.toFixed(3)}
              </strong>
            </div>
            <div className="sn-metric-tile">
              <span className="sn-metric-label">Angle θ</span>
              <strong className="sn-metric-value sn-mono">{metrics.thetaDeg.toFixed(1)}°</strong>
            </div>
            <div className="sn-metric-tile">
              <span className="sn-metric-label">Dot Product A·B</span>
              <strong className="sn-metric-value sn-mono">{metrics.dot.toFixed(3)}</strong>
            </div>
            <div className="sn-metric-tile">
              <span className="sn-metric-label">Euclidean ‖A−B‖</span>
              <strong className="sn-metric-value sn-mono">{metrics.euclidean.toFixed(3)}</strong>
            </div>
          </div>

          <div className="sn-slider-group">
            <label className="sn-slider-label">
              <span>
                <strong style={{ color: 'var(--accent-spark)' }}>{labelA}</strong> · Angle
              </span>
              <span className="sn-mono">{angleA}°</span>
              <input
                type="range"
                min={0}
                max={359}
                value={angleA}
                onChange={(e) => setAngleA(Number(e.target.value))}
              />
            </label>
            <label className="sn-slider-label">
              <span>
                <strong style={{ color: 'var(--accent-spark)' }}>{labelA}</strong> · Magnitude ‖A‖
              </span>
              <span className="sn-mono">{magA.toFixed(2)}</span>
              <input
                type="range"
                min={0.25}
                max={1}
                step={0.01}
                value={magA}
                onChange={(e) => setMagA(Number(e.target.value))}
              />
            </label>
            <label className="sn-slider-label">
              <span>
                <strong style={{ color: 'var(--accent-primary)' }}>{labelB}</strong> · Angle
              </span>
              <span className="sn-mono">{angleB}°</span>
              <input
                type="range"
                min={0}
                max={359}
                value={angleB}
                onChange={(e) => setAngleB(Number(e.target.value))}
              />
            </label>
            <label className="sn-slider-label">
              <span>
                <strong style={{ color: 'var(--accent-primary)' }}>{labelB}</strong> · Magnitude ‖B‖
              </span>
              <span className="sn-mono">{magB.toFixed(2)}</span>
              <input
                type="range"
                min={0.25}
                max={1}
                step={0.01}
                value={magB}
                onChange={(e) => setMagB(Number(e.target.value))}
              />
            </label>
          </div>

          <p className="sn-visual-takeaway">
            {metrics.thetaDeg < 2 && Math.abs(magA - magB) > 0.35
              ? 'Notice: Euclidean distance jumped sharply as length changed, yet cos(θ) stayed locked at 1.000.'
              : metrics.cosine >= 0.8
                ? 'High angular proximity: a severed negation phrase still points right alongside the query vector.'
                : 'Wide angular separation: vectors point toward distinct semantic neighborhoods.'}
          </p>
        </div>
      </div>
    </figure>
  );
}
