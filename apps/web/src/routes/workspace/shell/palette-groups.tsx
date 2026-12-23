import type {
  CommandGroup,
  CommandItem,
} from '@/components/patterns/command-palette';
import { HELP_LINKS } from '@/lib/help/guides';
import { BookOpenIcon } from 'lucide-react';

// What an empty search offers: the everyday starts, then recent workflows.
const FIRST_ACTIONS = ['new-workflow', 'invite-people'];
const FIRST_PLACES = ['workflows', 'runs', 'inbox'];
const RECENT_WORKFLOWS_SHOWN = 3;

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
    ? actions.filter((action) => FIRST_ACTIONS.includes(action.id))
    : actions;
  if (shownActions.length > 0)
    groups.push({ label: 'Actions', items: shownActions });
  const shownPlaces = initial
    ? places.filter((place) => FIRST_PLACES.includes(place.id))
    : places;
  groups.push({ label: 'Go to', items: shownPlaces });
  if (workflowItems.length > 0)
    groups.push({
      label: 'Workflows',
      items: initial
        ? workflowItems.slice(0, RECENT_WORKFLOWS_SHOWN)
        : workflowItems,
    });
  if (!initial)
    groups.push(
      { label: 'Help', items: HELP_ITEMS },
      { label: 'Account', items: accountItems },
    );
  return groups;
}
