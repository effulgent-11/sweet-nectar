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
      setCompilerNotice('Ready to study now: open Python First Principles below.');
    } else if (/rag|cosine|embed|rrf|bm25|eval|ai|llm|retrieval/i.test(trimmed)) {
      setCompilerNotice('Ready to study now: open AI Engineering · Module 1 below.');
    } else {
      setCompilerNotice(
        `Study path preview queued for "${trimmed}" — automatic course generation from topics, PDFs, links, and repos lands next.`
      );
    }
  };

  return (
    <AppShell onOpenNandini={() => setNandiniOpen(true)}>
      <div className="sn-page">
        <section className="sn-hero" aria-label="Study workspace overview">
          <div>
            <h1>
              Understand deeply.
              <br />
              <em style={{ fontStyle: 'italic', color: 'var(--accent-primary)' }}>Remember what matters.</em>
            </h1>
            <p className="sn-hero-lead">
              A quiet space to master complex subjects—pairing clear, book-grade writing with
              touchable visual models, real coding labs, spaced recall, and personal guidance from
              Nandini.
            </p>

            <form className="sn-universal-bar" onSubmit={handleUniversalSubmit}>
              <input
                type="text"
                value={studyQuery}
                onChange={(e) => setStudyQuery(e.target.value)}
                placeholder="What would you like to understand today? Topic, PDF, link, or repo..."
                aria-label="Study topic input"
              />
              <button type="submit" className="sn-btn-primary">
                Explore
              </button>
            </form>
            {compilerNotice && <p className="sn-universal-note">{compilerNotice}</p>}
          </div>

          <div className="sn-glass-panel sn-resume-card">
            <span className="sn-resume-meta">Continue</span>
            <h2 style={{ fontSize: 27 }}>{activeLesson.title}</h2>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-secondary)' }}>
              AI Engineering · {activeLesson.estimatedMinutes} min session
            </p>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12.5,
                  color: 'var(--ink-secondary)',
                  marginBottom: 6,
                }}
              >
                <span>Module 1 Progress</span>
                <span className="sn-mono">
                  {masteredCount}/{totalConcepts} concepts · {progressPct}%
                </span>
              </div>
              <div className="sn-progress-track">
                <div className="sn-progress-fill" style={{ width: `${Math.max(14, progressPct)}%` }} />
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
                Study Map
              </Link>
            </div>
          </div>
        </section>

        {dueConceptObj && !warmupDone && (
          <section className="sn-glass-panel sn-warmup-card" aria-label="Quick recall check">
            <div style={{ maxWidth: '60ch' }}>
              <span className="sn-prediction-kicker" style={{ marginBottom: 4 }}>
                Quick Recall · 2 min
              </span>
              <span style={{ color: 'var(--ink-heading)', fontSize: 15.5, fontWeight: 500 }}>
                {dueConceptObj.title} is ready for a fresh check before memory fades.
              </span>
              {warmupOpen && dueConceptObj.reviewSeeds[0] && (
                <div style={{ marginTop: 12, fontSize: 15, color: 'var(--ink-primary)' }}>
                  <p style={{ margin: '0 0 12px' }}>{dueConceptObj.reviewSeeds[0].scenario}</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="sn-btn-primary"
                      onClick={() => {
                        recordAttempt(dueConceptObj.id, true, 4);
                        setWarmupDone(true);
                      }}
                    >
                      Recalled Cleanly
                    </button>
                    <Link
                      href={`/learn/${AI_ENGINEERING_COURSE.id}/${AI_ENGINEERING_COURSE.lessons[0]!.id}`}
                      className="sn-btn-secondary"
                    >
                      Revisit Model
                    </Link>
                  </div>
                </div>
              )}
            </div>
            {!warmupOpen && (
              <button type="button" className="sn-btn-secondary" onClick={() => setWarmupOpen(true)}>
                Test Recall
              </button>
            )}
          </section>
        )}

        <div className="sn-section-header">
          <h2>AI Engineering</h2>
          <span className="sn-section-subtitle">
            3 interactive lessons · Visual models · Live Python labs
          </span>
        </div>

        <section className="sn-glass-panel sn-featured-course" aria-label="AI Engineering Module 1">
          <div className="sn-featured-top">
            <div style={{ maxWidth: '60ch' }}>
              <span className="sn-metric-label" style={{ color: 'var(--accent-primary)', marginBottom: 6 }}>
                Module 1 · Ready to Study
              </span>
              <h3 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 29, fontWeight: 400 }}>
                Semantic Geometry, Retrieval Integrity &amp; Production Evals
              </h3>
              <p style={{ margin: '8px 0 0', fontSize: 15, color: 'var(--ink-secondary)' }}>
                See why high cosine similarity still returns inverted answers, compare dense and
                keyword retrieval interactively, and build a real Recall@k and MRR evaluation suite.
              </p>
            </div>
            <Link
              href={`/learn/${AI_ENGINEERING_COURSE.id}/${AI_ENGINEERING_COURSE.lessons[0]!.id}`}
              className="sn-btn-primary"
            >
              Start Module →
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
                    <div className="sn-lesson-num sn-mono">0{idx + 1}</div>
                    <div className="sn-lesson-card-title" style={{ marginTop: 6 }}>
                      {lesson.title}
                    </div>
                  </div>
                  <div className="sn-lesson-card-foot">
                    <span>{lesson.estimatedMinutes} min · Python Lab</span>
                    <span className="sn-mono">{pct}%</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="sn-section-header">
          <h2>More Subjects</h2>
          <span className="sn-section-subtitle">Languages &amp; core systems</span>
        </div>

        <div className="sn-track-grid">
          <article className="sn-glass-panel sn-track-card">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="sn-badge-live">Available Now</span>
                <span className="sn-metric-label">Programming Language</span>
              </div>
              <h3 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 25, fontWeight: 400 }}>
                Python First Principles
              </h3>
              <p style={{ margin: '8px 0 0', fontSize: 14.5, color: 'var(--ink-secondary)' }}>
                Step directly through Python stack frames and heap bindings, fix subtle mutability
                traps, and map concepts cleanly from languages you already know.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span className="sn-metric-label">Lesson 1 · Stack &amp; Heap Tracer</span>
              <Link
                href={`/learn/${PYTHON_COURSE.id}/${PYTHON_COURSE.lessons[0]!.id}`}
                className="sn-btn-secondary"
              >
                Open Lesson →
              </Link>
            </div>
          </article>

          {UPCOMING_TRACKS.map((track) => (
            <article key={track.id} className="sn-surface-card sn-track-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span className="sn-badge-queued">Next Up</span>
                  <span className="sn-metric-label">{track.domain}</span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-display), Georgia, serif', fontSize: 25, fontWeight: 400 }}>
                  {track.title}
                </h3>
                <p style={{ margin: '8px 0 0', fontSize: 14.5, color: 'var(--ink-secondary)' }}>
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
        activeWidgetSummary="Library · Choosing next study focus"
        failedTestNames={[]}
      />
    </AppShell>
  );
}
