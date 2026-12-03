import { api, json } from "@/lib/api";
import { listExercises, listWeights, listWorkouts } from "@/lib/queries";

/** GET /api/v1/summary — quick context: exercises, last 10 workouts, last 14 weight entries. */
export const GET = api(async () => {
  const [exercises, workouts, weights] = await Promise.all([listExercises(), listWorkouts({ limit: 10 }), listWeights()]);
  return json({ exercises, recentWorkouts: workouts, recentWeights: weights.slice(-14) });
});
