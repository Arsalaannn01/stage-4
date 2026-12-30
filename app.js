/* Browser controller. All exam data lives in memory, never on a server. */
const E=SeatCraft,I=SeatInputs;
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages=[['overview','Overview'],['roster','Student roster'],['rooms','Room editor'],['rules','Exam rules'],['plan','Seating & optimization'],['outputs','Print & lookup'],['changes','Late changes'],['compare','Plan comparison'],['status','Project status']];
let roomList=E.rooms(),students=E.preset(120),rules={...E.defaultRules},g=E.graph(roomList),plan=null,initialScore=null,history=[],approved=false,page='overview',roomIndex=0,brush='broken',selected=[],outputTab='chart',filter='',subjectFilter='all',message='',timer,rosterSource='Synthetic preset',roomSource='Synthetic layouts',historical=null,historicalSource='',repairSummary=null,importNote='',busy=false;
const subjects=()=>[...new Set(students.map(s=>s.subject))];
const subjectClass=s=>'s'+(Math.max(0,subjects().indexOf(s))%8);
const floorName=f=>f===0?'Ground floor':'Floor '+f;
const sourceLabel=()=>rosterSource.startsWith('Synthetic')&&roomSource.startsWith('Synthetic')?'Synthetic demonstration':'Local inputs (not independently verified)';
function notify(s){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,4000)}
function go(p){page=p;selected=[];render();window.scrollTo({top:0,behavior:'smooth'})}
function invalidate(){plan=null;initialScore=null;approved=false;selected=[];history=[];g=E.graph(roomList);historical=null;historicalSource='';repairSummary=null}
const button=(label,fn,primary=false,disabled=false)=>'<button class="btn '+(primary?'primary':'')+'" onclick="'+fn+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const head=(title,desc,action='')=>'<div class="heading"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';
const notice=(t,warn=false)=>'<div class="notice '+(warn?'warn':'')+'">'+t+'</div>';
const stat=(l,n,d,good=false)=>'<div class="card stat"><span>'+l+'</span><strong class="'+(good?'good':'')+'">'+n+'</strong><small>'+d+'</small></div>';
const section=(t,body)=>'<section class="card"><h2>'+t+'</h2>'+body+'</section>';
const actions=(back,next)=>'<div class="actions">'+back+next+'</div>';
const counts=()=>({available:g.available.length,blocked:g.seats.length-g.available.length,assigned:plan?plan.size:0,access:g.available.filter(s=>s.status==='accessible').length});
const valid=()=>plan&&E.validate(plan,students,g).valid;
function metric(l,n,desc=''){return '<div class="metric"><div>'+l+(desc?'<small>'+desc+'</small>':'')+'</div><strong>'+n+'</strong></div>'}
function overview(){
  const c=counts();
  return head('Exam seating workspace','Import local inputs, generate a feasible arrangement and improve its score.',button('Start setup',"go('roster')",true))+
  notice('Data: '+esc(rosterSource)+' · '+esc(roomSource)+'. Files remain in your browser. Included examples are synthetic.')+
  '<div class="stats">'+stat('Students',students.length,esc(rosterSource))+stat('Classrooms',roomList.length,'Irregular layouts')+stat('Usable seats',c.available,'Across all rooms')+stat('Plan status',approved?'Approved':plan?'Draft':'Not created',plan?'Assigned '+c.assigned+' students':'Generate a seating plan',!!approved)+'</div>'+
  '<div class="split">'+section('Exam workflow',[['Student roster','Import CSV or choose a preset','roster'],['Room editor','Mark unusable and accessible seats','rooms'],['Exam rules','Inspect constraints and set weights','rules'],['Seating & optimization','Assign, score, improve and swap seats','plan'],['Print & lookup','Approve, print and export the plan','outputs'],['Late changes','Add a student or block a seat without starting over','changes'],['Plan comparison','Score an authorized baseline using identical rules','compare']].map(([t,d,p])=>'<div class="flow"><div><strong>'+t+'</strong><small>'+d+'</small></div>'+button('Open',"go('"+p+"')")+'</div>').join(''))+section('Capacity by room',roomList.map(r=>{let count=r.seats.filter(E.usable).length;return '<div class="metric"><div style="flex:1">'+esc(r.name)+'<small>'+floorName(r.floor)+' · '+count+' of '+r.seats.length+' seats</small><div class="bar"><i style="width:'+count/r.seats.length*100+'%"></i></div></div><strong>'+count+'</strong></div>'}).join('')+'<p class="hint">Room layouts can be imported as JSON or edited directly.</p>')+'</div>';
}
function choosePreset(n){students=E.preset(n);rosterSource='Synthetic preset';filter='';subjectFilter='all';invalidate();message='';render();notify(n+' sample students loaded.')}
function studentTable(){
  const filtered=students.filter(s=>(subjectFilter==='all'||s.subject===subjectFilter)&&s.roll.toLowerCase().includes(filter.toLowerCase()));
  return '<div class="table-scroll"><table><thead><tr><th>Roll number</th><th>Exam subject</th><th>Required accommodation</th></tr></thead><tbody>'+filtered.slice(0,12).map(s=>'<tr><td><b>'+esc(s.roll)+'</b></td><td><span class="tag '+subjectClass(s.subject)+'">'+esc(s.subject)+'</span></td><td>'+([s.ground?'Ground floor':'',s.aisle?'Aisle':'',s.extra?'Extra space':''].filter(Boolean).join(', ')||'None')+'</td></tr>').join('')+'</tbody></table></div><p class="hint">Showing '+Math.min(12,filtered.length)+' of '+filtered.length+' matching records.</p>';
}
function roster(){const c=counts();return head('Student roster','Import an authorized roster CSV or select a repeatable sample.',button('Continue to rooms',"go('rooms')",true))+
  '<div class="stats">'+stat('Students',students.length,esc(rosterSource))+stat('Subjects',new Set(students.map(s=>s.subject)).size,'Distinct exam papers')+stat('Access needs',students.filter(s=>s.ground||s.aisle||s.extra).length,'Restricted seat eligibility')+stat('Capacity',c.available,c.available>=students.length?'Sufficient total seats':'Not enough seats',c.available>=students.length)+'</div>'+
  section('Load and inspect students','<div class="row">'+button('Load 120 students','choosePreset(120)',true)+button('Load 115 students','choosePreset(115)')+'</div><div class="field" style="margin-top:15px"><label for="rosterFile">Import local roster CSV</label><input id="rosterFile" type="file" accept=".csv,text/csv" onchange="importRoster(this)"><small>Required: rollNo, subject. Optional: needsGroundFloor, needsAisle, needsExtraSpace.</small></div>'+button('Download CSV template','downloadRosterTemplate()')+(importNote?notice(esc(importNote)):'')+'<div class="row" style="margin:16px 0"><input aria-label="Filter roll number" placeholder="Search roll number" value="'+esc(filter)+'" oninput="filter=this.value;updateStudents()"><select aria-label="Filter by subject" onchange="subjectFilter=this.value;updateStudents()"><option value="all">All subjects</option>'+subjects().map(s=>'<option '+(subjectFilter===s?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></div><div id="studentsTable">'+studentTable()+'</div>')+
  actions(button('Back',"go('overview')"),button('Continue to rooms',"go('rooms')",true));
}
function updateStudents(){$('studentsTable').innerHTML=studentTable()}
function roomTabs(){return '<div class="tabbar">'+roomList.map((r,i)=>'<button class="btn '+(i===roomIndex?'selected':'')+'" onclick="chooseRoom('+i+')">'+esc(r.name)+' ('+r.seats.filter(E.usable).length+')</button>').join('')+'</div>'}
function chooseRoom(i){roomIndex=i;selected=[];render()}
function grid(mode){
  const r=roomList[roomIndex];
  return '<div class="board">FRONT OF CLASSROOM / BLACKBOARD</div><div class="seat-grid dynamic-grid" style="--columns:'+r.cols+'">'+r.seats.map(s=>{
    const st=plan?.get(s.id),editing=mode==='edit',selectedSeat=selected.includes(s.id),cls=s.status+(st&&!editing?' '+subjectClass(st.subject):'')+(selectedSeat?' picked':'');
    const label=st&&!editing?esc(st.roll):'S'+s.num;
    const sub=st&&!editing?esc(st.subject.slice(0,5)):s.status==='usable'?'Seat':s.status==='accessible'?'Access':s.status;
    return '<button style="'+((r.aisleAfter||[]).includes(s.col)?'margin-right:6px;':'')+((r.aisleAfter||[]).includes(s.col-1)?'margin-left:6px;':'')+'" class="'+cls+'" aria-label="'+esc(s.id+' '+s.status+(st?' '+st.roll:''))+'" title="'+esc(s.id+' | '+s.status+' | Aisle: '+s.aisle+' | Extra space: '+s.extra)+'" onclick="'+(editing?'editSeat':'selectSeat')+'(\''+s.id+'\')"><span>'+label+'</span><small>'+sub+'</small></button>';
  }).join('')+'</div><div class="legend">'+(mode==='plan'?subjects().map(s=>'<span><i class="'+subjectClass(s)+'"></i>'+esc(s)+'</span>').join(''):'<span><i style="background:#f5f9fb"></i>Usable</span>')+'<span><i style="background:#fbe8e6"></i>Broken</span><span><i style="background:#dfe7ea"></i>Pillar</span><span><i style="background:#f4f5f7;border-style:dashed"></i>Missing</span><span><i style="border:2px solid #d0a443"></i>Accessible</span></div>';
}
function roomsPage(){const r=roomList[roomIndex];return head('Room editor','Mark the physical seat layout before generating an assignment.',button('Continue to rules',"go('rules')",true))+notice('Choose a seat type or toggle aisle/extra-space eligibility, then click a cell. If a plan exists, changes trigger targeted repair; infeasible changes are rolled back.')+roomTabs()+
  '<div class="split">'+section(esc(r.name)+' · '+floorName(r.floor),grid('edit'))+section('Seat type','<div class="toolgrid">'+['usable','broken','pillar','missing','accessible','toggle aisle','toggle extra'].map(s=>'<button class="btn '+(brush===s?'selected':'')+'" onclick="brush=\''+s+'\';render()">'+s[0].toUpperCase()+s.slice(1)+'</button>').join('')+'</div>'+metric('Usable seats',r.seats.filter(E.usable).length)+metric('Unavailable cells',r.seats.filter(s=>!E.usable(s)).length)+metric('Accessible seats',r.seats.filter(s=>s.status==='accessible').length)+'<p class="hint">Aisle boundaries are defined in the imported JSON. Toggle individual aisle and extra-space flags to reflect measured seating.</p>'+button('Restore sample rooms','restoreRooms()')+'<div class="field" style="margin-top:18px"><label for="roomFile">Import room JSON</label><input type="file" id="roomFile" accept=".json,application/json" onchange="importRooms(this)"></div>'+button('Download room template','downloadRoomTemplate()')+' '+button('Export layouts','downloadRooms()')+(importNote?notice(esc(importNote)):''))+'</div>'+actions(button('Back to roster',"go('roster')"),button('Continue to rules',"go('rules')",true));}
function editSeat(id){
 const next=JSON.parse(JSON.stringify(roomList)),s=next.flatMap(r=>r.seats).find(s=>s.id===id);if(!s)return;
 if(brush==='toggle aisle')s.aisle=!s.aisle;else if(brush==='toggle extra')s.extra=!s.extra;else{s.status=brush;if(brush==='accessible')s.extra=true;else if(brush==='usable')s.extra=false}
 const result=commitChange(students,next,'Seat '+id+' updated');if(result){roomSource=roomSource.startsWith('Synthetic')?'Synthetic layouts (edited)':'Edited local layouts';render()}
}
function restoreRooms(){roomList=E.rooms();roomIndex=0;roomSource='Synthetic layouts';invalidate();message='';render();notify('Original sample layouts restored.')}
function rulesPage(){return head('Exam rules','Hard constraints are enforced; soft constraints contribute to a weighted penalty.',button('Continue to plan',"go('plan')",true))+notice('Rule definitions and weights are provisional until verified with the examination cell.')+
  '<div class="split">'+section('Mandatory constraints',[['Valid seat','No assignment to broken, missing or pillar cells.'],['Unique allocation','Each student assigned exactly once.'],['Capacity','At most one student per usable seat.'],['Accommodation','Ground-floor, aisle and extra-space requirements.']].map(([t,d])=>metric(t,'<span class="good">Enforced</span>',d)).join(''))+
  section('Soft-rule weights','<div class="rule"><div><strong>Same subject</strong><small>Points per adjacent pair</small></div><input aria-label="Same subject weight" type="number" min="0" max="100" value="'+rules.same+'" onchange="setRule(\'same\',this.value)"></div><div class="rule"><div><strong>Near roll numbers</strong><small>Points per conflicting pair</small></div><input aria-label="Roll gap weight" type="number" min="0" max="100" value="'+rules.roll+'" onchange="setRule(\'roll\',this.value)"></div><div class="rule"><div><strong>Minimum roll gap</strong><small>Same roll-series prefix only</small></div><input aria-label="Minimum roll gap" type="number" min="1" max="20" value="'+rules.gap+'" onchange="setRule(\'gap\',this.value)"></div><p class="hint">Side-by-side and front/back pairs are counted once. No diagonal or cross-aisle edges.</p>'+button('Reset weights','resetRules()')+'<div class="field" style="margin-top:16px"><label for="ruleFile">Import rules JSON</label><input id="ruleFile" type="file" accept=".json" onchange="importRules(this)"></div>'+button('Export rule configuration','downloadRules()'))+'</div>'+actions(button('Back to room editor',"go('rooms')"),button('Continue to plan',"go('plan')",true))}
function setRule(k,v){rules[k]=Math.min(k==='gap'?20:100,Math.max(k==='gap'?1:0,Math.trunc(Number(v)||0)));if(plan){initialScore=E.score(plan,g,rules).total;history=[];approved=false}message='';render()}
function resetRules(){rules={...E.defaultRules};if(plan){initialScore=E.score(plan,g,rules).total;history=[];approved=false}render()}
function generate(){
  try{g=E.graph(roomList);const result=E.assign(students,g);if(!result.ok){invalidate();message=result.reason;render();return}plan=result.plan;
    const validation=E.validate(plan,students,g);if(!validation.valid)throw Error(validation.errors.join('; '));
    initialScore=E.score(plan,g,rules).total;approved=false;selected=[];history=[];message='Initial feasible assignment created.';render();notify('Assigned all '+students.length+' students.')}
  catch(err){invalidate();message=err.message;render()}
}
function improve(){
  if(!plan||busy)return;busy=true;const target=plan;const b=$('improveBtn');if(b){b.disabled=true;b.textContent='Optimizing…'}
  setTimeout(()=>{try{if(plan!==target)return;const result=E.optimize(plan,g,rules,g.available.length>400?5:g.available.length>250?10:30);const ok=E.validate(plan,students,g);if(!ok.valid)throw Error(ok.errors.join('; '));history.push(result);approved=false;selected=[];message=result.stop+'. '+result.accepted+' improving swaps accepted.';render();notify('Penalty '+result.initial+' → '+result.final+'.')}catch(err){message=err.message;render()}finally{busy=false}},40)
}
function selectSeat(id){if(!plan){notify('Generate a plan first.');return}if(!E.usable(g.byId.get(id))){notify('This seat is unavailable.');return}if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length===2)selected=[id];else selected.push(id);render()}
function swapPreview(){
  if(selected.length!==2)return metric('Selected seats',selected.length+' / 2','Select two usable seats in the same room.');
  const[a,b]=selected,x=plan.get(a),y=plan.get(b),d=E.delta(plan,g,rules,a,b),base=E.score(plan,g,rules).total;
  return metric(esc(x?.roll||'Empty')+' ↔ '+esc(y?.roll||'Empty'),selected.length+'/2')+(d===null?notice('Swap blocked: it would violate seat eligibility or move two empty seats.',true):metric('Penalty after swap',base+d)+metric('Change','<span class="'+(d<=0?'good':'bad')+'">'+(d>0?'+':'')+d+'</span>')+button('Apply swap','applySwap()',true))+button('Clear selection','selected=[];render()');
}
function applySwap(){if(selected.length!==2||!E.canSwap(plan,g,...selected)){notify('Swap is not eligible.');return}E.swap(plan,...selected);approved=false;selected=[];message='Manual swap applied; penalty recalculated.';render()}
function approve(){if(!valid()){notify('Only a fully valid plan can be approved.');return}approved=true;notify('Plan approved.');go('outputs')}
function planPage(){
  const scored=plan?E.score(plan,g,rules):null,v=plan?E.validate(plan,students,g):null,last=history.at(-1);
  return head('Seating & optimization','Generate a feasible first plan, improve the score and review individual seats.',button(plan?'Regenerate initial plan':'Generate initial plan','generate()',true))+
   (message?notice(esc(message),!plan):notice('Begin with the full initial assignment. Then run the improving-swap search.'))+
   (plan?'<div class="stats">'+stat('Assigned',plan.size+'/'+students.length,'Students',v.valid)+stat('Initial penalty',initialScore,'Before optimization')+stat('Current penalty',scored.total,'Weighted soft conflicts',scored.total<=initialScore)+stat('Hard violations',v.errors.length,'Must be zero',v.valid)+'</div>':'')+
   roomTabs()+'<div class="split">'+section(esc(roomList[roomIndex].name)+(approved?' · Approved':plan?' · Draft':' · Not assigned'),grid('plan'))+
   section('Penalty & validation','<div class="score"><span>Current penalty</span><strong>'+(scored?.total??'—')+'</strong><span>Lower is better, if all hard constraints hold.</span></div>'+
   metric('Same-subject pairs',scored?scored.same*rules.same:'—',scored?scored.same+' pair(s) × '+rules.same:'No plan')+
   metric('Roll-gap conflicts',scored?scored.roll*rules.roll:'—',scored?scored.roll+' pair(s) × '+rules.roll:'No plan')+
   metric('Feasibility',v?(v.valid?'<span class="good">Valid</span>':'<span class="bad">Invalid</span>'):'Not checked')+
   '<button id="improveBtn" class="btn primary" onclick="improve()" '+(!plan?'disabled':'')+' style="margin-top:14px">Improve penalty</button>'+
   (last?'<p class="hint">Last run: '+last.initial+' → '+last.final+', '+last.accepted+' accepted swaps. '+esc(last.stop)+'.</p>':'')+
   (scored?.conflicts.length?'<h3>Conflict details</h3><div class="conflict-list">'+scored.conflicts.slice(0,8).map(c=>'<div class="metric"><div>'+esc(c.seats.join(' / '))+'<small>'+esc(c.seats.map(id=>plan.get(id)?.roll).join(' / '))+'</small></div><span>'+[c.same?'Same subject':'',c.roll?'Roll gap':''].filter(Boolean).join(' + ')+'</span></div>').join('')+'</div><small>Showing '+Math.min(8,scored.conflicts.length)+' of '+scored.conflicts.length+' conflicts.</small>':'')+'<h3>Live seat swap</h3>'+swapPreview()+
   '<div style="margin-top:17px">'+button('Approve & view outputs','approve()',true,!v?.valid)+'</div>')+'</div>'+
   actions(button('Back to rules',"go('rules')"),button('View output screen',"go('outputs')"));
}
function outputPage(){
  const r=roomList[roomIndex],rows=r.seats.filter(s=>plan?.has(s.id));
  return head('Print & lookup','Review room charts, export the seating plan or find an assigned roll number.',button('Back to plan',"go('plan')"))+
   notice(approved?'Approved plan. Outputs are ready.':'Generate and approve a valid plan before printing or exporting.',!approved)+
   '<div class="tabbar"><button class="btn '+(outputTab==='chart'?'selected':'')+'" onclick="outputTab=\'chart\';render()">Room charts</button><button class="btn '+(outputTab==='lookup'?'selected':'')+'" onclick="outputTab=\'lookup\';render()">Roll-number lookup</button></div>'+
   (outputTab==='lookup'?section('Find assigned seat','<p class="hint">Enter any roll number from the approved roster.</p><div class="row"><input id="rollLookup" aria-label="Roll number" placeholder="SC101" onkeydown="if(event.key===\'Enter\')findRoll()">'+button('Find seat','findRoll()',true)+'</div><div id="lookupResult"></div>'):
   '<div class="split">'+section('Room-wise seating chart',roomTabs()+'<div class="print-sheet"><h2>SeatCraft · '+esc(r.name)+'</h2><p>'+floorName(r.floor)+' · '+esc(sourceLabel())+'</p>'+
   '<div class="table-scroll"><table><thead><tr><th>Seat</th><th>Roll number</th><th>Paper</th></tr></thead><tbody>'+rows.map(s=>'<tr><td>S'+s.num+'</td><td>'+esc(plan.get(s.id).roll)+'</td><td>'+esc(plan.get(s.id).subject)+'</td></tr>').join('')+'</tbody></table></div>'+
   (rows.length?'':'<div class="empty">No assigned seats to display.</div>')+'<p>SeatCraft output — verify exam-cell rules before official use.</p></div>')+
   '<div class="no-print">'+section('Output actions',metric('Assigned in selected room',rows.length)+metric('Plan approval',approved?'Approved':'Pending')+'<div class="row" style="margin-top:15px">'+button('Print room','printRoom()',true,!approved)+button('Export all rooms CSV','exportPlan()',false,!approved)+'</div><p class="hint">Use browser print to save as PDF. Export includes assigned seats across all rooms.</p>')+'</div></div>');
}
function findRoll(){const query=$('rollLookup').value.trim(),result=approved?E.lookup(plan,g,query):null;$('lookupResult').innerHTML=(!approved?notice('Approve the plan before lookup.',true):result?'<div class="result"><strong>'+esc(result.student.roll)+' · '+esc(result.seat.roomId)+'</strong><p>Seat S'+result.seat.num+' · '+floorName(result.seat.floor)+' · '+esc(result.student.subject)+'</p></div>':notice('Roll number not found in the approved plan.',true))}
function printRoom(){if(approved)window.print()}
function exportPlan(){if(!approved)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([E.csv(plan,g)],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='SeatCraft_Seating_Plan.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Seating plan CSV downloaded.')}
function statusPage(){return head('Project status & validation','Core functionality and remaining field validation.')+'<div class="split">'+section('Implemented','<ul class="status-list"><li>CSV roster import with validation and repeatable sample presets.</li><li>Room JSON import/export, irregular grids and editable eligibility.</li><li>Automatic feasible assignment and weighted penalty optimization.</li><li>Live manual swap validation, score preview and approval.</li><li>Late-student and blocked-seat repair with retained placement count and rollback.</li><li>Historical plan import and like-for-like scoring.</li><li>Room-wise print, CSV export and roll-number lookup.</li></ul>')+section('Remaining field validation','<ul class="status-list"><li>Interview exam cell and two invigilators; confirm actual rules and weights.</li><li>Measure at least three real classrooms.</li><li>Import an authorized anonymized examination roster and historical plan.</li><li>Run user trials and record timings, feedback and actual comparison results.</li><li>Verify the deployed application and collect reviewer feedback.</li></ul><p class="hint">Included input files are synthetic and do not claim fieldwork. The system supports supplied real inputs, but none were provided.</p>')+'</div>'+actions(button('Back to overview',"go('overview')"),button('Try core workflow',"go('roster')",true))}

function downloadFile(name,content,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function downloadRosterTemplate(){downloadFile('SeatCraft_Roster_Template.csv',I.rosterCsv(E.preset(120)),'text/csv')}
function downloadRoomTemplate(){downloadFile('SeatCraft_Room_Template.json',JSON.stringify(E.rooms(),null,2),'application/json')}
function downloadRules(){downloadFile('SeatCraft_Rules.json',JSON.stringify(rules,null,2),'application/json')}
async function importRules(input){try{const f=await fileText(input),next=I.rulesData(f.text);rules=next;if(plan){initialScore=E.score(plan,g,rules).total;history=[];approved=false}render();notify('Rules imported. Verify with the exam cell.')}catch(e){notify('Rules import rejected: '+e.message)}}
function downloadRooms(){downloadFile('SeatCraft_Room_Layouts.json',JSON.stringify(roomList,null,2),'application/json')}
async function fileText(input){const f=input.files?.[0];if(!f)throw Error('Choose a file first.');if(f.size>2_000_000)throw Error('File exceeds 2 MB.');return {text:await f.text(),name:f.name}}
async function importRoster(input){try{const f=await fileText(input),next=I.roster(f.text);students=next;rosterSource='Imported: '+f.name;filter='';subjectFilter='all';invalidate();importNote=next.length+' student records imported. Review before generation.';message='';render();notify(importNote)}catch(e){importNote='Import rejected: '+e.message;render();notify(importNote)}}
async function importRooms(input){try{const f=await fileText(input),next=I.roomData(f.text);roomList=next;roomIndex=0;roomSource='Imported: '+f.name;invalidate();importNote=next.length+' rooms imported.';message='';render();notify(importNote)}catch(e){importNote='Import rejected: '+e.message;render();notify(importNote)}}
function commitChange(nextStudents,nextRooms,label){
 try{
  E.validateRoster(nextStudents);if(nextStudents.length>500)throw Error('At most 500 students supported.');
  const nextGraph=E.graph(nextRooms);
  if(!plan){students=nextStudents;roomList=nextRooms;g=nextGraph;historical=null;historicalSource='';approved=false;message=label+'. Generate a plan when ready.';notify(message);return true}
  const start=performance.now(),result=E.repair(nextStudents,nextGraph,plan,rules);
  if(!result.ok)throw Error(result.reason);
  const v=E.validate(result.plan,nextStudents,nextGraph);if(!v.valid)throw Error(v.errors.join('; '));
  const elapsed=Math.round(performance.now()-start);
  students=nextStudents;roomList=nextRooms;g=nextGraph;plan=result.plan;selected=[];approved=false;history=[];historical=null;historicalSource='';initialScore=result.score;
  repairSummary={label,kept:result.kept,moved:result.moved,added:result.added,removed:result.removed,score:result.score,elapsed};
  message=label+'. '+result.kept+' existing placements retained; '+result.moved+' existing students moved. Reapproval required.';notify(message);return true;
 }catch(err){notify('Change rejected; previous plan retained. '+err.message);return false}
}
function addStudent(){
 try{const s=I.student({roll:$('newRoll').value,subject:$('newSubject').value,ground:$('newGround').checked,aisle:$('newAisle').checked,extra:$('newExtra').checked});
  if(commitChange([...students,s],roomList,'Added '+s.roll)){rosterSource=rosterSource.startsWith('Synthetic')?'Synthetic roster (edited)':'Edited local roster';render()}
 }catch(e){notify(e.message)}
}
function removeStudent(){const roll=$('removeRoll').value.trim().toUpperCase(),next=students.filter(s=>s.roll.toUpperCase()!==roll);if(next.length===students.length){notify('Roll number not found.');return}if(commitChange(next,roomList,'Removed '+roll)){rosterSource=rosterSource.startsWith('Synthetic')?'Synthetic roster (edited)':'Edited local roster';render()}}
function breakSeat(){let id=$('breakSeat').value,next=JSON.parse(JSON.stringify(roomList)),s=next.flatMap(r=>r.seats).find(s=>s.id===id);if(!s||!E.usable(s)){notify('Select a currently usable seat.');return}s.status='broken';if(commitChange(students,next,'Blocked '+id)){roomSource=roomSource.startsWith('Synthetic')?'Synthetic layouts (edited)':'Edited local layouts';render()}}
function changesPage(){
 const r=repairSummary;
 return head('Late-change repair','Add or remove a student, or disable a seat without regenerating the full plan.',button('Back to seating plan',"go('plan')"))+
 notice(plan?'A current plan is available. The repair keeps compatible assignments and uses reassignment paths only if needed.':'No current plan. Changes will update the input data; generate a plan afterward.')+
 '<div class="split">'+section('Student change','<div class="field"><label for="newRoll">Roll number</label><input id="newRoll" placeholder="SC999"></div><div class="field"><label for="newSubject">Subject</label><input id="newSubject" placeholder="Data Science" list="subjectNames"><datalist id="subjectNames">'+subjects().map(s=>'<option value="'+esc(s)+'"></option>').join('')+'</datalist></div><div class="row checks"><label><input id="newGround" type="checkbox"> Ground floor</label><label><input id="newAisle" type="checkbox"> Aisle</label><label><input id="newExtra" type="checkbox"> Extra space</label></div>'+button('Add and repair','addStudent()',true)+'<h3>Remove a student</h3><div class="row"><input id="removeRoll" aria-label="Roll number to remove" placeholder="Roll number">'+button('Remove and repair','removeStudent()')+'</div>')+
 section('Bench or seat unavailable','<div class="field"><label for="breakSeat">Seat to disable</label><select id="breakSeat">'+g.available.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.id)+(plan?.has(s.id)?' · '+esc(plan.get(s.id).roll):' · Empty')+'</option>').join('')+'</select></div>'+button('Mark broken and repair','breakSeat()',true)+'<h3>Last repair result</h3>'+(r?notice(esc(r.label))+metric('Unchanged placements',r.kept)+metric('Existing students moved',r.moved)+metric('Students added / removed',r.added+' / '+r.removed)+metric('Updated penalty',r.score)+metric('Repair time (this device)',r.elapsed+' ms'):'<p class="hint">Run a change to see its impact.</p>')+'<p class="hint">An infeasible change is rejected; no invalid plan is approved. Review and reapprove after a successful repair.</p>')+'</div>';
}
async function importHistorical(input){try{if(!plan)throw Error('Generate a current plan first.');const f=await fileText(input),old=I.previousPlan(f.text,students,g);historical=old;historicalSource='Imported: '+f.name;render();notify('Comparison input loaded.')}catch(err){historical=null;historicalSource='';render();notify('Comparison rejected: '+err.message)}}
function loadSampleBaseline(){const a=E.assign(students,g);if(!a.ok){notify(a.reason);return}historical={plan:a.plan,validation:E.validate(a.plan,students,g)};historicalSource='Generated initial-assignment baseline — synthetic / algorithmic, not a historical manual plan';render()}
function comparePage(){
 const v=historical?.validation,old=historical&&v.valid?E.score(historical.plan,g,rules):null,current=plan?E.score(plan,g,rules):null;
 return head('Plan comparison','Score a past allocation using the same roster, rooms and weights.',button('Back to seating plan',"go('plan')"))+notice('A real historical plan must be authorized and anonymized. The generated baseline is an algorithmic illustration, not historical evidence.')+
 '<div class="split">'+section('Comparison inputs','<div class="field"><label for="historicalFile">Import past-plan CSV</label><input id="historicalFile" type="file" accept=".csv,text/csv" onchange="importHistorical(this)"><small>Required columns: seat, rollNo. Seat IDs must match the active room layout.</small></div>'+button('Use generated baseline','loadSampleBaseline()')+' '+button('Download baseline CSV',"downloadBaseline()",false,!historical||!historical.validation.valid)+'<p class="hint">'+esc(historicalSource||'No comparison loaded.')+'</p>'+(!plan?notice('Generate an active plan first.',true):''))+
 section('Like-for-like results',historical&&!v.valid?notice('Historical input is not a valid allocation for these rules. Comparison withheld.',true)+'<ul>'+v.errors.slice(0,12).map(e=>'<li>'+esc(e)+'</li>').join('')+'</ul>':old&&current?'<div class="score"><span>Penalty reduction versus baseline</span><strong>'+(old.total-current.total)+'</strong><span>Positive means the current plan has fewer weighted conflicts.</span></div><div class="table-scroll"><table><thead><tr><th>Measure</th><th>Baseline</th><th>Current</th></tr></thead><tbody>'+[['Hard violations',0,E.validate(plan,students,g).errors.length],['Same-subject pairs',old.same,current.same],['Roll-gap pairs',old.roll,current.roll],['Weighted penalty',old.total,current.total]].map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="hint">Load a valid comparison input and generate the current plan to see the score breakdown.</p>')+'</div>';
}
function downloadBaseline(){if(historical?.validation.valid)downloadFile('SeatCraft_Baseline.csv',E.csv(historical.plan,g),'text/csv')}
function render(){const label=pages.find(p=>p[0]===page)?.[1]||'Overview';$('crumb').textContent=label;$('nav').innerHTML=pages.map(([id,title])=>'<button class="'+(id===page?'active':'')+'" '+(id===page?'aria-current="page"':'')+' onclick="go(\''+id+'\')">'+title+'</button>').join('');$('app').innerHTML=({overview,roster,rooms:roomsPage,rules:rulesPage,plan:planPage,outputs:outputPage,changes:changesPage,compare:comparePage,status:statusPage})[page]()}
render();
