'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { computeLearningPath } from '@nectar/kernel';
import {
  AI_ENGINEERING_COURSE,
  AI_ENGINEERING_CURRICULUM_10,
  AI_ENGINEERING_MODULE_03,
  PYTHON_COURSE,
} from '@/lib/courses';
import { useLearner } from '@/lib/learner-store';
import { AppShell } from '@/components/AppShell';
import { NandiniDrawer } from '@/components/NandiniDrawer';

interface GraphNodeDef {
  id: string;
  courseId: string;
  lessonId: string;
  shortTitle: string;
  code: string;
  x: number;
  y: number;
}

const AI_GRAPH_NODES: GraphNodeDef[] = [
  {
    id: 'five-layer-ai-system',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l1-five-layer-ai-system',
    shortTitle: '5-Layer AI System',
    code: '1.1',
    x: 84,
    y: 86,
  },
  {
    id: 'subword-tokenization-budget',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l2-tokens-and-subwords',
    shortTitle: 'Tokens & Subwords',
    code: '1.2',
    x: 248,
    y: 86,
  },
  {
    id: 'next-token-softmax-temperature',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l3-next-token-and-temperature',
    shortTitle: 'Prediction & Temp',
    code: '1.3',
    x: 412,
    y: 86,
  },
  {
    id: 'training-stages-and-chat-roles',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l4-how-models-learn',
    shortTitle: 'Training & Roles',
    code: '1.4',
    x: 576,
    y: 86,
  },
  {
    id: 'stateless-context-and-attention',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l5-context-window-and-attention',
    shortTitle: 'Context & Attention',
    code: '1.5',
    x: 118,
    y: 238,
  },
  {
    id: 'cosine-boundary-integrity',
    courseId: AI_ENGINEERING_MODULE_03.id,
    lessonId: 'l1-semantic-geometry',
    shortTitle: 'Cosine & Boundaries',
    code: '3.1',
    x: 280,
    y: 238,
  },
  {
    id: 'hybrid-retrieval-rrf',
    courseId: AI_ENGINEERING_MODULE_03.id,
    lessonId: 'l2-hybrid-rrf',
    shortTitle: 'Hybrid Search & RRF',
    code: '3.2',
    x: 440,
    y: 238,
  },
  {
    id: 'retrieval-eval-harness',
    courseId: AI_ENGINEERING_MODULE_03.id,
    lessonId: 'l3-retrieval-evals',
    shortTitle: 'Retrieval Evals',
    code: '3.3',
    x: 590,
    y: 238,
  },
];

const AI_GRAPH_EDGES = [
  { from: 'five-layer-ai-system', to: 'subword-tokenization-budget' },
  { from: 'subword-tokenization-budget', to: 'next-token-softmax-temperature' },
  { from: 'next-token-softmax-temperature', to: 'training-stages-and-chat-roles' },
  { from: 'training-stages-and-chat-roles', to: 'stateless-context-and-attention' },
  { from: 'stateless-context-and-attention', to: 'cosine-boundary-integrity' },
  { from: 'cosine-boundary-integrity', to: 'hybrid-retrieval-rrf' },
  { from: 'hybrid-retrieval-rrf', to: 'retrieval-eval-harness' },
];

const PYTHON_GRAPH_NODES: GraphNodeDef[] = [
  {
    id: 'python-mutable-defaults',
    courseId: PYTHON_COURSE.id,
    lessonId: 'l1-python-mutable-defaults',
    shortTitle: 'Stack, Heap & Mutable Defaults',
    code: '1.1',
    x: 340,
    y: 168,
  },
];

