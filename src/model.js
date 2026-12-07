/* Times are offsets in hours from Tuesday 8 December 2026 at 12:00 UTC.
   Financial inputs are illustrative, for a single cargo of 3 million MMBtu. */
(function (scope) {
  "use strict";
  const start = Date.UTC(2026, 11, 8, 12);
  const initial = Object.freeze({delay:0, extension:"pending", switchApproved:false, priceA:10.2, priceB:10.04, priceC:10.16, priceD:10.15, clearC:false, clearD:false, dailyCost:60000});
  const buyers = [
    {id:"A", planned:0, end:24, freight:1200000, switching:0},
    {id:"B", planned:24, end:96, freight:1080000, switching:90000, approval:"switchApproved"},
    {id:"C", planned:-12, end:24, freight:880000, switching:120000, approval:"clearC"},
    {id:"D", planned:42, end:132, freight:1480000, switching:180000, approval:"clearD"}
  ];
  const steps = [
    {label:"Original plan", delay:0, extension:"pending", switchApproved:false},
    {label:"Ship delayed", delay:48, extension:"pending", switchApproved:false},
    {label:"A confirms", delay:48, extension:"confirmed", switchApproved:false},
    {label:"Switch cleared", delay:48, extension:"declined", switchApproved:true}
  ];
  const date = hours => new Intl.DateTimeFormat("en-GB", {weekday:"short", day:"numeric", month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC",hourCycle:"h23"}).format(start + hours*3600000);
  function evaluate(state) {
    const delayCost = state.delay / 24 * state.dailyCost;
    const choices = buyers.map(buyer => ({
      ...buyer,
      end: buyer.id === "A" && state.extension === "confirmed" ? 48 : buyer.end,
      price: state["price" + buyer.id] ?? initial["price" + buyer.id],
      extra: delayCost + buyer.switching
    }));
    for (const c of choices) {
      c.eta = c.planned + state.delay;
      c.revenue = Math.round(c.price * 100) * 30000;
      c.margin = c.revenue - 27000000 - c.freight - c.extra;
      c.feasible = false;
      if (c.eta > c.end) {
        if (c.id === "A" && state.extension === "pending" && c.eta <= 48) c.status = "Awaiting extension";
        else c.status = "Outside window";
      } else if (c.approval && !state[c.approval]) c.status = "Switch restricted";
      else {c.feasible = true; c.status = "Available";}
    }
    const ranked = choices.filter(c=>c.feasible).sort((a,b)=>b.margin-a.margin || a.id.localeCompare(b.id));
    return {choices,ranked,best:ranked[0]||null};
  }
  // Explore the value of obtaining an outstanding approval; keep the desk state intact.
  function forecast(state, additionalDelay = 0) {
    if (evaluate(state).best) return null;
    const trial = {
      ...state,
      delay: state.delay + additionalDelay,
      extension: state.extension === "pending" ? "confirmed" : state.extension,
      switchApproved: true, clearC:true, clearD:true
    };
    const candidate = evaluate(trial).best;
    if (!candidate) return null;
    return {
      ...candidate,
      buffer: candidate.end - candidate.eta,
      condition: candidate.id === "A"
        ? "Buyer A must confirm the extended Thursday window."
        : "The desk must obtain switching approval and cover its commitment to A."
    };
  }
  const model = {initial,buyers,steps,evaluate,forecast,date};
  if (typeof module !== "undefined" && module.exports) module.exports = model;
  else scope.CargoModel = model;
})(globalThis);
