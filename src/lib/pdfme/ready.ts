// PDFMe has no event for this. It shows its own spinner first, and then either the pages, each
// with a background image in its style, or an error message.
const isReady = (container: HTMLElement) =>
  container.querySelector('[style*="background-image"], .ant-result') !== null;

/** Calls `onReady` once PDFMe shows its pages. Returns a function that stops waiting. */
export function onPdfmeReady(container: HTMLElement, onReady: () => void) {
  const finish = () => {
    stop();
    onReady();
  };
  const observer = new MutationObserver(() => {
    if (isReady(container)) finish();
  });
  observer.observe(container, { childList: true, subtree: true });
  // If a PDFMe update changes its markup, the loading state must still end.
  const timeout = setTimeout(finish, 15_000);
  const stop = () => {
    observer.disconnect();
    clearTimeout(timeout);
  };
  return stop;
}
