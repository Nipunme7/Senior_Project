/**
 * One undo snapshot per section edit session.
 * First change (or switching sections) should push; later keystrokes in the
 * same drawer should not. Save / undo / tab switch clear the checkpoint so
 * the next session can snapshot again.
 */
export function shouldPushSectionDraftUndo(
  checkpointSectionId: string | null,
  sectionId: string,
): boolean {
  return checkpointSectionId !== sectionId;
}
