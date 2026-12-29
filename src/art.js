export function sprite(rows, colors) {
  let data = "";
  rows.forEach((s, y) =>
    [...s].forEach((c, x) => {
      if (colors[c])
        data +=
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
    data +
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
      s: ["#ffc58d", "#bf754b", "#ffe1c1"][i],
      h: ["#462e37", "#2a2132", "#c94c22"][i],
      a: ["#599fff", "#ff4e97", "#78d2a3"][i],
      o: "#3c4673",
      w: "white",
    },
  );
}
