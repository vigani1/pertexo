# Add notes to the workflow canvas

Use canvas notes to explain decisions, document expectations, or leave
instructions for the next person who edits a workflow.

## Add a note where someone will need it

1. Open the workflow in the editor. In the canvas toolbar below the header,
   choose **Add note**.
2. In **Note**, write what the next editor should know. For example:

   ```markdown
   ## Before sending the order

   Use order PX-1042 for a test. Confirm stock is available before asking the
   warehouse to ship. The test order is for Sam.
   ```

3. Pick a **Color** if you want related notes to look alike. Choose **Add note**
   in the form. The note appears below any existing steps, or near the center of an empty
   canvas, and saves with the draft.
4. Drag the note by its header to put it beside the relevant steps. Move the
   pointer over it or focus it to reveal its resize handles.

Use headings, bold, italic, lists, quotes, code, and ordinary links. Links open
in a new tab. Images and raw HTML are unavailable. Deeply nested formatting may
display as plain text. You can still edit the original Markdown.

## Edit, move, or remove a note

| What you want to do                              | What to use                                                                                              |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Change the text or color                         | Choose **Edit note**, or double-click the note text. Choose **Save note** when finished.                 |
| Reach an off-screen note or set exact dimensions | Open **Canvas notes** next to **Add note**, select the note, and expand **Position and size**.           |
| Move or resize with the keyboard                 | Focus the note. Arrow keys move it by 10 canvas pixels. Hold Shift to resize instead.                    |
| Edit or save with the keyboard                   | Press Enter on the focused note to edit it. Press Ctrl+Enter or Command+Enter in the form to save.       |
| Remove a note                                    | Choose **Delete note**, or press Delete or Backspace on the focused note. Use **Undo** to bring it back. |

Moving a note leaves the steps in place. Viewers can read notes and editors can
change them. Use [workflow comments](collaboration.md) when you want a
discussion or to mention someone.

## Where notes go

Publishing includes the notes in that version. A change only to notes can
produce a new version, and version comparisons can show the changed notes. Notes
have no effect on which steps run or whether a pinned sample is valid. Restore,
duplicate, export, import, and promotion preserve the notes that belong to the
selected graph. Include only information you would share with anyone who can
read that workflow.

## Limits

| Item               | Limit                                                                        |
| ------------------ | ---------------------------------------------------------------------------- |
| Notes per workflow | 100                                                                          |
| Text per note      | 4,000 characters                                                             |
| Size               | Starts at 320 × 200 canvas pixels. Minimum 200 × 120, maximum 1,200 × 1,200. |
| Position           | Within ±100,000 canvas pixels on each axis.                                  |

If **Add note** is unavailable because the workflow already has 100 notes,
remove one before adding another. If a note is hard to reach, use **Canvas
notes** to open its edit form without moving around the canvas.

## Next

- [Work with comments and presence](collaboration.md)
- [Use pinned samples](pinned-samples.md)
- [Copy or export a workflow](templates.md)
