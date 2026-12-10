'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { computeLearningPath } from '@nectar/kernel';
import type { LearnerProfile } from '@nectar/schema';
import { AI_ENGINEERING_COURSE, LIVE_COURSES } from '@/lib/courses';
import { useLearner } from '@/lib/learner-store';
import { AppShell } from '@/components/AppShell';
import { NandiniDrawer } from '@/components/NandiniDrawer';

const GOALS: { id: LearnerProfile['activeGoal']; label: string; note: string }[] = [
  { id: 'deep_mastery', label: 'Deep Mastery', note: 'Full conceptual sequence, visuals, labs, and spaced transfer.' },
  { id: 'career_build', label: 'Production Build', note: 'Prioritizes applied architecture, Python labs, and failure budgets.' },
  { id: 'interview_or_exam_sprint', label: 'Interview / Exam Sprint', note: 'Highlights high-frequency failure modes, edge cases, and blind recall.' },
  { id: 'quick_reference', label: 'Quick Reference', note: 'Jump straight to concise invariants and interactive visual models.' },
];

export default function KnowledgeConstellationPage() {
  const { state, updateProfile } = useLearner();
  const [nandiniOpen, setNandiniOpen] = useState(false);

  const coursePaths = useMemo(
    () =>
      LIVE_COURSES.map((course) => {
        const rec = computeLearningPath(course, state.profile, state.mastery, new Date());
        const orderedIds = [...rec.skippedMasteredIds, ...rec.orderedConceptIds];
        const steps = orderedIds.map((conceptId) => ({
          conceptId,
          status: rec.skippedMasteredIds.includes(conceptId)
            ? ('mastered' as const)
            : rec.dueForReviewIds.includes(conceptId)
              ? ('due_review' as const)
              : ('up_next' as const),
        }));
        return { course, steps, recommendedDepth: rec.recommendedDepth };
      }),
    [state.profile, state.mastery]
  );

  const activeGoalMeta = GOALS.find((g) => g.id === state.profile.activeGoal) ?? GOALS[0]!;

  return (
    <AppShell onOpenNandini={() => setNandiniOpen(true)}>
      <div className="sn-page">
        <span className="sn-eyebrow">Adaptive Prerequisite DAG · BKT + FSRS-6</span>
        <h1>Knowledge Constellation</h1>
        <p className="sn-hero-lead" style={{ marginBottom: 20 }}>
          Every concept you study across AI Engineering, Python, and upcoming domains stays connected
          here—tracking real mastery probability, memory decay, and cross-domain bridges.
        </p>

        <section className="sn-glass-panel" style={{ padding: '20px 24px', marginBottom: 32 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
            <div>
              <span className="sn-metric-label">Active Study Goal</span>
              <p style={{ margin: '4px 0 0', fontSize: 15, color: 'var(--ink-primary)' }}>
                {activeGoalMeta.note}
              </p>
            </div>
            <div className="sn-visual-presets" role="group" aria-label="Study goal selector">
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
        </section>

        {coursePaths.map(({ course, steps, recommendedDepth }) => (
          <section key={course.id} style={{ marginBottom: 42 }}>
            <div className="sn-section-header" style={{ marginTop: 12 }}>
              <h2>{course.title}</h2>
              <span className="sn-section-subtitle">
                {steps.length} concept{steps.length === 1 ? '' : 's'} · Recommended depth: {recommendedDepth}
              </span>
            </div>

            <div className="sn-map-grid">
              {steps.map((step, idx) => {
                const concept = course.concepts.find((c) => c.id === step.conceptId)!;
                const lesson = course.lessons.find((l) => l.coreConceptId === step.conceptId) ?? course.lessons[0]!;
                const m = state.mastery[step.conceptId];
                const masteryPct = Math.round((m?.pMastery ?? 0.2) * 100);
                const statusLabel =
                  step.status === 'mastered'
                    ? 'Mastered'
                    : step.status === 'due_review'
                      ? 'Due for Refresh'
                      : 'Up Next';

                return (
                  <article key={concept.id} className="sn-glass-panel sn-concept-node-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="sn-mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-primary)' }}>
                        Node {idx + 1}
                      </span>
                      <span className={step.status === 'mastered' ? 'sn-badge-live' : 'sn-badge-queued'}>
                        {statusLabel}
                      </span>
                    </div>

                    <h3 style={{ fontSize: 18 }}>{concept.title}</h3>

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 13,
                          color: 'var(--ink-secondary)',
                          marginBottom: 5,
                        }}
                      >
                        <span>BKT Mastery</span>
                        <span className="sn-mono">{masteryPct}%</span>
                      </div>
                      <div className="sn-progress-track">
                        <div className="sn-progress-fill" style={{ width: `${masteryPct}%` }} />
                      </div>
                    </div>

                    {concept.prerequisites.length > 0 && (
                      <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                        Builds on: <span className="sn-mono">{concept.prerequisites.join(', ')}</span>
                      </div>
                    )}

                    {concept.crossDomainBridges[0] && (
                      <div
                        style={{
                          fontSize: 13.5,
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: 'var(--bg-subtle)',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        <strong>Cross-Domain Bridge:</strong> {concept.crossDomainBridges[0].bridgeNote}
                      </div>
                    )}

                    <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                      <Link href={`/learn/${course.id}/${lesson.id}`} className="sn-btn-secondary">
                        Open Lesson →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <NandiniDrawer
        open={nandiniOpen}
        onClose={() => setNandiniOpen(false)}
        concept={AI_ENGINEERING_COURSE.concepts[0]!}
        activeWidgetSummary={`Knowledge Constellation · Active Goal: ${activeGoalMeta.label}`}
        failedTestNames={[]}
      />
    </AppShell>
  );
}
