// seasons.js — the four-season year: 14 days a season, 56 days a year, six weathers,
// and a festival contest closing each season with its own scoreboard. What the season
// rewards changes four times a year, so last season's plan is this season's trap.

export const SEASON_DAYS = 14;
export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
export const YEAR_DAYS = SEASON_DAYS * SEASONS.length;

export const YEAR_AT_A_GLANCE = "56-day year · 4 seasons × 14 days · 6 weathers · 4 festival contests with scoreboards";

export const SIX_WEATHERS = ["sun", "rain", "cloud", "wind", "frost", "heatwave"];

// Each season closes with its own festival: deliver the goal before day 14 ends for the prize.
export const SEASON_FESTIVALS = {
  Spring: { name: "Spring Sowing Fair", goal: 12, prize: 50 },
  Summer: { name: "Summer Harvest Show", goal: 18, prize: 70 },
  Autumn: { name: "Autumn Pumpkin Fair", goal: 16, prize: 80 },
  Winter: { name: "Winter Storehouse Feast", goal: 10, prize: 60 },
};

export const SEASON_SKY = {
  Spring: ["#a8dcf5", "#eaf7e0"],
  Summer: ["#7ec8f5", "#fdf3c4"],
  Autumn: ["#f5c48a", "#fdeeda"],
  Winter: ["#b9cfe8", "#f2f6fb"],
};

export const SEASON_GROUND = {
  Spring: "#8fbf6a",
  Summer: "#7ab54f",
  Autumn: "#c2a15a",
  Winter: "#dfe9f2",
};

/** Roll tomorrow's weather for a season; winter bites with frost, summer with heatwaves. */
export function rollWeather(rand, season) {
  const r = rand();
  if (season === "Winter") return r < 0.35 ? "frost" : r < 0.65 ? "rain" : r < 0.85 ? "cloud" : "sun";
  if (season === "Summer") return r < 0.18 ? "rain" : r < 0.3 ? "cloud" : r < 0.42 ? "heatwave" : "sun";
  if (season === "Autumn") return r < 0.3 ? "rain" : r < 0.45 ? "wind" : r < 0.6 ? "cloud" : "sun";
  return r < 0.3 ? "rain" : r < 0.42 ? "cloud" : r < 0.5 ? "wind" : "sun";
}

/** How a weather moves soil moisture overnight: rain soaks, heat and wind parch. */
export function weatherMoistureShift(weather) {
  if (weather === "rain") return 2;
  if (weather === "heatwave") return -2;
  if (weather === "sun" || weather === "wind") return -1;
  return 0;
}

export function weatherLabel(weather) {
  return { sun: "Sunny", rain: "Rain", cloud: "Overcast", wind: "Windy", frost: "Frost", heatwave: "Heatwave" }[weather] || weather;
}

export function weatherIcon(weather) {
  return { sun: "☀", rain: "☂", cloud: "☁", wind: "≋", frost: "❄", heatwave: "♨" }[weather] || "☀";
}

/**
 * The four-contest festival scoreboard: every season's fair, its delivery goal
 * and prize, and where the gardener stands — won, in play with a live tally,
 * or still to come. `results` maps season -> { delivered, won } for closed
 * seasons; `live` is { season, delivered } for the season in play.
 */
export function festivalScoreboard(results, live) {
  return SEASONS.map((season) => {
    const fest = SEASON_FESTIVALS[season];
    const closed = results[season];
    if (closed) {
      return { season, name: fest.name, goal: fest.goal, prize: fest.prize, delivered: closed.delivered, state: closed.won ? "won" : "lost" };
    }
    if (live && live.season === season) {
      return { season, name: fest.name, goal: fest.goal, prize: fest.prize, delivered: live.delivered, state: "now" };
    }
    return { season, name: fest.name, goal: fest.goal, prize: fest.prize, delivered: 0, state: "next" };
  });
}

/** How many of the four festival contests the gardener has won this year. */
export function festivalsWon(results) {
  return SEASONS.filter((s) => results[s] && results[s].won).length;
}
