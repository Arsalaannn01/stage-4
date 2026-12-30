const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),E=require('../engine'),I=require('../inputs');
const nodes={};const doc={getElementById(id){return nodes[id]??={innerHTML:'',textContent:'',value:'',hidden:false,disabled:false}},createElement(){return{click(){}}}};
const ctx=vm.createContext({SeatCraft:E,SeatInputs:I,document:doc,window:{scrollTo(){},print(){}},console,setTimeout(fn){fn();return 1},clearTimeout(){},URL,Blob,performance});
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8'),ctx);
const go=s=>vm.runInContext(s,ctx);
for (const p of ['overview','roster','rooms','rules','plan','outputs','changes','compare','status']){go("go('"+p+"')");assert(nodes.app.innerHTML.includes('<h1>'),p)}
go("choosePreset(115);go('rooms');brush='broken';editSeat(roomList[0].seats[5].id);go('rules');setRule('same',10);go('plan');generate()");
assert(go('valid()'));assert.equal(go('plan.size'),115);const before=go('E.score(plan,g,rules).total');go('improve()');assert(go('E.score(plan,g,rules).total')<before);assert(go('valid()'));
go("go('compare');loadSampleBaseline()");assert(nodes.app.innerHTML.includes('Like-for-like results'));go("go('plan');approve()");assert.equal(go('page'),'outputs');assert(go('approved'));go("outputTab='lookup';render()");nodes.rollLookup={value:'SC101'};go('findRoll()');assert(nodes.lookupResult.innerHTML.includes('SC101'));
go("go('changes')");nodes.newRoll={value:'SC999'};nodes.newSubject={value:'Data Science'};nodes.newGround={checked:false};nodes.newAisle={checked:false};nodes.newExtra={checked:false};go('addStudent()');assert.equal(go('plan.size'),116);assert(go('valid()'));assert.equal(go('repairSummary.kept'),115);assert.equal(go('approved'),false);
go("go('rooms');brush='pillar';editSeat(roomList[0].seats[6].id)");assert(go('valid()'));assert.equal(go('plan.size'),116);
console.log('PASS: controller routes, room edit, generation, improvement, comparison, approval, lookup and late-change repair.');
