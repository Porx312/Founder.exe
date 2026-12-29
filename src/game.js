export const team = [
  [
    "Alex",
    "Engineer",
    500,
    "Build a feature",
    "Builds the two features needed to launch. Later, Alex can add features or fix bugs to keep customers.",
  ],
  [
    "Mia",
    "Designer",
    350,
    "Polish the product",
    "Improves campaign results or takes on freelance work to cover payroll.",
  ],
  [
    "Leo",
    "Marketer",
    400,
    "Run a campaign",
    "Builds a waitlist before launch. After launch, Leo can run campaigns or close individual deals.",
  ],
];
const extras = () => ({
  funding: "",
  support: false,
  bugs: 0,
  waiting: 0,
  seed: Math.floor(Math.random() * 6),
  picked: 0,
  tasks: ["", "", ""],
  launched: 0,
});
export const initial = () => ({
  day: 1,
  cash: 10000,
  users: 0,
  build: 0,
  design: 0,
  staff: [0, 0, 0],
  sent: false,
  end: "",
  log: ["Day 1 · Hire Alex to build your first feature."],
  ...extras(),
});
export function upgrade(old) {
  const s = { ...extras(), ...old };
  for (const k of ["bugs", "waiting", "seed", "picked", "launched"])
    if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0;
  if (!["accepted", "declined"].includes(s.funding)) s.funding = "";
  s.support = s.support === true;
  if (!Array.isArray(s.tasks) || s.tasks.length !== 3) s.tasks = ["", "", ""];
  return s;
}
export const payroll = (s) =>
  team.reduce((v, t, i) => v + (s.staff[i] ? t[2] : 0), 0);
export const free = (s, i) => !!s.staff[i] && s.staff[i] !== s.day && !s.end;
export const visiting = (s) => !s.end && s.day === 3 && !s.funding;
export const supportPrice = 1400;
export const canExpand = (s) =>
  !s.end && s.sent && !s.support && s.users >= 10 && s.cash > supportPrice;
export const forecast = (s) => {
  const lost = Math.min(s.users, Math.max(0, s.bugs - (s.support ? 2 : 0)));
  const sales = (s.users - lost) * (s.funding === "accepted" ? 75 : 100);
  const cost = 250 + payroll(s);
  return { lost, sales, cost, net: sales - cost };
};
export const score = (s) =>
  Math.max(
    0,
    Math.round(s.cash / 10) +
      s.users * 100 +
      (s.launched ? (8 - s.launched) * 50 : 0) -
      s.bugs * 75,
  );
