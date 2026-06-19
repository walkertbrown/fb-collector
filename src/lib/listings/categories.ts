export const CATEGORIES = [
  "Comics",
  "Toys",
  "Trading Cards",
  "Sports Cards",
] as const;

export type Category = (typeof CATEGORIES)[number];
