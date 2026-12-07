const assert=require("node:assert/strict");
const {initial,steps,evaluate}=require("./src/model.js");
const simulate=(changes={})=>evaluate({...initial,...changes});
assert.deepEqual(steps.map(s=>simulate(s).best?.id??null),["A",null,"A","B"]);
assert.equal(simulate({delay:24}).best.id,"A");
assert.equal(simulate({delay:48,extension:"confirmed"}).best.id,"A");
assert.equal(simulate({delay:54,extension:"confirmed"}).best,null);
assert.equal(simulate({delay:72,switchApproved:true}).best.id,"B");
assert.equal(simulate({delay:78,switchApproved:true}).best,null);
assert.equal(simulate({delay:48,extension:"pending"}).choices[0].status,"Awaiting extension");
assert.equal(simulate({delay:48,extension:"declined"}).choices[0].status,"Outside window");
assert.equal(simulate({priceB:15}).best.id,"A");
assert.equal(simulate({switchApproved:true,priceB:15}).best.id,"B");
assert.equal(simulate().best.margin,2400000);
assert.equal(simulate({delay:48,extension:"confirmed"}).best.margin,2280000);
for(let delay=0;delay<=96;delay+=6){
 for(const extension of ["pending","confirmed","declined"]){
  for(const switchApproved of [false,true]){
    const result=simulate({delay,extension,switchApproved});
    assert.ok(result.ranked.every(c=>c.eta<=c.end&&(c.id==="A"||switchApproved)));
    assert.ok(result.ranked.every((c,i)=>i===0||c.margin<=result.ranked[i-1].margin));
  }
 }
}
console.log("All scenario, permission, margin and boundary checks passed.");

const {forecast}=require("./src/model.js");
const held={...initial,delay:48};
assert.equal(forecast(initial),null);
assert.equal(forecast(held).id,"A");
assert.equal(forecast(held).buffer,0);
assert.equal(forecast(held,6).id,"B");
assert.equal(forecast(held,6).eta,78);
assert.equal(forecast(held,6).margin,1815000);
assert.equal(forecast({...held,extension:"declined"}).id,"B");
assert.equal(forecast({...held,priceB:14}).id,"B");
assert.equal(forecast({...held,delay:72},6).id,"D");
assert.equal(forecast({...held,delay:90},6),null);
assert.equal(evaluate(held).best,null);
for(let delay=0;delay<=96;delay+=6){
  for(const c of simulate({delay}).choices)assert.equal(c.eta,c.planned+delay);
}
console.log("Planned and delayed arrivals, conditional margins and hold branches passed.");

const allCleared = {switchApproved:true,clearC:true,clearD:true,extension:"declined"};
assert.deepEqual([30,54,78,96].map(delay=>simulate({...allCleared, delay}).best?.id??null),["C","B","D",null]);
for (const [approval,id,limit] of [["switchApproved","B",72],["clearC","C",36],["clearD","D",90]]) {
  assert.equal(simulate({delay:limit,[approval]:true,extension:"declined"}).best.id,id);
  assert.ok(!simulate({delay:limit+6,[approval]:true}).choices.find(c=>c.id===id).feasible);
}
for(let delay=0;delay<=96;delay+=6){
  for(let mask=0;mask<8;mask++){
    for(const extension of ["pending","confirmed","declined"]){
      const state={...initial,delay,extension,switchApproved:Boolean(mask&1),clearC:Boolean(mask&2),clearD:Boolean(mask&4)};
      const result=evaluate(state);
      assert.equal(result.choices.length,4);
      for (const c of result.ranked) assert.ok(c.eta<=c.end && (!c.approval||state[c.approval]));
      if (result.best) assert.equal(result.best.margin,Math.max(...result.ranked.map(c=>c.margin)));
      const candidate=forecast(state);
      if (candidate) assert.ok(!result.best && candidate.eta<=candidate.end);
    }
  }
}
console.log("Four-buyer clearance, deadline and margin comparisons passed.");
