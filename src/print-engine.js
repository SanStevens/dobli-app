export const colors = {
  green: "0B7A4E",
  ink: "12211B",
  berry: "982653",
  navy: "203955",
  plum: "604680",
  slate: "253242",
  mint: "18726a",
  sea: "136762",
  ocean: "175b88",
  forest: "285648",
  peach: "994c40",
  wine: "82283d",
  sand: "655648",
  clay: "a4432a",
};

// Keep the original renderer untouched and load its dependencies on demand.
export async function generate(...args) {
  const engine = await import("./pdf");
  return engine.generate(...args);
}
