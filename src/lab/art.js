import { kinds } from "./model";
const paths = {
  folder: "M3 19V5H9L12 8H21V19Z",
  down: "M6 9L12 15 18 9",
  share: "M12 15V3M7 8L12 3 17 8M4 13V20H20V13",
  spark: "M10 3Q10 12 2 13Q10 13 10 22Q11 13 19 13Q11 12 10 3M19 2V8M16 5H22",
  pause: "M9 5V19M15 5V19",
  play: "M6 4L20 12 6 20Z",
  help: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 13 12L12 14M12 17H12.1",
  undo: "M8 5L3 10 8 15M3 10H15Q21 10 21 19",
  redo: "M16 5L21 10 16 15M21 10H9Q3 10 3 19",
  reset: "M4 4V10H10M4 10A9 9 0 1 1 5 17",
  plus: "M12 5V19M5 12H19",
  minus: "M5 12H19",
  fit: "M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15",
  bolt: "M14 2L4 14H11L10 22L20 10H13Z",
  pulse: "M1 12H6L10 3 14 21 18 12H23",
  list: "M4 6H5M4 12H5M4 18H5M9 6H20M9 12H20M9 18H20",
  x: "M6 6L18 18M6 18L18 6",
  users:
    "M3 20Q3 13 10 13T17 20M14 7A4 4 0 1 1 6 7A4 4 0 1 1 14 7M17 4Q23 8 17 11M19 14Q22 15 22 20",
  lb: "M12 20V5M8 9L12 5 16 9M12 18L3 9M3 14V9H7M12 18L21 9M21 14V9H17",
  api: "M3 3H21V10H3ZM3 14H21V21H3ZM6 6.5H7M6 17.5H7",
  worker:
    "M4 4H20V20H4ZM9 9H15V15H9ZM9 1V4M15 1V4M9 20V23M15 20V23M1 9H4M1 15H4M20 9H23M20 15H23",
  cache: "M2 7L12 2 22 7 12 12ZM2 12L12 17 22 12M2 17L12 22 22 17",
  db: "M4 6A8 3 0 1 0 20 6A8 3 0 1 0 4 6M4 6V18A8 3 0 1 0 20 18V6M4 12A8 3 0 1 0 20 12",
  store: "M3 7L12 2 21 7 12 12ZM3 7V17L12 22 21 17V7M12 12V22",
  edge: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2",
};
export const icon = (k) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="${k === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${k === "pause" ? 4 : 1.9}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
export function art(k, id) {
  const c = kinds[k][3],
    a = "light" + id,
    b = "dark" + id,
    d = "top" + id;
  const defs = [
    [a, "#fff", c, 0.55],
    [b, c, "#0b163f", 0.52],
    [d, "white", c, 0.22],
  ]
    .map(
      ([key, f, t, o]) =>
        `<linearGradient id="${key}" x2="95%" y2="50%"><stop stop-color="${f}"/><stop offset="1" stop-color="${t}" stop-opacity="1"/></linearGradient>`,
    )
    .join("");
  const plate = (y, h) =>
    `<g transform="translate(0 ${y})"><path d="M8 20L48 1 88 20V${20 + h}L48 ${39 + h} 8 ${20 + h}Z" fill="url(#${b})"/><path d="M8 20L48 39V${39 + h}L8 ${20 + h}Z" fill="${c}"/><path d="M8 20L48 1 88 20 48 39Z" fill="url(#${a})" stroke="white" stroke-width="1.3"/></g>`;
  let shape;
  if (k === "db")
    shape = [47, 28, 9]
      .map(
        (y) =>
          `<g transform="translate(0 ${y})"><path fill="url(#${b})" d="M14 11H82V30A34 12 0 0 1 14 30Z"/><ellipse cx="48" cy="11" rx="34" ry="12" fill="url(#${a})" stroke="white" stroke-width="1.5"/><circle cx="27" cy="28" r="2" fill="white"/></g>`,
      )
      .join("");
  else if (k === "users")
    shape = [
      [25, 7],
      [70, 7],
      [48, 25],
    ]
      .map(
        ([x, y]) =>
          `<g transform="translate(${x} ${y})"><path d="M-21 49V42C-21 19 21 19 21 42V49Q0 62 -21 49" stroke="white" stroke-width="2" fill="url(#${b})"/><circle cy="15" r="14" fill="url(#${a})" stroke="white" stroke-width="2"/></g>`,
      )
      .join("");
  else if (k === "edge")
    shape = `<circle cx="48" cy="44" r="37" fill="url(#${a})"/><g stroke="white" fill="none" stroke-width="3"><ellipse cx="48" cy="44" rx="17" ry="37"/><path d="M11 44H85M17 24H79M17 64H79"/></g>`;
  else if (k === "lb")
    shape =
      plate(39, 9) +
      `<g stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M48 54V12M39 21L48 12 57 21M48 51L14 23H26M14 23V35M48 51L82 23H70M82 23V35"/></g>`;
  else if (k === "store")
    shape =
      plate(7, 40) +
      '<path fill="white" opacity=".8" d="M25 19L65 38V55L74 51V34L34 15Z"/>';
  else
    shape =
      [43, 25, 7]
        .map(
          (y) =>
            plate(y, 12) +
            (k === "cache"
              ? ""
              : `<g fill="white"><circle cx="18" cy="${y + 30}" r="2"/><circle cx="25" cy="${y + 33}" r="2"/><path stroke="white" stroke-width="2" d="M58 ${y + 40}l17 -8"/></g>`),
        )
        .join("") +
      (k === "cache"
        ? '<path fill="white" d="M50 17L33 27H46L41 36 64 25H51Z"/>'
        : "");
  return `<svg viewBox="0 0 96 94" class="machine" aria-hidden="true"><defs>${defs}</defs>${shape}</svg>`;
}
