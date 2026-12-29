import { person } from "./art";
import { team, visiting } from "./game";
const root = document.querySelector("#sprites");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const desks = [
  [29, 69],
  [46, 53],
  [69, 74],
  [84, 65],
];
const lounge = [
  [36, 75],
  [50, 61],
  [60, 72],
  [83, 60],
];
const circle = [
  [38, 69],
  [49, 59],
  [59, 70],
  [74, 59],
];
let timer, last;
const pod = `<svg viewBox="0 0 64 50" shape-rendering="crispEdges" aria-label="Customer support station" role="img">
<g stroke="#211730" stroke-width="2" stroke-linejoin="round">
<path fill="#8866c8" d="M2 32L32 18 62 32V36L32 49 2 36Z"/>
<path fill="#c2abff" d="M2 32L32 18 62 32 32 45Z"/>
<path fill="#9c5e51" d="M10 24L33 13 54 23V32L30 43 10 34Z"/>
<path fill="#ffd385" d="M10 24L33 13 54 23 30 34Z"/>
<path fill="#c18d6c" d="M30 34L54 23V32L30 43Z"/>
<path fill="#42335a" d="M20 6L34 12V26L20 20Z"/>
<path fill="#75ffdc" d="M22 9L32 13V22L22 18Z"/>
<path fill="#fff" d="M34 26L44 21 49 23 39 28Z"/>
<path fill="#fff" d="M38 10H51V19H46L42 23V19H38Z"/>
</g><path fill="#de448e" d="M41 12H44V13H45V12H48V15H47V16H46V17H43V16H42V15H41Z"/></svg>`;

