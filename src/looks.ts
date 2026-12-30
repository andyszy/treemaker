/** Every look a tree can have, in the order that the Tree Maker shows them. */
import { PLANTS, plantBy, type Found } from "./plants.js";
import type { Form, Shape } from "./shapes.js";

export type Look = {
  id: string;
  /** A plant that people know, or a plain word for the shape. */
  label: string;
  shape: Shape; leaves?: "red"; form?: Form;
  /** The plant to start with, where the label isn't one. */
  plant?: string;
  /** An ordinary height in meters. A guess, not a fact about a species. */
  height: number;
};
export const LOOKS: Look[] = [
  { id: "liveoak", label: "Live oak", shape: "liveoak", height: 13 },
  { id: "round", label: "Round tree", plant: "acer", shape: "round", height: 10 },
  { id: "kanzan", label: "Pink cherry", shape: "kanzan", height: 7 },
  { id: "palm", label: "Palm", shape: "palm", height: 14 },
  { id: "pine", label: "Pine", shape: "cone", form: "pine", height: 22 },
  { id: "jacaranda", label: "Jacaranda", shape: "jacaranda", height: 11 },
  { id: "banyan", label: "Banyan", shape: "banyan", height: 16 },
  { id: "weeping", label: "Weeping willow", shape: "weeping", height: 11 },
  { id: "parasol", label: "Stone pine", shape: "parasol", height: 17 },
  { id: "umbrella", label: "Rain tree", shape: "umbrella", height: 15 },
  { id: "cedar", label: "Cedar", shape: "cone", form: "cedar", height: 24 },
  { id: "fir", label: "Fir", shape: "cone", form: "fir", height: 20 },
  { id: "cherry", label: "White cherry", shape: "cherry", height: 7 },
  { id: "spreading", label: "Plane tree", shape: "spreading", height: 16 },
  { id: "column", label: "Cypress", shape: "column", height: 15 },
  { id: "slender", label: "Birch", shape: "slender", height: 13 },
  { id: "red", label: "Red-leaved tree", shape: "round", leaves: "red", height: 9 },
  { id: "oval", label: "Oval tree", shape: "oval", height: 13 },
  { id: "layered", label: "Layered tree", shape: "layered", height: 11 },
  { id: "open", label: "Eucalyptus", plant: "eucalyptus", shape: "open", height: 18 },
  { id: "olive", label: "Olive", shape: "olive", height: 6 },
  { id: "evergreen", label: "Dense evergreen", shape: "evergreen", height: 10 },
  { id: "strawberry", label: "Strawberry tree", shape: "strawberry", height: 7 },
  { id: "bottlebrush", label: "Bottlebrush", shape: "bottlebrush", height: 6 },
  { id: "ipe", label: "Ipê", shape: "ipe", height: 12 },
  { id: "scrub", label: "Hillside shrub", shape: "scrub", height: 2.5 },
];
/** The catalog's plants that have a look. A conifer of no particular kind is with the firs. */
export function looksFor(look: Look): Found[] {
  return [...PLANTS.keys()].map((id) => plantBy(id)!).filter((p) => p.shape === look.shape && (p.leaves === "red") === (look.leaves === "red") && (look.shape !== "cone" || (p.form ?? "fir") === look.form))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}
