'use client';

import React, { useEffect, useMemo, useState } from 'react';

/* ============================================================================
 * 1. TraditionalVsAiRulesExplorer — Dual-Lane SVG Contrast (Lesson 1.1)
 * ============================================================================ */

export interface TraditionalVsAiRulesExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

interface WordChip {
  text: string;
  x: number;
  w: number;
  ruleMatch?: boolean;
  aiRole?: 'neutral' | 'negator' | 'negated' | 'action' | 'context' | 'fact';
}

interface SemanticArc {
  x1: number;
  x2: number;
  label: string;
  tone: 'primary' | 'spark' | 'warning';
}

interface CustomerCase {
  id: string;
  label: string;
  msg: string;
  chips: WordChip[];
  ruleHit: boolean;
  ruleNoMatchSpan?: { x: number; w: number };
  ruleBoxTitle: string;
  ruleBoxSub: string;
  ruleResult: string;
  aiTone: 'success' | 'warning';
  aiBoxTitle: string;
  aiBoxSub: string;
  aiArcs: SemanticArc[];
  aiResult: string;
  note: string;
}

const CUSTOMER_CASES: readonly CustomerCase[] = [
  {
    id: 'c1',
    label: 'Simple phrasing',
    msg: '“I want a refund please.”',
    chips: [
      { text: 'I', x: 18, w: 24, aiRole: 'neutral' },
      { text: 'want', x: 48, w: 48, aiRole: 'action' },
      { text: 'a', x: 102, w: 24, aiRole: 'neutral' },
      { text: 'refund', x: 132, w: 64, ruleMatch: true, aiRole: 'action' },
      { text: 'please.', x: 202, w: 66, aiRole: 'neutral' },
    ],
    ruleHit: true,
    ruleBoxTitle: 'Start Refund Flow',
    ruleBoxSub: 'Valid trigger',
    ruleResult: 'MATCH → literal substring "refund" found → Start Refund Flow (valid)',
    aiTone: 'success',
    aiBoxTitle: 'REFUND_REQUEST',
    aiBoxSub: '99% confidence',
    aiArcs: [{ x1: 72, x2: 164, label: 'direct request', tone: 'primary' }],
    aiResult: 'Intent: REFUND_REQUEST (99%) → Ready to check policy and order',
    note: 'Simple textbook wording makes exact keyword rules look reliable—until real customers phrase things differently.',
  },
  {
    id: 'c2',
    label: 'Natural phrasing',
    msg: '“Bought annual 10 days ago — reverse the charge?”',
    chips: [
      { text: 'Bought annual', x: 18, w: 106, aiRole: 'context' },
      { text: '10 days ago', x: 130, w: 94, aiRole: 'context' },
      { text: '—', x: 228, w: 18, aiRole: 'neutral' },
      { text: 'reverse the charge?', x: 250, w: 152, aiRole: 'action' },
    ],
    ruleHit: false,
    ruleNoMatchSpan: { x: 18, w: 384 },
    ruleBoxTitle: 'General Queue',
    ruleBoxSub: '0 keyword hits',
    ruleResult: 'MISS → word "refund" never appears → Dumped into General Queue',
    aiTone: 'success',
    aiBoxTitle: 'REFUND_REQUEST',
    aiBoxSub: '97% · Annual · 10d',
    aiArcs: [
      { x1: 71, x2: 177, label: 'plan + age', tone: 'primary' },
      { x1: 177, x2: 326, label: 'means refund', tone: 'primary' },
    ],
    aiResult: 'Intent: REFUND_REQUEST (97%) · Extracted plan: Annual, age: 10 days',
    note: 'Customers rarely type the exact word a programmer hardcoded. Exact rules silently drop real requests.',
  },
  {
    id: 'c3',
    label: 'Negation trap',
    msg: '“I do NOT want a refund, just switch my billing email.”',
    chips: [
      { text: 'I do', x: 18, w: 32, aiRole: 'neutral' },
      { text: 'NOT', x: 54, w: 38, aiRole: 'negator' },
      { text: 'want a', x: 96, w: 48, aiRole: 'neutral' },
      { text: 'refund,', x: 148, w: 56, ruleMatch: true, aiRole: 'negated' },
      { text: 'just', x: 208, w: 32, aiRole: 'neutral' },
      { text: 'switch', x: 244, w: 52, aiRole: 'action' },
      { text: 'my', x: 300, w: 26, aiRole: 'neutral' },
      { text: 'billing email.', x: 330, w: 108, aiRole: 'action' },
    ],
    ruleHit: false,
    ruleBoxTitle: 'Start Refund Flow',
    ruleBoxSub: 'Destructive trigger!',
    ruleResult: 'FAIL → ignores "NOT", grabs "refund" → Triggers Start Refund Flow anyway',
    aiTone: 'success',
    aiBoxTitle: 'UPDATE_BILLING_EMAIL',
    aiBoxSub: '98% · negation kept',
    aiArcs: [
      { x1: 73, x2: 176, label: 'negates', tone: 'spark' },
      { x1: 270, x2: 384, label: 'real action', tone: 'primary' },
    ],
    aiResult: 'Intent: UPDATE_BILLING_EMAIL (98%) · "NOT" cancels out "refund"',
    note: 'A literal keyword scanner misses "NOT" completely—turning a harmless email update into an accidental refund flow.',
  },
  {
    id: 'c4',
    label: 'Policy question',
    msg: '“What is our annual refund window in days?”',
    chips: [
      { text: 'What is', x: 18, w: 56, aiRole: 'neutral' },
      { text: 'our annual', x: 80, w: 80, aiRole: 'fact' },
      { text: 'refund', x: 166, w: 56, ruleMatch: true, aiRole: 'fact' },
      { text: 'window', x: 228, w: 58, aiRole: 'fact' },
      { text: 'in days?', x: 292, w: 68, aiRole: 'neutral' },
    ],
    ruleHit: false,
    ruleBoxTitle: 'Start Refund Flow',
    ruleBoxSub: 'Wrong trigger!',
    ruleResult: 'FAIL → matches "refund" blindly → Triggers Start Refund Flow on a question',
    aiTone: 'warning',
    aiBoxTitle: 'Outputs "90-day refund"',
    aiBoxSub: 'Handbook says 30 days',
    aiArcs: [{ x1: 120, x2: 257, label: 'policy question', tone: 'warning' }],
    aiResult: 'Parses the question fluently, yet outputs "90-day refund" while your handbook says 30 days.',
    note: 'The model parses the question fluently, yet outputs a 90-day policy that contradicts your 30-day handbook.',
  },
];

