export interface ClickSignalSettings {
    role: string;
    eventTypes: readonly string[];
}
export declare const DEFAULT_SETTINGS: Readonly<ClickSignalSettings>;
/**
 * Give an element that only its cursor or its handlers show to be clickable a role: of a button by default.
 * Listeners are read where recorded: by calling 'exposeEventListeners' before the page adds them.
 */
declare const _default: import("../types.js").ConfigurableTransformCallback<ClickSignalSettings>;
export default _default;
