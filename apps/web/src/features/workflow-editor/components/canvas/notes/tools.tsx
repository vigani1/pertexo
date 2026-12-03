import { noteTextStart } from '@/features/workflow-drafts/public';
import { noteElementId } from './canvas-note-identity';
import { useRef, useState, type RefObject } from 'react';
import { useReactFlow } from '@xyflow/react';
import { ListIcon, StickyNoteIcon } from 'lucide-react';
import {
  WORKFLOW_NOTE_LIMITS as limits,
  type WorkflowNote,
} from '@pertexo/workflow-model';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useEditorStore } from '../../../model/state/context';
import {
  CANVAS_COVER_ATTRIBUTE,
  inset,
  revealedViewport,
} from '../../../model/canvas/framing';
import { boundedNotePosition } from '../../../model/notes/note-commands';
import { NoteForm } from './form';
import { useNoteActions } from '../../../hooks/canvas/use-notes-actions';
import { readCanvasArea } from '../../../hooks/canvas/use-framing';

type NoteToolsProps = Readonly<{
  editable: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
}>;

export function NoteTools({ editable, containerRef }: NoteToolsProps) {
  const notes = useEditorStore((state) => state.graph.notes);
  const count = notes?.length ?? 0;
  const addTrigger = useRef<HTMLButtonElement>(null);
  const listTrigger = useRef<HTMLButtonElement>(null);
  const [candidate, setCandidate] =
    useState<Readonly<{ note: WorkflowNote; mode: 'add' | 'edit' }>>();
  const flow = useReactFlow();
  const actions = useNoteActions();
  if (!editable) return null;
  function returnToToolbar() {
    const trigger = candidate?.mode === 'edit' ? listTrigger : addTrigger;
    setCandidate(undefined);
    requestAnimationFrame(() => {
      (trigger.current ?? addTrigger.current)?.focus({ preventScroll: true });
    });
  }
  function add() {
    const area = readCanvasArea(containerRef.current);
    if (area === undefined) return;
    const centre = flow.screenToFlowPosition({
      x: area.screenOrigin.x + area.x + area.width / 2,
      y: area.screenOrigin.y + area.y + area.height / 2,
    });
    const nodes = flow.getNodes();
    const bounds = flow.getNodesBounds(nodes);
    setCandidate({
      mode: 'add',
      note: {
        id: crypto.randomUUID(),
        text: '',
        position: boundedNotePosition({
          x: centre.x - limits.defaultWidth / 2,
          y:
            nodes.length === 0
              ? centre.y - limits.defaultHeight / 2
              : Math.max(
                  centre.y - limits.defaultHeight / 2,
                  bounds.y + bounds.height + 32,
                ),
        }),
        size: { width: limits.defaultWidth, height: limits.defaultHeight },
        color: 'neutral',
      },
    });
  }
  return (
    <div
      role="toolbar"
      aria-label="Canvas tools"
      className="pointer-events-auto relative flex w-fit items-center"
      {...{ [CANVAS_COVER_ATTRIBUTE]: '' }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              ref={addTrigger}
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Add note"
              disabled={count >= limits.count}
              onClick={add}
            />
          }
        >
          <StickyNoteIcon data-icon="inline-start" />
          <span>Add note</span>
        </TooltipTrigger>
        <TooltipContent>
          {count >= limits.count
            ? `The canvas has ${String(limits.count)} notes. Remove one to add another.`
            : 'Add a canvas note'}
        </TooltipContent>
      </Tooltip>
      {count === 0 ? null : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                ref={listTrigger}
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Canvas notes"
              />
            }
          >
            <ListIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" className="max-w-72">
            {(notes ?? []).map((note) => (
              <DropdownMenuItem
                key={note.id}
                onClick={() => {
                  setCandidate({ note, mode: 'edit' });
                }}
                className="min-h-11"
              >
                <StickyNoteIcon aria-hidden="true" />
                <span className="truncate">
                  {noteTextStart(note.text) || 'Untitled note'}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {candidate === undefined ? null : (
        <NoteForm
          key={candidate.note.id}
          mode={candidate.mode}
          note={candidate.note}
          onClose={returnToToolbar}
          {...(candidate.mode === 'edit'
            ? {
                onRemove: () => {
                  actions.remove(candidate.note);
                  returnToToolbar();
                },
              }
            : {})}
          onApply={(note) => {
            if (candidate.mode === 'edit') {
              actions.update(note);
              returnToToolbar();
            } else if (actions.add(note)) {
              setCandidate(undefined);
              const area = readCanvasArea(containerRef.current);
              if (area !== undefined) {
                const next = revealedViewport(
                  { ...note.position, ...note.size },
                  inset(area, 24),
                  flow.getViewport(),
                );
                if (next !== undefined)
                  void flow.setViewport(next, { duration: 0 });
              }
              window.requestAnimationFrame(() =>
                document.getElementById(noteElementId(note.id))?.focus(),
              );
            }
          }}
        />
      )}
    </div>
  );
}
