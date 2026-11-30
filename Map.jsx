import { useEffect, useState, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Polyline,
  useMapEvents,
  useMap,
} from "react-leaflet";
import {
  ArrowLeft,
  Search,
  MapPin,
  Navigation,
  LocateFixed,
  Accessibility,
  Footprints,
  Route,
  Clock3,
  LoaderCircle,
} from "lucide-react";
import {
  fetchPedestrianWays,
  createRouteBBox
} from "./services/openStreetMap";

import { buildPedestrianGraph } from "./utils/graph";

import { findAlternativePaths } from "./utils/pathfinding";
import "leaflet/dist/leaflet.css";
import "./Map.css";

const LVIV = [49.8397, 24.0297];
const TOURIST_PLACES = [
  {
    id: "tustan",
    name: "Тустань",
    lat: 49.19159,
    lng: 23.40964,
  },
  {
    id: "olesko",
    name: "Олеський замок",
    lat: 49.96838,
    lng: 24.90094,
  },
  {
    id: "kamianka",
    name: "Водоспад Кам'янка",
    lat: 49.03360,
    lng: 23.56420,
  },
];

// Максимальна відстань від обраної точки до вершини графа
const MAX_SNAP_DISTANCE = 250;
// Назви характеристик, яких може бракувати в OpenStreetMap

// Відстань між двома географічними координатами в метрах
function calculateGeoDistance(a, b) {
  const R = 6371000;

  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const deltaLat = ((b.lat - a.lat) * Math.PI) / 180;

  const lonA = a.lng ?? a.lon;
  const lonB = b.lng ?? b.lon;

  const deltaLon = ((lonB - lonA) * Math.PI) / 180;

  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLon / 2) ** 2;

  return 2 * R * Math.atan2(
    Math.sqrt(haversine),
    Math.sqrt(1 - haversine)
  );
}

// Пошук найближчої вершини графа до обраної точки
// function findNearestNode(graph, point) {
//   let nearestNode = null;
//   let minDistance = Infinity;

//   for (const [nodeId, node] of graph.nodes.entries()) {
//     const distance = calculateGeoDistance(point, node);

//     if (distance < minDistance) {
//       minDistance = distance;
//       nearestNode = {
//         id: nodeId,
//         node,
//         distance,
//       };
//     }
//   }

//   if (!nearestNode || nearestNode.distance > MAX_SNAP_DISTANCE) {
//     return null;
//   }

//   return nearestNode;
// }

function findNearestNode(graph, point) {
  let nearestNode = null;

  for (const [nodeId, node] of graph.nodes.entries()) {
    const distance = calculateGeoDistance(point, node);

    if (!nearestNode || distance < nearestNode.distance) {
      nearestNode = {
        id: nodeId,
        ...node,
        distance,
      };
    }
  }

  console.log("Перевірка прив'язки точки:", {
    inputPoint: point,
    nearestNode,
    maxSnapDistance: MAX_SNAP_DISTANCE,
  });

  if (!nearestNode || nearestNode.distance > MAX_SNAP_DISTANCE) {
    return null;
  }

  return nearestNode;
}

function MapClickHandler({ onSelect, enabled }) {
  useMapEvents({
    click(event) {
      if (!enabled) return;

      onSelect([event.latlng.lat, event.latlng.lng]);
    },
  });

  return null;
}

