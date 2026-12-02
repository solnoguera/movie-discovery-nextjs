// In-app navigation flag for the detail page's Back button (D13).
// Module state, not sessionStorage: a full reload re-evaluates the module and
// resets it, which is exactly "the visitor didn't arrive by navigating here".
// Exposed through functions because importers can't reassign an exported `let`.

let inAppHistory = false;

/** Called by NavigationTracker when the pathname changes after first load. */
export function markInAppNavigation(): void {
  inAppHistory = true;
}

export function hasInAppHistory(): boolean {
  return inAppHistory;
}
