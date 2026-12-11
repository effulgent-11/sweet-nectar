'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { computeLearningPath } from '@nectar/kernel';
import {
  AI_ENGINEERING_COURSE,
  AI_ENGINEERING_CURRICULUM_10,
  AI_ENGINEERING_MODULE_03,
  LIVE_COURSES,
  PYTHON_COURSE,
  UPCOMING_TRACKS,
} from '@/lib/courses';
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

  const emblemSrc =
    state.theme === 'midnight' ? '/brand/hummingbird-dark.webp' : '/brand/hummingbird-light.webp';

  const handleUniversalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = studyQuery.trim();
    if (!trimmed) return;
    if (/python|default|mutab|heap|list/i.test(trimmed)) {
      setCompilerNotice('Ready now: jump straight into Python First Principles below.');
    } else if (/rag|cosine|embed|rrf|bm25|eval/i.test(trimmed)) {
      setCompilerNotice('Ready now: open AI Engineering · Module 03 (Memory & Retrieval) in Curriculum.');
    } else if (/ai|llm|token|prompt|agent|temperature|model/i.test(trimmed)) {
      setCompilerNotice('Ready now: start AI Engineering · Module 01 below.');
    } else {
      setCompilerNotice(
        `Drafting interactive path for "${trimmed}" — paste any topic, paper, link, or notes; automated course synthesis lands next.`
      );
    }
  };

  return (
    <AppShell nandiniOpen={nandiniOpen} onOpenNandini={() => setNandiniOpen((v) => !v)}>
      <div className="sn-home-page">
        <section className="sn-home-hero" aria-label="Sweet Nectar overview">
          <div className="sn-home-brand-mark">
            <img src={emblemSrc} alt="" width={40} height={40} className="sn-home-emblem" />
            <span className="sn-eyebrow" style={{ marginBottom: 0 }}>
              Sweet Nectar
            </span>
          </div>

          <h1 className="sn-home-title">Learn complex systems from first principles.</h1>
          <p className="sn-home-lead">
            Lucid, book-grade writing paired with interactive visual instruments, deterministic Python
            labs, spaced recall, and one-on-one guidance from Nandini.
          </p>

          <form className="sn-universal-bar" onSubmit={handleUniversalSubmit}>
            <input
              type="text"
              value={studyQuery}
              onChange={(e) => setStudyQuery(e.target.value)}
              placeholder="Paste a topic, paper, link, or notes to start a course…"
              aria-label="Study topic or material"
            />
            <button type="submit" className="sn-btn-primary">
              Start
            </button>
          </form>
          {compilerNotice && <p className="sn-universal-note">{compilerNotice}</p>}
        </section>

        <section className="sn-continue-strip" aria-label="Resume studying">
          <div>
            <span className="sn-resume-meta">Continue Studying</span>
            <h2 className="sn-continue-title">{activeLesson.title}</h2>
            <p className="sn-continue-sub">
              {activeCourse.id === PYTHON_COURSE.id
                ? 'Python First Principles · Module 01'
                : activeCourse.id === AI_ENGINEERING_MODULE_03.id
                  ? 'AI Engineering · Module 03 (Memory & Retrieval)'
                  : 'AI Engineering · Module 01 (How Large Language Models & AI Systems Work)'}{' '}
              · {activeLesson.estimatedMinutes} min
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link
              href={`/learn/${activeCourse.id}/${activeLesson.id}`}
              id="continue-studying-link"
              className="sn-btn-primary"
            >
              Resume Lesson →
            </Link>
            <Link href="/curriculum" className="sn-btn-secondary">
              Curriculum
            </Link>
          </div>
        </section>

        {dueConceptObj && !warmupDone && (
          <section className="sn-warmup-card" aria-label="Quick recall check">
            <div style={{ maxWidth: '62ch' }}>
              <span className="sn-prediction-kicker" style={{ marginBottom: 4 }}>
                Quick Recall · 2 min
              </span>
              <span style={{ color: 'var(--ink-heading)', fontSize: 15, fontWeight: 600 }}>
                {dueConceptObj.title} is ready for a fresh check before memory fades.
              </span>
              {warmupOpen && dueConceptObj.reviewSeeds[0] && (
                <div style={{ marginTop: 12, fontSize: 14.5, color: 'var(--ink-primary)' }}>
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
                      Recalled
                    </button>
                    <Link
                      href={`/learn/${AI_ENGINEERING_COURSE.id}/${AI_ENGINEERING_COURSE.lessons[0]!.id}`}
                      className="sn-btn-secondary"
                    >
                      Revisit Lesson
                    </Link>
                  </div>
                </div>
              )}
            </div>
            {!warmupOpen && (
              <button type="button" className="sn-btn-secondary" onClick={() => setWarmupOpen(true)}>
                Check Recall
              </button>
            )}
          </section>
        )}

        <div className="sn-section-header">
          <h2>Courses</h2>
          <span className="sn-section-subtitle">Ground-up curricula · Zero passive videos</span>
        </div>

        <div className="sn-courses-grid">
          <article className="sn-course-card is-featured">
            <div>
              <div className="sn-course-card-top">
                <span className="sn-badge-live">Live · Modules 01 &amp; 03</span>
                <span className="sn-metric-label sn-mono">
                  {AI_ENGINEERING_CURRICULUM_10.length} modules ·{' '}
                  {AI_ENGINEERING_CURRICULUM_10.reduce((sum, m) => sum + m.lessons.length, 0)} lessons
                </span>
              </div>
              <h3 className="sn-course-title">AI Engineering</h3>
              <p className="sn-course-desc">
                Build from the five-layer AI pipeline, subword tokens, next-token prediction,
                training stages, and finite self-attention through retrieval, evaluation, tools,
                agents, and security.
              </p>
            </div>
            <div className="sn-course-foot">
              <Link
                href={`/learn/${AI_ENGINEERING_COURSE.id}/${AI_ENGINEERING_COURSE.lessons[0]!.id}`}
                className="sn-btn-primary"
              >
                Start Lesson 1.1 →
              </Link>
              <Link href="/curriculum" className="sn-btn-ghost">
                All 10 Modules
              </Link>
            </div>
          </article>

          <article className="sn-course-card">
            <div>
              <div className="sn-course-card-top">
                <span className="sn-badge-live">Live · Module 01</span>
                <span className="sn-metric-label">Programming Language</span>
              </div>
              <h3 className="sn-course-title">Python First Principles</h3>
              <p className="sn-course-desc">
                Step directly through Python stack frames and heap bindings, repair subtle mutability
                traps, and map idioms cleanly from languages you already know.
              </p>
            </div>
            <div className="sn-course-foot">
              <Link
                href={`/learn/${PYTHON_COURSE.id}/${PYTHON_COURSE.lessons[0]!.id}`}
                className="sn-btn-secondary"
              >
                Open Lesson 1.1 →
              </Link>
            </div>
          </article>

          {UPCOMING_TRACKS.map((track) => (
            <article key={track.id} className="sn-course-card is-planned">
              <div>
                <div className="sn-course-card-top">
                  <span className="sn-badge-queued">Next Up</span>
                  <span className="sn-metric-label">{track.modulesMeta}</span>
                </div>
                <h3 className="sn-course-title">{track.title}</h3>
                <p className="sn-course-desc">{track.summary}</p>
              </div>
              <span className="sn-metric-label">{track.firstModule}</span>
            </article>
          ))}
        </div>
      </div>

      <NandiniDrawer
        variant="drawer"
        open={nandiniOpen}
        onClose={() => setNandiniOpen(false)}
        concept={activeConcept}
        activeWidgetSummary="Sweet Nectar Home · Choosing study focus"
        failedTestNames={[]}
      />
    </AppShell>
  );
}
