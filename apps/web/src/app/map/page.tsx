'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { computeLearningPath } from '@nectar/kernel';
import type { LearnerProfile } from '@nectar/schema';
import { AI_ENGINEERING_COURSE, PYTHON_COURSE } from '@/lib/courses';
import { useLearner } from '@/lib/learner-store';
import { AppShell } from '@/components/AppShell';
import { NandiniDrawer } from '@/components/NandiniDrawer';

const GOALS: { id: LearnerProfile['activeGoal']; label: string; note: string }[] = [
  { id: 'deep_mastery', label: 'Deep Understanding', note: 'Full sequence from first-principles intuition through live engineering labs.' },
  { id: 'career_build', label: 'Build for Production', note: 'Focuses on applied patterns, failure modes, and clean code execution.' },
  { id: 'interview_or_exam_sprint', label: 'Interview Prep', note: 'Surfaces high-frequency traps, trade-offs, and blind recall checks.' },
  { id: 'quick_reference', label: 'Quick Review', note: 'Jump straight to core visual models and crisp invariants.' },
];

interface GraphNodeDef {
  id: string;
  courseId: string;
  lessonId: string;
  shortTitle: string;
  track: string;
  x: number;
  y: number;
}

const GRAPH_NODES: GraphNodeDef[] = [
  {
    id: 'cosine-boundary-integrity',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l1-semantic-geometry',
    shortTitle: 'Cosine & Boundaries',
    track: 'AI Engineering · 1.1',
    x: 118,
    y: 120,
  },
  {
    id: 'hybrid-retrieval-rrf',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l2-hybrid-rrf',
    shortTitle: 'Hybrid Search & RRF',
    track: 'AI Engineering · 1.2',
    x: 340,
    y: 120,
  },
  {
    id: 'retrieval-eval-harness',
    courseId: AI_ENGINEERING_COURSE.id,
    lessonId: 'l3-retrieval-evals',
    shortTitle: 'Retrieval Evals',
    track: 'AI Engineering · 1.3',
    x: 562,
    y: 120,
  },
  {
    id: 'python-mutable-defaults',
    courseId: PYTHON_COURSE.id,
    lessonId: 'l1-python-mutable-defaults',
    shortTitle: 'Python Object Model',
    track: 'Python · 1.1',
    x: 230,
    y: 266,
  },
];

const GRAPH_EDGES: { from: string; to: string; kind: 'prereq' | 'bridge' }[] = [
  { from: 'cosine-boundary-integrity', to: 'hybrid-retrieval-rrf', kind: 'prereq' },
  { from: 'hybrid-retrieval-rrf', to: 'retrieval-eval-harness', kind: 'prereq' },
  { from: 'cosine-boundary-integrity', to: 'python-mutable-defaults', kind: 'bridge' },
];

