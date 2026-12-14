'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Course, Lesson } from '@nectar/schema';
import type { ConceptNode } from '@nectar/ai-engine';
import { VisualSceneRenderer, type VectorHighlightToken } from '@nectar/visuals';
import type { SandboxRunResult } from '@nectar/sandbox';
import {
  AI_ENGINEERING_CURRICULUM_10,
  AI_ENGINEERING_MODULE_03,
  isAiEngineeringCourse,
} from '@/lib/courses';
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

const INLINE_CODE_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.88em',
  padding: '1px 5px',
  borderRadius: 5,
  background: 'var(--bg-subtle)',
  color: 'var(--ink-heading)',
  border: '1px solid var(--glass-hairline)',
};

const TRANSFER_STOP_WORDS = new Set([
  'the',
  'and',
  'with',
  'from',
  'that',
  'this',
  'into',
  'have',
  'will',
  'does',
  'your',
  'only',
  'each',
  'when',
  'layer',
  'data',
  'missing',
  'what',
  'they',
  'them',
  'than',
  'more',
  'less',
  'also',
  'very',
  'model',
  'models',
  'because',
  'about',
  'must',
  'rather',
  'against',
]);

const TRANSFER_DOMAIN_SHORT_TOKENS = new Set([
  'sft',
  'rl',
  'rrf',
  'bpe',
  'rag',
  'sql',
  'cli',
  'utf',
  'kv',
  'api',
  'llm',
]);

function normalizeTransferStem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function transferTokensMatch(a: string, b: string): boolean {
  if (a === b) return true;
  const sa = normalizeTransferStem(a);
  const sb = normalizeTransferStem(b);
  if (sa === sb) return true;
  if (sa.length >= 5 && sb.length >= 5 && sa.slice(0, 5) === sb.slice(0, 5)) return true;
  return false;
}

function ChevronRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M6 3.5L10.5 8L6 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M10 3.5L5.5 8L10 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDownIcon({ rotated = false }: { rotated?: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{
        transform: rotated ? 'rotate(180deg)' : 'rotate(0deg)',
        transition: 'transform 160ms ease',
      }}
    >
      <path
        d="M3.5 6L8 10.5L12.5 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LivingCanvasClient({
  course,
  lesson,
  concept,
  lessonIndex,
  prevLesson,
  nextLesson,
}: LivingCanvasClientProps) {
  const { state, updateProfile, recordAttempt, addStudyNote, deleteStudyNote, markVisited } =
    useLearner();

  const isAiTrack = isAiEngineeringCourse(course.id);
  const activeModNum = course.id === AI_ENGINEERING_MODULE_03.id ? '03' : '01';
  const lessonCodePrefix = isAiTrack ? `${Number(activeModNum)}.${lessonIndex + 1}` : `1.${lessonIndex + 1}`;
  const breadcrumbCourseName = isAiTrack ? 'AI Engineering' : 'Python First Principles';

  const [depth, setDepth] = useState<DepthTier>(state.profile.defaultDepth);
  const [expandedDepths, setExpandedDepths] = useState<Record<string, boolean>>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [nandiniOpen, setNandiniOpen] = useState(true);
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({ [activeModNum]: true });
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const [widgetSummary, setWidgetSummary] = useState(lesson.title);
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

  // Keep adaptive depth synchronized with persisted learner profile across hydration and lessons
  useEffect(() => {
    setDepth(state.profile.defaultDepth);
  }, [state.profile.defaultDepth]);

  // Keep Nandini visible beside the learner on desktop/medium panes; collapse sidebar first on tighter widths
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 1120) setSidebarOpen(false);
      if (window.innerWidth < 820) setNandiniOpen(false);
    }
  }, []);

  useEffect(() => {
    markVisited(course.id, lesson.id);
    setSelectedPredictions({});
    setExpandedDepths({});
    setTransferText('');
    setTransferResult(null);
    setFailedTests([]);
    setDetectedMisconception(undefined);
    setOpenModules({ [activeModNum]: true });
  }, [course.id, lesson.id, activeModNum, markVisited]);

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

  const toggleModule = (modNum: string) => {
    setOpenModules((prev) => ({ ...prev, [modNum]: !prev[modNum] }));
  };

  const lessonNotes = state.studyNotes.filter(
    (n) => n.courseId === course.id && n.lessonId === lesson.id
  );

  const renderSyncTerms = (text: string, keyPrefix: string) => {
    const parts = text.split(
      /(?<![\w])(cosine similarity|angle|Query Vector|ERR_409|Recall@k|MRR|bucket=\[\]|temperature|softmax|context window|subword|token)(?![\w])/gi
    );
    return parts.map((part, idx) => {
      const low = part.toLowerCase();
      if (
        low === 'cosine similarity' ||
        low === 'angle' ||
        low === 'softmax' ||
        low === 'context window' ||
        low === 'subword'
      ) {
        return (
          <span
            key={`${keyPrefix}-${idx}`}
            className="sn-sync-term is-primary"
            onMouseEnter={() => setHighlightedToken('angle')}
            onMouseLeave={() => setHighlightedToken(null)}
          >
            {part}
          </span>
        );
      }
      if (
        low === 'query vector' ||
        low === 'err_409' ||
        low === 'bucket=[]' ||
        low === 'temperature'
      ) {
        return (
          <span
            key={`${keyPrefix}-${idx}`}
            className="sn-sync-term is-spark"
            onMouseEnter={() => setHighlightedToken('vectorA')}
            onMouseLeave={() => setHighlightedToken(null)}
          >
            {part}
          </span>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
    });
  };

  const renderSyncedProse = (text: string) => {
    const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return tokens.map((token, idx) => {
      if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
        return (
          <code key={`code-${idx}`} className="sn-inline-code" style={INLINE_CODE_STYLE}>
            {token.slice(1, -1)}
          </code>
        );
      }
      if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
        return (
          <strong key={`bold-${idx}`} style={{ color: 'var(--ink-strong)', fontWeight: 650 }}>
            {renderSyncTerms(token.slice(2, -2), `b-${idx}`)}
          </strong>
        );
      }
      return (
        <React.Fragment key={`txt-${idx}`}>
          {renderSyncTerms(token, `t-${idx}`)}
        </React.Fragment>
      );
    });
  };

  const renderParagraphs = (text: string) => {
    const paragraphs = text
      .split(/\n\n+/)
      .map((para) => para.trim())
      .filter(Boolean);
    return paragraphs.map((para, idx) => (
      <p
        key={idx}
        style={{ margin: 0, marginBottom: idx < paragraphs.length - 1 ? 14 : 0 }}
      >
        {renderSyncedProse(para)}
      </p>
    ));
  };

  const evaluateTransfer = (requiredInvariants: string[]) => {
    const learnerTokens = transferText
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, ' ')
      .split(/\s+/)
      .filter(
        (w) =>
          (w.length > 2 || TRANSFER_DOMAIN_SHORT_TOKENS.has(w)) &&
          !TRANSFER_STOP_WORDS.has(w)
      );

    const matched: string[] = [];
    const missing: string[] = [];

    for (const inv of requiredInvariants) {
      const keywords = inv
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, ' ')
        .split(/\s+/)
        .filter(
          (w) =>
            (w.length > 3 || TRANSFER_DOMAIN_SHORT_TOKENS.has(w)) &&
            !TRANSFER_STOP_WORDS.has(w)
        );
      const hitCount = keywords.filter((kw) =>
        learnerTokens.some((lt) => transferTokensMatch(lt, kw))
      ).length;

      if (keywords.length > 0 && hitCount >= Math.max(1, Math.ceil(keywords.length * 0.35))) {
        matched.push(inv);
      } else {
        missing.push(inv);
      }
    }
    setTransferResult({ matched, missing });
    recordAttempt(concept.id, missing.length === 0, missing.length === 0 ? 4 : 2);
  };

  const workspaceClass = [
    'sn-workspace-grid',
    !sidebarOpen ? 'is-sidebar-closed' : '',
    !nandiniOpen ? 'is-nandini-closed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <AppShell
      workspaceMode
      breadcrumbCourse={breadcrumbCourseName}
      breadcrumbLesson={`${lessonCodePrefix} ${lesson.title}`}
      showSidebarToggle
      sidebarOpen={sidebarOpen}
      onToggleSidebar={() => setSidebarOpen((v) => !v)}
      nandiniOpen={nandiniOpen}
      onOpenNandini={() => setNandiniOpen((v) => !v)}
    >
      <div className={workspaceClass}>
        {sidebarOpen && (
          <aside
            id="sn-left-sidebar"
            className="sn-left-rail"
            aria-label="Course curriculum navigation"
          >
            <div className="sn-rail-header">
              <div>
                <div className="sn-rail-course">{breadcrumbCourseName}</div>
                <div className="sn-rail-sub">
                  {isAiTrack
                    ? `${AI_ENGINEERING_CURRICULUM_10.length} modules · ${AI_ENGINEERING_CURRICULUM_10.reduce((sum, m) => sum + m.lessons.length, 0)} lessons`
                    : 'Module 01 · Object Model'}
                </div>
              </div>
              <Link href="/curriculum" className="sn-rail-map-link">
                Overview
              </Link>
            </div>

            <div className="sn-rail-scroll">
              {isAiTrack ? (
                <div className="sn-accordion-list">
                  {AI_ENGINEERING_CURRICULUM_10.map((mod) => {
                    const expanded = !!openModules[mod.num];
                    const isCurrentMod = mod.num === activeModNum;
                    return (
                      <div key={mod.num} className={`sn-acc-group ${isCurrentMod ? 'is-current-mod' : ''}`}>
                        <button
                          type="button"
                          className="sn-acc-trigger"
                          aria-expanded={expanded}
                          onClick={() => toggleModule(mod.num)}
                        >
                          <span className="sn-acc-num sn-mono">{mod.num}</span>
                          <span className="sn-acc-title">{mod.title}</span>
                          <span className="sn-acc-caret" aria-hidden="true">
                            {expanded ? '▾' : '▸'}
                          </span>
                        </button>

                        {expanded && (
                          <ol className="sn-acc-lessons">
                            {mod.lessons.map((item) => {
                              const isCurrent =
                                item.courseId === course.id && item.lessonId === lesson.id;
                              const mastery = item.conceptId
                                ? state.mastery[item.conceptId]
                                : undefined;
                              const mastered = (mastery?.pMastery ?? 0) >= 0.78;

                              if (item.courseId && item.lessonId) {
                                return (
                                  <li key={item.code}>
                                    <Link
                                      href={`/learn/${item.courseId}/${item.lessonId}`}
                                      className={`sn-rail-lesson ${isCurrent ? 'is-current' : ''}`}
                                    >
                                      <span
                                        className={`sn-mastery-dot ${
                                          mastered ? 'is-mastered' : isCurrent ? 'is-active' : ''
                                        }`}
                                      />
                                      <span className="sn-rail-lesson-text">
                                        <span className="sn-mono sn-rail-code">{item.code}</span>{' '}
                                        {item.title}
                                      </span>
                                    </Link>
                                  </li>
                                );
                              }

                              return (
                                <li key={item.code}>
                                  <div className="sn-rail-lesson is-planned">
                                    <span className="sn-mastery-dot" />
                                    <span className="sn-rail-lesson-text">
                                      <span className="sn-mono sn-rail-code">{item.code}</span>{' '}
                                      {item.title}
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="sn-accordion-list">
                  <div className="sn-acc-group is-current-mod">
                    <div className="sn-acc-trigger" style={{ cursor: 'default' }}>
                      <span className="sn-acc-num sn-mono">01</span>
                      <span className="sn-acc-title">Object Model &amp; Mutability Traps</span>
                    </div>
                    <ol className="sn-acc-lessons">
                      {course.lessons.map((l, idx) => {
                        const m = state.mastery[l.coreConceptId];
                        const mastered = (m?.pMastery ?? 0) >= 0.78;
                        const isCurrent = l.id === lesson.id;
                        return (
                          <li key={l.id}>
                            <Link
                              href={`/learn/${course.id}/${l.id}`}
                              className={`sn-rail-lesson ${isCurrent ? 'is-current' : ''}`}
                            >
                              <span
                                className={`sn-mastery-dot ${
                                  mastered ? 'is-mastered' : isCurrent ? 'is-active' : ''
                                }`}
                              />
                              <span className="sn-rail-lesson-text">
                                <span className="sn-mono sn-rail-code">1.{idx + 1}</span> {l.title}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </div>
              )}

              <div className="sn-rail-notes">
                <div className="sn-outline-heading">Study Notes ({lessonNotes.length})</div>
                {lessonNotes.length === 0 ? (
                  <p className="sn-rail-notes-empty">
                    Use “+ Save study note” under any passage to keep margin takeaways tied to this lesson.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {lessonNotes.map((n) => (
                      <div key={n.id} className="sn-note-item">
                        <div className="sn-note-text">{n.note}</div>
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
            </div>
          </aside>
        )}

        <div className="sn-center-stage" id="sn-center-stage">
          <article className="sn-lesson-column" id="sn-lesson-column">
            <header className="sn-lesson-head">
              <h1 className="sn-lesson-title">{lesson.title}</h1>
              <div className="sn-lesson-meta-row">
                <span className="sn-lesson-readtime">
                  {lesson.estimatedMinutes} min read
                </span>
                <button
                  type="button"
                  id="quiz-me-blind-btn"
                  className="sn-btn-ghost sn-btn-xs"
                  onClick={() => openNandiniWith('Quiz me blind on this concept')}
                >
                  <span>Quiz me blind</span>
                  <ChevronRightIcon />
                </button>
              </div>
            </header>

            {lesson.blocks.map((block) => {
              if (block.kind === 'prose') {
                return (
                  <div key={block.id} className="sn-prose-block">
                    {renderParagraphs(block.text)}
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
                          placeholder="Write your own takeaway or reminder for this passage…"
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
                  </div>
                );
              }

              if (block.kind === 'prediction_checkpoint') {
                const chosenId = selectedPredictions[block.id];
                const chosen = block.options.find((o) => o.id === chosenId);
                return (
                  <section
                    key={block.id}
                    className="sn-prediction-card"
                    aria-label="Prediction checkpoint"
                  >
                    <span className="sn-prediction-kicker">Commit to a Prediction First</span>
                    <p className="sn-prediction-prompt">{renderSyncedProse(block.prompt)}</p>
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
                              recordAttempt(
                                concept.id,
                                opt.isCorrect,
                                opt.isCorrect ? 3 : 1,
                                opt.misconceptionId
                              );
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {chosen && (
                      <div className={`sn-feedback-box ${chosen.isCorrect ? 'is-correct' : 'is-wrong'}`}>
                        <strong>
                          {chosen.isCorrect ? 'Confirmed: ' : 'Model mismatch caught: '}
                        </strong>
                        {renderSyncedProse(chosen.diagnosticFeedback)}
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
                const isExpanded = !!expandedDepths[block.id];
                return (
                  <section
                    key={block.id}
                    className={`sn-depth-block ${isExpanded ? 'is-expanded' : ''}`}
                    aria-label={block.heading}
                  >
                    <button
                      type="button"
                      className="sn-depth-disclosure-btn"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedDepths((prev) => ({
                          ...prev,
                          [block.id]: !prev[block.id],
                        }))
                      }
                    >
                      <span className="sn-depth-disclosure-title">{block.heading}</span>
                      <span className="sn-depth-disclosure-action">
                        <span>{isExpanded ? 'Hide' : 'Read deeper'}</span>
                        <ChevronDownIcon rotated={isExpanded} />
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="sn-depth-body">
                        <div className="sn-depth-toolbar">
                          <div className="sn-depth-segmented" role="group" aria-label="Explanation depth">
                            {(['foundational', 'applied', 'systems'] as DepthTier[]).map((tier) => (
                              <button
                                key={tier}
                                type="button"
                                id={`depth-tab-${tier}`}
                                className={`sn-depth-btn ${depth === tier ? 'is-active' : ''}`}
                                aria-pressed={depth === tier}
                                onClick={() => {
                                  setDepth(tier);
                                  updateProfile({ defaultDepth: tier });
                                }}
                              >
                                {tier === 'foundational'
                                  ? 'Foundational'
                                  : tier === 'applied'
                                    ? 'Applied'
                                    : 'Systems'}
                              </button>
                            ))}
                          </div>
                        </div>
                        {renderParagraphs(block.layers[depth])}
                        <div className="sn-depth-foot">
                          <button
                            type="button"
                            className="sn-note-trigger sn-inline-action"
                            onClick={() =>
                              openNandiniWith(
                                `Walk me through "${block.heading}" at the ${depth} level with a fresh concrete example.`
                              )
                            }
                          >
                            <span>Ask Nandini to unpack this further</span>
                            <ChevronRightIcon />
                          </button>
                        </div>
                      </div>
                    )}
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
                      openNandiniWith(
                        `I'm seeing failing check "${failed[0]}" in the Python lab—can you nudge me without giving away the answer?`
                      )
                    }
                  />
                );
              }

              if (block.kind === 'transfer_check') {
                return (
                  <section key={block.id} className="sn-transfer-card" aria-label="Transfer check">
                    <span className="sn-prediction-kicker">Explain It Back · Cold Transfer Check</span>
                    <h2 style={{ marginBottom: 8 }}>Prove the Model Transfers</h2>
                    <p style={{ margin: 0, color: 'var(--ink-primary)' }}>
                      {renderSyncedProse(block.prompt)}
                    </p>
                    <textarea
                      value={transferText}
                      onChange={(e) => setTransferText(e.target.value)}
                      placeholder="Write 2–3 crisp sentences naming the underlying mechanism and concrete engineering fix…"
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
                        onClick={() => openNandiniWith('Quiz me blind on a fresh transfer scenario')}
                      >
                        Practice another scenario with Nandini
                      </button>
                    </div>
                    {transferResult && (
                      <div
                        className={`sn-feedback-box ${
                          transferResult.missing.length === 0 ? 'is-correct' : 'is-wrong'
                        }`}
                      >
                        {transferResult.missing.length === 0 ? (
                          <div>
                            <strong>Strong transfer verified.</strong> You captured every key invariant (
                            {transferResult.matched.join(' · ')}). Scheduled for future spaced recall.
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

            <nav className="sn-lesson-nav" aria-label="Lesson sequence">
              {prevLesson ? (
                <Link href={`/learn/${course.id}/${prevLesson.id}`} className="sn-btn-secondary">
                  <ChevronLeftIcon />
                  <span>{prevLesson.title}</span>
                </Link>
              ) : (
                <Link href="/curriculum" className="sn-btn-ghost">
                  <ChevronLeftIcon />
                  <span>Curriculum Overview</span>
                </Link>
              )}

              {nextLesson ? (
                <Link href={`/learn/${course.id}/${nextLesson.id}`} className="sn-btn-primary">
                  <span>Next: {nextLesson.title}</span>
                  <ChevronRightIcon />
                </Link>
              ) : course.id === 'ai-engineering-module-01' ? (
                <Link
                  href={`/learn/${AI_ENGINEERING_MODULE_03.id}/${AI_ENGINEERING_MODULE_03.lessons[0]!.id}`}
                  className="sn-btn-primary"
                >
                  <span>Next Module: Memory &amp; Retrieval (3.1)</span>
                  <ChevronRightIcon />
                </Link>
              ) : (
                <Link href="/curriculum" className="sn-btn-primary">
                  <span>View Curriculum</span>
                  <ChevronRightIcon />
                </Link>
              )}
            </nav>
          </article>
        </div>

        {nandiniOpen && (
          <NandiniDrawer
            variant="rail"
            open={nandiniOpen}
            onClose={() => setNandiniOpen(false)}
            concept={concept}
            activeWidgetSummary={widgetSummary}
            failedTestNames={failedTests}
            detectedMisconceptionId={detectedMisconception}
            referenceSnippet={referenceSnippet}
            activeDepth={depth}
            queuedPrompt={queuedPrompt}
            onConsumedPrompt={() => setQueuedPrompt(null)}
          />
        )}
      </div>
    </AppShell>
  );
}
