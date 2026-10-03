/**
 * Ex-RAY Visual Compiler.
 *
 * Layers (each may import only the layers above it):
 *   utils      deterministic seed engine, hashing
 *   contracts  EvidenceBundle, StorySpec, SceneSpec, RenderSpec
 *   style      versioned style packs (the visual vocabulary)
 *   primitives Motion Canvas components with structured props
 *   compiler   scene builder (story -> scenes), render planner (scenes -> plans),
 *              scene compiler (plans -> Motion Canvas)
 *   fixtures   static sample data
 */
export * from './contracts';
export * from './utils';
export * from './style';
export * from './compiler';
export * from './fixtures';
