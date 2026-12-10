'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { computeLearningPath } from '@nectar/kernel';
import { AI_ENGINEERING_COURSE, LIVE_COURSES, PYTHON_COURSE, UPCOMING_TRACKS } from '@/lib/courses';
import { useLearner } from '@/lib/learner-store';
import { AppShell } from '@/components/AppShell';
import { NandiniDrawer } from '@/components/NandiniDrawer';

export default function HomePage() {
  const { state, recordAttempt } = useLearner();
  const [studyQuery, setStudyQuery] = useState('');
  const [compilerNotice, setCompilerNotice] = useState<string | null>(null);
  const [warmupOpen, setWarmupOpen] = useState(false);
  const [warmupDone, setWarmupDone] = useState(false);
  const [nandiniOpen, setNandiniOpen] = useState(false);

  const aiPath = useMemo(
    () => computeLearningPath(AI_ENGINEERING_COURSE, state.profile, state.mastery, new Date()),
    [state.profile, state.mastery]
  );

  const activeCourse =
    LIVE_COURSES.find((c) => c.id === state.lastVisited.courseId) ?? AI_ENGINEERING_COURSE;
  const activeLesson =
    activeCourse.lessons.find((l) => l.id === state.lastVisited.lessonId) ?? activeCourse.lessons[0]!;
  const activeConcept =
    activeCourse.concepts.find((c) => c.id === activeLesson.coreConceptId) ?? activeCourse.concepts[0]!;

  const dueConceptId = aiPath.dueForReviewIds[0];
  const dueConceptObj = dueConceptId
    ? AI_ENGINEERING_COURSE.concepts.find((c) => c.id === dueConceptId)
    : undefined;

  const totalConcepts = AI_ENGINEERING_COURSE.concepts.length;
  const masteredCount = aiPath.skippedMasteredIds.length;
  const progressPct = Math.round((masteredCount / Math.max(1, totalConcepts)) * 100);

  const handleUniversalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = studyQuery.trim();
    if (!trimmed) return;
    if (/python|default|mutab|heap|list/i.test(trimmed)) {
      setCompilerNotice(
        `Matched live flagship module: Python First Principles. Open it below, or drop any PDF/URL/repo when the Phase 3 Material Compiler Studio launches.`
      );
    } else if (/rag|cosine|embed|rrf|bm25|eval|ai|llm|retrieval/i.test(trimmed)) {
      setCompilerNotice(
        `Matched live flagship module: AI Engineering · Module 1. Jump straight into Lesson 1 below.`
      );
    } else {
      setCompilerNotice(
        `Queued for Phase 3 Material Compiler Studio: "${trimmed}" will compile into a verified Knowledge Graph, manipulable visuals, live practice labs, and Nandini coaching inside this exact Living Canvas.`
      );
    }
  };

  return (
    <AppShell onOpenNandini={() => setNandiniOpen(true)}>
      <div className="sn-page">
        <section className="sn-hero" aria-label="Study workspace overview">
          <div>
            <span className="sn-eyebrow">Human-Centered Learning &amp; Study Platform</span>
            <h1>Understand deeply. Retain what matters.</h1>
            <p className="sn-hero-lead">
              A calm space built to turn complex subjects into living mental models—combining
              publishable-grade writing, touchable visual instruments, real in-browser practice labs,
              spaced memory, and personal guidance from Nandini.
            </p>

            <form className="sn-universal-bar" onSubmit={handleUniversalSubmit}>
              <input
                type="text"
                value={studyQuery}
                onChange={(e) => setStudyQuery(e.target.value)}
                placeholder="Ask a topic to study, or drop notes, a PDF, URL, or GitHub repo..."
                aria-label="Universal study input"
              />
              <button type="submit" className="sn-btn-primary">
                Plan Study Path
              </button>
            </form>
            <p className="sn-universal-note">
              {compilerNotice ??
                'Start with flagship AI Engineering below, explore Python First Principles, or preview any topic.'}
            </p>
          </div>

          <div className="sn-glass-panel sn-resume-card">
            <span className="sn-resume-meta">Continue Studying</span>
            <h2 style={{ fontSize: 22 }}>{activeLesson.title}</h2>
            <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-secondary)' }}>
              {activeCourse.title} · {activeLesson.estimatedMinutes} min focus arc
            </p>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  color: 'var(--ink-secondary)',
                  marginBottom: 6,
                }}
              >
                <span>AI Engineering Module 1 Mastery</span>
                <span className="sn-mono">
                  {masteredCount}/{totalConcepts} concepts · {progressPct}%
                </span>
              </div>
              <div className="sn-progress-track">
                <div className="sn-progress-fill" style={{ width: `${Math.max(12, progressPct)}%` }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <Link
                href={`/learn/${activeCourse.id}/${activeLesson.id}`}
                id="continue-studying-link"
                className="sn-btn-primary"
              >
                Resume Lesson →
              </Link>
              <Link href="/map" className="sn-btn-secondary">
                Constellation
              </Link>
            </div>
          </div>
        </section>

        {dueConceptObj && !warmupDone && (
          <section className="sn-glass-panel sn-warmup-card" aria-label="Memory warm-up">
            <div style={{ maxWidth: '62ch' }}>
              <span className="sn-prediction-kicker" style={{ marginBottom: 4 }}>
                3-Minute FSRS-6 Memory Refresh
              </span>
              <strong style={{ color: 'var(--ink-heading)', fontSize: 16 }}>
                {dueConceptObj.title} is approaching forgetting—test the invariant cold before moving on.
              </strong>
              {warmupOpen && dueConceptObj.reviewSeeds[0] && (
                <div style={{ marginTop: 12, fontSize: 15, color: 'var(--ink-primary)' }}>
                  <p style={{ margin: '0 0 10px' }}>{dueConceptObj.reviewSeeds[0].scenario}</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="sn-btn-primary"
                      onClick={() => {
                        recordAttempt(dueConceptObj.id, true, 4);
                        setWarmupDone(true);
                      }}
                    >
                      Recalled Cleanly (Schedule +4d)
                    </button>
                    <Link
                      href={`/learn/${AI_ENGINEERING_COURSE.id}/${AI_ENGINEERING_COURSE.lessons[0]!.id}`}
                      className="sn-btn-secondary"
                    >
                      Revisit Visual Model
                    </Link>
                  </div>
                </div>
              )}
            </div>
            {!warmupOpen && (
              <button type="button" className="sn-btn-secondary" onClick={() => setWarmupOpen(true)}>
                Open Quick Recall
              </button>
            )}
          </section>
        )}

        <div className="sn-section-header">
          <h2>Flagship Focus · AI Engineering</h2>
          <span className="sn-section-subtitle">
            3 publishable-grade lessons · Interactive geometry · Live Python labs
          </span>
        </div>

        <section className="sn-glass-panel sn-featured-course" aria-label="AI Engineering Module 1">
          <div className="sn-featured-top">
            <div style={{ maxWidth: '62ch' }}>
              <span className="sn-badge-live" style={{ marginBottom: 10 }}>
                Module 1 Live · Open Course DSL
              </span>
              <h3 style={{ fontFamily: 'var(--font-newsreader), Georgia, serif', fontSize: 25 }}>
                Semantic Geometry, Retrieval Integrity &amp; Production Evals
              </h3>
              <p style={{ margin: '8px 0 0', fontSize: 15.5, color: 'var(--ink-secondary)' }}>
                Confront why high cosine similarity still produces inverted answers, manipulate live dense vs.
                BM25 neighborhoods, and build a deterministic Recall@k &amp; MRR eval harness in Python.
              </p>
            </div>
            <Link
              href={`/learn/${AI_ENGINEERING_COURSE.id}/${AI_ENGINEERING_COURSE.lessons[0]!.id}`}
              className="sn-btn-primary"
            >
              Start Module 1 →
            </Link>
          </div>

          <div className="sn-lesson-strip">
            {AI_ENGINEERING_COURSE.lessons.map((lesson, idx) => {
              const m = state.mastery[lesson.coreConceptId];
              const pct = Math.round((m?.pMastery ?? 0.2) * 100);
              return (
                <Link
                  key={lesson.id}
                  href={`/learn/${AI_ENGINEERING_COURSE.id}/${lesson.id}`}
                  className="sn-lesson-card"
                >
                  <div>
                    <div className="sn-lesson-num sn-mono">Lesson 1.{idx + 1}</div>
                    <div className="sn-lesson-card-title" style={{ marginTop: 6 }}>
                      {lesson.title}
                    </div>
                  </div>
                  <div className="sn-lesson-card-foot">
                    <span>{lesson.estimatedMinutes} min · Live Python Lab</span>
                    <span className="sn-mono">{pct}%</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="sn-section-header">
          <h2>Technical Languages &amp; Core Engineering Library</h2>
          <span className="sn-section-subtitle">
            Built inside the exact same Learning OS Kernel
          </span>
        </div>

        <div className="sn-track-grid">
          <article className="sn-glass-panel sn-track-card">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="sn-badge-live">Live Multi-Domain Proof</span>
                <span className="sn-metric-label">Programming Languages</span>
              </div>
              <h3 style={{ fontFamily: 'var(--font-newsreader), Georgia, serif', fontSize: 22 }}>
                Python First Principles
              </h3>
              <p style={{ margin: '8px 0 0', fontSize: 15, color: 'var(--ink-secondary)' }}>
                Master Python through its real runtime mental model—step through CPython stack frames &amp;
                heap bindings, repair mutable default bugs, and transfer cleanly from JavaScript or Java.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="sn-metric-label">Lesson 1 · Stack/Heap Tracer + Python Lab</span>
              <Link
                href={`/learn/${PYTHON_COURSE.id}/${PYTHON_COURSE.lessons[0]!.id}`}
                className="sn-btn-secondary"
              >
                Open Python Lesson →
              </Link>
            </div>
          </article>

          {UPCOMING_TRACKS.map((track) => (
            <article key={track.id} className="sn-surface-card sn-track-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span className="sn-badge-queued">{track.wave}</span>
                  <span className="sn-metric-label">{track.domain}</span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-newsreader), Georgia, serif', fontSize: 22 }}>
                  {track.title}
                </h3>
                <p style={{ margin: '8px 0 0', fontSize: 15, color: 'var(--ink-secondary)' }}>
                  {track.summary}
                </p>
              </div>
              <span className="sn-metric-label">{track.firstModule}</span>
            </article>
          ))}
        </div>
      </div>

      <NandiniDrawer
        open={nandiniOpen}
        onClose={() => setNandiniOpen(false)}
        concept={activeConcept}
        activeWidgetSummary="Home Study Library · Planning next session"
        failedTestNames={[]}
      />
    </AppShell>
  );
}
