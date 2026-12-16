import Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';
import { CostLedger, type LedgerScope } from './budget';

/**
 * Each engine step is a narrow role with its own prompt. The model per role is configurable,
 * so verification can run on a different model from writing.
 */
export type Role = 'planner' | 'writer' | 'reviser' | 'solver' | 'auditor';

export interface RoleConfig {
  model: string;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  maxTokens: number;
}

export const DEFAULT_ROLES: Record<Role, RoleConfig> = {
  planner: { model: 'claude-opus-5-5', effort: 'high', maxTokens: 32000 },
  writer: { model: 'claude-opus-5-5', effort: 'high', maxTokens: 48000 },
  reviser: { model: 'claude-opus-5-5', effort: 'high', maxTokens: 48000 },
  solver: { model: 'claude-opus-5-5', effort: 'medium', maxTokens: 8000 },
  auditor: { model: 'claude-opus-5-5', effort: 'high', maxTokens: 16000 },
};

export interface LlmRequest {
  role: Role;
  system: string;
  prompt: string;
}

export interface LlmResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
  model: string;
  stopReason: string | null;
}

/** The only thing the engine needs from a model. Tests use ScriptedLlm. */
export interface LlmTransport {
  complete(req: LlmRequest, cfg: RoleConfig): Promise<LlmResponse>;
}

export class AnthropicTransport implements LlmTransport {
  private readonly client: Anthropic;
  constructor(client?: Anthropic) {
    // Credentials come from the environment (ANTHROPIC_API_KEY, or an `ant auth login` profile).
    this.client = client ?? new Anthropic();
  }

  async complete(req: LlmRequest, cfg: RoleConfig): Promise<LlmResponse> {
    const stream = this.client.beta.messages.stream({
      model: cfg.model,
      max_tokens: cfg.maxTokens,
      thinking: { type: 'adaptive' },
      output_config: { effort: cfg.effort },
      // If the main model declines a request, the API re-runs it on a fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: req.system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: req.prompt }],
    });
    const msg = await stream.finalMessage();
    const text = msg.content
      .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    const u = msg.usage;
    const inputTokens = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
    return { text, inputTokens, outputTokens: u.output_tokens ?? 0, model: msg.model, stopReason: msg.stop_reason };
  }
}

/** Replays canned replies per role, in order. Records every request for assertions. */
export class ScriptedLlm implements LlmTransport {
  readonly calls: LlmRequest[] = [];
  constructor(private readonly script: Partial<Record<Role, (string | ((req: LlmRequest) => string))[]>>) {}
  async complete(req: LlmRequest, cfg: RoleConfig): Promise<LlmResponse> {
    this.calls.push(req);
    const queue = this.script[req.role];
    const next = queue?.shift();
    if (next === undefined) throw new Error(`ScriptedLlm has no reply left for role "${req.role}"`);
    const text = typeof next === 'function' ? next(req) : next;
    return { text, inputTokens: Math.ceil((req.system.length + req.prompt.length) / 3.5), outputTokens: Math.ceil(text.length / 3.5), model: cfg.model, stopReason: 'end_turn' };
  }
}

export class ModelOutputError extends Error {}

/** Pulls the JSON value out of a reply that may wrap it in prose or a code fence. */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*\n([\s\S]*?)\n```/.exec(text);
  const body = fenced ? fenced[1]! : text;
  const start = body.search(/[[{]/);
  if (start < 0) throw new ModelOutputError('The reply holds no JSON.');
  const open = body[start]!;
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inStr = false;
  for (let i = start; i < body.length; i++) {
    const c = body[i]!;
    if (inStr) {
      if (c === '\\') i++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return JSON.parse(body.slice(start, i + 1));
  }
  throw new ModelOutputError('The reply’s JSON is cut off.');
}

const formatIssues = (e: z.ZodError) =>
  e.issues
    .slice(0, 40)
    .map((i) => `- ${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('\n');

/**
 * Calls a role and returns output that parses against `schema`. On invalid JSON or a schema
 * failure it sends the exact errors back for up to `repairs` more attempts. Every attempt goes
 * through the ledger's preflight, so repairs cannot break a cap.
 */
export class Engine {
  constructor(
    readonly transport: LlmTransport,
    readonly ledger: CostLedger,
    readonly roles: Record<Role, RoleConfig> = DEFAULT_ROLES
  ) {}

  async json<T>(
    req: LlmRequest,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    scope: LedgerScope,
    repairs = 2
  ): Promise<T> {
    const cfg = this.roles[req.role];
    let prompt = req.prompt;
    let lastError = '';
    for (let attempt = 0; attempt <= repairs; attempt++) {
      this.ledger.preflight(scope, cfg.model, req.system + prompt, cfg.maxTokens);
      const res = await this.transport.complete({ ...req, prompt }, cfg);
      this.ledger.record(scope, req.role, cfg.model, res.inputTokens, res.outputTokens);
      if (res.stopReason === 'refusal') throw new ModelOutputError(`The ${req.role} declined the request.`);
      try {
        const parsed = schema.safeParse(extractJson(res.text));
        if (parsed.success) return parsed.data;
        lastError = `The JSON did not match the required shape:\n${formatIssues(parsed.error)}`;
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
      }
      if (res.stopReason === 'max_tokens') lastError += '\nYour reply was cut off at the length limit. Be more concise.';
      prompt = `${req.prompt}\n\n---\nYour previous reply could not be used.\n${lastError}\nReturn the complete corrected JSON only.`;
    }
    throw new ModelOutputError(`${req.role} output still invalid after ${repairs} repairs: ${lastError}`);
  }
}
