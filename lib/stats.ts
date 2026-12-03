import { addDays } from "./dates";

type Point = { date: string; value: number };

/** Trailing moving average over `windowDays` calendar days (not N entries). Points must be sorted. */
export function movingAverage(points: Point[], windowDays: number): Point[] {
  return points.map((p, i) => {
    const from = addDays(p.date, -(windowDays - 1));
    let sum = 0;
    let n = 0;
    for (let j = i; j >= 0 && points[j].date >= from; j--) {
      sum += points[j].value;
      n++;
    }
    return { date: p.date, value: Math.round((sum / n) * 100) / 100 };
  });
}
