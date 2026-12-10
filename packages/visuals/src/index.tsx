'use client';

import React from 'react';
import type { VisualScene } from '@nectar/schema';
import { SemanticVectorExplorer, type VectorHighlightToken } from './SemanticVectorExplorer';
import { EmbeddingNeighborhoodCanvas } from './EmbeddingNeighborhoodCanvas';
import { ExecutionFrameTrace } from './ExecutionFrameTrace';
import { AiSystemMapAndStepper } from './AiSystemMapAndStepper';
import { BpeTokenizerExplorer } from './BpeTokenizerExplorer';
import { ModelLifecycleExplorer } from './ModelLifecycleExplorer';

export type { VisualScene, VectorHighlightToken };

export { SemanticVectorExplorer, computeVectorMetrics } from './SemanticVectorExplorer';
export { EmbeddingNeighborhoodCanvas, rankCorpus } from './EmbeddingNeighborhoodCanvas';
export { ExecutionFrameTrace } from './ExecutionFrameTrace';
export { AiSystemMapAndStepper, computeSoftmaxProbs } from './AiSystemMapAndStepper';
export { BpeTokenizerExplorer, splitSubwordTokens } from './BpeTokenizerExplorer';
export { ModelLifecycleExplorer } from './ModelLifecycleExplorer';

export interface VisualSceneRendererProps {
  scene: VisualScene;
  highlightedToken?: VectorHighlightToken;
  onStateChange?: (summary: string) => void;
}

/**
 * Unified Open Course DSL Visual Renderer.
 * Renders every typed VisualScene into its corresponding 60fps interactive instrument
 * and streams live parameter state straight into Nandini.
 */
export function VisualSceneRenderer({
  scene,
  highlightedToken = null,
  onStateChange,
}: VisualSceneRendererProps) {
  if (scene.archetype === 'distributed_topology' && scene.config.mode === 'ai_system_and_stepper') {
    return <AiSystemMapAndStepper title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.archetype === 'parameter_curve' && scene.config.mode === 'bpe_tokenizer') {
    return <BpeTokenizerExplorer title={scene.title} onStateChange={onStateChange} />;
  }

  if (scene.archetype === 'attention_matrix' && scene.config.mode === 'training_and_attention') {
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
