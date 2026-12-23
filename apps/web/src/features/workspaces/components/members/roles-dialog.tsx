import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { buttonVariants } from '@/components/ui/button-variants';
import { withArticle, type WorkspaceRole } from '../../model/workspace-roles';
import { RolesMatrix } from './roles-matrix';

/** What each role can do, side by side, over the page it was opened from. */
export function RolesDialog({
  open,
  yourRole,
  onClose,
}: Readonly<{ open: boolean; yourRole: WorkspaceRole; onClose: () => void }>) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogTitle>What each role can do</DialogTitle>
        <DialogDescription className="mb-4">
          You’re {withArticle(yourRole)}. Your column is highlighted.
        </DialogDescription>
        <RolesMatrix yourRole={yourRole} />
        <DialogFooter className="mt-5">
          <DialogClose className={buttonVariants({ variant: 'outline' })}>
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
