(function () {
  "use strict";
  const {initial, steps, evaluate, forecast, date} = window.CargoModel;
  const state = {...initial};
  const get = id => document.getElementById(id);
  let presenting = false, active = 0, additionalDelay = 0;
  const millions = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(n/1000000)+"m";
  const stepButtons=steps.map((step,i)=>{
    const button=document.createElement("button");button.type="button";
    const number=document.createElement("em");number.textContent=String(i+1).padStart(2,"0");
    button.append(number,step.label);button.onclick=()=>selectStep(i);
    get("steps").append(button);return button;
  });
  function selectStep(i){
    const {delay,extension,switchApproved}=steps[i];
    additionalDelay = 0;
    window.CargoScene.resetSailing();
    Object.assign(state,{delay,extension,switchApproved,clearC:false,clearD:false});render();
  }
  function reason(best,choices){
    if (!best) {
      const restricted = choices.filter(c => c.status === "Switch restricted").map(c => c.id);
      if (restricted.length) return "No delivery is cleared within its window. Switch clearance is outstanding for " + restricted.join(", ") + ".";
      return "All four arrivals fall outside their confirmed windows.";
    }
    const available = choices.filter(c => c.feasible);
    if (available.length > 1) {
      if (available.some(c => c.id !== best.id && c.margin === best.margin))
        return "The leading margins are equal. Ties favour A, then the first buyer alphabetically.";
      return "Buyer " + best.id + " has the highest estimated margin among " + available.length + " available destinations.";
    }
    if (best.id === "A") return state.delay > 24 ? "Buyer A confirmed the extension and the revised arrival fits." : "The vessel can reach A within its original agreed window.";
    return "Buyer " + best.id + " is the only cleared destination the vessel can reach within its window.";
  }
  function render(){
    const {choices,best}=evaluate(state);
    get("delay").value=state.delay;get("hours").textContent=state.delay+" h";
    get("extension").value=state.extension;get("permission").checked=state.switchApproved;
    get("clearC").checked=state.clearC; get("clearD").checked=state.clearD;
    active=steps.findIndex(s=>s.delay===state.delay&&s.extension===state.extension&&s.switchApproved===state.switchApproved&&!state.clearC&&!state.clearD);
    stepButtons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===active)));
    get("recommend").textContent=best?"Buyer "+best.id+" leads":"Hold decision";
    get("bestmargin").textContent=best?millions(best.margin):"";
    get("reason").textContent=reason(best,choices);
    get("decision").classList.toggle("hold",!best);
    const candidate = best ? null : forecast(state, additionalDelay);
    get("forecast").hidden = Boolean(best);
    get("stress").value = additionalDelay;
    get("forecast-title").textContent = candidate
      ? "Buyer " + candidate.id + " · " + millions(candidate.margin) + " if cleared"
      : "No route fits this scenario";
    if (candidate) {
      const timing = candidate.buffer ? candidate.buffer + " h before closing" : "at the window cutoff";
      get("forecast-note").textContent = candidate.condition + " Projected arrival: " + date(candidate.eta) + " UTC, " + timing + ".";
    } else {
      get("forecast-note").textContent = "Trading would need to explore a new delivery window.";
    }
    const key = get("mapkey");
    key.dataset.state = best ? "active" : candidate ? "conditional" : "hold";
    key.textContent = best ? "Recommended · Buyer " + best.id : candidate ? "Conditional · Buyer " + candidate.id : "Hold · No route within window";
    get("adjusted").textContent = "Expected arrival (+" + state.delay + " h)";
    const rows=choices.map(c=>{
      const tr=document.createElement("tr");tr.classList.toggle("selected",!!best&&c.id===best.id);
      ["Buyer "+c.id,date(c.planned),date(c.eta),date(c.end),c.status,millions(c.margin)].forEach((v,i)=>{
        const td=document.createElement("td");td.textContent=v;
        if(i===2)td.className="eta";if(i===4)td.className="status";if(i===5)td.className="num";tr.append(td);
      });return tr;
    });
    get("rows").replaceChildren(...rows);window.CargoScene.focus(best?.id??null, candidate?.id??null);
  }
  get("stress").onchange = e => {additionalDelay = Number(e.target.value); render()};
  get("delay").oninput=e=>{state.delay=Number(e.target.value);render()};
  get("extension").onchange=e=>{state.extension=e.target.value;render()};
  get("permission").onchange=e=>{state.switchApproved=e.target.checked;render()};
  for(const key of ["clearC","clearD"]) get(key).onchange=e=>{state[key]=e.target.checked;render()};
  const financialKeys=["priceA","priceB","priceC","priceD","dailyCost"];
  financialKeys.forEach(key=>{
    const input=get(key);input.value=state[key];input.required=true;
    input.oninput=()=>{if(input.checkValidity()){state[key]=input.valueAsNumber;render()}};
    input.onblur=()=>{if(!input.checkValidity())input.value=state[key]};
  });
  get("reset").onclick=()=>{additionalDelay=0;window.CargoScene.resetSailing();Object.assign(state,initial);financialKeys.forEach(k=>get(k).value=state[k]);get("camera").click();render()};
  function setPresentation(next){
    presenting=next;document.body.classList.toggle("presenting",next);
    get("present").textContent=next?"Exit presentation":"⛶  Present";
    get("present").setAttribute("aria-pressed",String(next));
    get("present").title=next?"Use the left and right arrow keys to step through the scenario.":"Enter presentation mode";
  }
  get("present").onclick=async()=>{
    setPresentation(!presenting);
    if(presenting){window.scrollTo(0,0);if(document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen()}catch{ /* Focus view works when fullscreen is unavailable. */ }}}
    else if(document.fullscreenElement)await document.exitFullscreen();
  };
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)setPresentation(false)});
  document.addEventListener("keydown",e=>{
    if(!presenting||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==="Escape"){setPresentation(false);return}
    if(["INPUT","SELECT","TEXTAREA","CANVAS"].includes(e.target.tagName))return;
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();selectStep(Math.max(0,Math.min(steps.length-1,active+(e.key==="ArrowRight"?1:-1))))}
  });
  render();
})();
