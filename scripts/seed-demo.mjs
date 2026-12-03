// Seeds ~6 months of fake data through the API. For local development only.
// Usage: BASE_URL=http://localhost:3000 API_TOKEN=... node scripts/seed-demo.mjs
const base = process.env.BASE_URL ?? "http://localhost:3000";
const token = process.env.API_TOKEN;
if (!token) throw new Error("API_TOKEN is required");

let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const today = new Date().toISOString().slice(0, 10);
const start = addDays(today, -180);

const workouts = [];
const weights = [];
for (let i = 0; i <= 180; i++) {
  const date = addDays(start, i);
  const p = i / 180; // progress 0..1
  if (rand() < 0.45) {
    const ex = [];
    const pu = Math.round(12 + p * 12 + rand() * 3);
    ex.push({ name: "Push-ups", sets: [pu, pu, Math.max(5, pu - 3 - Math.round(rand() * 3))] });
    if (rand() < 0.6) {
      const pl = Math.round(3 + p * 6 + rand() * 1.5);
      ex.push({ name: "Pull-ups", sets: [pl, pl - 1, Math.max(1, pl - 2)] });
    }
    if (rand() < 0.5) {
      const sq = Math.round(20 + p * 15 + rand() * 5);
      ex.push({ name: "Squats", sets: [sq, sq] });
    }
    if (rand() < 0.7) {
      const t = Math.round((45 + p * 60 + rand() * 15) / 5) * 5;
      ex.push({ name: "Plank", kind: "time", sets: [t, Math.round(t * 0.8)] });
    }
    workouts.push({ date, exercises: ex });
  }
  if (rand() < 0.75) {
    weights.push({ date, kg: Math.round((80.5 - p * 3.2 + Math.sin(i / 4) * 0.4 + (rand() - 0.5) * 0.9) * 10) / 10 });
  }
}

const post = async (path, body) => {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
};
await post("/api/v1/workouts", { workouts });
await post("/api/v1/weight", { entries: weights });
console.log(`Seeded ${workouts.length} workouts and ${weights.length} weight entries.`);
