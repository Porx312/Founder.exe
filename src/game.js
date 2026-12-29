export const team = [
  [
    "Alex",
    "Engineer",
    500,
    "Build a feature",
    "Builds the prototype. Two features unlock launch.",
  ],
  [
    "Mia",
    "Designer",
    350,
    "Polish the product",
    "Improves conversion. Each design pass adds two customers per campaign.",
  ],
  [
    "Leo",
    "Marketer",
    400,
    "Run a campaign",
    "Brings in customers after launch. Each pays $100 per day.",
  ],
];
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
});
export const payroll = (s) =>
  team.reduce((v, t, i) => v + (s.staff[i] ? t[2] : 0), 0);
export function move(state, action, i) {
  const s = structuredClone(state);
  if (s.end) return state;
  let message = "";
  if (action === "hire" && s.staff[i] === 0) {
    s.staff[i] = -1;
    message = team[i][0] + " joined the team.";
  } else if (action === "work" && s.staff[i] && s.staff[i] !== s.day) {
    if (i === 2 && !s.sent) return state;
    if (i === 0) message = "Feature " + ++s.build + " ready.";
    if (i === 1) message = "Design pass " + ++s.design + " complete.";
    if (i === 2) {
      let leads = 4 + 2 * s.design + s.build;
      s.users += leads;
      message = "Campaign won " + leads + " customers.";
    }
    s.staff[i] = s.day;
  } else if (action === "launch" && s.build >= 2 && !s.sent) {
    s.sent = true;
    message = "Your product is live! Run a campaign.";
  } else if (action === "next") {
    const net = 100 * s.users - payroll(s) - 250;
    s.cash += net;
    message =
      "Day " +
      s.day +
      " closed · " +
      (net >= 0 ? "+" : "−") +
      "$" +
      Math.abs(net);
    if (s.cash <= 0) s.end = "Bankrupt";
    else if (s.day === 7)
      s.end = s.sent && s.users >= 20 ? "You made it!" : "Target missed";
    else s.day++;
  } else return state;
  s.log = [message, ...s.log].slice(0, 5);
  return s;
}
