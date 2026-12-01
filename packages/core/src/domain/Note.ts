/** FR-24: rich-text note of a task (HTML from the editor). Id equals the task id. */
export interface NoteSnapshot {
  readonly id: string;
  readonly html: string;
  readonly updatedAt: number;
}