export function TraditionalVsAiRulesExplorer({
  title,
  onStateChange,
}: TraditionalVsAiRulesExplorerProps) {
  const [idx, setIdx] = useState<number>(2);
  const c = CUSTOMER_CASES[idx]!;

  useEffect(() => {
    onStateChange?.(
      `Case ${idx + 1}/4 (${c.label}): Rule=${c.ruleHit ? 'OK' : 'FAIL'}, AI=${c.aiTone === 'warning' ? '90d conflict' : 'OK'}`
    );
  }, [idx, c.label, c.ruleHit, c.aiTone, onStateChange]);

  const ruleOutcomeStroke = c.ruleHit ? 'var(--semantic-success)' : 'var(--semantic-error)';
  const ruleOutcomeFill = c.ruleHit ? 'var(--semantic-success-soft)' : 'var(--semantic-error-soft)';
  const aiOutcomeStroke =
    c.aiTone === 'warning' ? 'var(--semantic-warning)' : 'var(--semantic-success)';
  const aiOutcomeFill =
    c.aiTone === 'warning' ? 'var(--semantic-warning-soft)' : 'var(--semantic-success-soft)';

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">Interactive Contrast · Test 4 real customer messages</div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <span className="sn-pill-accent sn-mono">
          Case {idx + 1} of {CUSTOMER_CASES.length}
        </span>
      </div>

      <div className="sn-seg-row" style={{ marginBottom: 12 }} role="group" aria-label="Customer message cases">
        {CUSTOMER_CASES.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className={`sn-seg-btn ${i === idx ? 'is-active' : ''}`}
            aria-pressed={i === idx}
            onClick={() => setIdx(i)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="sn-svg-stage" style={{ marginBottom: 12, padding: 10 }}>
        <svg
          viewBox="0 0 680 202"
          role="img"
          aria-label={`Dual-lane comparison for ${c.label}: exact keyword rule versus language model intent`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <defs>
            <marker
              id="tvr-arrow-ok"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-success)" />
            </marker>
            <marker
              id="tvr-arrow-err"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-error)" />
            </marker>
            <marker
              id="tvr-arrow-warn"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-warning)" />
            </marker>
            <marker
              id="tvr-arc-spark"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-spark)" />
            </marker>
            <marker
              id="tvr-arc-primary"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
            </marker>
            <marker
              id="tvr-arc-warn"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-warning)" />
            </marker>
          </defs>

          {/* ================= TOP LANE: EXACT KEYWORD RULE ================= */}
          <rect
            x="4"
            y="4"
            width="672"
            height="82"
            rx="10"
            fill="var(--bg-surface)"
            stroke="var(--glass-hairline)"
          />
          <text
            x="18"
            y="22"
            fontSize="12"
            fontWeight="700"
            fill="var(--ink-secondary)"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            EXACT KEYWORD RULE · if &quot;refund&quot; in message
          </text>

          {/* Subtle message baseline strip */}
          <rect
            x="14"
            y="34"
            width="430"
            height="38"
            rx="7"
            fill="var(--bg-canvas)"
            stroke="var(--glass-hairline)"
          />

          {/* Case 2: No-match scanner bracket */}
          {c.ruleNoMatchSpan && (
            <g>
              <rect
                x={c.ruleNoMatchSpan.x - 2}
                y="37"
                width={c.ruleNoMatchSpan.w + 4}
                height="32"
                rx="6"
                fill="var(--semantic-error-soft)"
                stroke="var(--semantic-error)"
                strokeWidth="1.6"
                strokeDasharray="5 4"
              />
            </g>
          )}

          {/* Top-lane word tokens + literal substring scanner window */}
          {c.chips.map((chip) => {
            const isMatched = Boolean(chip.ruleMatch);
            const scanStroke = c.ruleHit ? 'var(--semantic-success)' : 'var(--semantic-error)';
            const scanFill = c.ruleHit ? 'var(--semantic-success-soft)' : 'var(--semantic-error-soft)';
            return (
              <g key={`top-${chip.text}-${chip.x}`}>
                {isMatched ? (
                  <>
                    <rect
                      x={chip.x - 1}
                      y="38"
                      width={chip.w + 2}
                      height="30"
                      rx="6"
                      fill={scanFill}
                      stroke={scanStroke}
                      strokeWidth="2.2"
                    />
                    {/* Crisp scanner corner brackets */}
                    <path
                      d={`M ${chip.x - 4} 44 L ${chip.x - 4} 36 L ${chip.x + 4} 36 M ${chip.x + chip.w - 4} 36 L ${chip.x + chip.w + 4} 36 L ${chip.x + chip.w + 4} 44`}
                      fill="none"
                      stroke={scanStroke}
                      strokeWidth="2"
                    />
                  </>
                ) : (
                  <rect
                    x={chip.x}
                    y="40"
                    width={chip.w}
                    height="26"
                    rx="5"
                    fill="var(--bg-surface)"
                    stroke="var(--glass-hairline)"
                  />
                )}
                <text
                  x={chip.x + chip.w / 2}
                  y="57"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={isMatched ? '700' : '500'}
                  fill={isMatched ? scanStroke : 'var(--ink-secondary)'}
                >
                  {chip.text}
                </text>
              </g>
            );
          })}

          {/* Top-lane solid routing arrow */}
          <line
            x1="446"
            y1="53"
            x2="482"
            y2="53"
            stroke={ruleOutcomeStroke}
            strokeWidth="2.4"
            markerEnd={c.ruleHit ? 'url(#tvr-arrow-ok)' : 'url(#tvr-arrow-err)'}
          />

          {/* Top-lane outcome box */}
          <rect
            x="488"
            y="28"
            width="178"
            height="48"
            rx="8"
            fill={ruleOutcomeFill}
            stroke={ruleOutcomeStroke}
            strokeWidth="1.8"
          />
          <text
            x="577"
            y="49"
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="700"
            fill={ruleOutcomeStroke}
          >
            {c.ruleBoxTitle}
          </text>
          <text
            x="577"
            y="66"
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            fill="var(--ink-primary)"
          >
            {c.ruleBoxSub}
          </text>

          {/* ================= BOTTOM LANE: LANGUAGE MODEL INTENT ================= */}
          <rect
            x="4"
            y="94"
            width="672"
            height="104"
            rx="10"
            fill="var(--bg-surface)"
            stroke="var(--glass-hairline)"
          />
          <text
            x="18"
            y="112"
            fontSize="12"
            fontWeight="700"
            fill="var(--accent-primary)"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            LANGUAGE MODEL INTENT · connects meaning across words
          </text>

          {/* Solid curved semantic relationship arcs */}
          {c.aiArcs.map((arc) => {
            const midX = (arc.x1 + arc.x2) / 2;
            const pillW = Math.max(84, Math.ceil(arc.label.length * 7.2 + 22));
            const strokeColor =
              arc.tone === 'spark'
                ? 'var(--accent-spark)'
                : arc.tone === 'warning'
                  ? 'var(--semantic-warning)'
                  : 'var(--accent-primary)';
            const markerId =
              arc.tone === 'spark'
                ? 'url(#tvr-arc-spark)'
                : arc.tone === 'warning'
                  ? 'url(#tvr-arc-warn)'
                  : 'url(#tvr-arc-primary)';
            return (
              <g key={`arc-${arc.x1}-${arc.x2}`}>
                <path
                  d={`M ${arc.x1} 156 Q ${midX} 114 ${arc.x2} 155`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.2"
                  markerEnd={markerId}
                />
                <rect
                  x={midX - pillW / 2}
                  y="124"
                  width={pillW}
                  height="18"
                  rx="9"
                  fill="var(--bg-surface)"
                  stroke={strokeColor}
                  strokeWidth="1.2"
                />
                <text
                  x={midX}
                  y="137"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={strokeColor}
                >
                  {arc.label}
                </text>
              </g>
            );
          })}

          {/* Bottom-lane word chips (vertically registered with Top Lane!) */}
          {c.chips.map((chip) => {
            let fill = 'var(--bg-canvas)';
            let stroke = 'var(--glass-hairline)';
            let textFill = 'var(--ink-secondary)';
            let weight: '500' | '700' = '500';
            if (chip.aiRole === 'negator') {
              fill = 'var(--spark-soft)';
              stroke = 'var(--accent-spark)';
              textFill = 'var(--accent-spark)';
              weight = '700';
            } else if (chip.aiRole === 'negated') {
              fill = 'var(--bg-subtle)';
              stroke = 'var(--accent-spark)';
              textFill = 'var(--ink-secondary)';
              weight = '500';
            } else if (chip.aiRole === 'action') {
              fill = 'var(--accent-soft)';
              stroke = 'var(--accent-primary)';
              textFill = 'var(--ink-heading)';
              weight = '700';
            } else if (chip.aiRole === 'context') {
              fill = 'var(--cobalt-soft)';
              stroke = 'var(--accent-cobalt)';
              textFill = 'var(--ink-heading)';
              weight = '700';
            } else if (chip.aiRole === 'fact') {
              fill = 'var(--semantic-warning-soft)';
              stroke = 'var(--semantic-warning)';
              textFill = 'var(--semantic-warning)';
              weight = '700';
            }

            return (
              <g key={`bot-${chip.text}-${chip.x}`}>
                <rect
                  x={chip.x}
                  y="158"
                  width={chip.w}
                  height="27"
                  rx="6"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={chip.aiRole && chip.aiRole !== 'neutral' ? '1.6' : '1'}
                />
                <text
                  x={chip.x + chip.w / 2}
                  y="176"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={weight}
                  fill={textFill}
                >
                  {chip.text}
                </text>
                {chip.aiRole === 'negated' && (
                  <line
                    x1={chip.x + 6}
                    y1="172"
                    x2={chip.x + chip.w - 6}
                    y2="172"
                    stroke="var(--accent-spark)"
                    strokeWidth="2.2"
                  />
                )}
              </g>
            );
          })}

          {/* Bottom-lane solid routing arrow (dead-on aligned at y=157 with outcome box center & socket) */}
          <line
            x1="446"
            y1="157"
            x2={c.aiTone === 'warning' ? 478 : 482}
            y2="157"
            stroke={aiOutcomeStroke}
            strokeWidth="2.4"
            markerEnd={c.aiTone === 'warning' ? 'url(#tvr-arrow-warn)' : 'url(#tvr-arrow-ok)'}
          />

          {/* Bottom-lane outcome box (center y=157, hollow socket cy=157 on Case 4) */}
          <g>
            <rect
              x="488"
              y="133"
              width="178"
              height="48"
              rx="8"
              fill={aiOutcomeFill}
              stroke={aiOutcomeStroke}
              strokeWidth={c.aiTone === 'warning' ? '2.2' : '1.8'}
              strokeDasharray={c.aiTone === 'warning' ? '6 4' : undefined}
            />
            {c.aiTone === 'warning' && (
              <circle
                cx="488"
                cy="157"
                r="6"
                fill="var(--bg-surface)"
                stroke="var(--semantic-warning)"
                strokeWidth="2.2"
              />
            )}
            <text
              x="577"
              y="154"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={aiOutcomeStroke}
            >
              {c.aiBoxTitle}
            </text>
            <text
              x="577"
              y="171"
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="var(--ink-primary)"
            >
              {c.aiBoxSub}
            </text>
          </g>
        </svg>
      </div>

      <div className="sn-io-grid">
        <div className="sn-io-box">
          <span
            className="sn-io-label"
            style={{ color: c.ruleHit ? 'var(--semantic-success)' : 'var(--semantic-error)' }}
          >
            Exact Keyword Rule · if &quot;refund&quot; in message
          </span>
          <span className="sn-io-val">{c.ruleResult}</span>
        </div>
        <div className="sn-io-box">
          <span
            className="sn-io-label"
            style={{
              color: c.aiTone === 'warning' ? 'var(--semantic-warning)' : 'var(--semantic-success)',
            }}
          >
            {c.aiTone === 'warning' ? 'Language Model · Contradicts Handbook' : 'Language Model Intent'}
          </span>
          <span className="sn-io-val">{c.aiResult}</span>
        </div>
      </div>

      <p className="sn-visual-takeaway">{c.note}</p>
    </figure>
  );
}

/* ============================================================================
 * 2. AiSystemMapExplorer — Decoupled 5-Layer Architecture SVG Schematic (1.1)
 * ============================================================================ */

export interface AiSystemMapExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

type LayerId = 'l1' | 'l2' | 'l3' | 'l4' | 'l5';

interface LayerSpec {
  id: LayerId;
  num: string;
  short: string;
  sub: string;
  moduleRef: string;
  why: string;
  getIO: (
    layer2On: boolean,
    layer4On: boolean,
    layer5On: boolean
  ) => { enters: string; leaves: string };
}

