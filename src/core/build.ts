// The commit this build was made from, stamped by vite.config.ts. Outside a
// vite build (the node tests) there is no stamp.

declare const __BUILD_COMMIT__: string;
declare const __BUILD_DIRTY__: boolean;

export const BUILD_COMMIT: string = typeof __BUILD_COMMIT__ === 'string' ? __BUILD_COMMIT__ : 'unknown';
/** the tree had changes git had not committed when it was built */
export const BUILD_DIRTY: boolean = typeof __BUILD_DIRTY__ === 'boolean' ? __BUILD_DIRTY__ : false;
