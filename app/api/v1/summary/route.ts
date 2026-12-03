import { api, apiTimeZone, json } from "@/lib/api";
import { addDays, todayIn } from "@/lib/dates";
import { getCounterSummaries } from "@/lib/habits";
import { listExercises, listMoods, listWaists, listWeights, listWorkouts } from "@/lib/queries";

/** GET /api/v1/summary: quick context for every tracker. */
export const GET = api(async () => {
  const tz = apiTimeZone();
  const today = todayIn(tz);
  const [exercises, workouts, weights, waists, moods, counters] = await Promise.all([
    listExercises(),
    listWorkouts({ limit: 10 }),
    listWeights({ from: addDays(today, -30) }),
    listWaists({ from: addDays(today, -90) }),
    listMoods({ from: addDays(today, -14) }),
    getCounterSummaries(today),
  ]);
  return json({
    today,
    timeZone: tz,
    exercises,
    recentWorkouts: workouts,
    recentWeights: weights.slice(-14),
    recentWaists: waists.slice(-10),
    recentMoods: moods,
    counters,
  });
});