// Preserve the actor nodes and the position of any interrupted walk.
function position(el, point) {
  const [x, y] = point;
  const old = el.getAnimations()[0];
  if (el.dataset.target === point.join() && (!motion.matches || !old)) return;
  const style = getComputedStyle(el);
  const from = [
    (parseFloat(style.left) / root.offsetWidth) * 100,
    (parseFloat(style.top) / root.offsetHeight) * 100,
  ];
  old?.cancel();
  el.dataset.target = point.join();
  el.style.left = x + "%";
  el.style.top = y + "%";
  el.style.zIndex = Math.round(y);
  el.classList.remove("walking");
  const face = () => el.classList.toggle("west", x > 53);
  face();
  if (motion.matches || !Number.isFinite(from[0])) return;
  const points = [from];
  // Enter through the aisle behind the right-hand desk.
  if (from[0] > 77 && x < 65) points.push([73, 50], [58, 55]);
  if (from[0] < 38 && x > 46) points.push([43, 69]);
  points.push(point);
  const frames = points.map(([a, b]) => ({ left: a + "%", top: b + "%" }));
  const dist = points
    .slice(1)
    .reduce(
      (d, [a, b], i) =>
        d + Math.hypot(a - points[i][0], (b - points[i][1]) * 0.67),
      0,
    );
  if (dist < 1) return;
  el.classList.toggle("west", x < from[0]);
  el.classList.add("walking");
  const walk = el.animate(frames, {
    duration: Math.min(1900, dist * 33 + 200),
    easing: "steps(" + Math.ceil(dist * 1.6) + ")",
  });
  walk.onfinish = () => {
    if (el.dataset.target === point.join()) {
      el.classList.remove("walking");
      face();
    }
  };
}
function talk(el, line) {
  root.querySelector(".speech")?.remove();
  if (!el) return;
  const bubble = document.createElement("b");
  bubble.className = "speech";
  bubble.textContent = line;
  el.append(bubble);
  setTimeout(() => bubble.remove(), 2850);
}
function remarks(s, i) {
  return [
    s.bugs
      ? "Let’s fix those bugs."
      : s.build >= 2 && !s.sent
        ? "Ready to ship!"
        : s.sent
          ? "Build looks stable."
          : "One feature at a time.",
    s.cash < 2500
      ? "I can freelance."
      : s.design >= 4
        ? "Design is done!"
        : "How’s the signup flow?",
    s.sent
      ? s.users >= 20
        ? "We hit twenty!"
        : "More leads today?"
      : "I’ll warm up leads.",
    "Got a minute?",
  ][i];
}
export function pauseScene() {
  clearTimeout(timer);
}
export function scene(s, action) {
  last = [s, action];
  pauseScene();
  root.querySelector(".speech")?.remove();
  const meeting = action === "meeting" || action === "pitch";
  if (s.support && !root.querySelector(".pod")) {
    const el = document.createElement("div");
    el.className = "pod";
    el.innerHTML = pod;
    root.append(el);
  }
  if (!s.support) root.querySelector(".pod")?.remove();
  const actors = [];
  for (let i = 0; i < 4; i++) {
    const guest = i === 3;
    let el = root.querySelector('[data-i="' + i + '"]');
    if (guest ? !visiting(s) : !s.staff[i]) {
      el?.remove();
      continue;
    }
    const work = !guest && s.staff[i] === s.day && !meeting;
    const name = guest ? "Sam" : team[i][0];
    if (!el) {
      el = document.createElement("button");
      el.className = "actor";
      el.dataset.i = i;
      el.dataset.do = guest ? "pitch" : "select";
      el.style.left = "91%";
      el.style.top = "61%";
      el.style.setProperty("--phase", -i * 0.39 + "s");
      el.innerHTML = "<span></span><i>" + person(i) + "</i>";
      root.append(el);
    }
    el.querySelector("span").textContent = guest
      ? "$ Sam"
      : name + (work ? " ✓" : "");
    el.classList.toggle("guest", guest);
    el.classList.toggle("working", work);
    el.title = guest
      ? "Meet the investor"
      : name + " · " + (work ? s.tasks[i] || "Done" : "Choose a task");
    actors.push(el);
    position(el, meeting ? circle[i] : work ? desks[i] : lounge[i]);
  }
  if (
    (action === "launch" ||
      action === "expand" ||
      action === "accept" ||
      (s.end === "You made it!" && action === "next")) &&
    !motion.matches
  ) {
    for (let i = 0; i < 32; i++) {
      const piece = document.createElement("i");
      piece.className = "confetti";
      piece.style.left = 12 + Math.random() * 76 + "%";
      piece.style.background = ["#f64a91", "#dbff65", "#fff", "#66edd5"][i % 4];
      root.append(piece);
      piece.animate(
        [
          { transform: "translate(0,0)" },
          {
            transform:
              "translate(" +
              (Math.random() * 80 - 40) +
              "px,32vh) rotate(420deg)",
            opacity: 0,
          },
        ],
        { delay: i * 14, duration: 1300, easing: "ease-in" },
      ).onfinish = () => piece.remove();
    }
  }
  if (!actors.length || s.end || motion.matches) return;
  let idx = action === "pitch" ? actors.length - 1 : s.day % actors.length;
  const exchange =
    action === "pitch"
      ? [
          [3, "$3,000 for 25% of sales."],
          [1, "What about payroll?"],
          [3, "Cash up front."],
        ]
      : s.cash < 2500
        ? [
            [1, "Payroll looks tight."],
            [2, "I can help with sales."],
            [0, "Let’s keep costs low."],
          ]
        : s.bugs
          ? [
              [2, "Clients spotted bugs."],
              [0, "I’ll check the build."],
              [1, "I’ll test signup."],
            ]
          : !s.sent
            ? [
                [1, "Can we ship yet?"],
                [
                  0,
                  s.build >= 2 ? "Yes, it’s ready!" : "We need two features.",
                ],
                [2, s.waiting + " on the waitlist."],
              ]
            : [
                [0, "We’re live!"],
                [2, s.users + " clients so far."],
                [1, s.users >= 20 ? "We made it!" : "Let’s get to 20."],
              ];
  const lines = exchange.filter(([i]) =>
    actors.some((e) => Number(e.dataset.i) === i),
  );
  let shown = 0;
  function chat() {
    if (lines.length && (meeting || actors.length > 1)) {
      const [role, line] = lines.shift();
      const speaker = actors.find((e) => Number(e.dataset.i) === role);
      talk(speaker, line);
      timer = setTimeout(chat, lines.length ? 3000 : 9500);
      return;
    }
    const el = actors[idx++ % actors.length],
      i = Number(el.dataset.i);
    if (!el.matches(":hover,:focus") && !el.classList.contains("walking")) {
      if (shown++ < actors.length) talk(el, remarks(s, i));
      if (!meeting && !el.classList.contains("working") && i !== 3) {
        const [x, y] = lounge[i];
        position(
          el,
          el.dataset.target === lounge[i].join()
            ? [x + (i === 0 ? -4 : 4), y + 3]
            : lounge[i],
        );
      }
    }
    timer = setTimeout(chat, 6100);
  }
  timer = setTimeout(chat, meeting ? 1150 : 2600);
}
motion.addEventListener("change", () => {
  if (last && root.closest("dialog").open) scene(...last);
});
