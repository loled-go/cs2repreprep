export const arenas = ["Outpost 07", "Night Docks"];
export const images = ["outpost.jpg", "docks.jpg"];
export const knives = ["Butterfly", "Talon", "Karambit", "Bowie"];
export const skins = [
  "Carbon",
  "Volt",
  "Solar Flare",
  "Glacier",
  "Orchid",
  "Bloodline",
];
export const colors = [
  "#59616a",
  "#cbff30",
  "#ff7c29",
  "#34d9ff",
  "#ba76ff",
  "#ff394e",
];
export const initial = {
  name: "Rookie",
  arena: 0,
  knife: 0,
  skin: 0,
  owned: [0],
  coins: 1250,
  size: 7,
  gap: 4,
  width: 2,
  dot: false,
  color: "#c0ff38",
  volume: 55,
  sensitivity: 50,
};
export type Options = typeof initial;
export type Result = {
  name: string;
  kills: number;
  deaths: number;
  arena: number;
};
export const controls = [
  ["W A S D", "Move"],
  ["Mouse", "Look"],
  ["Left click", "Fire / slash"],
  ["Space", "Jump • tap on landing to chain hops"],
  ["1 / 2 / 3", "Rifle / pistol / knife"],
  ["R", "Reload"],
  ["F", "Inspect weapon"],
  ["Tab", "Scoreboard"],
  ["Esc", "Pause menu"],
];
export const hosted = process.env.NEXT_PUBLIC_STATIC !== "yes";
