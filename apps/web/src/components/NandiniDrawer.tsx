'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  composeNandiniReply,
  TUTOR_IDENTITY,
  type ConceptNode,
  type HintRung,
} from '@nectar/ai-engine';
import { useLearner } from '@/lib/learner-store';

interface ChatTurn {
  id: string;
  sender: 'nandini' | 'learner';
  text: string;
  detourTitle?: string;
  transferPrompt?: string;
  rung?: HintRung;
}

function getCuriosityPromptForConcept(concept: ConceptNode): { label: string; prompt: string } {
  switch (concept.id) {
    case 'ai-system-next-token-prediction':
      return {
        label: 'Why doesn’t T=0 stop hallucinations?',
        prompt: 'Why does setting temperature to 0 still let a model invent fake policies?',
      };
    case 'subword-tokenization-budget':
      return {
        label: 'Why miss “r” in strawberry?',
        prompt: 'Why do LLMs miscount the letter r in strawberry if they can write Python?',
      };
    case 'model-training-and-attention-window':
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
  queuedPrompt,
  onConsumedPrompt,
  variant = 'drawer',
}: NandiniDrawerProps) {
  const { state, updateProfile } = useLearner();
  const [hintRung, setHintRung] = useState<HintRung>(0);
  const [input, setInput] = useState('');
  const [showPrefs, setShowPrefs] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<ChatTurn[] | null>(null);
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

  // Reset welcome cleanly when navigating between concepts
  useEffect(() => {
    setHintRung(0);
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

  const sendPrompt = (message: string) => {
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
      },
      concept,
      referenceSnippet
    );

    setHintRung(reply.plan.nextHintRung);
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
      sendPrompt(queuedPrompt);
      onConsumedPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, queuedPrompt]);

  if (!open) return null;

  const handleNewChat = () => {
    if (turns.length <= 1) return;
    setUndoSnapshot(turns);
    setHintRung(0);
    setTurns(makeWelcome(concept));
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoSnapshot(null), 6000);
  };

  const handleUndoClear = () => {
    if (!undoSnapshot) return;
    setTurns(undoSnapshot);
    setUndoSnapshot(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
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

  return (
    <>
      {!isRail && <div className="sn-drawer-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside
        className={isRail ? 'sn-nandini-rail' : 'sn-nandini-drawer'}
        aria-label={TUTOR_IDENTITY.name}
      >
        <div className="sn-drawer-head">
          <div style={{ minWidth: 0 }}>
            <div className="sn-drawer-name">{TUTOR_IDENTITY.name}</div>
            <div className="sn-drawer-context">
              {failedTestNames.length > 0
                ? `Watching failing check: ${failedTestNames[0]}`
                : activeWidgetSummary.slice(0, 74)}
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
              {t.detourTitle && <div className="sn-detour-banner">{t.detourTitle} · 1-Click Return</div>}
              <div>{t.text}</div>
              {t.transferPrompt && (
                <div className="sn-transfer-followup">
                  <strong>Verify transfer:</strong> {t.transferPrompt}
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
          <button type="button" className="sn-chip-btn" onClick={() => sendPrompt(curiosity.prompt)}>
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
            placeholder={`Ask ${TUTOR_IDENTITY.name}…`}
            aria-label={`Ask ${TUTOR_IDENTITY.name}`}
          />
          <button type="submit" className="sn-btn-primary">
            Ask
          </button>
        </form>
      </aside>
    </>
  );
}