function FitRoute({ coordinates, activeRouteIndex }) {
  const map = useMap();

  useEffect(() => {
    if (!coordinates || coordinates.length < 2) return;

    const validCoordinates = coordinates.filter(
      (point) =>
        Array.isArray(point) &&
        point.length === 2 &&
        Number.isFinite(Number(point[0])) &&
        Number.isFinite(Number(point[1]))
    );

    if (validCoordinates.length < 2) {
      console.error("Некоректні координати маршруту:", coordinates);
      return;
    }

    const timer = setTimeout(() => {
      map.invalidateSize();

      map.fitBounds(validCoordinates, {
        padding: [50, 50],
        maxZoom: 17,
        animate: true,
        duration: 1,
      });

      console.log("Карта центрована за маршрутом:", {
        start: validCoordinates[0],
        end: validCoordinates[validCoordinates.length - 1],
        points: validCoordinates.length,
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [coordinates, activeRouteIndex, map]);

  return null;
}

function SearchField({
  label,
  value,
  onChange,
  onSelect,
  placeholder,
  results,
  loading,
}) {
  return (
    <div className="search-field">
      <label>{label}</label>

      <div className="search-input-wrap">
        <Search size={17} />

        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />

        {loading && <LoaderCircle className="spin" size={17} />}
      </div>

      {results.length > 0 && (
        <div className="search-results">
          {results.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={() => onSelect(item)}
            >
              <MapPin size={16} />
              <span>{item.display_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MapScreen({ onBack }) {
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);

  const [startQuery, setStartQuery] = useState("");
  const [endQuery, setEndQuery] = useState("");

  const [activeField, setActiveField] = useState("start");

  const [results, setResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [routeData, setRouteData] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");
// Усі знайдені альтернативні маршрути
const [routeAlternatives, setRouteAlternatives] = useState([]);

// Індекс активного маршруту
const [activeRouteIndex, setActiveRouteIndex] = useState(0);
    const [mapSelection, setMapSelection] = useState(false);
    // Кеш графа, щоб не завантажувати OSM при кожному маршруті
const graphRef = useRef(null);


// Профіль користувача
const [profile, setProfile] = useState("wheelchair");

// Параметри доступності
const [accessibility, setAccessibility] = useState({
  avoidStairs: true,
  preferRamps: true,
  avoidSteep: true,
  preferSmooth: true,
});

function updateAccessibility(key) {
  setAccessibility((previous) => ({
    ...previous,
    [key]: !previous[key],
  }));

  setRouteData(null);
  setRouteAlternatives([]);
setActiveRouteIndex(0);
}
  // Пошук адрес через OpenStreetMap Nominatim
  useEffect(() => {
    const query =
      activeField === "start" ? startQuery : endQuery;

    if (query.trim().length < 3) {
      setResults([]);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);

        const params = new URLSearchParams({
          q: query,
          format: "jsonv2",
          addressdetails: "1",
          limit: "5",
          countrycodes: "ua",
          "accept-language": "uk",
          viewbox: "22.6,50.6,25.5,48.7",
          bounded: "1",
        });

        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Не вдалося виконати пошук");
        }

        const data = await response.json();
        setResults(data);
      } catch (error) {
        if (error.name !== "AbortError") {
          setResults([]);
          console.error(error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 1100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [startQuery, endQuery, activeField]);

  // Вибір адреси з результатів пошуку
  function selectAddress(item) {
    const point = {
      lat: Number(item.lat),
      lng: Number(item.lon),
      name: item.display_name,
    };

    if (activeField === "start") {
      setStart(point);
      setStartQuery(item.display_name);
      setActiveField("end");
    } else {
      setEnd(point);
      setEndQuery(item.display_name);
    }

    setResults([]);
    setRouteData(null);
    setRouteError("");
  }

  // Вибір точки безпосередньо на карті
  function handleMapSelect(coords) {
    const point = {
      lat: coords[0],
      lng: coords[1],
      name: `${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}`,
    };

    if (activeField === "start") {
      setStart(point);
      setStartQuery(point.name);
      setActiveField("end");
    } else {
      setEnd(point);
      setEndQuery(point.name);
      setMapSelection(false);
    }

    setRouteData(null);
    setRouteError("");
    setResults([]);
  }

  function swapPoints() {
    const oldStart = start;
    const oldEnd = end;

    setStart(oldEnd);
    setEnd(oldStart);

    setStartQuery(oldEnd?.name || "");
    setEndQuery(oldStart?.name || "");

    setRouteData(null);
  }

  // Побудова пішохідного маршруту
// Побудова маршруту за допомогою алгоритму A*
// Побудова пішохідного маршруту за допомогою алгоритму A*



async function buildRoute() {
  if (!start || !end) {
    setRouteError("Спочатку виберіть початкову та кінцеву точки.");
    return;
  }

  setRouteLoading(true);
  setRouteError("");
  setRouteData(null);
  setRouteAlternatives([]);
  setActiveRouteIndex(0);

  try {
    // 1. Формуємо область завантаження між точками.
    const routeBBox = createRouteBBox(start, end, 0.05);

    console.log("Область побудови маршруту:", routeBBox);

    // 2. Завантажуємо пішохідну мережу для цієї області.
    const ways = await fetchPedestrianWays(routeBBox);

    if (!ways || ways.length === 0) {
      throw new Error(
        "У вибраній області не знайдено пішохідних доріг."
      );
    }

    console.log("Отримано ділянок OSM:", ways.length);

    // 3. Будуємо граф.
    const graph = buildPedestrianGraph(ways);

    if (!graph?.nodes || graph.nodes.size === 0) {
      throw new Error(
        "Не вдалося побудувати граф пішохідної мережі."
      );
    }

    graphRef.current = graph;

    console.log("Граф побудовано:", graph.statistics);

    // 4. Прив'язуємо початкову та кінцеву точки до графа.
    const startNode = findNearestNode(graph, start);
    const endNode = findNearestNode(graph, end);

    if (!startNode) {
      throw new Error(
        "Поруч із початковою точкою не знайдено пішохідної ділянки. " +
        "Оберіть точку ближче до наявних пішохідних шляхів."
      );
    }

    if (!endNode) {
      throw new Error(
        "Поруч із кінцевою точкою не знайдено пішохідної ділянки. " +
        "Оберіть точку ближче до наявних пішохідних шляхів."
      );
    }

    console.log("Прив'язка точок:", {
      start: startNode,
      end: endNode,
    });

    // 5. Налаштування доступності.
    const preferences = {
      ...accessibility,
    };

    // 6. Пошук альтернативних маршрутів.
    const result = findAlternativePaths(
      graph,
      startNode.id,
      endNode.id,
      profile,
      preferences
    );

    if (
      !result ||
      result.status !== "success" ||
      !result.routes?.length
    ) {
      throw new Error(
        "Не вдалося знайти маршрут із заданими параметрами доступності."
      );
    }

    console.log(
      "Знайдено альтернативних маршрутів:",
      result.count
    );

    // 7. Підготовка маршрутів для відображення.
    const preparedRoutes = result.routes.map((route, index) => {
      const coordinates = route.path.map((node) => [
        node.lat,
        node.lon,
      ]);

      return {
        ...route,
        index,
        coordinates,
        roadInfo: getRouteRoadInfo(route.segments),
        distance: route.totalDistance,
        duration: route.totalDistance / 1.2,
        totalCost: route.totalCost,
        accessibility: route.accessibility,
        startSnapDistance: startNode.distance,
        endSnapDistance: endNode.distance,
        profile,
        preferences: { ...preferences },
        startName: start.name,
        endName: end.name,
      };
    });

    // 8. Зберігаємо та показуємо маршрути.
    setRouteAlternatives(preparedRoutes);
    setActiveRouteIndex(0);
    setRouteData(preparedRoutes[0]);

    console.log(
      "Підготовлені маршрути:",
      preparedRoutes.map((route) => ({
        type: route.type,
        distance: route.distance,
        totalCost: route.totalCost,
        segments: route.segments.length,
        accessibility: route.accessibility,
      }))
    );
  } catch (error) {
    console.error("Помилка побудови маршруту:", error);

    setRouteError(
      error?.message ||
      "Сталася помилка під час побудови маршруту."
    );
  } finally {
    setRouteLoading(false);
  }
}



// Форматування відстані
  function formatDistance(meters) {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(2)} км`;
    }

    return `${Math.round(meters)} м`;
  }

  function formatDuration(seconds) {
    const minutes = Math.round(seconds / 60);

    if (minutes < 60) {
      return `${minutes} хв`;
    }

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return `${hours} год ${remaining} хв`;
  }


    
    function getRouteRoadInfo(segments = []) {
  const highwayLabels = {
    footway: "Пішохідні доріжки",
    pedestrian: "Пішохідні зони",
    path: "Стежки",
    steps: "Сходи",
    residential: "Житлові вулиці",
    living_street: "Вулиці зі спільним рухом",
    service: "Під'їзні дороги",
    unclassified: "Місцеві дороги",
    tertiary: "Дороги місцевого значення",
    secondary: "Другорядні дороги",
    primary: "Основні дороги",
    track: "Польові та лісові дороги",
    cycleway: "Велосипедні доріжки",
  };

  const surfaceLabels = {
    asphalt: "Асфальт",
    concrete: "Бетон",
    paving_stones: "Бруківка",
    sett: "Кам'яна бруківка",
    gravel: "Гравій",
    fine_gravel: "Дрібний гравій",
    ground: "Ґрунт",
    dirt: "Ґрунтова поверхня",
    grass: "Трава",
    compacted: "Ущільнене покриття",
    unpaved: "Без твердого покриття",
  };

  const highwayTypes = new Set();
  const surfaces = new Set();
  const roadNames = new Set();

  segments.forEach((segment) => {
    const highway = segment.tags?.highway;
    const surface = segment.tags?.surface;
    const name = segment.name?.trim();

    if (highway) {
      highwayTypes.add(
        highwayLabels[highway] || "Інші типи доріг"
      );
    }

    if (surface) {
      surfaces.add(
        surfaceLabels[surface] || "Інший тип покриття"
      );
    }

    if (name && name !== "Без назви") {
      roadNames.add(name);
    }
  });

  return {
    highwayTypes: [...highwayTypes],
    surfaces: [...surfaces],
    roadNames: [...roadNames],
  };
}
   const routeColors = {
  shortest: "#3478c7",
  accessible: "#d58b32",
  balanced: "#8b65bd",
};

const activeRouteColor =
  routeColors[routeData?.type] || "#3478c7"; 
    
  return (
    <div className="planner-page">
      <header className="planner-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={19} />
          <span>На головну</span>
        </button>

        <div className="planner-brand">
          <div className="planner-brand-icon">
            <Accessibility size={23} />
          </div>
          <span>
            inclusive<span>.</span>
            <small>LVIV</small>
          </span>
        </div>

        <div className="planner-header-label">
          <span className="live-dot" />
          НАВІГАЦІЯ ЛЬВОВОМ
        </div>
      </header>

      <main className="planner-layout">
        <aside className="planner-sidebar">
          <div className="planner-heading">
            <span className="planner-kicker">ВАШ МАРШРУТ</span>
            <h1>
              Куди
              <br />
              прямуємо<span>?</span>
            </h1>
            <p>
              Оберіть початок та пункт призначення.
              Ми допоможемо знайти шлях.
            </p>
          </div>

          <div className="route-form">
            <div className="route-fields">
              <div className="route-line">
                <div className="route-point-icon start-point">
                  <span />
                </div>

                <SearchField
                  label="ПОЧАТКОВА ТОЧКА"
                  value={startQuery}
                  onChange={(value) => {
                    setStartQuery(value);
                    setStart(null);
                    setActiveField("start");
                  }}
                  onSelect={selectAddress}
                  placeholder="Звідки вирушаємо?"
                  results={activeField === "start" ? results : []}
                  loading={searchLoading && activeField === "start"}
                />
              </div>

              <button
                className="swap-button"
                onClick={swapPoints}
                title="Поміняти місцями"
              >
                ⇅
              </button>

              <div className="route-point">
                <div className="route-point-icon end-point">
                  <MapPin size={17} />
                </div>

                <SearchField
                  label="КІНЦЕВА ТОЧКА"
                  value={endQuery}
                  onChange={(value) => {
                    setEndQuery(value);
                    setEnd(null);
                    setActiveField("end");
                  }}
                  onSelect={selectAddress}
                  placeholder="Куди прямуємо?"
                  results={activeField === "end" ? results : []}
                  loading={searchLoading && activeField === "end"}
                />
              </div>
            </div>

            <div className="map-pick-info">
              <LocateFixed size={16} />
              <span>
                Або виберіть точки безпосередньо на карті
              </span>
            </div>

            <button
              className={
                mapSelection
                  ? "map-pick-button selected"
                  : "map-pick-button"
              }
              onClick={() => setMapSelection(!mapSelection)}
            >
              <MapPin size={17} />
              {mapSelection
                ? "Вибір на карті активний"
                : "Обрати точку на карті"}
            </button>

            {mapSelection && (
              <div className="selection-hint">
                Натисніть на карту, щоб встановити{" "}
                {activeField === "start"
                  ? "початкову точку"
                  : "кінцеву точку"}.
              </div>
            )}

            <button
              className="build-route-button"
              onClick={buildRoute}
              disabled={!start || !end || routeLoading}
            >
              {routeLoading ? (
                <>
                  <LoaderCircle className="spin" size={19} />
                  Будуємо маршрут...
                </>
              ) : (
                <>
                  Побудувати маршрут
                  <Navigation size={18} />
                </>
              )}
            </button>

            {routeError && (
              <div className="route-error">
                {routeError}
              </div>
            )}
          </div>

<div className="access-settings">
  <div className="settings-heading">
    <div>
      <span className="planner-kicker">ІНДИВІДУАЛЬНІ НАЛАШТУВАННЯ</span>
      <h2>Ваші потреби</h2>
    </div>
    <Accessibility size={23} />
  </div>

  <label className="profile-label">
    ПРОФІЛЬ ПЕРЕСУВАННЯ
  </label>

  <div className="profile-options">
    <button
      className={profile === "wheelchair" ? "profile-option active" : "profile-option"}
      onClick={() => {
        setProfile("wheelchair");
        setRouteData(null);
      }}
    >
      <Accessibility size={21} />
      <span>Крісло колісне</span>
    </button>

    <button
      className={profile === "limited" ? "profile-option active" : "profile-option"}
      onClick={() => {
        setProfile("limited");
        setRouteData(null);
      }}
    >
      <Footprints size={21} />
      <span>Обмежена мобільність</span>
    </button>

    <button
      className={profile === "standard" ? "profile-option active" : "profile-option"}
      onClick={() => {
        setProfile("standard");
        setRouteData(null);
      }}
    >
      <Navigation size={21} />
      <span>Звичайне пересування</span>
    </button>
  </div>

  <div className="settings-divider" />

  <div className="filter-heading">
    <strong>Параметри маршруту</strong>
    <span>Оберіть важливі умови</span>
  </div>

  <div className="access-filter-list">
    <label className="access-filter">
      <span>
        <strong>Уникати сходів</strong>
        <small>Не використовувати сходові ділянки</small>
      </span>
      <input
        type="checkbox"
        checked={accessibility.avoidStairs}
        onChange={() => updateAccessibility("avoidStairs")}
      />
    </label>

    <label className="access-filter">
      <span>
        <strong>Віддавати перевагу пандусам</strong>
        <small>Обирати ділянки з відомими пандусами</small>
      </span>
      <input
        type="checkbox"
        checked={accessibility.preferRamps}
        onChange={() => updateAccessibility("preferRamps")}
      />
    </label>

    <label className="access-filter">
      <span>
        <strong>Уникати крутих підйомів</strong>
        <small>Враховувати складність ухилів</small>
      </span>
      <input
        type="checkbox"
        checked={accessibility.avoidSteep}
        onChange={() => updateAccessibility("avoidSteep")}
      />
    </label>

    <label className="access-filter">
      <span>
        <strong>Якісне покриття</strong>
        <small>Віддавати перевагу рівним поверхням</small>
      </span>
      <input
        type="checkbox"
        checked={accessibility.preferSmooth}
        onChange={() => updateAccessibility("preferSmooth")}
      />
    </label>
  </div>

<div className="settings-disclaimer">
  <Accessibility size={17} />
  <p>
    Алгоритм враховує профіль пересування та доступні характеристики
    пішохідних ділянок. Частина додаткових налаштувань буде
    реалізована на наступному етапі.
  </p>
                      </div>
                      </div>

          {routeData && (
            <div className="route-result">
              <div className="result-title">
                <div className="result-icon">
                  <Route size={19} />
                </div>
                <div>
                  <span>МАРШРУТ ПОБУДОВАНО</span>
                  <strong>Ваш шлях готовий</strong>
                </div>
              </div>

{routeAlternatives.length > 1 && (
  <div className="route-alternatives">
    {routeAlternatives.map((route, index) => {
      const colors = {
        shortest: "#3478c7",
        accessible: "#d58b32",
        balanced: "#8b65bd",
      };

      const color = colors[route.type] || "#3478c7";
      const isActive = activeRouteIndex === index;

      return (
        <button
          key={route.type}
          className={`route-alternative ${isActive ? "active" : ""}`}
          onClick={() => {
            setActiveRouteIndex(index);
            setRouteData(route);
          }}
          style={{
            borderColor: color,
            backgroundColor: isActive ? color : "transparent",
            color: isActive ? "#ffffff" : color,
          }}
        >
          <span>{route.label}</span>
        </button>
      );
    })}
  </div>
)}

             <div className="result-stats">
                    <div>
                        <Footprints size={19} />
                        <strong>{formatDistance(routeData.distance)}</strong>
                        <span>Відстань</span>
                    </div>

                    <div>
                        <Clock3 size={19} />
                        <strong>{formatDuration(routeData.duration)}</strong>
                        <span>Орієнтовний час</span>
                    </div>
                    </div>

   <div className="result-road-info">
  <strong>Якими дорогами проходить маршрут?</strong>

  {routeData.roadInfo.highwayTypes.length > 0 ? (
    <div className="road-info-group">
      <span className="road-info-label">Типи доріг:</span>

      <div className="road-info-list">
        {routeData.roadInfo.highwayTypes.map((type) => (
          <span className="road-info-tag" key={type}>
            {type}
          </span>
        ))}
      </div>
    </div>
  ) : (
    <p>Інформація про типи доріг відсутня.</p>
  )}

  {routeData.roadInfo.surfaces.length > 0 && (
    <div className="road-info-group">
      <span className="road-info-label">Типи покриття:</span>

      <div className="road-info-list">
        {routeData.roadInfo.surfaces.map((surface) => (
          <span className="road-info-tag" key={surface}>
            {surface}
          </span>
        ))}
      </div>
    </div>
  )}

  {routeData.roadInfo.roadNames.length > 0 && (
    <div className="road-info-group">
      <span className="road-info-label">Вулиці та дороги:</span>

      <ul className="road-name-list">
        {routeData.roadInfo.roadNames.slice(0, 8).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>

      {routeData.roadInfo.roadNames.length > 8 && (
        <span className="road-info-more">
          Та ще {routeData.roadInfo.roadNames.length - 8} назв
        </span>
      )}
    </div>
  )}
</div>

{routeData.accessibility.uncertain > 0 && (
  <div className="result-warning">
    <strong>Зверніть увагу</strong>
    <p>
      Для деяких ділянок маршруту недостатньо інформації
      про покриття, ширину або наявність перешкод.
      Тому доступність усього маршруту не гарантована.
    </p>
  </div>
)}



                    <div className="result-route-details">
                    <span>
                        Узагальнена вартість маршруту:
                    </span>

                  <strong>
                    {Number.isFinite(routeData.totalCost)
                        ? routeData.totalCost.toFixed(2)
                        : "Не розраховано"}
                    </strong>
                    <small>
                        Умовна величина, що враховує відстань і штрафи за характеристики ділянок.
                    </small>
                </div>

            <p className="result-note">
                Маршрут побудовано алгоритмом A* на основі даних OpenStreetMap.
                Оцінка доступності залежить від повноти та достовірності
                характеристик пішохідних ділянок.
            </p>
            </div>
          )}

          <div className="accessibility-note">
            <div className="accessibility-note-icon">
              <Accessibility size={21} />
            </div>
            <div>
              <strong>Доступність має значення</strong>
       
            </div>
          </div>
        </aside>

        <section className="planner-map-section">
          <div className="map-toolbar">
            <div>
              <span className="map-toolbar-dot" />
           Львівська область, Україна
            </div>

            <span className="map-toolbar-label">
              OPENSTREETMAP
            </span>
          </div>

          <div
            className={
              mapSelection
                ? "real-map map-selection-active"
                : "real-map"
            }
          >
            <MapContainer
              center={LVIV}
              zoom={9}
              scrollWheelZoom={true}
              className="leaflet-map"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />

             <MapClickHandler
  onSelect={handleMapSelect}
  enabled={mapSelection}
/>
                {/* Туристичні об'єкти Львівської області */}
                {TOURIST_PLACES.map((place) => (
                <CircleMarker
                    key={place.id}
                    center={[place.lat, place.lng]}
                    radius={10}
                    pathOptions={{
                    color: "#ffffff",
                    weight: 3,
                    fillColor: "#8b1a2f",
                    fillOpacity: 1,
                    }}
                >
                    <Popup>
                    <strong>{place.name}</strong>
                    <br />
                    Туристичний об'єкт Львівської області
                    </Popup>
                </CircleMarker>
                ))}
              {start && (
                <CircleMarker
                  center={[start.lat, start.lng]}
                  radius={9}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 3,
                    fillColor: "#20251f",
                    fillOpacity: 1,
                  }}
                >
                  <Popup>Початкова точка</Popup>
                </CircleMarker>
              )}

              {end && (
                <CircleMarker
                  center={[end.lat, end.lng]}
                  radius={9}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 3,
                    fillColor: "#a5ce4d",
                    fillOpacity: 1,
                  }}
                >
                  <Popup>Кінцева точка</Popup>
                </CircleMarker>
              )}

       {/* Відображення альтернативних маршрутів */}
{routeData && routeAlternatives.length > 0 && (
  <>
    {/* Неактивні маршрути */}
    {routeAlternatives.map((route, index) => {
      if (index === activeRouteIndex) return null;

      const colors = {
        shortest: "#3478c7",
        accessible: "#d58b32",
        balanced: "#8b65bd",
      };

      return (
        <Polyline
          key={`alternative-${route.type}`}
          positions={route.coordinates}
          pathOptions={{
            color: colors[route.type] || "#3478c7",
            weight: 5,
            opacity: 0.35,
            lineCap: "round",
            lineJoin: "round",
          }}
        />
      );
    })}

    {/* Біла обводка активного маршруту */}
    <Polyline
      key={`outline-${routeData.type}`}
      positions={routeData.coordinates}
      pathOptions={{
        color: "#ffffff",
        weight: 13,
        opacity: 1,
        lineCap: "round",
        lineJoin: "round",
      }}
    />

    {/* Основна лінія активного маршруту */}
    <Polyline
      key={`active-${routeData.type}`}
      positions={routeData.coordinates}
      pathOptions={{
       color: activeRouteColor,
        weight: 7,
        opacity: 1,
        lineCap: "round",
        lineJoin: "round",
      }}
    />

    {/* Автоматичне масштабування карти */}
    <FitRoute
      coordinates={routeData.coordinates}
      activeRouteIndex={activeRouteIndex}
    />
  </>
)}
                          
</MapContainer>

            {mapSelection && (
              <div className="map-instruction">
                <MapPin size={17} />
                Натисніть на карту, щоб обрати точку
              </div>
            )}

            <div className="map-legend">
              <div>
                <span className="legend-start" />
                Початок
              </div>
              <div>
                <span className="legend-end" />
                Призначення
              </div>
              <div>
                <span className="legend-route" />
                Маршрут
              </div>
            </div>
          </div>

          <div className="map-footer">
            <span>
              <Accessibility size={16} />
              Inclusive Lviv
            </span>
            <span>Картографічні дані © OpenStreetMap</span>
          </div>
        </section>
      </main>
    </div>
  );
}
