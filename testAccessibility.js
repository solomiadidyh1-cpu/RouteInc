import {
  evaluateSegment,
  calculateSegmentCost,
} from "./utils/accessibility.js";

// Тестова ділянка маршруту
const segment = {
  highway: "footway",
  surface: "asphalt",
  smoothness: "good",
  incline: "3%",
  wheelchair: "yes",
  ramp: "yes",
};

// Оцінюємо ділянку для крісла колісного
const evaluation = evaluateSegment(
  segment,
  "wheelchair",
  {
    avoidStairs: true,
    preferRamps: true,
    avoidSteep: true,
    preferSmooth: true,
  }
);

console.log("Результат оцінювання:", evaluation);

// Розраховуємо вартість проходження 100 метрів
const cost = calculateSegmentCost(100, evaluation);

console.log("Вартість ділянки:", cost);