/* Local CSV/JSON input and schema validation. No network calls. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./engine.js'):root.SeatCraft);if(typeof module==='object'&&module.exports)module.exports=api;else root.SeatInputs=api})(globalThis,function(E){
"use strict";
const statuses=['usable','broken','pillar','missing','accessible'];
const rollPattern=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/;
const roomPattern=/^[A-Za-z0-9][A-Za-z0-9_-]{0,24}$/;
function csvRows(raw){
 if(typeof raw!=='string'||raw.length>2_000_000)throw Error('CSV must be a text file of at most 2 MB.');
 const src=raw.replace(/^\uFEFF/,''),rows=[];let row=[],field='',quoted=false,closed=false;
 const push=()=>{row.push(field);field='';closed=false};
 const finish=()=>{push();if(row.some(v=>v.trim()!==''))rows.push(row);row=[];};
 for(let i=0;i<src.length;i++){const c=src[i];if(quoted){if(c==='"'){if(src[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
  if(c==='"'){if(field||closed)throw Error('Unexpected quote in CSV near row '+(rows.length+1));quoted=true}
  else if(c===',')push();else if(c==='\n'||c==='\r'){if(c==='\r'&&src[i+1]==='\n')i++;finish()}
  else{if(closed)throw Error('Unexpected text after quoted CSV cell.');field+=c}
 }
 if(quoted)throw Error('Unclosed quoted CSV field.');if(field||row.length||closed)finish();if(!rows.length)throw Error('CSV is empty.');return rows;
}
function records(raw,required){
 const rows=csvRows(raw),header=rows.shift().map(s=>s.trim().toLowerCase());
 if(new Set(header).size!==header.length)throw Error('Duplicate CSV header.');
 for(const h of required)if(!header.includes(h))throw Error('Missing required CSV column: '+h);
 return rows.map((row,i)=>{if(row.length!==header.length)throw Error('Column count mismatch on data row '+(i+1));return Object.fromEntries(header.map((h,j)=>[h,row[j].trim()]))});
}
function bool(value,label){if(value===undefined||value===''||value===false||['false','0','no'].includes(String(value).toLowerCase()))return false;if(value===true||['true','1','yes'].includes(String(value).toLowerCase()))return true;throw Error('Invalid yes/no value for '+label+'.')}
function student(row){
 const roll=String(row.roll||'').trim(),subject=String(row.subject||'').trim();
 if(!rollPattern.test(roll))throw Error('Roll number must be 1–40 characters (letters, digits, dot, slash, dash or underscore).');
 if(!subject||subject.length>80||/[\x00-\x1f]/.test(subject))throw Error('Subject must be non-empty, at most 80 characters and single line.');
 return {roll,subject,ground:bool(row.ground,'ground floor for '+roll),aisle:bool(row.aisle,'aisle for '+roll),extra:bool(row.extra,'extra space for '+roll)};
}
function roster(raw){
 const out=records(raw,['rollno','subject']).map(r=>student({roll:r.rollno,subject:r.subject,ground:r.needsgroundfloor,aisle:r.needsaisle,extra:r.needsextraspace}));
 if(out.length>500)throw Error('This core build supports at most 500 students per exam.');
 E.validateRoster(out);return out;
}
function roomData(raw){
 const v=typeof raw==='string'?JSON.parse(raw):raw;
 if(!Array.isArray(v)||v.length<1||v.length>20)throw Error('Room JSON must be an array with 1–20 rooms.');
 const ids=new Set();let cells=0;
 const out=v.map((r,i)=>{
  const id=String(r.id||'').trim(),name=String(r.name||'').trim(),floor=r.floor,rows=r.rows,cols=r.cols;
  if(!roomPattern.test(id)||ids.has(id))throw Error('Invalid or duplicate room ID at room '+(i+1));ids.add(id);
  if(!name||name.length>80||/[\x00-\x1f]/.test(name))throw Error('Invalid room name: '+id);
  if(!Number.isInteger(floor)||floor<0||floor>20||!Number.isInteger(rows)||rows<1||rows>20||!Number.isInteger(cols)||cols<1||cols>16)throw Error('Invalid room dimensions or floor: '+id);
  cells+=rows*cols;if(cells>600)throw Error('At most 600 grid cells are supported.');
  const aisleAfter=r.aisleAfter??[];if(!Array.isArray(aisleAfter)||new Set(aisleAfter).size!==aisleAfter.length||aisleAfter.some(x=>!Number.isInteger(x)||x<0||x>=cols-1))throw Error('Invalid aisleAfter in '+id);
  if(!Array.isArray(r.seats))throw Error('Missing seats array in '+id);
  const seen=new Map();
  for(const s of r.seats){if(!Number.isInteger(s.row)||!Number.isInteger(s.col)||s.row<0||s.row>=rows||s.col<0||s.col>=cols)throw Error('Seat outside grid in '+id);
   const key=s.row+','+s.col;if(seen.has(key)||!statuses.includes(s.status))throw Error('Duplicate seat or invalid status in '+id+' '+key);
   if(typeof s.aisle!=='boolean'||typeof s.extra!=='boolean')throw Error('Seat aisle and extra fields must be booleans in '+id);
   seen.set(key,{status:s.status,aisle:s.aisle,extra:s.extra});
  }
  const seats=Array.from({length:rows*cols},(_,k)=>{const row=Math.floor(k/cols),col=k%cols,cell=seen.get(row+','+col)||{status:'missing',aisle:false,extra:false};return {...cell,id:id+'-S'+String(k+1).padStart(2,'0'),roomId:id,floor,row,col,num:k+1}});
  return {id,name,floor,rows,cols,aisleAfter:[...aisleAfter],seats};
 });
 return out;
}
function previousPlan(raw,students,g){
 const entries=records(raw,['seat','rollno']),byRoll=new Map(students.map(s=>[s.roll.toUpperCase(),s])),plan=new Map(),seen=new Set();
 for(const row of entries){const s=byRoll.get(row.rollno.toUpperCase());if(!s)throw Error('Historical plan contains roll not in active roster: '+row.rollno);if(seen.has(s.roll)||plan.has(row.seat))throw Error('Duplicate student or seat in historical plan.');seen.add(s.roll);plan.set(row.seat,s)}
 const validation=E.validate(plan,students,g);return {plan,validation};
}
function rosterCsv(students){const q=x=>'"'+String(x).replace(/"/g,'""')+'"';return ['rollNo,subject,needsGroundFloor,needsAisle,needsExtraSpace',...students.map(s=>[q(s.roll),q(s.subject),s.ground,s.aisle,s.extra].join(','))].join('\r\n')}
function rulesData(raw){
 const v=typeof raw==='string'?JSON.parse(raw):raw;
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Rules JSON must be an object.');
 for(const [k,min,max] of [['same',0,100],['roll',0,100],['gap',1,20]])if(!Number.isInteger(v[k])||v[k]<min||v[k]>max)throw Error('Invalid rule '+k+'; expected integer '+min+'–'+max+'.');
 return {same:v.same,roll:v.roll,gap:v.gap};
}
return {csvRows,roster,student,roomData,previousPlan,rosterCsv,rulesData,statuses};
});
