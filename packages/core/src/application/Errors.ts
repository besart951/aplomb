export const AppErrorKind = {
  NotFound: "notFound",
  EmptyTitle: "emptyTitle",
  ActiveQuestLimit: "activeQuestLimit",
  InvalidColor: "invalidColor",
} as const;
export type AppErrorKind = (typeof AppErrorKind)[keyof typeof AppErrorKind];

export type AppError =
  | { readonly kind: typeof AppErrorKind.NotFound; readonly id: string }
  | { readonly kind: typeof AppErrorKind.EmptyTitle }
  | { readonly kind: typeof AppErrorKind.ActiveQuestLimit; readonly limit: number }
  | { readonly kind: typeof AppErrorKind.InvalidColor; readonly value: string };
