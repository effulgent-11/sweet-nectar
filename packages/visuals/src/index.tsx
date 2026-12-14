'use client';

import React from 'react';
import type { VisualScene } from '@nectar/schema';
import { SemanticVectorExplorer, type VectorHighlightToken } from './SemanticVectorExplorer';
import { EmbeddingNeighborhoodCanvas } from './EmbeddingNeighborhoodCanvas';
import { ExecutionFrameTrace } from './ExecutionFrameTrace';
import {
  AiSystemMapExplorer,
  NextTokenSoftmaxExplorer,
  TraditionalVsAiRulesExplorer,
} from './AiSystemMapAndStepper';
import {
  LlmPredictionLoopExplorer,
  ModelBoundaryExplorer,
} from './LlmFirstPrinciplesExplorers';
import {
  BpeTokenizerExplorer,
  EncodingGoldilocksExplorer,
} from './BpeTokenizerExplorer';
import {
  AttentionSpotlightExplorer,
  ModelLifecycleExplorer,
  TrainingStagesComparator,
} from './ModelLifecycleExplorer';

export type { VisualScene, VectorHighlightToken };

export { SemanticVectorExplorer, computeVectorMetrics } from './SemanticVectorExplorer';
export { EmbeddingNeighborhoodCanvas, rankCorpus } from './EmbeddingNeighborhoodCanvas';
export { ExecutionFrameTrace } from './ExecutionFrameTrace';
export {
  TraditionalVsAiRulesExplorer,
  AiSystemMapExplorer,
  NextTokenSoftmaxExplorer,
  AiSystemMapAndStepper,
  computeSoftmaxProbs,
} from './AiSystemMapAndStepper';
export {
  LlmPredictionLoopExplorer,
  ModelBoundaryExplorer,
} from './LlmFirstPrinciplesExplorers';
export {
  EncodingGoldilocksExplorer,
  BpeTokenizerExplorer,
  splitSubwordTokens,
} from './BpeTokenizerExplorer';
export {
  TrainingStagesComparator,
  AttentionSpotlightExplorer,
  ModelLifecycleExplorer,
  computeContextWindowMetrics,
} from './ModelLifecycleExplorer';

export interface VisualSceneRendererProps {
  scene: VisualScene;
  highlightedToken?: VectorHighlightToken;
  onStateChange?: (summary: string) => void;
}

export function VisualSceneRenderer({
  scene,
  highlightedToken = null,
  onStateChange,
}: VisualSceneRendererProps) {
  if (scene.config.mode === 'llm_prediction_loop') {
    return <LlmPredictionLoopExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'model_boundary_flight') {
    return <ModelBoundaryExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'traditional_vs_ai_rules') {
    return <TraditionalVsAiRulesExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'ai_system_map' || scene.config.mode === 'ai_system_and_stepper') {
    return <AiSystemMapExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'next_token_softmax') {
    return <NextTokenSoftmaxExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'encoding_goldilocks') {
    return <EncodingGoldilocksExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'bpe_tokenizer') {
    return <BpeTokenizerExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'training_stages_comparator') {
    return <TrainingStagesComparator title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.config.mode === 'attention_spotlight') {
    return <AttentionSpotlightExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (
    scene.config.mode === 'context_window_lab' ||
    scene.config.mode === 'training_and_attention'
  ) {
    return <ModelLifecycleExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.archetype === 'embedding_space_2d') {
    const mode = scene.config.mode === 'neighborhood' ? 'neighborhood' : 'polar';
    if (mode === 'neighborhood') {
      return <EmbeddingNeighborhoodCanvas title={scene.title} onStateChange={onStateChange} />;
    }
    return (
      <SemanticVectorExplorer
        title={scene.title}
        initialAngleA={typeof scene.config.initialAngleA === 'number' ? scene.config.initialAngleA : 22}
        initialAngleB={typeof scene.config.initialAngleB === 'number' ? scene.config.initialAngleB : 53}
        initialMagA={typeof scene.config.initialMagA === 'number' ? scene.config.initialMagA : 0.88}
        initialMagB={typeof scene.config.initialMagB === 'number' ? scene.config.initialMagB : 0.72}
        labelA={typeof scene.config.labelA === 'string' ? scene.config.labelA : 'Query Vector A'}
        labelB={typeof scene.config.labelB === 'string' ? scene.config.labelB : 'Chunk Vector B'}
        highlightedToken={highlightedToken}
        onStateChange={onStateChange}
      />
    );
  }

  if (scene.archetype === 'execution_frame_trace') {
    const traceMode = scene.config.mode === 'python_defaults' ? 'python_defaults' : 'eval_trace';
    return <ExecutionFrameTrace title={scene.title} mode={traceMode} onStateChange={onStateChange} />;
  }

  return (
    <figure className="sn-visual-instrument" aria-label={scene.title}>
      <h3 className="sn-visual-title">{scene.title}</h3>
      <p className="sn-visual-takeaway">Interactive instrument archetype: {scene.archetype}</p>
    </figure>
  );
}
