// lint-staged auto-discovers this file and runs tasks from the repo root.
// The function form ignores the staged filenames: `tsc --noEmit` needs to
// run against the whole tsconfig project, not a file subset, or it silently
// stops checking anything outside the staged files.
const config = {
  '*.{ts,tsx}': () => ['bun run typecheck', 'bun run lint'],
};

export default config;
