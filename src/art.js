export function sprite(rows, colors, group) {
  const parts = {};
  rows.forEach((s, y) =>
    [...s].forEach((c, x) => {
      const key = group?.(x, y) || "body";
      if (colors[c])
        parts[key] =
          (parts[key] || "") +
          '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="1" height="1" fill="' +
          colors[c] +
          '"/>';
    }),
  );
  return (
    '<svg shape-rendering="crispEdges" viewBox="0 0 ' +
    rows[0].length +
    " " +
    rows.length +
    '">' +
    Object.entries(parts)
      .map(([name, data]) => '<g class="' + name + '">' + data + "</g>")
      .join("") +
    "</svg>"
  );
}
export const bot = sprite(
  [
    "       bb               ",
    "       bpb              ",
    "        bb  bbb         ",
    "         b bb           ",
    "    bbbbbbbbbbbbbbbb    ",
    "   bwwwwwwwwwwwwwwwsb   ",
    "  bwwwwwwwwwwwwwwwwssb  ",
    "  bwwbbbbbbbbbbbbbwssb  ",
    "  bwbbbbbbbbbbbbbbbs sb ".replace("s s", "wss"),
    "  bwbbbwwbbbbbwwbbwssb  ",
    "  bwbbbwwbbbbbwwbbwssb  ",
    "  bwbppbbbbbbbbbppwssb  ",
    "  bwbbbbbwwwwbbbbbwssb  ",
    "  bwwbbbbbbbbbbbbbws sb ".replace("s s", "sss"),
    "  bwwwwwwwwwwwwwwwwssb  ",
    " bbswwwwwwwwbbbwwpgssbb ",
    "bwbbssssssssssssssssbbwb",
    "bwwbbbbbbbbbbbbbbbbbbwwb",
    " bb    bbbbbbbbbb    bb ",
    "      bbppb  bppbb      ",
    "     bwwppb  bppwwb     ",
    "     bbbbbb  bbbbbb     ",
  ],
  { b: "#151519", s: "#b5b2c4", w: "#fffdf3", p: "#ff509a", g: "#60efbe" },
);
export function person(i) {
  return sprite(
    [
      ["    bbbbbbb     ", "   bhhhhhhhbb   ", "  bhhhhaahhhhb  "],
      ["    bbbbbbbb    ", "   baaaaaaaab   ", "  baaaaaaaaaab  "],
      ["     bbbbbbb    ", "   bbhhhhhhhb   ", "  bhhhhhhahhhb  "],
      ["    bbbbbbbb    ", "   bhhhhhhhhb   ", "  bhhhhaahhhhb  "],
    ][i].concat([
      "  bhhhhhhhhhhb  ",
      "  bhhhhshhsssb  ",
      "  bhhssssssssb  ",
      "  bhsssbsssbbs  ",
      "  bshssbsssbbs  ",
      "  bbsssssssssb  ",
      "   bsssssbbssb  ",
      "    bbssssssb   ",
      "    babbbbbbb   ",
      "   baaawwwaaab  ",
      "  baaawawaaaab  ",
      "  baababaaaabab ",
      "  bssbaaaaaabssb",
      "  bssbbbbbbbbssb",
      "   bbboooooobb b",
      "     boobboob   ",
      "    bwwwbbwwwb  ",
      "    bbbbbbbbbb  ",
    ]),
    {
      b: "#191626",
      s: ["#ffc58d", "#bf754b", "#ffe1c1", "#d89065"][i],
      h: ["#462e37", "#2a2132", "#c94c22", "#d7d4ee"][i],
      a: ["#599fff", "#ff4e97", "#78d2a3", "#9666e4"][i],
      o: "#3c4673",
      w: "white",
    },
    (x, y) => {
      if (y >= 17) return x < 8 ? "footL" : "footR";
      if (y >= 13 && y <= 16 && (x <= 4 || x >= 13))
        return x <= 4 ? "armL" : "armR";
      if ((y === 6 || y === 7) && (x === 7 || x === 11 || x === 12))
        return "eyes";
      return "";
    },
  );
}
