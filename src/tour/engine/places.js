// The places of the building: where one is, and where the pictures for reflections are taken. Metres; +x north, +y up,
// +z east. The list is written by boxes.mjs. Scripts that prepare the tour use this file as well, outside the bundler.
import data from "../../assets/tour/boxes.json" with { type: "json" };

/** Boxes, small places first: the first box a point lies in is where one is. Reflections are corrected for the box. */
export const PLACES = data.places;

/** Below the floors of the ground: rectangles from one corner to the other, x and z. */
export const UNDER = data.under ?? [];

const inside = Object.entries(PLACES).filter(([id]) => id !== "outside" && id !== "terrace");

/** Is it a place in the open air? */
export const openAir = (id) => PLACES[id].openAir === true;

/** How far a point is outside of a box; less than 0: it lies in it. */
const beyond = ([x, y, z], [low, high]) => Math.max(low[0] - x, x - high[0], low[1] - 0.2 - y, y - high[1], low[2] - z, z - high[2]);
const HOUSE = data.house ?? [];

/** The place a point lies in. In the gap between two rooms, beside a column for example, it is the nearest one. */
export function placeAt(point) {
  let nearest = null;
  let least = 0.6;
  for (const [id, { low, high }] of inside) {
    const d = beyond(point, [low, high]);
    if (d < 0) return id;
    if (d < least) [nearest, least] = [id, d];
  }
  if (nearest && HOUSE.some((box) => beyond(point, box) < 0)) return nearest;
  return point[1] > 12.4 ? "terrace" : "outside";
}

/**
 * The place whose reflections a part of the building or a group of things uses. Pictures for reflections are taken only
 * where they differ enough to be seen. Places that are open to each other share one, or the floor breaks in two between them.
 */
export const reflectionOf = (zone) => {
  const id = PLACES[zone] ? zone : data.zones[zone];
  return PLACES[id]?.shares ?? id;
};
export const REFLECTIONS = Object.keys(PLACES).filter((id) => !PLACES[id].shares);
