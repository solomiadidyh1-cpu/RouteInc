
import { fetchPedestrianWays } from "./services/openStreetMap.js";

import { buildPedestrianGraph } from "./utils/graph.js";

import { findAccessiblePath } from "./utils/pathfinding.js";

async function test() {
  console.log("Завантажуємо дані OSM...");

  const ways = await fetchPedestrianWays();

  console.log("Отримано ділянок:", ways.length);

  const graph = buildPedestrianGraph(ways);

  console.log("Граф побудовано:", graph.statistics);

  // Початкова та кінцева вершини
  const firstWay = ways[0];

  const startId = `osm_${firstWay.geometry[0].id}`;

  const endId = `osm_${
    firstWay.geometry[firstWay.geometry.length - 1].id
  }`;

  console.log("\nСтарт:", startId);
  console.log("Фініш:", endId);

  // Профілі доступності
  const profiles = [
    "wheelchair",
    "limited",
    "standard",
  ];

  // Порівняння результатів
  for (const profile of profiles) {
    const result = findAccessiblePath(
      graph,
      startId,
      endId,
      profile
    );

    console.log("\n================================");
    console.log("ПРОФІЛЬ:", profile);
    console.log("================================");

    console.log("Статус:", result.status);

    if (result.status !== "success") {
      console.log("Маршрут не знайдено:", result.message);
      continue;
    }

    console.log(
      "Відстань:",
      result.distance.toFixed(2),
      "м"
    );

    console.log(
      "Вартість:",
      result.cost.toFixed(2)
    );

    console.log(
      "Вершин маршруту:",
      result.path.length
    );

    console.log(
      "Оцінка доступності:",
      result.accessibility
    );

    console.log(
      "Перевірено ребер:",
      result.statistics.checkedEdges
    );

    console.log(
      "Заблоковано ребер:",
      result.statistics.blockedEdges
    );

    console.log("\nДЕТАЛІ ДІЛЯНОК:");

    result.segments.forEach((segment, index) => {
      console.log(`\nДілянка ${index + 1}`);

      console.log("Назва:", segment.name);

      console.log(
        "Відстань:",
        segment.distance.toFixed(2),
        "м"
      );

      console.log(
        "Статус:",
        segment.evaluation.status
      );

      console.log(
        "Штраф:",
        segment.evaluation.penalty
      );

      console.log(
        "Причини:",
        segment.evaluation.reasons
      );
    });
  }
}

test().catch((error) => {
  console.error("Помилка тестування:", error);
});
