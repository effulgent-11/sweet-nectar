'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  composeNandiniReply,
  TUTOR_IDENTITY,
  type ConceptNode,
  type DepthTier,
  type HintRung,
  type PendingQuizSeed,
} from '@nectar/ai-engine';
import { useLearner } from '@/lib/learner-store';

interface ChatTurn {
  id: string;
  sender: 'nandini' | 'learner';
  text: string;
  detourTitle?: string;
  detourReturned?: boolean;
  transferPrompt?: string;
  rung?: HintRung;
}

interface UndoSnapshot {
  turns: ChatTurn[];
  hintRung: HintRung;
  pendingQuizSeed: PendingQuizSeed | null;
}

const INLINE_CODE_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.88em',
  padding: '1px 5px',
  borderRadius: 5,
  background: 'var(--bg-subtle)',
  color: 'var(--ink-heading)',
  border: '1px solid var(--glass-hairline)',
};

const CODE_BLOCK_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '12.5px',
  lineHeight: 1.5,
  padding: '10px 12px',
  margin: '8px 0 4px',
  borderRadius: 8,
  background: 'var(--bg-subtle)',
  color: 'var(--ink-heading)',
  border: '1px solid var(--glass-hairline)',
  overflowX: 'auto',
  whiteSpace: 'pre',
};

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={`${keyPrefix}-${idx}`} className="sn-inline-code" style={INLINE_CODE_STYLE}>
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={`${keyPrefix}-${idx}`}
          style={{ color: 'var(--ink-heading)', fontWeight: 650 }}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
  });
}

