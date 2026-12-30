const assert=require('node:assert/strict'),E=require('../engine.js');
const g=E.graph(E.rooms()),r={...E.defaultRules};
assert.equal(g.available.length,132);
assert.equal(g.edges.some(([a,b])=>{const x=g.byId.get(a),y=g.byId.get(b);return x.row===y.row&&x.col===3&&y.col===4}),false);
assert.equal(g.edges.some(([a,b])=>!E.usable(g.byId.get(a))||!E.usable(g.byId.get(b))),false);
for (const count of [115,120]){
 const students=E.preset(count),a=E.assign(students,g);assert(a.ok);assert.equal(a.plan.size,count);assert(E.validate(a.plan,students,g).valid);
 const before=E.score(a.plan,g,r),t=Date.now(),result=E.optimize(a.plan,g,r,30),after=E.score(a.plan,g,r);
 assert.equal(result.initial,before.total);assert.equal(result.final,after.total);assert(after.total<before.total);assert(E.validate(a.plan,students,g).valid);
 assert.equal(after.total,after.same*r.same+after.roll*r.roll);
 assert.equal(E.csv(a.plan,g).split('\r\n').length,count+1);assert(E.lookup(a.plan,g,'sc101'));assert.equal(E.lookup(a.plan,g,'SC999'),null);
 console.log(JSON.stringify({students:count,usableSeats:g.available.length,assigned:a.plan.size,initialPenalty:before.total,finalPenalty:after.total,samePairs:after.same,rollPairs:after.roll,acceptedSwaps:result.accepted,stop:result.stop,elapsedMs:Date.now()-t,hardViolations:0}));
 // Verify local score delta equals full recomputation on feasible swaps.
 let checked=0;for(let i=0;i<g.available.length&&checked<10;i++)for(let j=i+1;j<g.available.length&&checked<10;j++){
  const [x,y]=[g.available[i].id,g.available[j].id],d=E.delta(a.plan,g,r,x,y);if(d===null)continue;
  const old=E.score(a.plan,g,r).total;E.swap(a.plan,x,y);assert.equal(E.score(a.plan,g,r).total-old,d);assert(E.validate(a.plan,students,g).valid);E.swap(a.plan,x,y);checked++;
 }
 assert.equal(checked,10);
 // Find an invalid swap involving a restricted student and prove it is blocked.
 const restricted=[...a.plan].find(([,s])=>s.ground);
 const upper=g.available.find(s=>s.floor>0);assert(!E.canSwap(a.plan,g,restricted[0],upper.id));
}
assert.equal(E.assign(E.preset(133),g).ok,false);
const broken=E.rooms();broken.forEach(room=>room.seats.forEach(s=>{if(s.extra){s.extra=false;s.status='usable'}}));assert.equal(E.assign(E.preset(115),E.graph(broken)).ok,false);
assert.throws(()=>E.assign([{roll:'X1',subject:'A'},{roll:'X1',subject:'B'}],g),/Duplicate/);
console.log('PASS: feasibility, scoring, eligibility, invalid capacity, duplicate validation, swaps, export and lookup.');