const ARCHITECTURE_LAYERS: readonly LayerSpec[] = [
  {
    id: 'l1',
    num: '01',
    short: 'Input',
    sub: 'Human request',
    moduleRef: 'Request entry',
    why: 'Captures unpredictable human phrasing and attaches the signed-in account ID before passing the request forward.',
    getIO: () => ({
      enters: '“Bought annual 10 days ago—can I get a refund?”',
      leaves: 'Cleaned question + signed-in account id="u_42"',
    }),
  },
  {
    id: 'l2',
    num: '02',
    short: 'Documents',
    sub: 'Company handbook',
    moduleRef: 'Policy grounding',
    why: 'A standalone language model has never read your internal handbook. This layer searches company documents and attaches the exact refund clause to the prompt.',
    getIO: (layer2On) =>
      layer2On
        ? {
            enters: 'Customer question + Private Company Handbook',
            leaves: 'Attached clause: [Policy §4.2: Annual plans qualify for a full refund within 30 days]',
          }
        : {
            enters: 'BYPASSED — Circuit open; request detours directly into Layer 03',
            leaves: 'Nothing attached (0 policy passages added to the prompt)',
          },
  },
  {
    id: 'l3',
    num: '03',
    short: 'Language Model',
    sub: 'Reads & drafts',
    moduleRef: 'Core reasoning step',
    why: 'Reads everything placed inside the prompt envelope, requests live account data when allowed, and writes the reply based on what it was given.',
    getIO: (layer2On, layer4On) => {
      if (layer2On && layer4On) {
        return {
          enters: 'User question + [Policy §4.2: 30 days] + [Order ORD-402: 10 days ago]',
          leaves: 'Grounded draft citing Policy §4.2 and verified Order ORD-402 (10 days ago)',
        };
      }
      if (!layer2On && layer4On) {
        return {
          enters: 'User question + [Order ORD-402: 10 days ago] — NO company policy attached',
          leaves: 'Ungrounded draft inventing a “90-day” refund rule from public averages',
        };
      }
      if (layer2On && !layer4On) {
        return {
          enters: 'User question + [Policy §4.2: 30 days] — NO live order record available',
          leaves: 'Incomplete draft quoting the 30-day rule, unable to confirm when the user paid',
        };
      }
      return {
        enters: 'Only the raw user question — NO policy and NO live order record',
        leaves: 'Ungrounded guess inventing a “90-day” rule with zero verified account data',
      };
    },
  },
  {
    id: 'l4',
    num: '04',
    short: 'Live Order Tool',
    sub: 'Account database',
    moduleRef: 'Live business state',
    why: 'Policy documents explain the general rule, not when this specific customer paid. A read-only tool looks up raw account records and returns exact facts to the model.',
    getIO: (_layer2On, layer4On) =>
      layer4On
        ? {
            enters: 'Tool call from Layer 03: check_order(user_id="u_42")',
            leaves: '{ order_id: "ORD-402", plan: "Annual", days_ago: 10 }',
          }
        : {
            enters: 'BYPASSED — Circuit open; Layer 03 cannot query the order database',
            leaves: 'No live order record returned',
          },
  },
  {
    id: 'l5',
    num: '05',
    short: 'Verification',
    sub: 'Final checks',
    moduleRef: 'Reliability gate',
    why: 'Checks that the draft reply is backed by both an attached policy passage and a verified live order record before anything reaches the customer.',
    getIO: (layer2On, layer4On, layer5On) => {
      if (!layer5On) {
        if (layer2On && layer4On) {
          return {
            enters: 'BYPASSED — Grounded draft skips verification gate',
            leaves: 'Delivered unchecked (accurate only because Layers 02 and 04 stayed active)',
          };
        }
        if (!layer2On && !layer4On) {
          return {
            enters: 'BYPASSED — Ungrounded draft missing both policy and order timestamp skips gate',
            leaves: 'LEAKED TO CUSTOMER: invented “90-day” rule sent with zero verified order data',
          };
        }
        if (!layer2On) {
          return {
            enters: 'BYPASSED — Draft claiming “90-day refund” with zero policy citation skips gate',
            leaves: 'LEAKED TO CUSTOMER: fabricated “90-day” refund rule delivered directly to user',
          };
        }
        return {
          enters: 'BYPASSED — Draft missing live order timestamp skips verification gate',
          leaves: 'LEAKED TO CUSTOMER: incomplete reply delivered without verifying purchase date',
        };
      }
      if (layer2On && layer4On) {
        return {
          enters: 'Draft reply + Policy §4.2 citation + verified Order ORD-402 (10 days)',
          leaves: 'Verified reply approved and delivered to customer',
        };
      }
      if (!layer2On && !layer4On) {
        return {
          enters: 'Ungrounded draft missing both company policy citation and live order timestamp',
          leaves: 'Blocked by Layer 5 (Ungrounded): missing policy and live order record',
        };
      }
      if (!layer2On) {
        return {
          enters: 'Draft reply claiming “90-day refund” with zero matching policy citation',
          leaves: 'Blocked by Layer 5 (Ungrounded): invented policy stopped before reaching customer',
        };
      }
      return {
        enters: 'Draft reply citing Policy §4.2 without a verified live order timestamp',
        leaves: 'Blocked by Layer 5 (Ungrounded): missing live order record for account u_42',
      };
    },
  },
];

