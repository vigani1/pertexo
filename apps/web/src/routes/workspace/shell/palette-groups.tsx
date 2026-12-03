import type {
  CommandGroup,
  CommandItem,
} from '@/components/patterns/command-palette';
import { HELP_LINKS } from '@/lib/help/guides';
import { BookOpenIcon } from 'lucide-react';

const HELP_ITEMS: readonly CommandItem[] = [
  {
    id: 'help-first-workflow',
    label: 'Guide: your first workflow',
    keywords: 'help docs getting started tutorial',
    icon: <BookOpenIcon />,
    onSelect: () => {
      window.open(HELP_LINKS.firstWorkflow, '_blank', 'noopener');
    },
  },
  {
    id: 'help-guides',
    label: 'All guides',
    keywords: 'help docs documentation',
    icon: <BookOpenIcon />,
    onSelect: () => {
      window.open(HELP_LINKS.allGuides, '_blank', 'noopener');
    },
  },
  {
    id: 'help-glossary',
    label: 'Glossary',
    keywords: 'help terms words meaning',
    icon: <BookOpenIcon />,
    onSelect: () => {
      window.open(HELP_LINKS.glossary, '_blank', 'noopener');
    },
  },
];

export function workspaceCommandGroups({
  initial,
  actions,
  places,
  workflowItems,
  accountItems,
}: Readonly<{
  initial: boolean;
  actions: CommandItem[];
  places: CommandItem[];
  workflowItems: CommandItem[];
  accountItems: CommandItem[];
}>): CommandGroup[] {
  const groups: CommandGroup[] = [];
  const shownActions = initial
    ? actions.filter((action) => action.id === 'invite-people')
    : actions;
  if (shownActions.length > 0)
    groups.push({ label: 'Actions', items: shownActions });
  const shownPlaces = initial
    ? ['team', 'workflows', 'runs'].flatMap((id) =>
        places.filter((place) => place.id === id),
      )
    : places;
  groups.push({ label: 'Go to', items: shownPlaces });
  if (workflowItems.length > 0)
    groups.push({
      label: 'Workflows',
      items: initial ? workflowItems.slice(0, 1) : workflowItems,
    });
  if (!initial)
    groups.push(
      { label: 'Help', items: HELP_ITEMS },
      { label: 'Account', items: accountItems },
    );
  return groups;
}
