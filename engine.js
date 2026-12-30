/* SeatCraft Stage 4: deterministic feasibility and weighted adjacency search. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SeatCraft=api})(globalThis,function(){
  "use strict";
  const subjects=['Data Science','Computer Science','Statistics'];
  const defaultRules={same:10,roll:5,gap:2};
  const usable=s=>s.status==='usable'||s.status==='accessible';
  const eligible=(student,seat)=>!!seat&&usable(seat)&&(!student.ground||seat.floor===0)&&(!student.aisle||seat.aisle)&&(!student.extra||seat.extra);
  function preset(n=120){
    return Array.from({length:n},(_,i)=>({roll:'SC'+(101+i),subject:subjects[Math.floor(i/15)%3],ground:i===0||i===1,aisle:i===0||i===3,extra:i===1||i===6}));
  }
  function rooms(){
    const patterns=[[11,28,19,43],[10,35,20,42],[12,31,18,45]];
    return ['R101','R102','R201'].map((id,r)=>({id,name:'Room '+id.slice(1),floor:r===2?1:0,rows:6,cols:8,aisleAfter:[3],seats:Array.from({length:48},(_,i)=>{
      const col=i%8,row=Math.floor(i/8),p=patterns[r],access=[3,4,8,15].includes(i);
      return {id:id+'-S'+String(i+1).padStart(2,'0'),roomId:id,floor:r===2?1:0,row,col,num:i+1,status:p.includes(i)?(p.indexOf(i)<2?'broken':p.indexOf(i)===2?'pillar':'missing'):access?'accessible':'usable',aisle:col===0||col===3||col===4||col===7,extra:access};
    })}));
  }
  function graph(roomList){
    const seats=roomList.flatMap(r=>r.seats), byId=new Map(seats.map(s=>[s.id,s])), edges=[],incident=new Map(seats.map(s=>[s.id,[]]));
    for(const room of roomList){
      const cell=new Map(room.seats.map(s=>[s.row+','+s.col,s]));
      for(const s of room.seats){if(!usable(s))continue;
        for(const [dr,dc] of [[0,1],[1,0]]){
          if(dc===1&&(room.aisleAfter||[]).includes(s.col))continue;
          const t=cell.get((s.row+dr)+','+(s.col+dc));if(!t||!usable(t))continue;
          const ix=edges.length;edges.push([s.id,t.id]);incident.get(s.id).push(ix);incident.get(t.id).push(ix);
        }
      }
    }
    return {seats,byId,edges,incident,available:seats.filter(usable)};
  }
  function validateRoster(students){
    const seen=new Set();for(const s of students){if(typeof s.roll!=='string'||!s.roll.trim()||typeof s.subject!=='string'||!s.subject.trim())throw Error('Missing roll number or subject.');if(seen.has(s.roll.toUpperCase()))throw Error('Duplicate roll number: '+s.roll);seen.add(s.roll.toUpperCase())}if(!students.length)throw Error('The roster is empty.');
  }
  function pair(a,b,rules){
    if(!a||!b)return {same:0,roll:0,total:0};
    const m=a.roll.match(/^(.*?)(\d+)$/),n=b.roll.match(/^(.*?)(\d+)$/);
    const same=Number(a.subject===b.subject),roll=Number(!!(m&&n&&m[1].toUpperCase()===n[1].toUpperCase()&&Math.abs(Number(m[2])-Number(n[2]))<rules.gap));
    return {same,roll,total:same*rules.same+roll*rules.roll};
  }
  function score(plan,g,rules){
    let same=0,roll=0;const conflicts=[];
    for(const edge of g.edges){const x=pair(plan.get(edge[0]),plan.get(edge[1]),rules);same+=x.same;roll+=x.roll;if(x.same||x.roll)conflicts.push({seats:edge,same:x.same,roll:x.roll})}
    return {same,roll,total:same*rules.same+roll*rules.roll,conflicts};
  }
  function validate(plan,students,g){
    const source=new Map(students.map(s=>[s.roll,s])),seen=new Set(),errors=[];
    for(const [id,s] of plan){if(!s)continue;const official=source.get(s.roll);if(!official)errors.push('Unknown student '+s.roll);else if(!eligible(official,g.byId.get(id)))errors.push('Ineligible seat '+id+' for '+s.roll);if(seen.has(s.roll))errors.push('Duplicate allocation '+s.roll);seen.add(s.roll)}
    for(const s of students)if(!seen.has(s.roll))errors.push('Unassigned '+s.roll);
    return {valid:errors.length===0,errors,assigned:seen.size};
  }
  // Match students to eligibility-compatible seats. Prefer empty seats before moving
  // existing occupants. Recursive augmenting paths recover from early greedy choices.
  function assign(students,g,seed=null,rules=defaultRules){
    validateRoster(students);
    if(students.length>g.available.length)return {ok:false,reason:'Capacity shortage: '+students.length+' students, '+g.available.length+' usable seats.'};
    const options=new Map(students.map(s=>[s.roll,g.available.filter(t=>eligible(s,t))]));
    const ordered=[...students].sort((a,b)=>options.get(a.roll).length-options.get(b.roll).length||a.roll.localeCompare(b.roll,undefined,{numeric:true}));
    const plan=new Map(),roster=new Map(students.map(s=>[s.roll,s])),already=new Set();
    if(seed)for(const [id,old] of seed){const s=roster.get(old.roll);if(s&&!already.has(s.roll)&&eligible(s,g.byId.get(id))){plan.set(id,s);already.add(s.roll)}}
    const localCost=(s,id)=>g.incident.get(id).reduce((sum,i)=>{const [a,b]=g.edges[i];return sum+pair(s,plan.get(a===id?b:a),rules).total},0);
    function place(s,seen){
      const available=options.get(s.roll);
      const empty=available.filter(seat=>!seen.has(seat.id)&&!plan.has(seat.id));
      if(empty.length){const seat=seed?empty.sort((a,b)=>localCost(s,a.id)-localCost(s,b.id))[0]:empty[0];seen.add(seat.id);plan.set(seat.id,s);return true}
      for(const seat of available){
        if(seen.has(seat.id))continue;seen.add(seat.id);
        const displaced=plan.get(seat.id);
        if(displaced&&place(displaced,seen)){plan.set(seat.id,s);return true}
      }
      return false;
    }
    for(const s of ordered)if(!already.has(s.roll)&&!place(s,new Set()))return {ok:false,reason:'No compatible allocation exists for the current eligibility constraints. Check '+s.roll+' and accessible seats.'};
    return {ok:true,plan};
  }
  function canSwap(plan,g,a,b){
    if(a===b||!g.byId.has(a)||!g.byId.has(b)||!usable(g.byId.get(a))||!usable(g.byId.get(b)))return false;
    const x=plan.get(a),y=plan.get(b);return !!(x||y)&&(!x||eligible(x,g.byId.get(b)))&&(!y||eligible(y,g.byId.get(a)));
  }
  function swap(plan,a,b){const x=plan.get(a),y=plan.get(b);if(y)plan.set(a,y);else plan.delete(a);if(x)plan.set(b,x);else plan.delete(b)}
  function delta(plan,g,rules,a,b){
    if(!canSwap(plan,g,a,b))return null;
    const ids=new Set([...g.incident.get(a),...g.incident.get(b)]),val=()=>{let sum=0;for(const i of ids){const [x,y]=g.edges[i];sum+=pair(plan.get(x),plan.get(y),rules).total}return sum};
    const prev=val();swap(plan,a,b);const next=val();swap(plan,a,b);return next-prev;
  }
  // Best improvement across every pair of usable seats, including empty seats.
  // Each accepted step strictly decreases weighted penalty. Stop at zero, a local
  // minimum, or the iteration budget. This is not a global optimality guarantee.
  function optimize(plan,g,rules,budget=30){
    const initial=score(plan,g,rules).total;let current=initial,accepted=0,stop='Iteration budget reached';
    const ids=g.available.map(s=>s.id);
    while(accepted<budget){
      if(current===0){stop='Zero soft penalty';break}
      let best=0,choice=null;
      for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const d=delta(plan,g,rules,ids[i],ids[j]);if(d!==null&&d<best){best=d;choice=[ids[i],ids[j]]}}
      if(!choice){stop='No improving single swap';break}
      swap(plan,...choice);current+=best;accepted++;
    }
    if(current===0)stop='Zero soft penalty';
    const final=score(plan,g,rules).total;
    if(final!==current)throw Error('Incremental penalty mismatch.');
    return {initial,final,accepted,stop};
  }
  function csv(plan,g){
    const quote=v=>{let t=String(v);if(/^[=+@-]/.test(t))t=String.fromCharCode(39)+t;return '"'+t.replace(/"/g,'""')+'"'};
    return ['room,seat,rollNo,subject',...g.seats.filter(s=>plan.has(s.id)).map(s=>[s.roomId,s.id,plan.get(s.id).roll,plan.get(s.id).subject].map(quote).join(','))].join('\r\n');
  }
  function lookup(plan,g,roll){const key=roll.trim().toUpperCase();for(const[id,s]of plan)if(s.roll.toUpperCase()===key)return {student:s,seat:g.byId.get(id)};return null}
  function repair(students,g,oldPlan,rules=defaultRules){
    const result=assign(students,g,oldPlan,rules);if(!result.ok)return result;
    const oldSeat=new Map([...oldPlan].map(([id,s])=>[s.roll,id]));
    let kept=0,moved=0,added=0;
    for(const [id,s] of result.plan){if(!oldSeat.has(s.roll))added++;else if(oldSeat.get(s.roll)===id)kept++;else moved++}
    const removed=[...oldSeat.keys()].filter(roll=>!students.some(s=>s.roll===roll)).length;
    return {...result,kept,moved,added,removed,score:score(result.plan,g,rules).total};
  }
  return {subjects,defaultRules,usable,eligible,preset,rooms,graph,validateRoster,pair,score,validate,assign,repair,canSwap,swap,delta,optimize,csv,lookup};
});
