import { useEffect, useState } from "react";

// Dates are the person's local calendar days as "2026-12-19" strings.
const pad = (n: number) => String(n).padStart(2, "0");

export const toDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parse = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export function addDays(date: string, n: number) {
  const d = parse(date);
  d.setDate(d.getDate() + n);
  return toDate(d);
}

// Monday = 0
export const weekday = (date: string) => (parse(date).getDay() + 6) % 7;

export function monthDates(month: string) {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(y, m, 0).getDate();
  return Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`);
}

export const longDate = (date: string) =>
  parse(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export const monthName = (month: string) =>
  parse(`${month}-01`).toLocaleDateString("en-GB", { month: "long" });

export const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Today's date, kept current across midnight and when the app comes back.
export function useToday() {
  const [today, setToday] = useState(() => toDate(new Date()));
  useEffect(() => {
    const check = () => setToday(toDate(new Date()));
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}