const offers = [
  [
    "Launch newsletter",
    "A newsletter has one slot left. Buy the spot or pitch a free interview?",
    ["Buy the slot", { cash: -1300, waiting: 6 }],
    ["Pitch an interview", { waiting: 1 }],
  ],
  [
    "Beta shortcut",
    "A rushed release saves a day but ships with bugs. Which matters more?",
    ["Take the shortcut", { build: 1, bugs: 2 }],
    ["Test with users", { design: 1 }],
  ],
  [
    "Big client",
    "A chain wants a custom integration. Their budget is generous, but support will be tough.",
    ["Take the contract", { cash: 1600, bugs: 2 }],
    ["Sell the basic plan", { waiting: 3 }],
  ],
  [
    "Quality review",
    "A consultant can fix the product or help redesign the signup flow.",
    ["Book a code review", { cash: -600, bugs: -3 }],
    ["Redesign signup", { design: 1 }],
  ],
  [
    "Creator spotlight",
    "A streamer offers to feature your startup. The extra traffic could strain your servers.",
    ["Go viral", { waiting: 8, bugs: 3 }],
    ["Small showcase", { waiting: 2 }],
  ],
  [
    "Demo day",
    "A local expo has space for your team. Pay for a booth or stay at the office?",
    ["Rent a booth", { cash: -950, waiting: 5 }],
    ["Do client work", { cash: 700 }],
  ],
];
export function eventFor(s) {
  if (s.end || s.picked === s.day || ![2, 4, 6].includes(s.day)) return null;
  const [title, body, ...options] =
    offers[(s.seed + s.day - 2) % offers.length];
  return {
    title,
    body,
    options: options.map(([name, delta]) => {
      const effects = { ...delta };
      if (effects.design && s.design >= 4) {
        delete effects.design;
        effects.waiting = 2;
      }
      if (effects.bugs < 0) effects.bugs = -Math.min(s.bugs, -effects.bugs);
      if (s.sent && effects.waiting) {
        effects.users = effects.waiting;
        delete effects.waiting;
      }
      const impact = Object.entries(effects)
        .filter(([, v]) => v)
        .map(
          ([k, v]) =>
            (v > 0 ? "+" : "−") +
            (k === "cash"
              ? "$" + Math.abs(v)
              : Math.abs(v) +
                " " +
                {
                  build: "feature",
                  design: "design",
                  bugs: "bugs",
                  waiting: "waitlist",
                  users: "clients",
                }[k]),
        )
        .join(" · ");
      return {
        name,
        effects,
        impact,
        disabled: s.cash + (effects.cash || 0) <= 0 || !impact,
      };
    }),
  };
}
export function options(s, i) {
  const leads = 2 + Math.min(s.build, 5) + Math.min(s.design, 4);
  const bonus = s.build >= 2;
  return [
    [
      {
        label: "Build a feature",
        impact: "+1 feature" + (bonus ? " · +1 bug" : ""),
        change: { build: 1, bugs: bonus ? 1 : 0 },
      },
      {
        label: "Fix bugs",
        impact: "Remove up to 3 bugs",
        change: { bugs: -Math.min(3, s.bugs) },
        disabled: !s.bugs,
      },
    ],
    [
      {
        label: "Polish the product",
        impact: "+1 client per campaign",
        change: { design: 1 },
        disabled: s.design >= 4,
      },
      { label: "Freelance", impact: "+$650 today", change: { cash: 650 } },
    ],
    [
      s.sent
        ? {
            label: "Run a campaign",
            impact: "+" + leads + " clients · +1 bug",
            change: { users: leads, bugs: 1 },
          }
        : {
            label: "Build a waitlist",
            impact: "+3 clients at launch",
            change: { waiting: 3 },
          },
      s.sent
        ? {
            label: "Direct sales",
            impact: "+3 clients · no bugs",
            change: { users: 3 },
          }
        : {
            label: "Find a sponsor",
            impact: "+$450 today",
            change: { cash: 450 },
          },
    ],
  ][i];
}
export function suggest(s, i) {
  const low = s.cash + forecast(s).net < 1200;
  if (i === 0) return s.build >= 2 && s.bugs > 0 ? 1 : 0;
  if (i === 1) return low || s.design >= 4 || s.users >= 20 ? 1 : 0;
  return s.sent ? Number(s.users >= 20 || s.bugs >= 3) : Number(low);
}
function record(s, msg) {
  s.log = [msg, ...s.log].slice(0, 6);
  return s;
}
function apply(s, changes) {
  for (const [k, v] of Object.entries(changes)) s[k] += v;
}
export function move(state, action, i) {
  if (state.end) return state;
  const s = structuredClone(state);
  if (action === "hire" && s.staff[i] === 0) {
    s.staff[i] = -1;
    return record(s, team[i][0] + " joined the team.");
  }
  if (visiting(s) && (action === "accept" || action === "decline")) {
    s.funding = action === "accept" ? "accepted" : "declined";
    if (action === "accept") s.cash += 3000;
    return record(
      s,
      action === "accept"
        ? "Funded · +$3,000 · keep 75% of sales"
        : "Independent · keep 100% of sales",
    );
  }
  if (action === "expand" && canExpand(s)) {
    s.cash -= supportPrice;
    s.support = true;
    return record(s, "Support desk open · up to 2 clients saved each night");
  }
  if (action === "choice") {
    const opt = eventFor(s)?.options[i];
    if (!opt || opt.disabled) return state;
    apply(s, opt.effects);
    s.picked = s.day;
    return record(s, opt.name + " · " + opt.impact);
  }
  if (action === "delegate") {
    let next = state;
    for (let j = 0; j < 3; j++)
      if (free(next, j))
        next = move(next, suggest(next, j) ? "alt" : "work", j);
    return next;
  }
  if ((action === "work" || action === "alt") && free(s, i)) {
    const opt = options(s, i)[Number(action === "alt")];
    if (opt.disabled) return state;
    apply(s, opt.change);
    s.staff[i] = s.day;
    s.tasks[i] = opt.label;
    return record(s, team[i][0] + " · " + opt.label + " · " + opt.impact);
  }
  if (action === "launch" && s.build >= 2 && !s.sent) {
    s.sent = true;
    s.launched = s.day;
    s.users += s.waiting;
    s.waiting = 0;
    return record(s, "Launched! " + s.users + " clients joined.");
  }
  if (action === "next") {
    const { lost, net } = forecast(s);
    s.users -= lost;
    s.cash += net;
    const msg =
      "Day " +
      s.day +
      " · " +
      (net >= 0 ? "+" : "−") +
      "$" +
      Math.abs(net) +
      (lost ? " · Lost " + lost + " clients" : "");
    if (s.cash <= 0) s.end = "Bankrupt";
    else if (s.day === 7)
      s.end = s.sent && s.users >= 20 ? "You made it!" : "Target missed";
    else {
      s.day++;
      s.tasks = ["", "", ""];
    }
    return record(s, msg);
  }
  return state;
}
