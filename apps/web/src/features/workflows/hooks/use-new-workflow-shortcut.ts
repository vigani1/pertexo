import { useEffect, useEffectEvent } from 'react';
import { isPageShortcut } from '@/lib/hooks/use-search-shortcut';

export function useNewWorkflowShortcut(onCreate: (() => void) | undefined) {
  const create = useEffectEvent((event: KeyboardEvent) => {
    if (
      onCreate === undefined ||
      event.key.toLowerCase() !== 'n' ||
      !isPageShortcut(event)
    )
      return;
    event.preventDefault();
    onCreate();
  });
  useEffect(() => {
    function listen(event: KeyboardEvent) {
      create(event);
    }
    window.addEventListener('keydown', listen);
    return () => {
      window.removeEventListener('keydown', listen);
    };
  }, []);
}
