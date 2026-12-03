import { useEffect, type RefObject } from 'react';

export function isPageShortcut(event: KeyboardEvent): boolean {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey
  )
    return false;

  const { target } = event;
  return (
    !(target instanceof Element) ||
    target.closest(
      'input, textarea, select, [contenteditable], [role="dialog"], [role="menu"], [role="listbox"], [role="combobox"]',
    ) === null
  );
}

export function useSearchShortcut(
  inputRef: RefObject<HTMLInputElement | null>,
) {
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key !== '/' || !isPageShortcut(event)) return;
      const input = inputRef.current;
      if (input === null || input.disabled) return;
      event.preventDefault();
      input.focus();
    }

    window.addEventListener('keydown', focusSearch);
    return () => {
      window.removeEventListener('keydown', focusSearch);
    };
  }, [inputRef]);
}