function renderBubbleMarkdown(text: string): React.ReactNode {
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const segments: Array<{ type: 'text' | 'code'; content: string; lang?: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }
    segments.push({
      type: 'code',
      lang: match[1] || undefined,
      content: (match[2] ?? '').replace(/\n$/, ''),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return (
    <div style={{ whiteSpace: 'normal' }}>
      {segments.map((seg, segIdx) => {
        if (seg.type === 'code') {
          return (
            <pre key={`code-${segIdx}`} style={CODE_BLOCK_STYLE}>
              <code className={seg.lang ? `language-${seg.lang}` : undefined}>{seg.content}</code>
            </pre>
          );
        }

        const paragraphs = seg.content
          .split(/\n\n+/)
          .map((p) => p.trim())
          .filter(Boolean);

        return paragraphs.map((para, pIdx) => {
          const lines = para.split('\n');
          const isLastSegment = segIdx === segments.length - 1;
          const isLastParagraph = pIdx === paragraphs.length - 1;
          return (
            <p
              key={`p-${segIdx}-${pIdx}`}
              style={{
                margin: 0,
                marginBottom: isLastSegment && isLastParagraph ? 0 : 8,
              }}
            >
              {lines.map((line, lIdx) => (
                <React.Fragment key={`l-${segIdx}-${pIdx}-${lIdx}`}>
                  {lIdx > 0 && <br />}
                  {renderInlineMarkdown(line, `in-${segIdx}-${pIdx}-${lIdx}`)}
                </React.Fragment>
              ))}
            </p>
          );
        });
      })}
    </div>
  );
}

function getCuriosityPromptForConcept(concept: ConceptNode): { label: string; prompt: string } {
  switch (concept.id) {
    case 'five-layer-ai-system':
      return {
        label: 'Why can’t a model check my DB?',
        prompt: 'Why does a Large Language Model need separate document and database layers around it?',
      };
    case 'subword-tokenization-budget':
      return {
        label: 'Why miss “r” in strawberry?',
        prompt: 'Why do Large Language Models miscount the letter r in strawberry if they can write Python?',
      };
    case 'next-token-softmax-temperature':
      return {
        label: 'Why doesn’t T=0 stop hallucinations?',
        prompt: 'Why does setting temperature to 0 still let a model invent fake policies?',
      };
    case 'training-stages-and-chat-roles':
      return {
        label: 'Why do base models ignore questions?',
        prompt: 'Why does a pre-trained base model continue an FAQ list instead of answering my question?',
      };
    case 'stateless-context-and-attention':
      return {
        label: 'Why not dump 200k context?',
        prompt: 'Why not just paste every company document into a 200k-token context window?',
      };
    case 'cosine-boundary-integrity':
      return {
        label: 'Why does cosine ignore length?',
        prompt: 'Why does cosine similarity ignore vector magnitude?',
      };
    case 'hybrid-retrieval-rrf':
      return {
        label: 'Why fuse ranks, not raw scores?',
        prompt: 'Why does RRF combine ranks instead of adding BM25 and cosine scores directly?',
      };
    case 'python-mutable-defaults':
      return {
        label: 'Why does Python keep one list?',
        prompt: 'Why does Python evaluate default arguments once at def time instead of per call?',
      };
    default:
      return {
        label: 'Curiosity detour',
        prompt: `What real-world bug happens when engineers get ${concept.title} wrong?`,
      };
  }
}

export interface NandiniDrawerProps {
  open: boolean;
  onClose: () => void;
  concept: ConceptNode;
  activeWidgetSummary: string;
  failedTestNames: string[];
  detectedMisconceptionId?: string;
  referenceSnippet?: string;
  activeDepth?: DepthTier;
  queuedPrompt?: string | null;
  onConsumedPrompt?: () => void;
  variant?: 'rail' | 'drawer';
}

export function NandiniDrawer({
  open,
  onClose,
  concept,
  activeWidgetSummary,
  failedTestNames,
  detectedMisconceptionId,
  referenceSnippet,
  activeDepth,
  queuedPrompt,
  onConsumedPrompt,
  variant = 'drawer',
}: NandiniDrawerProps) {
  const { state, updateProfile } = useLearner();
  const [hintRung, setHintRung] = useState<HintRung>(0);
  const [pendingQuizSeed, setPendingQuizSeed] = useState<PendingQuizSeed | null>(null);
  const [input, setInput] = useState('');
  const [showPrefs, setShowPrefs] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const makeWelcome = (c: ConceptNode): ChatTurn[] => [
    {
      id: `welcome-${c.id}`,
      sender: 'nandini',
      text: `I’m following your work on ${c.title}. Ask a question, challenge an intuition, or test yourself blind.`,
    },
  ];

  const [turns, setTurns] = useState<ChatTurn[]>(() => makeWelcome(concept));

  // Reset welcome and quiz state cleanly when navigating between concepts
  useEffect(() => {
    setHintRung(0);
    setPendingQuizSeed(null);
    setUndoSnapshot(null);
    setTurns(makeWelcome(concept));
  }, [concept.id, concept.title]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const sendPrompt = (message: string, options?: { isExplicitDetour?: boolean }) => {
    const trimmed = message.trim();
    if (!trimmed) return;

    const reply = composeNandiniReply(
      {
        profile: state.profile,
        conceptId: concept.id,
        currentHintRung: hintRung,
        learnerMessage: trimmed,
        failedTestNames,
        activeWidgetSummary,
        detectedMisconceptionId,
        isExplicitDetour: options?.isExplicitDetour,
        activeDepth: activeDepth ?? state.profile.defaultDepth,
        pendingQuizSeed,
      },
      concept,
      referenceSnippet
    );

    if (reply.plan.mode === 'transfer_quiz') {
      setPendingQuizSeed(reply.quizSeed ?? concept.reviewSeeds[0] ?? null);
    } else if (reply.plan.mode === 'evaluate_blind_quiz' && reply.quizResolved) {
      setPendingQuizSeed(null);
    } else {
      setHintRung(reply.plan.nextHintRung);
    }

    setUndoSnapshot(null);
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'learner', text: trimmed },
      {
        id: `n-${Date.now() + 1}`,
        sender: 'nandini',
        text: reply.message,
        detourTitle: reply.detourTitle,
        transferPrompt: reply.transferPrompt,
        rung: reply.plan.nextHintRung,
      },
    ]);
    setInput('');
  };

  useEffect(() => {
    if (open && queuedPrompt) {
      const isDepthUnpack = /^Walk me through\b/i.test(queuedPrompt.trim());
      sendPrompt(queuedPrompt, isDepthUnpack ? { isExplicitDetour: true } : undefined);
      onConsumedPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, queuedPrompt]);

  if (!open) return null;

  const handleNewChat = () => {
    if (turns.length <= 1) return;
    setUndoSnapshot({ turns, hintRung, pendingQuizSeed });
    setHintRung(0);
    setPendingQuizSeed(null);
    setTurns(makeWelcome(concept));
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoSnapshot(null), 6000);
  };

  const handleUndoClear = () => {
    if (!undoSnapshot) return;
    setTurns(undoSnapshot.turns);
    setHintRung(undoSnapshot.hintRung);
    setPendingQuizSeed(undoSnapshot.pendingQuizSeed);
    setUndoSnapshot(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  const handleReturnToLesson = (turnId: string) => {
    setTurns((prev) =>
      prev.map((turn) => (turn.id === turnId ? { ...turn, detourReturned: true } : turn))
    );
    if (!isRail) {
      onClose();
    }
    if (typeof document !== 'undefined') {
      const stage = document.querySelector<HTMLElement>('.sn-center-stage');
      if (stage) {
        stage.setAttribute('tabindex', '-1');
        stage.focus({ preventScroll: true });
        stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  };

  const toggleBackground = (bg: string) => {
    const has = state.profile.domainBackgrounds.includes(bg);
    updateProfile({
      domainBackgrounds: has
        ? state.profile.domainBackgrounds.filter((x) => x !== bg)
        : [...state.profile.domainBackgrounds, bg],
    });
  };

  const curiosity = getCuriosityPromptForConcept(concept);
  const isRail = variant === 'rail';
  const contextText =
    failedTestNames.length > 0
      ? `Watching failing check: ${failedTestNames[0]}`
      : activeWidgetSummary;

  return (
    <>
      {!isRail && <div className="sn-drawer-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside
        className={isRail ? 'sn-nandini-rail' : 'sn-nandini-drawer'}
        aria-label={TUTOR_IDENTITY.name}
      >
        <div className="sn-drawer-head">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="sn-drawer-name">{TUTOR_IDENTITY.name}</div>
            <div
              className="sn-drawer-context"
              title={contextText}
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {contextText}
            </div>
          </div>
          <div className="sn-drawer-head-actions">
            {turns.length > 1 && (
              <button
                type="button"
                className="sn-btn-ghost sn-btn-xs"
                onClick={handleNewChat}
                title="Start a fresh thread"
              >
                New chat
              </button>
            )}
            <button
              type="button"
              className="sn-btn-ghost sn-btn-xs"
              onClick={() => setShowPrefs((v) => !v)}
              aria-expanded={showPrefs}
            >
              Pace
            </button>
            <button
              type="button"
              className="sn-btn-ghost sn-btn-xs"
              onClick={onClose}
              aria-label="Close Nandini"
              title="Close Nandini"
            >
              ×
            </button>
          </div>
        </div>

        {undoSnapshot && (
          <div className="sn-undo-bar" role="status">
            <span>Thread cleared.</span>
            <button type="button" className="sn-undo-btn" onClick={handleUndoClear}>
              Undo
            </button>
          </div>
        )}

        {showPrefs && (
          <div className="sn-nandini-prefs">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="sn-metric-label">Guidance Style</span>
              <div className="sn-depth-segmented">
                <button
                  type="button"
                  className={`sn-depth-btn ${state.profile.tutorCadence === 'socratic_guide' ? 'is-active' : ''}`}
                  onClick={() => updateProfile({ tutorCadence: 'socratic_guide' })}
                >
                  Guided
                </button>
                <button
                  type="button"
                  className={`sn-depth-btn ${state.profile.tutorCadence === 'direct_coach' ? 'is-active' : ''}`}
                  onClick={() => updateProfile({ tutorCadence: 'direct_coach' })}
                >
                  Direct
                </button>
              </div>
            </div>
            <div>
              <span className="sn-metric-label" style={{ marginBottom: 6 }}>
                Contrast With Languages You Know
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {['javascript', 'java', 'python', 'sql'].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className={`sn-chip-btn ${state.profile.domainBackgrounds.includes(lang) ? 'is-active' : ''}`}
                    onClick={() => toggleBackground(lang)}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="sn-drawer-body" ref={scrollRef}>
          {turns.map((t) => (
            <div
              key={t.id}
              className={`sn-chat-bubble ${t.sender === 'nandini' ? 'is-nandini' : 'is-learner'}`}
            >
              {t.detourTitle && (
                <div
                  className="sn-detour-banner"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <span>{t.detourTitle}</span>
                  {t.detourReturned ? (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'none',
                        letterSpacing: 0,
                        color: 'var(--semantic-success)',
                      }}
                    >
                      Returned to lesson
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReturnToLesson(t.id)}
                      style={{
                        border: '1px solid var(--glass-strong)',
                        background: 'var(--bg-subtle)',
                        color: 'var(--accent-primary)',
                        borderRadius: 6,
                        padding: '2px 8px',
                        fontSize: 11,
                        fontWeight: 650,
                        cursor: 'pointer',
                        textTransform: 'none',
                        letterSpacing: 0,
                      }}
                    >
                      1-Click Return ↩
                    </button>
                  )}
                </div>
              )}
              {t.sender === 'nandini' ? renderBubbleMarkdown(t.text) : <div>{t.text}</div>}
              {t.transferPrompt && (
                <div className="sn-transfer-followup">
                  <strong>Verify transfer:</strong>{' '}
                  {renderInlineMarkdown(t.transferPrompt, `tp-${t.id}`)}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="sn-drawer-chips">
          <button type="button" className="sn-chip-btn" onClick={() => sendPrompt('Give me a focused nudge')}>
            Nudge me
          </button>
          <button type="button" className="sn-chip-btn" onClick={() => sendPrompt('Quiz me blind on this concept')}>
            Quiz me blind
          </button>
          <button
            type="button"
            className="sn-chip-btn"
            onClick={() => sendPrompt(curiosity.prompt, { isExplicitDetour: true })}
          >
            {curiosity.label}
          </button>
        </div>

        <form
          className="sn-drawer-form"
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              pendingQuizSeed
                ? 'Type your blind recall diagnosis…'
                : `Ask ${TUTOR_IDENTITY.name}…`
            }
            aria-label={
              pendingQuizSeed ? 'Type your blind recall diagnosis' : `Ask ${TUTOR_IDENTITY.name}`
            }
          />
          <button type="submit" className="sn-btn-primary">
            Ask
          </button>
        </form>
      </aside>
    </>
  );
}
