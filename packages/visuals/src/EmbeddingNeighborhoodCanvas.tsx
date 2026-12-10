'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type RetrievalMode = 'dense' | 'bm25' | 'rrf';

export interface DocPoint {
  id: string;
  label: string;
  x: number; // 0..100 semantic space
  y: number; // 0..100 semantic space
  labelDx: number;
  labelDy: number;
  anchor: 'start' | 'middle' | 'end';
  tokens: string[];
}

const CORPUS: DocPoint[] = [
  { id: 'err_409', label: 'ERR_409 Conflict', x: 78, y: 36, labelDx: 0, labelDy: -16, anchor: 'middle', tokens: ['err_409', 'conflict', 'idempotency', 'retry'] },
  { id: 'err_500', label: 'ERR_500 Gateway', x: 64, y: 21, labelDx: 0, labelDy: -15, anchor: 'middle', tokens: ['err_500', 'gateway', 'timeout', 'upstream'] },
  { id: 'err_404', label: 'ERR_404 Missing', x: 46, y: 40, labelDx: -12, labelDy: 4, anchor: 'end', tokens: ['err_404', 'not', 'found', 'route'] },
  { id: 'idempotency', label: 'Idempotency Guide', x: 56, y: 67, labelDx: 0, labelDy: 22, anchor: 'middle', tokens: ['idempotency', 'conflict', 'retry', 'key'] },
  { id: 'refund', label: 'Refund Policy', x: 20, y: 80, labelDx: 0, labelDy: -15, anchor: 'middle', tokens: ['refund', 'annual', 'cancel', 'billing'] },
];

export function rankCorpus(
  qx: number,
  qy: number,
  queryTokens: string[],
  mode: RetrievalMode,
  k = 60
) {
  // Dense similarity based on normalized semantic proximity
  const withDense = CORPUS.map((doc) => {
    const dist = Math.hypot(doc.x - qx, doc.y - qy);
    const denseSim = Math.max(0.05, Number((1 - dist / 120).toFixed(3)));
    const exactMatches = queryTokens.filter((t) => doc.tokens.includes(t.toLowerCase()));
    const bm25 = exactMatches.reduce((acc, tok) => acc + (tok.startsWith('err_') ? 14.5 : 4.2), 0);
    return { doc, denseSim, bm25 };
  });

  const denseOrder = [...withDense].sort((a, b) => b.denseSim - a.denseSim);
  const bm25Order = [...withDense].sort((a, b) => b.bm25 - a.bm25 || b.denseSim - a.denseSim);

  const denseRankMap = new Map(denseOrder.map((item, i) => [item.doc.id, i + 1]));
  const bm25RankMap = new Map(bm25Order.map((item, i) => [item.doc.id, i + 1]));

  return withDense
    .map((item) => {
      const rDense = denseRankMap.get(item.doc.id) ?? CORPUS.length;
      const rBm25 = bm25RankMap.get(item.doc.id) ?? CORPUS.length;
      const rrf = 1 / (k + rDense) + 1 / (k + rBm25);
      const displayScore =
        mode === 'dense' ? item.denseSim : mode === 'bm25' ? item.bm25 : rrf;
      return {
        ...item,
        rDense,
        rBm25,
        rrf,
        displayScore,
      };
    })
    .sort((a, b) => b.displayScore - a.displayScore);
}

export interface EmbeddingNeighborhoodCanvasProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