export default function CurriculumAndMapPage() {
  const { state } = useLearner();
  const [courseTab, setCourseTab] = useState<'ai' | 'python'>('ai');
  const [viewMode, setViewMode] = useState<'curriculum' | 'map'>('curriculum');
  const [expandedMods, setExpandedMods] = useState<Record<string, boolean>>({ '01': true, '03': true });
  const [selectedId, setSelectedId] = useState<string>('five-layer-ai-system');
  const [nandiniOpen, setNandiniOpen] = useState(false);

  const aiRec = useMemo(
    () => computeLearningPath(AI_ENGINEERING_COURSE, state.profile, state.mastery, new Date()),
    [state.profile, state.mastery]
  );

  const activeNodes = courseTab === 'ai' ? AI_GRAPH_NODES : PYTHON_GRAPH_NODES;
  const activeEdges = courseTab === 'ai' ? AI_GRAPH_EDGES : [];
  const activeConcepts = useMemo(
    () =>
      courseTab === 'ai'
        ? [...AI_ENGINEERING_COURSE.concepts, ...AI_ENGINEERING_MODULE_03.concepts]
        : [...PYTHON_COURSE.concepts],
    [courseTab]
  );

  const selectedNode = activeNodes.find((n) => n.id === selectedId) ?? activeNodes[0]!;
  const selectedConcept = activeConcepts.find((c) => c.id === selectedNode.id) ?? activeConcepts[0]!;
  const selectedMastery = state.mastery[selectedNode.id];
  const selectedPct = Math.round((selectedMastery?.pMastery ?? 0.2) * 100);
  const nodeById = new Map(activeNodes.map((n) => [n.id, n]));

  const toggleMod = (num: string) => {
    setExpandedMods((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  return (
    <AppShell nandiniOpen={nandiniOpen} onOpenNandini={() => setNandiniOpen((v) => !v)}>
      <div className="sn-page">
        <div className="sn-curriculum-head">
          <div>
            <span className="sn-eyebrow">
              {courseTab === 'ai'
                ? `AI Engineering · ${AI_ENGINEERING_CURRICULUM_10.length} Modules · ${AI_ENGINEERING_CURRICULUM_10.reduce((sum, m) => sum + m.lessons.length, 0)} Lessons`
                : 'Python First Principles · Module 01'}
            </span>
            <h1>{courseTab === 'ai' ? 'AI Engineering' : 'Python First Principles'}</h1>
            <p className="sn-home-lead" style={{ margin: '10px 0 0', textAlign: 'left' }}>
              {courseTab === 'ai'
                ? 'Every module builds directly on the last—starting from the five-layer system map, subword tokens, next-token sampling, training stages, and causal self-attention before retrieval, evals, tools, agents, and security.'
                : 'Isolated Python curriculum focused on runtime mental models: stack frames, heap references, and safe idiomatic patterns.'}
            </p>
          </div>

          <div className="sn-curriculum-controls">
            <div className="sn-depth-segmented" role="group" aria-label="Select course">
              <button
                type="button"
                className={`sn-depth-btn ${courseTab === 'ai' ? 'is-active' : ''}`}
                onClick={() => {
                  setCourseTab('ai');
                  setSelectedId('five-layer-ai-system');
                }}
              >
                AI Engineering
              </button>
              <button
                type="button"
                className={`sn-depth-btn ${courseTab === 'python' ? 'is-active' : ''}`}
                onClick={() => {
                  setCourseTab('python');
                  setSelectedId('python-mutable-defaults');
                }}
              >
                Python
              </button>
            </div>

            <div className="sn-depth-segmented" role="group" aria-label="Curriculum view mode">
              <button
                type="button"
                id="view-curriculum-btn"
                className={`sn-depth-btn ${viewMode === 'curriculum' ? 'is-active' : ''}`}
                onClick={() => setViewMode('curriculum')}
              >
                Curriculum
              </button>
              <button
                type="button"
                id="view-concept-map-btn"
                className={`sn-depth-btn ${viewMode === 'map' ? 'is-active' : ''}`}
                onClick={() => setViewMode('map')}
              >
                Concept Map
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'curriculum' ? (
          courseTab === 'ai' ? (
            <div className="sn-module-stack">
              {AI_ENGINEERING_CURRICULUM_10.map((mod) => {
                const open = !!expandedMods[mod.num];
                return (
                  <section key={mod.num} className="sn-module-card">
                    <button
                      type="button"
                      className="sn-module-card-head"
                      aria-expanded={open}
                      onClick={() => toggleMod(mod.num)}
                    >
                      <div className="sn-module-card-left">
                        <span className="sn-module-num sn-mono">Module {mod.num}</span>
                        <h2 className="sn-module-card-title">{mod.title}</h2>
                      </div>
                      <div className="sn-module-card-right">
                        <span className={mod.status === 'live' ? 'sn-badge-live' : 'sn-badge-queued'}>
                          {mod.status === 'live' ? 'Live' : 'Planned'}
                        </span>
                        <span className="sn-acc-caret" aria-hidden="true">
                          {open ? '▾' : '▸'}
                        </span>
                      </div>
                    </button>

                    {open && (
                      <div className="sn-module-card-body">
                        <div className="sn-module-rationale">
                          <div>
                            <span className="sn-metric-label">Why this comes here</span>
                            <p>{mod.why}</p>
                          </div>
                          <div>
                            <span className="sn-metric-label">What you can build after</span>
                            <p>{mod.outcome}</p>
                          </div>
                        </div>

                        <ol className="sn-module-lesson-rows">
                          {mod.lessons.map((item) => {
                            const m = item.conceptId ? state.mastery[item.conceptId] : undefined;
                            const pct = Math.round((m?.pMastery ?? 0.2) * 100);
                            if (item.courseId && item.lessonId) {
                              return (
                                <li key={item.code}>
                                  <Link
                                    href={`/learn/${item.courseId}/${item.lessonId}`}
                                    className="sn-module-lesson-link"
                                  >
                                    <span className="sn-mono sn-lesson-code">{item.code}</span>
                                    <span className="sn-lesson-link-title">{item.title}</span>
                                    <span className="sn-lesson-link-meta sn-mono">
                                      {item.minutes} min · {pct}%
                                    </span>
                                  </Link>
                                </li>
                              );
                            }
                            return (
                              <li key={item.code} className="sn-module-lesson-link is-planned">
                                <span className="sn-mono sn-lesson-code">{item.code}</span>
                                <span className="sn-lesson-link-title">{item.title}</span>
                                <span className="sn-lesson-link-meta sn-mono">{item.minutes} min</span>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="sn-module-stack">
              <section className="sn-module-card">
                <div className="sn-module-card-head" style={{ cursor: 'default' }}>
                  <div className="sn-module-card-left">
                    <span className="sn-module-num sn-mono">Module 01</span>
                    <h2 className="sn-module-card-title">Object Model, Stack/Heap &amp; Mutability Traps</h2>
                  </div>
                  <span className="sn-badge-live">Live</span>
                </div>
                <div className="sn-module-card-body">
                  <ol className="sn-module-lesson-rows">
                    {PYTHON_COURSE.lessons.map((l, idx) => (
                      <li key={l.id}>
                        <Link
                          href={`/learn/${PYTHON_COURSE.id}/${l.id}`}
                          className="sn-module-lesson-link"
                        >
                          <span className="sn-mono sn-lesson-code">1.{idx + 1}</span>
                          <span className="sn-lesson-link-title">{l.title}</span>
                          <span className="sn-lesson-link-meta sn-mono">{l.estimatedMinutes} min</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            </div>
          )
        ) : (
          <div className="sn-study-map-layout">
            <section className="sn-surface-card sn-graph-stage" aria-label="Course concept dependency graph">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <span className="sn-metric-label">
                  {courseTab === 'ai'
                    ? 'AI Engineering · Live Modules 01 & 03 Dependency Graph'
                    : 'Python First Principles · Live Module 01 Graph'}
                </span>
                <span className="sn-metric-label sn-mono">{activeNodes.length} live concepts</span>
              </div>

              <div className="sn-svg-stage" style={{ padding: 18 }}>
                <svg viewBox="0 0 680 340" className="sn-graph-svg" role="img" aria-label="Concept graph">
                  {courseTab === 'ai' && (
                    <>
                      <text x="20" y="34" fontSize="12" fontWeight="600" fill="var(--ink-secondary)">
                        MODULE 01 · BIG PICTURE &amp; LLM MECHANICS
                      </text>
                      <text x="20" y="186" fontSize="12" fontWeight="600" fill="var(--ink-secondary)">
                        MODULE 03 · MEMORY, RETRIEVAL &amp; EVALS
                      </text>
                    </>
                  )}

                  {activeEdges.map((edge) => {
                    const a = nodeById.get(edge.from);
                    const b = nodeById.get(edge.to);
                    if (!a || !b) return null;
                    const sameRow = Math.abs(a.y - b.y) < 10;
                    const pathD = sameRow
                      ? `M ${a.x + 34} ${a.y} L ${b.x - 34} ${b.y}`
                      : `M ${a.x} ${a.y + 34} C ${a.x} ${a.y + 84}, ${b.x} ${b.y - 84}, ${b.x} ${b.y - 34}`;
                    return (
                      <path
                        key={`${edge.from}-${edge.to}`}
                        d={pathD}
                        fill="none"
                        stroke="var(--accent-primary)"
                        strokeWidth={1.8}
                        strokeOpacity={0.5}
                      />
                    );
                  })}

                  {activeNodes.map((node) => {
                    const m = state.mastery[node.id];
                    const pct = Math.round((m?.pMastery ?? 0.2) * 100);
                    const isSelected = node.id === selectedNode.id;
                    const isDue = aiRec.dueForReviewIds.includes(node.id);
                    const r = 26;
                    const circ = 2 * Math.PI * r;
                    const dashOffset = circ * (1 - pct / 100);

                    return (
                      <g key={node.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(node.id)}>
                        {isSelected && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={34}
                            fill="var(--accent-soft)"
                            stroke="var(--accent-primary)"
                            strokeWidth="1.5"
                          />
                        )}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r}
                          fill="var(--bg-surface)"
                          stroke="var(--glass-hairline)"
                          strokeWidth="4"
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r}
                          fill="none"
                          stroke={isDue ? 'var(--accent-spark)' : 'var(--accent-primary)'}
                          strokeWidth="4"
                          strokeDasharray={circ}
                          strokeDashoffset={dashOffset}
                          strokeLinecap="round"
                          transform={`rotate(-90 ${node.x} ${node.y})`}
                        />
                        <text
                          x={node.x}
                          y={node.y + 4}
                          fontSize="12"
                          fontWeight="600"
                          fill="var(--ink-heading)"
                          textAnchor="middle"
                          className="sn-mono"
                        >
                          {node.code}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + 48}
                          fontSize="12.5"
                          fontWeight={isSelected ? '600' : '500'}
                          fill="var(--ink-heading)"
                          textAnchor="middle"
                        >
                          {node.shortTitle}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>

            <aside className="sn-surface-card sn-inspector-panel" aria-label="Selected concept details">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="sn-metric-label sn-mono" style={{ color: 'var(--accent-primary)' }}>
                  Lesson {selectedNode.code}
                </span>
                <span className="sn-badge-live">{selectedPct}% Understanding</span>
              </div>

              <h2 style={{ fontSize: 22 }}>{selectedConcept.title}</h2>

              <div>
                <div className="sn-outline-heading" style={{ marginBottom: 6 }}>
                  Common Misconception
                </div>
                <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-primary)', lineHeight: 1.62 }}>
                  {selectedConcept.misconceptions[0]?.brokenModel}
                </p>
              </div>

              {selectedConcept.crossDomainBridges[0] && (
                <div className="sn-bridge-callout">
                  <strong style={{ color: 'var(--ink-heading)' }}>Connected idea: </strong>
                  {selectedConcept.crossDomainBridges[0].bridgeNote}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                <Link
                  href={`/learn/${selectedNode.courseId}/${selectedNode.lessonId}`}
                  className="sn-btn-primary"
                >
                  Open Lesson →
                </Link>
                <button
                  type="button"
                  className="sn-btn-secondary"
                  onClick={() => setNandiniOpen(true)}
                >
                  Quiz with Nandini
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>

      <NandiniDrawer
        variant="drawer"
        open={nandiniOpen}
        onClose={() => setNandiniOpen(false)}
        concept={selectedConcept}
        activeWidgetSummary={`Curriculum · Inspecting ${selectedConcept.title}`}
        failedTestNames={[]}
      />
    </AppShell>
  );
}
