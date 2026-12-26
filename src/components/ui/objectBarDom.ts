/** Whether an event target is in the ObjectBar: a stage that ends field edits on press leaves those alone. */
export function isInObjectBar(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[data-object-bar]') !== null;
}