export function AiSystemMapExplorer({ title, onStateChange }: AiSystemMapExplorerProps) {
  const [activeLayerId, setActiveLayerId] = useState<LayerId>('l3');
  const [layer2On, setLayer2On] = useState<boolean>(true);
  const [layer4On, setLayer4On] = useState<boolean>(true);
  const [layer5On, setLayer5On] = useState<boolean>(true);

  const activeLayer =
    ARCHITECTURE_LAYERS.find((l) => l.id === activeLayerId) ?? ARCHITECTURE_LAYERS[2]!;
  const activeIO = activeLayer.getIO(layer2On, layer4On, layer5On);
  const activeBypassed =
    (activeLayer.id === 'l2' && !layer2On) ||
    (activeLayer.id === 'l4' && !layer4On) ||
    (activeLayer.id === 'l5' && !layer5On);

  const systemOutcome: {
    ok: boolean;
    tone: 'ok' | 'blocked' | 'leaked' | 'warning';
    badge: string;
    reply: string;
    replyChip: string;
  } =
    layer2On && layer4On && layer5On
      ? {
          ok: true,
          tone: 'ok',
          badge: 'VERIFIED END-TO-END · All 5 Layers Active',
          reply:
            '“Your Annual plan (Order ORD-402) was purchased 10 days ago, which qualifies under our 30-day refund policy (§4.2). Ready to process?”',
          replyChip: 'Verified',
        }
      : layer2On && layer4On && !layer5On
        ? {
            ok: false,
            tone: 'warning',
            badge: 'UNCHECKED DELIVERY · Layer 05 Verification Bypassed',
            reply:
              '“Your Annual plan (Order ORD-402) was purchased 10 days ago, which qualifies under our 30-day refund policy (§4.2).” (Accurate today, but with Layer 05 bypassed there is no safety gate if retrieval fails.)',
            replyChip: 'Unchecked',
          }
        : !layer2On && layer4On && layer5On
          ? {
              ok: false,
              tone: 'blocked',
              badge: 'BLOCKED BY LAYER 5 (UNGROUNDED) · Policy Missing',
              reply:
                'Blocked by Layer 5 (Ungrounded): Layer 03 invented a “90-day refund” claim with no policy citation. Layer 05 caught and stopped it—bypass Layer 05 to see it leak.',
              replyChip: 'Blocked',
            }
          : !layer2On && layer4On && !layer5On
            ? {
                ok: false,
                tone: 'leaked',
                badge: 'HALLUCINATION LEAKED · Layers 02 & 05 Bypassed',
                reply:
                  '“Your Annual plan (Order ORD-402) was purchased 10 days ago, which qualifies under our 90-day refund policy.” (Fabricated rule leaked directly to the customer!)',
                replyChip: 'Leaked!',
              }
            : layer2On && !layer4On && layer5On
              ? {
                  ok: false,
                  tone: 'blocked',
                  badge: 'BLOCKED BY LAYER 5 (UNGROUNDED) · Live Order Missing',
                  reply:
                    'Blocked by Layer 5 (Ungrounded): Policy §4.2 (30 days) was attached, but Layer 04 was bypassed so Layer 05 stopped the reply rather than guessing when the customer paid.',
                  replyChip: 'Blocked',
                }
              : layer2On && !layer4On && !layer5On
                ? {
                    ok: false,
                    tone: 'leaked',
                    badge: 'INCOMPLETE REPLY LEAKED · Layers 04 & 05 Bypassed',
                    reply:
                      '“Our policy allows a full refund within 30 days (§4.2), but I cannot check when you bought your plan.” (Sent unchecked without Layer 05 verification.)',
                    replyChip: 'Partial',
                  }
                : !layer2On && !layer4On && layer5On
                  ? {
                      ok: false,
                      tone: 'blocked',
                      badge: 'BLOCKED BY LAYER 5 (UNGROUNDED) · Policy & Order Missing',
                      reply:
                        'Blocked by Layer 5 (Ungrounded): Both company policy and live order timestamp were missing; Layer 05 stopped the invented “90-day” draft before delivery.',
                      replyChip: 'Blocked',
                    }
                  : {
                      ok: false,
                      tone: 'leaked',
                      badge: 'UNGROUNDED LEAK · Layers 02, 04 & 05 Bypassed',
                      reply:
                        '“Annual plans usually allow a 90-day refund—please check your receipt to see if you qualify.” (Fabricated policy and blind to account state—leaked unchecked!)',
                      replyChip: 'Leaked!',
                    };

  useEffect(() => {
    onStateChange?.(
      `L${activeLayer.num} ${activeLayer.short} · L2=${layer2On ? 'ON' : 'OFF'} L4=${layer4On ? 'ON' : 'OFF'} L5=${layer5On ? 'ON' : 'OFF'} (${systemOutcome.replyChip})`
    );
  }, [activeLayer.num, activeLayer.short, layer2On, layer4On, layer5On, systemOutcome.replyChip, onStateChange]);

  const handleNodeKeyDown = (e: React.KeyboardEvent, id: LayerId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveLayerId(id);
    }
  };

  const nodeStyle = (id: LayerId, bypassed = false) => {
    const selected = activeLayerId === id;
    if (bypassed) {
      return {
        fill: 'var(--semantic-warning-soft)',
        stroke: selected ? 'var(--ink-heading)' : 'var(--semantic-warning)',
        strokeWidth: selected ? 2.6 : 2,
        dash: '5 3',
      };
    }
    return {
      fill: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
      stroke: selected ? 'var(--accent-primary)' : 'var(--glass-strong)',
      strokeWidth: selected ? 2.6 : 1.5,
      dash: undefined,
    };
  };

  const l1s = nodeStyle('l1');
  const l2s = nodeStyle('l2', !layer2On);
  const l3s = nodeStyle('l3');
  const l4s = nodeStyle('l4', !layer4On);
  const l5s = nodeStyle('l5', !layer5On);

  const isBlocking = systemOutcome.tone === 'blocked';
  const isLeaked = systemOutcome.tone === 'leaked';
  const replyStroke = systemOutcome.ok
    ? 'var(--semantic-success)'
    : isLeaked
      ? 'var(--semantic-error)'
      : 'var(--semantic-warning)';
  const replyFill = systemOutcome.ok
    ? 'var(--semantic-success-soft)'
    : isLeaked
      ? 'var(--semantic-error-soft)'
      : 'var(--semantic-warning-soft)';

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Interactive Schematic · Click any layer or trip circuit breakers
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-seg-row" role="group" aria-label="Architecture circuit breakers">
          <button
            type="button"
            className="sn-seg-btn"
            aria-pressed={layer2On}
            onClick={() => setLayer2On((v) => !v)}
            style={{
              background: layer2On ? 'var(--semantic-success-soft)' : 'var(--semantic-warning-soft)',
              borderColor: layer2On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              color: layer2On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              fontWeight: 700,
            }}
          >
            02 Documents: {layer2On ? 'ACTIVE' : 'BYPASSED'}
          </button>
          <button
            type="button"
            className="sn-seg-btn"
            aria-pressed={layer4On}
            onClick={() => setLayer4On((v) => !v)}
            style={{
              background: layer4On ? 'var(--semantic-success-soft)' : 'var(--semantic-warning-soft)',
              borderColor: layer4On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              color: layer4On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              fontWeight: 700,
            }}
          >
            04 Live Order Tool: {layer4On ? 'ACTIVE' : 'BYPASSED'}
          </button>
          <button
            type="button"
            className="sn-seg-btn"
            aria-pressed={layer5On}
            onClick={() => setLayer5On((v) => !v)}
            style={{
              background: layer5On ? 'var(--semantic-success-soft)' : 'var(--semantic-warning-soft)',
              borderColor: layer5On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              color: layer5On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              fontWeight: 700,
            }}
          >
            05 Verification: {layer5On ? 'ACTIVE' : 'BYPASSED'}
          </button>
        </div>
      </div>

      {/* Authentic 5-Layer Signal-Flow SVG Schematic */}
      <div className="sn-svg-stage" style={{ marginBottom: 12, padding: 10 }}>
        <svg
          viewBox="0 0 680 215"
          role="img"
          aria-label="Five-layer AI architecture schematic showing horizontal flow from Input through Documents, Language Model, and Verification to Reply, with a vertical bidirectional loop between Language Model and Live Order Tool"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <defs>
            <marker
              id="asm-arrow-main"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
            </marker>
            <marker
              id="asm-arrow-cobalt"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-cobalt)" />
            </marker>
            <marker
              id="asm-arrow-warn"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-warning)" />
            </marker>
            <marker
              id="asm-arrow-err"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-error)" />
            </marker>
            <marker
              id="asm-arrow-ok"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--semantic-success)" />
            </marker>
          </defs>

          {/* Physical Bypass Bus when Layer 02 is BYPASSED */}
          {!layer2On && (
            <g>
              <path
                d="M 62 48 L 62 20 L 334 20 L 334 44"
                fill="none"
                stroke="var(--semantic-warning)"
                strokeWidth="2.4"
                markerEnd="url(#asm-arrow-warn)"
              />
              <rect
                x="126"
                y="9"
                width="146"
                height="22"
                rx="11"
                fill="var(--bg-surface)"
                stroke="var(--semantic-warning)"
                strokeWidth="1.6"
              />
              <text
                x="199"
                y="24"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="var(--semantic-warning)"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                BYPASS · NO POLICY
              </text>
            </g>
          )}

          {/* Physical Bypass Bus when Layer 05 is BYPASSED */}
          {!layer5On && (
            <g>
              <path
                d="M 366 48 L 366 20 L 631 20 L 631 50"
                fill="none"
                stroke={isLeaked ? 'var(--semantic-error)' : 'var(--semantic-warning)'}
                strokeWidth="2.4"
                markerEnd={isLeaked ? 'url(#asm-arrow-err)' : 'url(#asm-arrow-warn)'}
              />
              <rect
                x="430"
                y="9"
                width="146"
                height="22"
                rx="11"
                fill="var(--bg-surface)"
                stroke={isLeaked ? 'var(--semantic-error)' : 'var(--semantic-warning)'}
                strokeWidth="1.6"
              />
              <text
                x="503"
                y="24"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={isLeaked ? 'var(--semantic-error)' : 'var(--semantic-warning)'}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                BYPASS · NO CHECK
              </text>
            </g>
          )}

          {/* Horizontal Arrows between Layers 01 -> 02 -> 03 */}
          {layer2On ? (
            <>
              <line
                x1="114"
                y1="81"
                x2="135"
                y2="81"
                stroke="var(--accent-primary)"
                strokeWidth="2.2"
                markerEnd="url(#asm-arrow-main)"
              />
              <line
                x1="256"
                y1="81"
                x2="277"
                y2="81"
                stroke="var(--accent-primary)"
                strokeWidth="2.2"
                markerEnd="url(#asm-arrow-main)"
              />
            </>
          ) : (
            <>
              <line
                x1="114"
                y1="81"
                x2="128"
                y2="81"
                stroke="var(--glass-strong)"
                strokeWidth="1.8"
              />
              <line
                x1="264"
                y1="81"
                x2="279"
                y2="81"
                stroke="var(--glass-strong)"
                strokeWidth="1.8"
              />
            </>
          )}

          {/* Horizontal Arrows between Layers 03 -> 05 -> Reply */}
          {layer5On ? (
            <>
              <line
                x1="416"
                y1="81"
                x2="437"
                y2="81"
                stroke={layer2On && layer4On ? 'var(--accent-primary)' : 'var(--semantic-warning)'}
                strokeWidth="2.2"
                markerEnd={layer2On && layer4On ? 'url(#asm-arrow-main)' : 'url(#asm-arrow-warn)'}
              />
              {isBlocking ? (
                <g>
                  <line
                    x1="564"
                    y1="81"
                    x2="576"
                    y2="81"
                    stroke="var(--semantic-warning)"
                    strokeWidth="2.2"
                  />
                  <line
                    x1="576"
                    y1="72"
                    x2="576"
                    y2="90"
                    stroke="var(--semantic-warning)"
                    strokeWidth="2.8"
                  />
                </g>
              ) : (
                <line
                  x1="564"
                  y1="81"
                  x2="585"
                  y2="81"
                  stroke="var(--semantic-success)"
                  strokeWidth="2.2"
                  markerEnd="url(#asm-arrow-ok)"
                />
              )}
            </>
          ) : (
            <>
              <line
                x1="416"
                y1="81"
                x2="430"
                y2="81"
                stroke="var(--glass-strong)"
                strokeWidth="1.8"
              />
              <line
                x1="572"
                y1="81"
                x2="585"
                y2="81"
                stroke="var(--glass-strong)"
                strokeWidth="1.8"
              />
            </>
          )}

          {/* Bi-directional vertical tool loop: 03 Language Model <-> 04 Live Order Tool */}
          {layer4On ? (
            <g>
              {/* Down arrow: tool request */}
              <line
                x1="322"
                y1="114"
                x2="322"
                y2="148"
                stroke="var(--accent-cobalt)"
                strokeWidth="2.2"
                markerEnd="url(#asm-arrow-cobalt)"
              />
              <text
                x="312"
                y="136"
                textAnchor="end"
                fontSize="12"
                fontWeight="700"
                fill="var(--accent-cobalt)"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                check_order(u_42)
              </text>
              {/* Up arrow: live order record */}
              <line
                x1="376"
                y1="152"
                x2="376"
                y2="118"
                stroke="var(--semantic-success)"
                strokeWidth="2.2"
                markerEnd="url(#asm-arrow-ok)"
              />
              <text
                x="386"
                y="136"
                textAnchor="start"
                fontSize="12"
                fontWeight="700"
                fill="var(--semantic-success)"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {'{days_ago: 10}'}
              </text>
            </g>
          ) : (
            <g>
              <line
                x1="322"
                y1="114"
                x2="322"
                y2="122"
                stroke="var(--semantic-warning)"
                strokeWidth="2"
              />
              <line
                x1="376"
                y1="144"
                x2="376"
                y2="152"
                stroke="var(--semantic-warning)"
                strokeWidth="2"
              />
              <rect
                x="248"
                y="122"
                width="202"
                height="22"
                rx="11"
                fill="var(--bg-surface)"
                stroke="var(--semantic-warning)"
                strokeWidth="1.6"
              />
              <text
                x="349"
                y="137"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="var(--semantic-warning)"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                BYPASSED · NO LIVE DATA
              </text>
            </g>
          )}

          {/* Layer 01: Input */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Inspect Layer 01 Input"
            aria-pressed={activeLayerId === 'l1'}
            onClick={() => setActiveLayerId('l1')}
            onKeyDown={(e) => handleNodeKeyDown(e, 'l1')}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x="10"
              y="48"
              width="104"
              height="66"
              rx="10"
              fill={l1s.fill}
              stroke={l1s.stroke}
              strokeWidth={l1s.strokeWidth}
            />
            <text
              x="62"
              y="68"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--accent-primary)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              01 · INPUT
            </text>
            <text
              x="62"
              y="87"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--ink-heading)"
            >
              User Text
            </text>
            <text
              x="62"
              y="104"
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-secondary)"
            >
              u_42 session
            </text>
          </g>

          {/* Layer 02: Documents */}
          <g
            role="button"
            tabIndex={0}
            aria-label={`Inspect Layer 02 Documents (${layer2On ? 'Active' : 'Bypassed'})`}
            aria-pressed={activeLayerId === 'l2'}
            onClick={() => setActiveLayerId('l2')}
            onKeyDown={(e) => handleNodeKeyDown(e, 'l2')}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x="140"
              y="48"
              width="116"
              height="66"
              rx="10"
              fill={l2s.fill}
              stroke={l2s.stroke}
              strokeWidth={l2s.strokeWidth}
              strokeDasharray={l2s.dash}
            />
            <text
              x="198"
              y="68"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={layer2On ? 'var(--semantic-success)' : 'var(--semantic-warning)'}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {layer2On ? '02 · ACTIVE' : '02 · BYPASS'}
            </text>
            <text
              x="198"
              y="87"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--ink-heading)"
            >
              Documents
            </text>
            <text
              x="198"
              y="104"
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-secondary)"
            >
              Policy §4.2
            </text>
          </g>

          {/* Layer 03: Language Model */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Inspect Layer 03 Language Model"
            aria-pressed={activeLayerId === 'l3'}
            onClick={() => setActiveLayerId('l3')}
            onKeyDown={(e) => handleNodeKeyDown(e, 'l3')}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x="282"
              y="48"
              width="134"
              height="66"
              rx="10"
              fill={l3s.fill}
              stroke={l3s.stroke}
              strokeWidth={l3s.strokeWidth}
            />
            <text
              x="349"
              y="68"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--accent-primary)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              03 · MODEL
            </text>
            <text
              x="349"
              y="87"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--ink-heading)"
            >
              Language Model
            </text>
            <text
              x="349"
              y="104"
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-secondary)"
            >
              Reads &amp; drafts
            </text>
          </g>

          {/* Layer 05: Verification */}
          <g
            role="button"
            tabIndex={0}
            aria-label={`Inspect Layer 05 Verification (${layer5On ? 'Active' : 'Bypassed'})`}
            aria-pressed={activeLayerId === 'l5'}
            onClick={() => setActiveLayerId('l5')}
            onKeyDown={(e) => handleNodeKeyDown(e, 'l5')}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x="442"
              y="48"
              width="122"
              height="66"
              rx="10"
              fill={l5s.fill}
              stroke={l5s.stroke}
              strokeWidth={l5s.strokeWidth}
              strokeDasharray={l5s.dash}
            />
            <text
              x="503"
              y="68"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={
                !layer5On || isBlocking
                  ? 'var(--semantic-warning)'
                  : 'var(--semantic-success)'
              }
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {!layer5On ? '05 · BYPASS' : isBlocking ? '05 · BLOCKS' : '05 · ACTIVE'}
            </text>
            <text
              x="503"
              y="87"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--ink-heading)"
            >
              Verification
            </text>
            <text
              x="503"
              y="104"
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-secondary)"
            >
              {isBlocking ? 'Stops bad draft' : 'Checks reply'}
            </text>
          </g>

          {/* Terminal: Reply */}
          <g>
            <rect
              x="590"
              y="54"
              width="82"
              height="54"
              rx="12"
              fill={replyFill}
              stroke={replyStroke}
              strokeWidth="1.8"
            />
            <text
              x="631"
              y="77"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill={replyStroke}
            >
              Reply
            </text>
            <text
              x="631"
              y="96"
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="var(--ink-primary)"
            >
              {systemOutcome.replyChip}
            </text>
          </g>

          {/* Layer 04: Live Order Tool */}
          <g
            role="button"
            tabIndex={0}
            aria-label={`Inspect Layer 04 Live Order Tool (${layer4On ? 'Active' : 'Bypassed'})`}
            aria-pressed={activeLayerId === 'l4'}
            onClick={() => setActiveLayerId('l4')}
            onKeyDown={(e) => handleNodeKeyDown(e, 'l4')}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x="258"
              y="152"
              width="182"
              height="56"
              rx="10"
              fill={l4s.fill}
              stroke={l4s.stroke}
              strokeWidth={l4s.strokeWidth}
              strokeDasharray={l4s.dash}
            />
            <text
              x="349"
              y="174"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={layer4On ? 'var(--semantic-success)' : 'var(--semantic-warning)'}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {layer4On ? '04 · ACTIVE' : '04 · BYPASSED'}
            </text>
            <text
              x="349"
              y="194"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="var(--ink-heading)"
            >
              Live Order Tool
            </text>
          </g>
        </svg>
      </div>

      {/* Live Prompt Envelope Preview Strip */}
      <div
        className="sn-sentence-stage"
        style={{ marginBottom: 12, padding: '11px 14px' }}
        aria-label="Live prompt envelope entering Layer 03"
      >
        <div className="sn-sentence-meta sn-mono" style={{ marginBottom: 8 }}>
          <span>LIVE PROMPT ENVELOPE ENTERING LAYER 03</span>
          <span>
            {(layer2On ? 1 : 0) + (layer4On ? 1 : 0)} / 2 grounding sources attached
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
          <span
            className="sn-bpe-chip"
            style={{
              background: 'var(--bg-subtle)',
              borderColor: 'var(--glass-strong)',
              color: 'var(--ink-heading)',
              fontSize: 12.5,
            }}
          >
            <span className="sn-mono" style={{ fontWeight: 700, fontSize: 12 }}>
              [User]:
            </span>
            <span>“Bought annual 10 days ago—refund?”</span>
          </span>

          <span
            className="sn-bpe-chip"
            style={{
              background: layer2On ? 'var(--semantic-success-soft)' : 'var(--semantic-warning-soft)',
              borderColor: layer2On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              color: layer2On ? 'var(--semantic-success)' : 'var(--semantic-warning)',
              fontSize: 12.5,
              fontWeight: 650,
            }}
          >
            {layer2On ? '[Policy §4.2: 30 days]' : '[Policy §4.2: MISSING — Layer 02 bypassed]'}
          </span>

          <span
            className="sn-bpe-chip"
            style={{
              background: layer4On ? 'var(--cobalt-soft)' : 'var(--semantic-warning-soft)',
              borderColor: layer4On ? 'var(--accent-cobalt)' : 'var(--semantic-warning)',
              color: layer4On ? 'var(--accent-cobalt)' : 'var(--semantic-warning)',
              fontSize: 12.5,
              fontWeight: 650,
            }}
          >
            {layer4On ? '[Order ORD-402: 10 days ago]' : '[Order Record: MISSING — Layer 04 bypassed]'}
          </span>
        </div>
      </div>

      {/* Live Outcome Banner */}
      <div
        className={`sn-feedback-box ${systemOutcome.ok ? 'is-correct' : 'is-wrong'}`}
        style={
          isLeaked
            ? {
                marginTop: 0,
                marginBottom: 12,
                background: 'var(--semantic-error-soft)',
                borderLeftColor: 'var(--semantic-error)',
              }
            : { marginTop: 0, marginBottom: 12 }
        }
      >
        <div
          className="sn-mono"
          style={{
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 4,
            color: systemOutcome.ok
              ? 'var(--semantic-success)'
              : isLeaked
                ? 'var(--semantic-error)'
                : 'var(--semantic-warning)',
          }}
        >
          {systemOutcome.badge}
        </div>
        <div>{systemOutcome.reply}</div>
      </div>

      {/* Selected Layer Dynamic Enters / Leaves Inspector */}
      <div className="sn-inspector-card" style={{ marginBottom: 0 }}>
        <div className="sn-inspector-top">
          <strong>
            Layer {activeLayer.num} · {activeLayer.short}
          </strong>
          <span
            className="sn-mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '3px 9px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              background: activeBypassed
                ? 'var(--semantic-warning-soft)'
                : 'var(--accent-soft)',
              color: activeBypassed ? 'var(--semantic-warning)' : 'var(--accent-primary)',
            }}
          >
            {activeBypassed ? 'BYPASSED' : activeLayer.moduleRef}
          </span>
        </div>
        <p className="sn-inspector-why">{activeLayer.why}</p>
        <div className="sn-io-grid">
          <div className="sn-io-box">
            <span className="sn-io-label is-spark">Enters Layer {activeLayer.num}</span>
            <span className="sn-io-val">{activeIO.enters}</span>
          </div>
          <div className="sn-io-box">
            <span
              className="sn-io-label"
              style={{
                color: activeBypassed ? 'var(--semantic-warning)' : 'var(--semantic-success)',
              }}
            >
              Leaves Layer {activeLayer.num}
            </span>
            <span className="sn-io-val">{activeIO.leaves}</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ============================================================================
 * 3. NextTokenSoftmaxExplorer — Glass-Box Softmax & Sampling Explorer (1.3)
 * ============================================================================ */

export interface NextTokenSoftmaxExplorerProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

export function computeSoftmaxProbs(logits: number[], temperature: number): number[] {
  if (logits.length === 0) return [];
  if (temperature <= 0) {
    let bestIdx = 0;
    for (let i = 1; i < logits.length; i++) {
      if (logits[i]! > logits[bestIdx]!) bestIdx = i;
    }
    return logits.map((_, i) => (i === bestIdx ? 1 : 0));
  }
  const maxLogit = Math.max(...logits);
  const scaled = logits.map((x) => (x - maxLogit) / temperature);
  const exps = scaled.map((x) => Math.exp(x));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

interface SoftmaxRowMetrics {
  zOverT: number | null;
  shiftedExp: number;
  prob: number;
}

function computeSoftmaxBreakdown(logits: number[], temperature: number): SoftmaxRowMetrics[] {
  if (logits.length === 0) return [];
  if (temperature <= 0) {
    let bestIdx = 0;
    for (let i = 1; i < logits.length; i++) {
      if (logits[i]! > logits[bestIdx]!) bestIdx = i;
    }
    return logits.map((_, i) => ({
      zOverT: null,
      shiftedExp: i === bestIdx ? 1 : 0,
      prob: i === bestIdx ? 1 : 0,
    }));
  }
  const maxLogit = Math.max(...logits);
  const scaled = logits.map((x) => (x - maxLogit) / temperature);
  const exps = scaled.map((x) => Math.exp(x));
  const sum = exps.reduce((a, b) => a + b, 0);
  return logits.map((x, i) => ({
    zOverT: x / temperature,
    shiftedExp: exps[i]!,
    prob: exps[i]! / sum,
  }));
}

interface TreeCandidate {
  tok: string;
  logit: number;
  next?: ContinuationNode;
}

interface ContinuationNode {
  candidates: readonly [TreeCandidate, TreeCandidate, TreeCandidate, TreeCandidate];
}

// Grammatical branching subtrees guaranteeing natural English along EVERY 4-step path
const END_REFUND: ContinuationNode = {
  candidates: [
    { tok: '.', logit: 5.9 },
    { tok: ' window.', logit: 3.9 },
    { tok: ' policy.', logit: 3.3 },
    { tok: ' guarantee.', logit: 2.5 },
  ],
};

const END_GUARANTEE: ContinuationNode = {
  candidates: [
    { tok: '.', logit: 6.1 },
    { tok: ' policy.', logit: 3.7 },
    { tok: ' window.', logit: 3.1 },
    { tok: ' terms.', logit: 2.4 },
  ],
};

const END_MONEY_BACK: ContinuationNode = {
  candidates: [
    { tok: ' guarantee.', logit: 6.2 },
    { tok: ' window.', logit: 3.6 },
    { tok: ' policy.', logit: 2.9 },
    { tok: ' promise.', logit: 2.2 },
  ],
};

const END_RETURN: ContinuationNode = {
  candidates: [
    { tok: ' window.', logit: 5.8 },
    { tok: ' policy.', logit: 4.1 },
    { tok: ' period.', logit: 3.3 },
    { tok: '.', logit: 2.7 },
  ],
};

const END_CANCELLATION: ContinuationNode = {
  candidates: [
    { tok: ' window.', logit: 6.0 },
    { tok: ' period.', logit: 3.9 },
    { tok: ' policy.', logit: 3.1 },
    { tok: '.', logit: 2.4 },
  ],
};

const AFTER_HYPHEN_DAY: ContinuationNode = {
  candidates: [
    { tok: ' refund', logit: 6.1, next: END_REFUND },
    { tok: ' money-back', logit: 3.9, next: END_MONEY_BACK },
    { tok: ' return', logit: 3.2, next: END_RETURN },
    { tok: ' cancellation', logit: 2.7, next: END_CANCELLATION },
  ],
};

const AFTER_NUMBER_STEP1: ContinuationNode = {
  candidates: [
    { tok: '-day', logit: 6.4, next: AFTER_HYPHEN_DAY },
    { tok: ' calendar-day', logit: 3.5, next: AFTER_HYPHEN_DAY },
    { tok: ' business-day', logit: 3.0, next: AFTER_HYPHEN_DAY },
    { tok: '-day full', logit: 2.4, next: AFTER_HYPHEN_DAY },
  ],
};

function makeAfterFullTree(policyAttached: boolean): ContinuationNode {
  const daysNode: ContinuationNode = policyAttached
    ? {
        candidates: [
          { tok: ' 30 days.', logit: 7.2 },
          { tok: ' one month.', logit: 3.1 },
          { tok: ' 90 days.', logit: 0.4 },
          { tok: ' 14 days.', logit: 0.3 },
        ],
      }
    : {
        candidates: [
          { tok: ' 90 days.', logit: 5.5 },
          { tok: ' 14 days.', logit: 4.8 },
          { tok: ' 30 days.', logit: 4.4 },
          { tok: ' one month.', logit: 3.2 },
        ],
      };

  const upToDaysNode: ContinuationNode = policyAttached
    ? {
        candidates: [
          { tok: ' to 30 days.', logit: 7.1 },
          { tok: ' to a month.', logit: 3.0 },
          { tok: ' to 90 days.', logit: 0.5 },
          { tok: ' to 14 days.', logit: 0.3 },
        ],
      }
    : {
        candidates: [
          { tok: ' to 90 days.', logit: 5.4 },
          { tok: ' to 14 days.', logit: 4.7 },
          { tok: ' to 30 days.', logit: 4.3 },
          { tok: ' to 60 days.', logit: 3.4 },
        ],
      };

  const duringNode: ContinuationNode = {
    candidates: [
      { tok: ' the window.', logit: 5.3 },
      { tok: ' month one.', logit: 4.2 },
      { tok: ' the trial.', logit: 3.5 },
      { tok: ' onboarding.', logit: 2.6 },
    ],
  };

  const cashStep2: ContinuationNode = {
    candidates: [
      { tok: ' refund', logit: 6.2, next: END_REFUND },
      { tok: ' return', logit: 3.9, next: END_RETURN },
      { tok: ' reimbursement', logit: 3.0, next: END_REFUND },
      { tok: ' payout', logit: 2.4, next: END_REFUND },
    ],
  };

  const creditStep2: ContinuationNode = {
    candidates: [
      {
        tok: ' toward',
        logit: 5.4,
        next: {
          candidates: [
            { tok: ' renewal.', logit: 5.8 },
            { tok: ' upgrades.', logit: 4.1 },
            { tok: ' billing.', logit: 3.3 },
            { tok: ' future seats.', logit: 2.5 },
          ],
        },
      },
      { tok: ' within', logit: 4.2, next: daysNode },
      {
        tok: ' on',
        logit: 3.3,
        next: {
          candidates: [
            { tok: ' request.', logit: 5.7 },
            { tok: ' account.', logit: 4.0 },
            { tok: ' renewal.', logit: 3.2 },
            { tok: ' cancellation.', logit: 2.7 },
          ],
        },
      },
      {
        tok: ' back',
        logit: 2.6,
        next: {
          candidates: [
            { tok: ' to card.', logit: 5.6 },
            { tok: ' on file.', logit: 3.9 },
            { tok: ' immediately.', logit: 3.1 },
            { tok: ' automatically.', logit: 2.5 },
          ],
        },
      },
    ],
  };

  const returnStep2: ContinuationNode = {
    candidates: [
      {
        tok: ' of',
        logit: 5.7,
        next: {
          candidates: [
            { tok: ' payment.', logit: 5.9 },
            { tok: ' fees.', logit: 4.3 },
            { tok: ' charges.', logit: 3.6 },
            { tok: ' subscription.', logit: 2.8 },
          ],
        },
      },
      { tok: ' within', logit: 4.4, next: daysNode },
      {
        tok: ' on',
        logit: 3.1,
        next: {
          candidates: [
            { tok: ' request.', logit: 5.8 },
            { tok: ' cancellation.', logit: 4.1 },
            { tok: ' review.', logit: 3.0 },
            { tok: ' demand.', logit: 2.3 },
          ],
        },
      },
      { tok: ' guarantee', logit: 2.5, next: END_GUARANTEE },
    ],
  };

  return {
    candidates: [
      {
        tok: ' refund',
        logit: 6.3,
        next: {
          candidates: [
            { tok: ' within', logit: 6.2, next: daysNode },
            { tok: ' for', logit: 3.8, next: daysNode },
            { tok: ' up', logit: 3.1, next: upToDaysNode },
            { tok: ' during', logit: 2.5, next: duringNode },
          ],
        },
      },
      { tok: ' cash', logit: 3.4, next: cashStep2 },
      { tok: ' credit', logit: 2.9, next: creditStep2 },
      { tok: ' return', logit: 2.4, next: returnStep2 },
    ],
  };
}

const SOFTMAX_ROOTS: Record<
  'missing' | 'attached',
  { label: string; banner: string; prefix: string; root: ContinuationNode }
> = {
  missing: {
    label: 'Policy Missing (Layer 2 OFF)',
    banner:
      'Layer 2 OFF: No company handbook in the prompt — raw logits (z) reflect generic web averages, putting " 90" in first place.',
    prefix: 'Annual plans qualify for a',
    root: {
      candidates: [
        { tok: ' 90', logit: 5.6, next: AFTER_NUMBER_STEP1 },
        { tok: ' 14', logit: 4.9, next: AFTER_NUMBER_STEP1 },
        { tok: ' 30', logit: 4.5, next: AFTER_NUMBER_STEP1 },
        { tok: ' full', logit: 3.9, next: makeAfterFullTree(false) },
      ],
    },
  },
  attached: {
    label: 'Policy Attached (Layer 2 ON)',
    banner:
      'Layer 2 ON: Prompt contains [Policy §4.2: Annual plans receive a full refund within 30 days] — raw logit for " 30" jumps to 7.4.',
    prefix: 'Annual plans qualify for a',
    root: {
      candidates: [
        { tok: ' 30', logit: 7.4, next: AFTER_NUMBER_STEP1 },
        { tok: ' full', logit: 3.9, next: makeAfterFullTree(true) },
        { tok: ' 90', logit: 0.4, next: AFTER_NUMBER_STEP1 },
        { tok: ' 14', logit: 0.3, next: AFTER_NUMBER_STEP1 },
      ],
    },
  },
};

const RIBBON_COLORS = [
  'var(--accent-primary)',
  'var(--accent-cobalt)',
  'var(--accent-spark)',
  'var(--semantic-warning)',
] as const;

const MAX_STEPS = 4;

interface DrawnSegment {
  tok: string;
  segStart: number;
  segEnd: number;
  color: string;
}

interface SampleRecord {
  u: number;
  tok: string;
  prob: number;
  stepNum: number;
  greedy: boolean;
  temperature: number;
  segments: DrawnSegment[];
}

export function NextTokenSoftmaxExplorer({
  title,
  onStateChange,
}: NextTokenSoftmaxExplorerProps) {
  const [policyMode, setPolicyMode] = useState<'missing' | 'attached'>('missing');
  const [temperature, setTemperature] = useState<number>(0.7);
  const [chosenPath, setChosenPath] = useState<{ idx: number; tok: string; prob: number }[]>([]);
  const [lastSample, setLastSample] = useState<SampleRecord | null>(null);

  const scenario = SOFTMAX_ROOTS[policyMode]!;
  const done = chosenPath.length >= MAX_STEPS;

  // Walk the branching continuation tree to the active node (or final sampled node when done)
  const activeNode = useMemo(() => {
    let node: ContinuationNode = scenario.root;
    const walkDepth = done ? chosenPath.length - 1 : chosenPath.length;
    for (let s = 0; s < walkDepth; s++) {
      const pick = chosenPath[s];
      const nextNode = pick ? node.candidates[pick.idx]?.next : undefined;
      if (nextNode) node = nextNode;
    }
    return node;
  }, [scenario.root, chosenPath, done]);

  const scoredRows = useMemo(() => {
    const logits = activeNode.candidates.map((c) => c.logit);
    const breakdown = computeSoftmaxBreakdown(logits, temperature);
    let cursor = 0;
    return activeNode.candidates.map((c, i) => {
      const b = breakdown[i]!;
      const segStart = cursor;
      cursor += b.prob;
      return {
        idx: i,
        tok: c.tok,
        logit: c.logit,
        zOverT: b.zOverT,
        shiftedExp: b.shiftedExp,
        prob: b.prob,
        segStart,
        segEnd: cursor,
        color: RIBBON_COLORS[i % RIBBON_COLORS.length]!,
      };
    });
  }, [activeNode, temperature]);

  useEffect(() => {
    const top = scoredRows.reduce((best, r) => (r.prob > best.prob ? r : best), scoredRows[0]!);
    onStateChange?.(
      `Softmax Explorer: ${policyMode === 'attached' ? 'Policy ON' : 'Policy OFF'} · T=${temperature.toFixed(1)} · Step ${Math.min(chosenPath.length + 1, MAX_STEPS)}/${MAX_STEPS} · Top="${top.tok}" (${Math.round(top.prob * 100)}%)`
    );
  }, [policyMode, temperature, chosenPath.length, scoredRows, onStateChange]);

  const handlePredictNext = () => {
    if (done) return;
    const isGreedy = temperature <= 0;
    let u: number;
    let picked = scoredRows[0]!;

    if (isGreedy) {
      picked = scoredRows.reduce((best, r) => (r.prob > best.prob ? r : best), scoredRows[0]!);
      u = picked.segStart + picked.prob * 0.5;
    } else {
      u = Math.random();
      for (const row of scoredRows) {
        if (u <= row.segEnd || row.idx === scoredRows.length - 1) {
          picked = row;
          break;
        }
      }
    }

    setLastSample({
      u,
      tok: picked.tok,
      prob: picked.prob,
      stepNum: chosenPath.length + 1,
      greedy: isGreedy,
      temperature,
      segments: scoredRows.map((r) => ({
        tok: r.tok,
        segStart: r.segStart,
        segEnd: r.segEnd,
        color: r.color,
      })),
    });
    setChosenPath((prev) => [...prev, { idx: picked.idx, tok: picked.tok, prob: picked.prob }]);
  };

  const handleModeSwitch = (mode: 'missing' | 'attached') => {
    setPolicyMode(mode);
    setChosenPath([]);
    setLastSample(null);
  };

  const handleReset = () => {
    setChosenPath([]);
    setLastSample(null);
  };

  const ribbonLeft = 20;
  const ribbonWidth = 640;
  const showSeparatePrevDraw = Boolean(lastSample);
  const svgHeight = showSeparatePrevDraw ? 146 : 94;

  return (
    <figure className="sn-visual-instrument" aria-label={title}>
      <div className="sn-visual-header">
        <div>
          <div className="sn-visual-kicker">
            Glass-Box Pipeline · Watch raw logits (z) turn into probabilities
          </div>
          <h3 className="sn-visual-title">{title}</h3>
        </div>
        <div className="sn-seg-row" role="group" aria-label="Policy context toggle">
          <button
            type="button"
            className={`sn-seg-btn ${policyMode === 'missing' ? 'is-active' : ''}`}
            aria-pressed={policyMode === 'missing'}
            onClick={() => handleModeSwitch('missing')}
          >
            {SOFTMAX_ROOTS.missing.label}
          </button>
          <button
            type="button"
            className={`sn-seg-btn ${policyMode === 'attached' ? 'is-active' : ''}`}
            aria-pressed={policyMode === 'attached'}
            onClick={() => handleModeSwitch('attached')}
          >
            {SOFTMAX_ROOTS.attached.label}
          </button>
        </div>
      </div>

      {/* Grounding context banner */}
      <div
        className={`sn-feedback-box ${policyMode === 'attached' ? 'is-correct' : 'is-wrong'}`}
        style={{ marginTop: 0, marginBottom: 12 }}
      >
        {scenario.banner}
      </div>

      {/* Live generated sentence strip */}
      <div className="sn-sentence-stage" style={{ marginBottom: 12 }}>
        <div className="sn-sentence-meta sn-mono">
          <span>Step-by-step output (one token appended per step)</span>
          <span>
            {done
              ? `Complete (${MAX_STEPS} / ${MAX_STEPS} tokens)`
              : `Predicting Step ${chosenPath.length + 1} / ${MAX_STEPS}`}
          </span>
        </div>
        <div className="sn-sentence-text">
          <span>{scenario.prefix}</span>
          {chosenPath.map((g, i) => (
            <span
              key={`${g.tok}-${i}`}
              className="sn-token-chip"
              title={`Step ${i + 1}: sampled at ${(g.prob * 100).toFixed(1)}%`}
            >
              {g.tok}
            </span>
          ))}
          {!done && <span className="sn-cursor-bar" aria-hidden="true" />}
        </div>
      </div>

      {/* Temperature T slider */}
      <div className="sn-slider-panel" style={{ marginBottom: 12 }}>
        <div className="sn-slider-head">
          <label htmlFor="ai-temp-slider" style={{ color: 'var(--accent-spark)', fontWeight: 650 }}>
            Temperature T (scales z/T — raw logits z never move)
          </label>
          <span className="sn-mono" style={{ fontWeight: 700, color: 'var(--ink-heading)' }}>
            T = {temperature.toFixed(1)}
          </span>
        </div>
        <input
          id="ai-temp-slider"
          type="range"
          min="0"
          max="1.4"
          step="0.1"
          value={temperature}
          onChange={(e) => setTemperature(parseFloat(e.target.value))}
          className="sn-range"
        />
        <div className="sn-slider-ticks">
          <span>0.0 · Greedy (top score only)</span>
          <span>0.7 · Balanced</span>
          <span>1.4 · Flat / Exploratory</span>
        </div>
      </div>

      {/* Glass-Box 4-Column Softmax Pipeline Readout */}
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--glass-hairline)',
          borderRadius: 10,
          padding: '12px 14px',
          marginBottom: 12,
          overflowX: 'auto',
        }}
      >
        <div
          style={{
            minWidth: 500,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {/* 4-column header */}
          <div
            className="sn-mono"
            style={{
              display: 'grid',
              gridTemplateColumns: '156px 70px 142px 1fr',
              alignItems: 'end',
              gap: 10,
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--ink-secondary)',
              paddingBottom: 6,
              borderBottom: '1px solid var(--glass-hairline)',
            }}
          >
            <span>1. Candidate</span>
            <span>2. Raw logit (z)</span>
            <span>3. z/T → exp(Δ)</span>
            <span>4. Final Probability %</span>
          </div>

          {scoredRows.map((row) => {
            const pctVal = row.prob * 100;
            const pctText =
              pctVal === 0
                ? '0.0%'
                : pctVal < 0.1
                  ? '<0.1%'
                  : `${pctVal.toFixed(1)}%`;
            return (
              <div
                key={`${row.tok}-${row.idx}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '156px 70px 142px 1fr',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 13,
                }}
              >
                {/* Col 1: Token label + color swatch */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      background: row.color,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    className="sn-mono"
                    style={{
                      fontWeight: 650,
                      color: 'var(--ink-heading)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    “{row.tok}”
                  </span>
                </div>

                {/* Col 2: Raw Logit z (FIXED as T moves!) */}
                <span
                  className="sn-mono"
                  style={{
                    display: 'inline-block',
                    padding: '2px 7px',
                    borderRadius: 6,
                    background: 'var(--bg-subtle)',
                    color: 'var(--ink-heading)',
                    fontSize: 12.5,
                    fontWeight: 650,
                    textAlign: 'center',
                  }}
                  title="Raw logit z stays fixed when Temperature T changes"
                >
                  {row.logit.toFixed(1)}
                </span>

                {/* Col 3: Scaled (z/T) -> exp(Δ) where Δ = (z - max) / T */}
                <span
                  className="sn-mono"
                  style={{
                    fontSize: 12,
                    color: 'var(--ink-primary)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.zOverT === null
                    ? row.prob === 1
                      ? 'top score → 1.00'
                      : 'other → 0.00'
                    : `${row.zOverT.toFixed(1)} → ${row.shiftedExp < 0.001 && row.shiftedExp > 0 ? '<0.001' : row.shiftedExp.toFixed(3)}`}
                </span>

                {/* Col 4: True-zero Probability % Bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div className="sn-prob-track" style={{ flex: 1, height: 10 }}>
                    <div
                      style={{
                        width: `${pctVal}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: row.color,
                        transition: 'width 180ms ease-out',
                      }}
                    />
                  </div>
                  <span
                    className="sn-mono"
                    style={{
                      width: 48,
                      textAlign: 'right',
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: pctVal > 0 ? 'var(--ink-heading)' : 'var(--ink-secondary)',
                    }}
                  >
                    {pctText}
                  </span>
                </div>
              </div>
            );
          })}

          <div
            className="sn-mono"
            style={{
              fontSize: 12,
              color: 'var(--ink-secondary)',
              paddingTop: 6,
              borderTop: '1px solid var(--glass-hairline)',
            }}
          >
            Δ = (z - max) / T keeps the highest exp weight at 1.000 without changing probabilities.
          </div>
        </div>
      </div>

      {/* 100% Proportional Sampling Ribbon SVG ([0.0 ... 1.0]) */}
      <div className="sn-svg-stage" style={{ marginBottom: 12, padding: '10px 10px 8px' }}>
        <div
          className="sn-sentence-meta sn-mono"
          style={{ marginBottom: 4, padding: '0 4px', flexWrap: 'wrap' }}
        >
          <span>
            SAMPLING RIBBON [0.00 … 1.00] · Step {done ? MAX_STEPS : chosenPath.length + 1} live
            odds (T = {temperature.toFixed(1)})
          </span>
          <span style={{ color: 'var(--ink-heading)', fontWeight: 650 }}>
            {lastSample
              ? `Step ${lastSample.stepNum} drew ${
                  lastSample.greedy ? 'greedy top score' : `roll = ${lastSample.u.toFixed(2)}`
                } → “${lastSample.tok}” (${(lastSample.prob * 100).toFixed(1)}%)`
              : 'Click Predict to drop the sampling needle'}
          </span>
        </div>

        <svg
          viewBox={`0 0 680 ${svgHeight}`}
          role="img"
          aria-label="Proportional 0.0 to 1.0 probability sampling ribbon"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          {/* Main active-step ribbon — ALWAYS shows live odds for current Temperature T */}
          <rect
            x={ribbonLeft}
            y="24"
            width={ribbonWidth}
            height="36"
            rx="7"
            fill="var(--bg-subtle)"
            stroke="var(--glass-strong)"
          />

          {scoredRows.map((seg, i) => {
            const prob = seg.segEnd - seg.segStart;
            const segW = prob * ribbonWidth;
            if (segW <= 0.2) return null;
            const segX = ribbonLeft + seg.segStart * ribbonWidth;
            const label = `“${seg.tok}” ${Math.round(prob * 100)}%`;
            const minLabelW = Math.max(82, label.length * 7.8 + 14);
            return (
              <g key={`seg-${seg.tok}-${i}`}>
                <rect
                  x={segX}
                  y="24"
                  width={segW}
                  height="36"
                  rx={prob > 0.995 ? 7 : 0}
                  fill={seg.color}
                  stroke="var(--bg-surface)"
                  strokeWidth="1.2"
                />
                {segW >= minLabelW && (
                  <text
                    x={segX + segW / 2}
                    y="47"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="700"
                    fill="var(--accent-on-primary)"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}

          <rect
            x={ribbonLeft}
            y="24"
            width={ribbonWidth}
            height="36"
            rx="7"
            fill="none"
            stroke="var(--glass-strong)"
            strokeWidth="1.4"
          />

          {/* Separate previous-draw / final-draw bar beneath live odds ribbon (>=7px clear of caption) */}
          {showSeparatePrevDraw && lastSample && (
            <g>
              <text
                x={ribbonLeft}
                y="80"
                fontSize="12"
                fontWeight="600"
                fill="var(--ink-secondary)"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {done
                  ? `Final draw (sampled at T = ${lastSample.temperature.toFixed(1)}, ${
                      lastSample.greedy ? 'greedy top score' : `roll = ${lastSample.u.toFixed(2)}`
                    } → “${lastSample.tok}”):`
                  : `Step ${lastSample.stepNum} actual draw (${
                      lastSample.greedy ? 'greedy top score' : `roll = ${lastSample.u.toFixed(2)}`
                    } → “${lastSample.tok}”):`}
              </text>
              {lastSample.segments.map((seg, i) => {
                const segW = (seg.segEnd - seg.segStart) * ribbonWidth;
                if (segW <= 0.2) return null;
                return (
                  <rect
                    key={`prev-${seg.tok}-${i}`}
                    x={ribbonLeft + seg.segStart * ribbonWidth}
                    y="98"
                    width={segW}
                    height="14"
                    fill={seg.color}
                    stroke="var(--bg-surface)"
                    strokeWidth="1"
                  />
                );
              })}
              <rect
                x={ribbonLeft}
                y="98"
                width={ribbonWidth}
                height="14"
                rx="3"
                fill="none"
                stroke="var(--glass-strong)"
                strokeWidth="1.2"
              />
              {(() => {
                const nx = ribbonLeft + Math.max(0, Math.min(1, lastSample.u)) * ribbonWidth;
                return (
                  <>
                    <polygon
                      points={`${nx - 5},90 ${nx + 5},90 ${nx},96`}
                      fill="var(--ink-heading)"
                    />
                    <line
                      x1={nx}
                      y1="94"
                      x2={nx}
                      y2="115"
                      stroke="var(--ink-heading)"
                      strokeWidth="2.4"
                    />
                  </>
                );
              })()}
            </g>
          )}

          {/* [0.00 ... 1.00] axis ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const tx = ribbonLeft + t * ribbonWidth;
            const tickTop = showSeparatePrevDraw ? 118 : 66;
            const tickBot = tickTop + 6;
            const labelY = tickBot + 16;
            return (
              <g key={`tick-${t}`}>
                <line
                  x1={tx}
                  y1={tickTop}
                  x2={tx}
                  y2={tickBot}
                  stroke="var(--glass-strong)"
                  strokeWidth="1.4"
                />
                <text
                  x={tx}
                  y={labelY}
                  textAnchor={t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}
                  fontSize="12"
                  fill="var(--ink-secondary)"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {t.toFixed(2)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Action buttons (preserve #predict-next-token-btn!) */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          id="predict-next-token-btn"
          className="sn-btn-primary"
          disabled={done}
          onClick={handlePredictNext}
        >
          {done ? `Sequence Complete (${MAX_STEPS} tokens)` : 'Predict & Append Next Token'}
        </button>
        <button type="button" className="sn-btn-secondary" onClick={handleReset}>
          Reset
        </button>
      </div>

      <p className="sn-visual-takeaway">
        {policyMode === 'missing' && temperature <= 0
          ? 'Notice T = 0.0 with Policy OFF: greedy decoding locks onto " 90" at 100.0%—lowering temperature never repairs a missing fact.'
          : policyMode === 'attached'
            ? 'With Policy §4.2 attached, raw logit z for " 30" climbs to 7.4—staying dominant even as you drag Temperature T upward.'
            : 'Drag Temperature T from 0.0 to 1.4 and watch Column 2 (Raw logit z) stay completely frozen while Columns 3 and 4 stretch and compress the probabilities.'}
      </p>
    </figure>
  );
}

/* ============================================================================
 * 4. Backwards-Compatible Composite Alias: AiSystemMapAndStepper
 * ============================================================================ */

export interface AiSystemMapAndStepperProps {
  title: string;
  onStateChange?: (summary: string) => void;
}

export function AiSystemMapAndStepper({ title, onStateChange }: AiSystemMapAndStepperProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <AiSystemMapExplorer title={title} onStateChange={onStateChange} />
      <NextTokenSoftmaxExplorer
        title="Next-Token Softmax & Temperature Explorer"
        onStateChange={onStateChange}
      />
    </div>
  );
}