export default function StudyMapPage() {
  const { state, updateProfile } = useLearner();
  const [selectedId, setSelectedId] = useState<string>('cosine-boundary-integrity');
  const [nandiniOpen, setNandiniOpen] = useState(false);

  const aiRec = useMemo(
    () => computeLearningPath(AI_ENGINEERING_COURSE, state.profile, state.mastery, new Date()),
    [state.profile, state.mastery]
  );

  const allConcepts = useMemo(
    () => [...AI_ENGINEERING_COURSE.concepts, ...PYTHON_COURSE.concepts],
    []
  );

  const selectedNode = GRAPH_NODES.find((n) => n.id === selectedId) ?? GRAPH_NODES[0]!;
  const selectedConcept = allConcepts.find((c) => c.id === selectedNode.id) ?? allConcepts[0]!;
  const selectedMastery = state.mastery[selectedNode.id];
  const selectedPct = Math.round((selectedMastery?.pMastery ?? 0.2) * 100);
  const activeGoalMeta = GOALS.find((g) => g.id === state.profile.activeGoal) ?? GOALS[0]!;

  const nodeById = new Map(GRAPH_NODES.map((n) => [n.id, n]));

  return (
    <AppShell onOpenNandini={() => setNandiniOpen(true)}>
      <div className="sn-page">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div>
            <h1>Study Map</h1>
            <p className="sn-hero-lead" style={{ margin: '10px 0 0' }}>
              Click any concept to inspect what it depends on, where learners commonly stumble, and
              how strongly it is anchored in memory.
            </p>
          </div>
          <div className="sn-visual-presets" role="group" aria-label="Study goal">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`sn-chip-btn ${state.profile.activeGoal === g.id ? 'is-active' : ''}`}
                onClick={() => updateProfile({ activeGoal: g.id })}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sn-study-map-layout">
          <section className="sn-glass-panel sn-graph-stage" aria-label="Interactive concept graph">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <span className="sn-metric-label">{activeGoalMeta.note}</span>
              <span className="sn-metric-label sn-mono">4 connected concepts</span>
            </div>

            <div className="sn-svg-stage" style={{ padding: 18 }}>
              <svg viewBox="0 0 680 340" className="sn-graph-svg" role="img" aria-label="Concept dependency graph">
                {/* Quiet track band labels */}
                <text x="24" y="42" fontSize="12" fontWeight="600" fill="var(--ink-secondary)">
                  AI ENGINEERING · MODULE 1
                </text>
                <text x="24" y="210" fontSize="12" fontWeight="600" fill="var(--ink-secondary)">
                  CONNECTED LANGUAGE TRACK · PYTHON
                </text>

                {/* Smooth Bezier prerequisite & bridge paths */}
                {GRAPH_EDGES.map((edge) => {
                  const a = nodeById.get(edge.from);
                  const b = nodeById.get(edge.to);
                  if (!a || !b) return null;
                  const midX = (a.x + b.x) / 2;
                  const pathD =
                    edge.kind === 'prereq'
                      ? `M ${a.x + 36} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x - 36} ${b.y}`
                      : `M ${a.x} ${a.y + 36} C ${a.x} ${b.y - 40}, ${b.x - 40} ${b.y}, ${b.x - 36} ${b.y}`;
                  return (
                    <path
                      key={`${edge.from}-${edge.to}`}
                      d={pathD}
                      fill="none"
                      stroke={edge.kind === 'prereq' ? 'var(--accent-primary)' : 'var(--glass-strong)'}
                      strokeWidth={edge.kind === 'prereq' ? 2 : 1.5}
                      strokeOpacity={edge.kind === 'prereq' ? 0.55 : 0.7}
                    />
                  );
                })}

                {/* Interactive Concept Nodes with Radial Progress Rings */}
                {GRAPH_NODES.map((node) => {
                  const m = state.mastery[node.id];
                  const pct = Math.round((m?.pMastery ?? 0.2) * 100);
                  const isSelected = node.id === selectedNode.id;
                  const isDue = aiRec.dueForReviewIds.includes(node.id);
                  const r = 28;
                  const circ = 2 * Math.PI * r;
                  const dashOffset = circ * (1 - pct / 100);

                  return (
                    <g
                      key={node.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedId(node.id)}
                    >
                      {isSelected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={36}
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
                        fontSize="12.5"
                        fontWeight="600"
                        fill="var(--ink-heading)"
                        textAnchor="middle"
                        className="sn-mono"
                      >
                        {pct}%
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 52}
                        fontSize="13"
                        fontWeight={isSelected ? '600' : '500'}
                        fill="var(--ink-heading)"
                        textAnchor="middle"
                      >
                        {node.shortTitle}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 69}
                        fontSize="12"
                        fill="var(--ink-secondary)"
                        textAnchor="middle"
                      >
                        {node.track}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <aside className="sn-glass-panel sn-inspector-panel" aria-label="Selected concept details">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="sn-metric-label" style={{ color: 'var(--accent-primary)' }}>
                {selectedNode.track}
              </span>
              <span className="sn-badge-live">{selectedPct}% Understanding</span>
            </div>

            <h2 style={{ fontSize: 28 }}>{selectedConcept.title}</h2>

            <div>
              <div className="sn-outline-heading" style={{ marginBottom: 6 }}>
                Common Mental Trap
              </div>
              <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-primary)', lineHeight: 1.62 }}>
                {selectedConcept.misconceptions[0]?.brokenModel}
              </p>
            </div>

            {selectedConcept.crossDomainBridges[0] && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 11,
                  background: 'var(--bg-subtle)',
                  fontSize: 13.5,
                  color: 'var(--ink-primary)',
                  lineHeight: 1.58,
                }}
              >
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
      </div>

      <NandiniDrawer
        open={nandiniOpen}
        onClose={() => setNandiniOpen(false)}
        concept={selectedConcept}
        activeWidgetSummary={`Study Map · Inspecting ${selectedConcept.title}`}
        failedTestNames={[]}
      />
    </AppShell>
  );
}
