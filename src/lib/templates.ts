import type { Control } from "../../convex/lib/rules";

export type Form = {
  name: string;
  colour: string;
  control: Control;
  target: string;
  unit: string;
  parts: string[];
  days: number[];
};

export const SWATCHES = ["#3d5bd9", "#e07a5f", "#4f9468", "#22264a", "#8b5fbf", "#2f8f9d"];
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS = [0, 1, 2, 3, 4];

export const TEMPLATES: { label: string; form: Partial<Form> }[] = [
  { label: "Take vitamins", form: { name: "Take vitamins", control: "tap", colour: SWATCHES[0] } },
  {
    label: "Drink water",
    form: {
      name: "Drink water",
      control: "count",
      target: "6",
      unit: "glasses",
      colour: SWATCHES[5],
    },
  },
  {
    label: "Walk",
    form: { name: "Walk", control: "amount", target: "8000", unit: "steps", colour: SWATCHES[2] },
  },
  {
    label: "Skincare, morning and night",
    form: { name: "Skincare", control: "parts", parts: ["Morning", "Night"], colour: SWATCHES[1] },
  },
  {
    label: "Work out",
    form: { name: "Work out", control: "hold", days: [0, 2, 4], colour: SWATCHES[3] },
  },
  {
    label: "Read",
    form: { name: "Read", control: "amount", target: "10", unit: "pages", colour: SWATCHES[4] },
  },
  { label: "Meditate", form: { name: "Meditate", control: "hold", colour: SWATCHES[2] } },
];