export function EmbeddingNeighborhoodCanvas({ title, onStateChange }: EmbeddingNeighborhoodCanvasProps) {
  const [mode, setMode] = useState<RetrievalMode>('dense');
  const [queryPreset, setQueryPreset] = useState<'err_409' | 'refund'>('err_409');
  const [queryPos, setQueryPos] = useState({ x: 63, y: 31 });
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const queryTokens = useMemo(
    () => (queryPreset === 'err_409' ? ['err_409', 'idempotency', 'conflict'] : ['refund', 'annual', 'cancel']),
    [queryPreset]
  );

  const ranked = useMemo(
    () => rankCorpus(queryPos.x, queryPos.y, queryTokens, mode),
    [queryPos.x, queryPos.y, queryTokens, mode]
  );

  const winner = ranked[0];

  useEffect(() => {
    onStateChange?.(
      `2D Retrieval Neighborhood: mode=${mode.toUpperCase()}, query="${queryTokens.join(' ')}", Rank #1=${winner?.doc.label ?? 'none'}`
    );
  }, [mode, queryTokens, winner?.doc.label, onStateChange]);

  const moveQuery = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((clientY - rect.top) / rect.height) * 100));
    setQueryPos({ x: Math.round(x), y: Math.round(y) });
  }, []);

  const selectQueryPreset = (preset: 'err_409' | 'refund') => {
    setQueryPreset(preset);
    setQueryPos(preset === 'err_409' ? { x: 63, y: 31 } : { x: 29, y: 72 });
  };

  const toSvg = (v: number, size: number) => 28 + (v / 100) * (size - 56);

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <span className="sn-visual-kicker">Interactive 2D Space · Drag Query Point or Switch Retriever</span>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-visual-presets" role="group" aria-label="Retriever mode">
          {(['dense', 'bm25', 'rrf'] as RetrievalMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`sn-chip-btn ${mode === m ? 'is-active' : ''}`}
              onClick={() => setMode(m)}
            >
              {m === 'dense' ? 'Dense Vector Only' : m === 'bm25' ? 'BM25 Lexical' : 'Hybrid RRF (k=60)'}
            </button>
          ))}
        </div>
      </div>

      <div className="sn-visual-split">
        <div className="sn-svg-stage">
          <div className="sn-query-pill-bar">
            <span className="sn-metric-label">Active Query:</span>
            <button
              type="button"
              className={`sn-chip-btn ${queryPreset === 'err_409' ? 'is-active' : ''}`}
              onClick={() => selectQueryPreset('err_409')}
            >
              ERR_409 idempotency conflict
            </button>
            <button
              type="button"
              className={`sn-chip-btn ${queryPreset === 'refund' ? 'is-active' : ''}`}
              onClick={() => selectQueryPreset('refund')}
            >
              cancel annual billing
            </button>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 460 330"
            className="sn-neighborhood-svg"
            onPointerMove={(e) => dragging && moveQuery(e.clientX, e.clientY)}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
          >
            {/* Subtle cluster boundary ellipse */}
            <ellipse
              cx={toSvg(63, 460)}
              cy={toSvg(34, 330)}
              rx="118"
              ry="72"
              fill="var(--accent-primary)"
              fillOpacity="0.06"
              stroke="var(--glass-hairline)"
            />
            <text x={toSvg(63, 460)} y={toSvg(7, 330)} fontSize="12" fill="var(--ink-secondary)" textAnchor="middle">
              HTTP Error Cluster
            </text>

            {/* Connector lines from Query to Top-2 Ranked Docs */}
            {ranked.slice(0, 2).map((item, idx) => (
              <line
                key={item.doc.id}
                x1={toSvg(queryPos.x, 460)}
                y1={toSvg(queryPos.y, 330)}
                x2={toSvg(item.doc.x, 460)}
                y2={toSvg(item.doc.y, 330)}
                stroke={idx === 0 ? 'var(--semantic-success)' : 'var(--accent-primary)'}
                strokeWidth={idx === 0 ? 2.5 : 1.5}
                strokeOpacity={idx === 0 ? 0.85 : 0.45}
              />
            ))}

            {/* 5 Corpus Document Nodes (LAW-1.3 <= 6 active nodes, spatial labels non-overlapping) */}
            {ranked.map((item, idx) => {
              const sx = toSvg(item.doc.x, 460);
              const sy = toSvg(item.doc.y, 330);
              const isTop = idx === 0;
              return (
                <g key={item.doc.id}>
                  <circle
                    cx={sx}
                    cy={sy}
                    r={isTop ? 9 : 6.5}
                    fill={isTop ? 'var(--semantic-success)' : 'var(--accent-primary)'}
                    fillOpacity={isTop ? 1 : 0.72}
                    stroke="var(--bg-surface)"
                    strokeWidth="2"
                  />
                  <text
                    x={sx + item.doc.labelDx}
                    y={sy + item.doc.labelDy}
                    fontSize="12"
                    fontWeight={isTop ? '700' : '500'}
                    fill={isTop ? 'var(--semantic-success)' : 'var(--ink-primary)'}
                    textAnchor={item.doc.anchor}
                  >
                    #{idx + 1} {item.doc.label}
                  </text>
                </g>
              );
            })}

            {/* Draggable Query Point */}
            <g
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
              }}
            >
              <circle
                cx={toSvg(queryPos.x, 460)}
                cy={toSvg(queryPos.y, 330)}
                r="10.5"
                fill="var(--accent-spark)"
                stroke="var(--bg-surface)"
                strokeWidth="3"
              />
              <text
                x={toSvg(queryPos.x, 460)}
                y={toSvg(queryPos.y, 330) + 24}
                fontSize="12"
                fontWeight="700"
                fill="var(--accent-spark)"
                textAnchor="middle"
              >
                Query (drag)
              </text>
            </g>
          </svg>
        </div>

        <div className="sn-visual-controls">
          <span className="sn-metric-label">Live Rank Order ({mode.toUpperCase()})</span>
          <ol className="sn-rank-list">
            {ranked.map((item, idx) => (
              <li key={item.doc.id} className={`sn-rank-row ${idx === 0 ? 'is-winner' : ''}`}>
                <span className="sn-rank-pos sn-mono">#{idx + 1}</span>
                <span className="sn-rank-doc">{item.doc.label}</span>
                <span className="sn-rank-meta sn-mono">
                  {mode === 'dense' && `cos ${item.denseSim.toFixed(2)}`}
                  {mode === 'bm25' && `bm25 ${item.bm25.toFixed(1)}`}
                  {mode === 'rrf' && `rrf ${item.rrf.toFixed(4)} (v#${item.rDense}·b#${item.rBm25})`}
                </span>
              </li>
            ))}
          </ol>

          <p className="sn-visual-takeaway">
            {queryPreset === 'err_409' && mode === 'dense'
              ? 'Notice: In pure vector mode, ERR_500 sits closer to the query centroid than ERR_409. Switch to Hybrid RRF to watch BM25 rescue the exact incident runbook.'
              : queryPreset === 'err_409' && mode === 'rrf'
                ? 'Hybrid RRF combines BM25 exact-token rank #1 with dense neighborhood consensus—lifting ERR_409 cleanly to Rank #1.'
                : 'Drag the Query across the plane to observe how spatial distance and lexical tokens interact in real time.'}
          </p>
        </div>
      </div>
    </figure>
  );
}
