'use client';

import React, { useEffect, useState } from 'react';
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
}: NandiniDrawerProps) {
  const { state, updateProfile } = useLearner();
  const [hintRung, setHintRung] = useState<HintRung>(0);
  const [input, setInput] = useState('');
  const [showPrefs, setShowPrefs] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      sender: 'nandini',
      text: `I'm following your progress on ${concept.title}. Ask a question, test an intuition, or ask me to quiz you blind.`,
    },
  ]);

  // Reset welcome turn cleanly when navigating between concepts
  useEffect(() => {
    setHintRung(0);
    setTurns([
      {
        id: `welcome-${concept.id}`,
        sender: 'nandini',
        text: `I'm following your progress on ${concept.title}. Ask a question, test an intuition, or ask me to quiz you blind.`,
      },
    ]);
  }, [concept.id, concept.title]);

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

  const toggleBackground = (bg: string) => {
    const has = state.profile.domainBackgrounds.includes(bg);
    updateProfile({
      domainBackgrounds: has
        ? state.profile.domainBackgrounds.filter((x) => x !== bg)
        : [...state.profile.domainBackgrounds, bg],
    });
  };

  return (
    <>
      <div className="sn-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="sn-nandini-drawer" aria-label={TUTOR_IDENTITY.name}>
        <div className="sn-drawer-head">
          <div>
            <div className="sn-drawer-name">{TUTOR_IDENTITY.name}</div>
            <div className="sn-drawer-context">
              {failedTestNames.length > 0
                ? `Observing failing check: ${failedTestNames[0]}`
                : `Observing: ${activeWidgetSummary.slice(0, 78)}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="sn-btn-ghost"
              onClick={() => setShowPrefs((v) => !v)}
              aria-expanded={showPrefs}
            >
              Pace
            </button>
            <button type="button" className="sn-btn-ghost" onClick={onClose} aria-label="Close Nandini">
              Close
            </button>
          </div>
        </div>

        {showPrefs && (
          <div
            style={{
              padding: '12px 20px',
              borderBottom: '1px solid var(--glass-hairline)',
              background: 'var(--bg-subtle)',
              fontSize: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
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

        <div className="sn-drawer-body">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`sn-chat-bubble ${t.sender === 'nandini' ? 'is-nandini' : 'is-learner'}`}
            >
              {t.detourTitle && <div className="sn-detour-banner">{t.detourTitle} · 1-Click Return</div>}
              <div>{t.text}</div>
              {t.transferPrompt && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: '1px solid var(--glass-hairline)',
                    fontSize: 13.5,
                    color: 'var(--ink-heading)',
                  }}
                >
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
          <button
            type="button"
            className="sn-chip-btn"
            onClick={() => sendPrompt('Why does cosine ignore magnitude?')}
          >
            Curiosity detour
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
            placeholder={`Ask ${TUTOR_IDENTITY.name}...`}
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
