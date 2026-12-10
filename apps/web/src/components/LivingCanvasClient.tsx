'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Course, Lesson } from '@nectar/schema';
import type { ConceptNode } from '@nectar/ai-engine';
import { VisualSceneRenderer, type VectorHighlightToken } from '@nectar/visuals';
import type { SandboxRunResult } from '@nectar/sandbox';
import { useLearner } from '@/lib/learner-store';
import { AppShell } from './AppShell';
import { LabWorkbench } from './LabWorkbench';
import { NandiniDrawer } from './NandiniDrawer';

export interface LivingCanvasClientProps {
  course: Course;
  lesson: Lesson;
  concept: ConceptNode;
  lessonIndex: number;
  prevLesson?: Lesson;
  nextLesson?: Lesson;
}

type DepthTier = 'foundational' | 'applied' | 'systems';

export function LivingCanvasClient({
  course,
  lesson,
  concept,
  lessonIndex,
  prevLesson,
  nextLesson,
}: LivingCanvasClientProps) {
  const { state, recordAttempt, addStudyNote, deleteStudyNote, markVisited } = useLearner();

  const [depth, setDepth] = useState<DepthTier>(state.profile.defaultDepth);
  const [bookMode, setBookMode] = useState(false);
  const [nandiniOpen, setNandiniOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const [widgetSummary, setWidgetSummary] = useState(`${lesson.title}`);
  const [failedTests, setFailedTests] = useState<string[]>([]);
  const [detectedMisconception, setDetectedMisconception] = useState<string | undefined>(undefined);
  const [highlightedToken, setHighlightedToken] = useState<VectorHighlightToken>(null);

  // Per-block interactive states
  const [selectedPredictions, setSelectedPredictions] = useState<Record<string, string>>({});
  const [activeNoteBlock, setActiveNoteBlock] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [transferText, setTransferText] = useState('');
  const [transferResult, setTransferResult] = useState<{ matched: string[]; missing: string[] } | null>(null);

  const firstLab = lesson.blocks.find((b) => b.kind === 'lab_exercise');
  const referenceSnippet = firstLab?.kind === 'lab_exercise' ? firstLab.lab.referenceCode : undefined;

  useEffect(() => {
    markVisited(course.id, lesson.id);
    setSelectedPredictions({});
    setTransferText('');
    setTransferResult(null);
    setFailedTests([]);
    setDetectedMisconception(undefined);
  }, [course.id, lesson.id, markVisited]);

  const handleWidgetChange = useCallback((summary: string) => {
    setWidgetSummary(summary);
  }, []);

  const handleLabResult = useCallback(
    (res: SandboxRunResult) => {
      const failed = res.tests.filter((t) => !t.passed).map((t) => t.name);
      setFailedTests(failed);
      recordAttempt(concept.id, res.passed, res.passed ? 3 : 1);
    },
    [concept.id, recordAttempt]
  );

  const openNandiniWith = (prompt: string) => {
    setQueuedPrompt(prompt);
    setNandiniOpen(true);
  };

  const lessonNotes = state.studyNotes.filter(
    (n) => n.courseId === course.id && n.lessonId === lesson.id
  );

  const renderSyncedProse = (text: string) => {
    const parts = text.split(/(cosine similarity|angle|Query Vector|ERR_409|Recall@k|MRR|bucket=\[\])/gi);
    return parts.map((part, idx) => {
      const low = part.toLowerCase();
      if (low === 'cosine similarity' || low === 'angle') {
        return (
          <span
            key={idx}
            className="sn-sync-term is-primary"
            onMouseEnter={() => setHighlightedToken('angle')}
            onMouseLeave={() => setHighlightedToken(null)}
          >
            {part}
          </span>
        );
      }
      if (low === 'query vector' || low === 'err_409' || low === 'bucket=[]') {
        return (
          <span
            key={idx}
            className="sn-sync-term is-spark"
            onMouseEnter={() => setHighlightedToken('vectorA')}
            onMouseLeave={() => setHighlightedToken(null)}
          >
            {part}
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const evaluateTransfer = (requiredInvariants: string[]) => {
    const lower = transferText.toLowerCase();
    const matched: string[] = [];
    const missing: string[] = [];
    for (const inv of requiredInvariants) {
      const keywords = inv
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3);
      const hitCount = keywords.filter((kw) => lower.includes(kw)).length;
      if (hitCount >= Math.max(1, Math.ceil(keywords.length * 0.35))) {
        matched.push(inv);
      } else {
        missing.push(inv);
      }
    }
    setTransferResult({ matched, missing });
    recordAttempt(concept.id, missing.length === 0, missing.length === 0 ? 4 : 2);
  };

  return (
    <AppShell onOpenNandini={() => setNandiniOpen(true)}>
      <div className={`sn-canvas-shell ${bookMode ? 'is-book-mode' : ''}`}>
        {!bookMode && (
          <aside className="sn-glass-panel sn-outline-rail" aria-label="Module outline and study notes">
            <div>
              <div className="sn-outline-heading">Module Outline</div>
              <ol className="sn-outline-list">
                {course.lessons.map((l, idx) => {
                  const m = state.mastery[l.coreConceptId];
                  const mastered = (m?.pMastery ?? 0) >= 0.78;
                  const isCurrent = l.id === lesson.id;
                  return (
                    <li key={l.id}>
                      <Link
                        href={`/learn/${course.id}/${l.id}`}
                        className={`sn-outline-item ${isCurrent ? 'is-current' : ''}`}
                      >
                        <span
                          className={`sn-mastery-dot ${mastered ? 'is-mastered' : isCurrent ? 'is-active' : ''}`}
                        />
                        <span>
                          {idx + 1}. {l.title}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div style={{ borderTop: '1px solid var(--glass-hairline)', paddingTop: 14 }}>
              <div className="sn-outline-heading">Personal Study Notes ({lessonNotes.length})</div>
              {lessonNotes.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                  Click “Save note” below any passage to keep margin notes tied to this lesson.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {lessonNotes.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--glass-hairline)',
                        fontSize: 13,
                      }}
                    >
                      <div style={{ color: 'var(--ink-heading)', fontWeight: 500 }}>{n.note}</div>
                      <button
                        type="button"
                        className="sn-note-trigger"
                        onClick={() => deleteStudyNote(n.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}

        <article className="sn-lesson-main">
          <div style={{ marginBottom: 10 }}>
            <span className="sn-eyebrow">
              {course.title} · Lesson {lessonIndex + 1} of {course.lessons.length} · {lesson.estimatedMinutes} min
            </span>
            <h1>{lesson.title}</h1>
          </div>

          <div className="sn-glass-panel sn-lesson-toolbar">
            <div className="sn-depth-segmented" role="group" aria-label="Explanation depth">
              {(['foundational', 'applied', 'systems'] as DepthTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`sn-depth-btn ${depth === tier ? 'is-active' : ''}`}
                  onClick={() => setDepth(tier)}
                >
                  {tier === 'foundational' ? 'Foundational' : tier === 'applied' ? 'Applied' : 'Systems'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                id="quiz-me-blind-btn"
                className="sn-btn-secondary"
                onClick={() => openNandiniWith('Quiz me blind on this concept')}
              >
                Quiz me blind
              </button>
              <button
                type="button"
                className="sn-btn-ghost"
                onClick={() => setBookMode((v) => !v)}
              >
                {bookMode ? 'Show Outline' : 'Book View'}
              </button>
            </div>
          </div>

          {lesson.blocks.map((block) => {
            if (block.kind === 'prose') {
              return (
                <div key={block.id} className="sn-prose-block">
                  <p>{renderSyncedProse(block.text)}</p>
                  {!bookMode && (
                    <>
                      <button
                        type="button"
                        className="sn-note-trigger"
                        onClick={() => {
                          setActiveNoteBlock(activeNoteBlock === block.id ? null : block.id);
                          setNoteDraft('');
                        }}
                      >
                        + Save study note
                      </button>
                      {activeNoteBlock === block.id && (
                        <div className="sn-note-composer">
                          <textarea
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Write your own takeaway or exam reminder for this passage..."
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              className="sn-btn-primary"
                              onClick={() => {
                                if (noteDraft.trim()) {
                                  addStudyNote({
                                    courseId: course.id,
                                    lessonId: lesson.id,
                                    blockId: block.id,
                                    excerpt: block.text.slice(0, 72),
                                    note: noteDraft.trim(),
                                  });
                                  setActiveNoteBlock(null);
                                  setNoteDraft('');
                                }
                              }}
                            >
                              Save Note
                            </button>
                            <button
                              type="button"
                              className="sn-btn-ghost"
                              onClick={() => setActiveNoteBlock(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            }

            if (block.kind === 'prediction_checkpoint') {
              const chosenId = selectedPredictions[block.id];
              const chosen = block.options.find((o) => o.id === chosenId);
              return (
                <section key={block.id} className="sn-glass-panel sn-prediction-card" aria-label="Prediction checkpoint">
                  <span className="sn-prediction-kicker">Commit to a Prediction First</span>
                  <p className="sn-prediction-prompt">{block.prompt}</p>
                  <div className="sn-option-list">
                    {block.options.map((opt) => {
                      const isPicked = chosenId === opt.id;
                      const stateClass = isPicked ? (opt.isCorrect ? 'is-correct' : 'is-wrong') : '';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          id={`pred-${block.id}-${opt.id}`}
                          className={`sn-option-btn ${stateClass}`}
                          onClick={() => {
                            setSelectedPredictions((prev) => ({ ...prev, [block.id]: opt.id }));
                            setDetectedMisconception(opt.isCorrect ? undefined : opt.misconceptionId);
                            recordAttempt(concept.id, opt.isCorrect, opt.isCorrect ? 3 : 1, opt.misconceptionId);
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {chosen && (
                    <div className={`sn-feedback-box ${chosen.isCorrect ? 'is-correct' : 'is-wrong'}`}>
                      <strong>{chosen.isCorrect ? 'Verified intuition: ' : 'Model mismatch caught: '}</strong>
                      {chosen.diagnosticFeedback}
                    </div>
                  )}
                </section>
              );
            }

            if (block.kind === 'visual_scene') {
              return (
                <VisualSceneRenderer
                  key={block.id}
                  scene={block.scene}
                  highlightedToken={highlightedToken}
                  onStateChange={handleWidgetChange}
                />
              );
            }

            if (block.kind === 'depth_explanation') {
              return (
                <section key={block.id} className="sn-depth-block">
                  <div className="sn-depth-header">
                    <h2>{block.heading}</h2>
                    <span className="sn-metric-label" style={{ textTransform: 'capitalize' }}>
                      {depth} Layer
                    </span>
                  </div>
                  <div className="sn-depth-body">{renderSyncedProse(block.layers[depth])}</div>
                </section>
              );
            }

            if (block.kind === 'lab_exercise') {
              return (
                <LabWorkbench
                  key={block.id}
                  lab={block.lab}
                  onResultChange={handleLabResult}
                  onAskNandini={(failed) =>
                    openNandiniWith(`I'm seeing failing check ${failed[0]} in the lab—can you nudge me?`)
                  }
                />
              );
            }

            if (block.kind === 'transfer_check') {
              return (
                <section key={block.id} className="sn-glass-panel sn-transfer-card" aria-label="Transfer check">
                  <span className="sn-prediction-kicker">Explain It Back · Cold Transfer Check</span>
                  <h2 style={{ marginBottom: 8 }}>Prove the Model Transfers</h2>
                  <p style={{ margin: 0, color: 'var(--ink-primary)' }}>{block.prompt}</p>
                  <textarea
                    value={transferText}
                    onChange={(e) => setTransferText(e.target.value)}
                    placeholder="Write 2–3 crisp sentences naming the broken invariant and your fix..."
                    aria-label="Your transfer explanation"
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="sn-btn-primary"
                      disabled={transferText.trim().length < 12}
                      onClick={() => evaluateTransfer(block.requiredInvariants)}
                    >
                      Check Understanding
                    </button>
                    <button
                      type="button"
                      className="sn-btn-secondary"
                      onClick={() => openNandiniWith('Quiz me blind on a fresh scenario')}
                    >
                      Practice another scenario with Nandini
                    </button>
                  </div>
                  {transferResult && (
                    <div
                      className={`sn-feedback-box ${transferResult.missing.length === 0 ? 'is-correct' : 'is-wrong'}`}
                    >
                      {transferResult.missing.length === 0 ? (
                        <div>
                          <strong>Strong transfer verified.</strong> You captured every key invariant (
                          {transferResult.matched.join(' · ')}). Scheduled cleanly in your FSRS-6 memory cycle.
                        </div>
                      ) : (
                        <div>
                          <strong>Almost there.</strong> Revisit these core invariants in your own words:{' '}
                          {transferResult.missing.join(' · ')}.
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            }

            return null;
          })}

          <nav
            className="sn-lesson-nav"
            aria-label="Lesson sequence"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              marginTop: 48,
              paddingTop: 24,
              borderTop: '1px solid var(--glass-hairline)',
            }}
          >
            {prevLesson ? (
              <Link href={`/learn/${course.id}/${prevLesson.id}`} className="sn-btn-secondary">
                ← {prevLesson.title}
              </Link>
            ) : (
              <Link href="/" className="sn-btn-ghost">
                ← Back to Library
              </Link>
            )}
            {nextLesson ? (
              <Link href={`/learn/${course.id}/${nextLesson.id}`} className="sn-btn-primary">
                Next: {nextLesson.title} →
              </Link>
            ) : (
              <Link href="/map" className="sn-btn-primary">
                View Knowledge Constellation →
              </Link>
            )}
          </nav>
        </article>
      </div>

      <NandiniDrawer
        open={nandiniOpen}
        onClose={() => setNandiniOpen(false)}
        concept={concept}
        activeWidgetSummary={widgetSummary}
        failedTestNames={failedTests}
        detectedMisconceptionId={detectedMisconception}
        referenceSnippet={referenceSnippet}
        queuedPrompt={queuedPrompt}
        onConsumedPrompt={() => setQueuedPrompt(null)}
      />
    </AppShell>
  );
}
