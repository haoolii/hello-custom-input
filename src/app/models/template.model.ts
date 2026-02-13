export type TemplatePart =
  | { type: 'text'; value: string }
  | { type: 'field'; name: string };

export interface CaseItem {
  [key: string]: string;
}
