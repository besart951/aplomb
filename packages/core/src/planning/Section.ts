import type { Task } from "../domain/Task.ts";

export const Section = {
  QuestWork: "questWork",
  Bonus: "bonus",
} as const;
export type Section = (typeof Section)[keyof typeof Section];

export class Sections {
  static of(task: Task): Section {
    return task.isQuestWork() ? Section.QuestWork : Section.Bonus;
  }
}
