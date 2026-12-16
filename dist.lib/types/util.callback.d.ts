import { type ConfigurableTransformCallback, type TransformCallback } from "./types.js";
/**
 * A callback with default settings, from which to compile one with custom settings.
 */
export declare function configurable<S>(create: (settings: Partial<S>) => TransformCallback): ConfigurableTransformCallback<S>;
