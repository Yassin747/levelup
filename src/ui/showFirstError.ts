/** Waits for the messages to appear, then brings the first one into view. */
export function showFirstError(form: HTMLFormElement | null) {
  requestAnimationFrame(() =>
    form?.querySelector('.error')?.closest('.field')?.scrollIntoView({ block: 'center' }),
  );
}
