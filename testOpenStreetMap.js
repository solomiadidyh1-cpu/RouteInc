
import {
  fetchPedestrianWays,
} from "./services/openStreetMap.js";

import {
  buildPedestrianGraph,
  analyzeConnectivity,
} from "./utils/graph.js";

async function testGraph() {
  try {
    console.log("Завантажуємо пішохідні ділянки Львова...");

    const ways = await fetchPedestrianWays();
console.log(
  "Приклад геометрії:",
  ways[0]?.geometry.slice(0, 3)
);
    console.log("Отримано ділянок:", ways.length);

    console.log("\nБудуємо граф...");

    const graph = buildPedestrianGraph(ways);

      
      
      
    console.log("\nСТАТИСТИКА ГРАФА:");

    console.log("Кількість ділянок:", graph.statistics.ways);
    console.log("Кількість вершин:", graph.statistics.nodes);
    console.log("Кількість ребер:", graph.statistics.edges);

    const connectivity = analyzeConnectivity(graph);

    console.log("\nЗВ'ЯЗНІСТЬ ГРАФА:");

    console.log(
      "Кількість компонентів:",
      connectivity.count
    );

    console.log(
      "Вершин у найбільшій компоненті:",
      connectivity.largest
    );

    console.log(
      "Розміри перших компонентів:",
      connectivity.sizes.slice(0, 10)
    );

    // Виводимо перші 5 ребер
    console.log("\nПРИКЛАДИ РЕБЕР:");

    graph.edges.slice(0, 5).forEach((edge, index) => {
      console.log(`\nРебро №${index + 1}`);

      console.log("Вулиця:", edge.name);
      console.log("OSM ID:", edge.wayId);
      console.log("Відстань:", edge.distance.toFixed(2), "м");
      console.log("Початок:", edge.from);
      console.log("Кінець:", edge.to);
    });

  } catch (error) {
    console.error("Помилка побудови графа:", error.message);
  }
}

testGraph();
