// READ THE LAND: the choice board, option details, and the plan builder.
// The options live in OPTIONS below, so a teacher change (new option, new points) is one line here.
(function(){
var TIERS={
 quick:{name:'Quick Dig',hours:'2 to 4 hours',pips:1},
 field:{name:'Field Study',hours:'6 to 10 hours',pips:2},
 deep:{name:'Deep Dive',hours:'15+ hours, across at least two quarters',pips:3}
};
// Scene colors come from the hub palette (references/palette.md) so the screen shifts as you scroll.
var CATS=[
 {id:'observe',name:'Observe',verb:'Look closely at the land and sky around you, and record what you see.',mood:'#0e3a3c',glow:'#2f9a9a'},
 {id:'investigate',name:'Investigate',verb:'Collect or analyze real data to answer a question.',mood:'#102f55',glow:'#3b78c4'},
 {id:'explain',name:'Explain',verb:'Teach an Earth science idea clearly to someone else.',mood:'#4d3b0e',glow:'#d9a63a'},
 {id:'create',name:'Create',verb:'Build, model, or animate a process you cannot watch in real time.',mood:'#3a1f3d',glow:'#b25a8e'},
 {id:'serve',name:'Serve',verb:'Use Earth science to help or connect with your community.',mood:'#12402f',glow:'#3f8a52'}
];
// own: true = counts as data you collected yourself; 'choice' = counts if the student says so in the plan.
var OPTIONS=[
 {id:'photo',cat:'observe',t:'Neighborhood Landform Photo Journal',p:10,tier:'quick',when:'Fall or spring',where:'Within walking distance of home',
  what:'Photograph 8 Earth science features within walking distance of home (creek bank, glacial boulder, road cut, floodplain, weathered stone). Caption each with the process that made it.'},
 {id:'spot',cat:'observe',t:'Same Spot, All Year',p:20,tier:'field',when:'Start in September',where:'One outdoor spot you can visit every month',own:true,
  what:'Photograph and log one outdoor spot once a month, September to May: sun position at sunset, ice, vegetation, water level. Explain the patterns you see with Earth and Sun relationships and weather data.'},
 {id:'wild',cat:'observe',t:'Into the Wild: Reading a Landscape',p:20,tier:'field',when:'Any time',where:'The book or film, plus a WNY landscape you have stood in',
  what:'Read or watch Into the Wild. Analyze three landscapes in the story as a geologist would (rock, water, ice, climate). Compare one to a WNY landscape you have stood in.'},
 {id:'snow',cat:'investigate',t:'Lake Effect Snow Tracker',p:20,tier:'field',when:'November to February',where:'Your yard, plus Lake Erie data',own:true,
  what:'Measure snowfall at home after every lake effect event. Compare your data to the NWS Buffalo forecast, wind direction, and Lake Erie water temperature and ice cover. Write a CER: when does Lake Erie stop making snow?'},
 {id:'creek',cat:'investigate',t:'Creek Watch',p:30,tier:'deep',when:'September to May',where:'Ellicott, Tonawanda, Two Mile, or Scajaquada Creek',own:true,
  what:'Visit one stretch of a local creek monthly. Measure width, depth, and flow speed; photograph banks and sediment. Link changes to precipitation data.'},
 {id:'fossil',cat:'investigate',t:'Devonian Fossil Hunt',p:20,tier:'field',when:'Fall or late spring',where:'Penn Dixie Fossil Park or Eighteen Mile Creek',own:true,
  what:'Collect and identify fossils. Use the ESRT to place them in time and reconstruct what WNY looked like when they were alive.'},
 {id:'solar',cat:'investigate',t:'Online Solar Course + Application',p:30,tier:'deep',when:'Any time',where:'Online, plus real solar data',
  what:'Complete the approved free online solar course, then apply it: a short investigation using real solar data (sun angle, sunspot counts, or energy output) with a written analysis.'},
 {id:'genius',cat:'investigate',t:'Genius Hour Investigation',p:40,tier:'deep',when:'Full year',where:'You choose',own:'choice',
  what:'Ask your own question about WNY Earth science. Submit a proposal, research it, collect or analyze real data, and share what you found with an audience you choose.'},
 {id:'falls',cat:'explain',t:'Why Niagara Falls Is Moving',p:20,tier:'field',when:'Any time',where:'Niagara Falls and the Niagara Escarpment',
  what:'Make a 3 to 5 minute explainer video on how the falls retreat, using the rock layers of the Niagara Escarpment. Include a labeled cross section you drew.'},
 {id:'glacier-tour',cat:'explain',t:'Virtual Field Trip: The Glacier Was Here',p:20,tier:'field',when:'Any time',where:'Five WNY sites in Google Earth',
  what:'Screencast a guided tour of 5 WNY sites in Google Earth that tell the story of the last ice age (drumlins, the escarpment, Lake Tonawanda, erratics, gorges).'},
 {id:'podcast',cat:'explain',t:'Podcast Series: The Ground Under Buffalo',p:30,tier:'deep',when:'Any time',where:'Buffalo and WNY',
  what:'Plan, record, and publish three 6 to 10 minute episodes on WNY geology, weather, or hazards. At least one episode includes an interview.'},
 {id:'questions',cat:'explain',t:'Write a Question Set for Your Class',p:20,tier:'field',when:'Before a unit test',where:'A WNY phenomenon',
  what:'Build a Regents style question set on a WNY phenomenon: a stimulus, 3 multiple choice questions, 1 constructed response, and a scoring guide that explains every wrong answer.'},
 {id:'infographic',cat:'explain',t:'Hazard Infographic for Families',p:10,tier:'quick',when:'Any time',where:'Your community',
  what:'One infographic explaining a WNY hazard (lake effect bands, creek flooding, Lake Erie seiche, ice storms) and what a household should do about it.'},
 {id:'stopmotion',cat:'create',t:'Glacier Stop Motion',p:20,tier:'field',when:'Any time',where:'The Finger Lakes, drumlins, and Lake Tonawanda',
  what:'Animate the advance and retreat of the ice sheet across WNY, showing how it carved the Finger Lakes, left drumlins, and formed Lake Tonawanda. Narrate it.'},
 {id:'model',cat:'create',t:'Escarpment Model',p:20,tier:'field',when:'Any time',where:'The Niagara Escarpment',
  what:'Build a scale cross section model of the Niagara Escarpment or a working stream table that shows erosion. Label it with ESRT rock names and ages.'},
 {id:'rocks',cat:'create',t:'Local Rock Unboxing',p:10,tier:'quick',when:'Fall or spring',where:'Rocks and minerals you find in WNY',
  what:'Collect 5 rocks or minerals from WNY. Identify each with the ESRT and record an unboxing video explaining where it came from and how it formed.'},
 {id:'site',cat:'create',t:'Field Guide Website',p:30,tier:'deep',when:'Full year',where:'All of WNY',
  what:'Build a Google Site that serves as a field guide to WNY geology or weather, adding a page each quarter. It can house your other project options.'},
 {id:'cleanup',cat:'serve',t:'Creek Cleanup with Data',p:30,tier:'deep',when:'Fall or spring',where:'A local creek or shoreline',own:true,
  what:'Join or organize a creek or shoreline cleanup (Buffalo Niagara Waterkeeper runs public ones). Sort and count what you collect and write a data report with a recommendation.'},
 {id:'interview',cat:'serve',t:'Expert Interview',p:20,tier:'field',when:'Any time',where:'A working Earth scientist',
  what:'Interview a working Earth scientist: meteorologist, geologist, engineer, or emergency manager. Publish it as a podcast episode or written profile with what you learned about their work.'},
 {id:'shark',cat:'serve',t:'Hazard Shark Tank',p:20,tier:'field',when:'Any time',where:'A WNY household',
  what:'Design a product or plan that helps a WNY household handle a real hazard (flooding, ice dams, lake effect snow). Pitch it with data and Earth science reasoning.'},
 {id:'teach',cat:'serve',t:'Teach It Forward',p:10,tier:'quick',when:'Any time',where:'A younger class or group',
  what:'Teach a 15 minute Earth science mini lesson to a younger class or group, using something from your project. Submit your plan and a reflection.'}
];
var MIN=[20,50,80,100],BYID={};OPTIONS.forEach(function(o){BYID[o.id]=o});
// EARLIEST FINISH: the first quarter an option can honestly be done, from its observation window.
// Q1 ends mid November, Q2 late January, Q3 early April, Q4 June. Every Deep Dive needs at least two quarters.
var EARLY={spot:[4,'runs until May'],creek:[4,'runs until May'],snow:[3,'runs through February'],genius:[4,'runs the full year'],site:[4,'adds a page every quarter']};
function early(o){return EARLY[o.id]||(o.tier==='deep'?[2,'is a Deep Dive, which runs across at least two quarters']:[1,''])}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function catOf(o){for(var i=0;i<CATS.length;i++)if(CATS[i].id===o.cat)return CATS[i]}
function pips(n){var s='';for(var i=0;i<n;i++)s+='<i></i>';return s}
document.querySelectorAll('.pips[data-n]').forEach(function(el){el.innerHTML=pips(+el.dataset.n)});

// SAVED PLAN: kept in this browser only. Some frames block storage, so every read and write is guarded.
var KEY='readTheLand.plan.v1',plan={items:[],f:{}};
try{var raw=localStorage.getItem(KEY);if(raw){var p=JSON.parse(raw);if(p&&Array.isArray(p.items))plan={items:p.items.filter(function(it){return BYID[it.id]}),f:p.f||{}}}}catch(e){}
function save(){var ok=true;try{localStorage.setItem(KEY,JSON.stringify(plan));ok=localStorage.getItem(KEY)!==null}catch(e){ok=false}
 var m=document.getElementById('saveMsg');m.className='savemsg '+(ok?'ok':'no');
 m.textContent=ok?'Saved on this Chromebook. It is still here when you come back.':'Not saved. This browser is blocking saving, so print or copy your plan before you leave this page.'}
function inPlan(id){for(var i=0;i<plan.items.length;i++)if(plan.items[i].id===id)return plan.items[i]}

// THE BOARD: one scene per category, each with its option cards.
var board=document.getElementById('board'),html='';
CATS.forEach(function(c,ci){var opts=OPTIONS.filter(function(o){return o.cat===c.id});
 var lo=Math.min.apply(null,opts.map(function(o){return o.p})),hi=Math.max.apply(null,opts.map(function(o){return o.p}));
 html+='<section class="scene cat" data-mood="'+c.mood+'" data-glow="'+c.glow+'" id="'+c.id+'"><div class="copy">'+
  '<p class="kicker rise">Category '+(ci+1)+' of 5</p><h2 class="rise">'+c.name+'</h2><p class="lede rise">'+esc(c.verb)+'</p>'+
  '<ul class="facts rise"><li>'+opts.length+' options, '+lo+(hi>lo?' to '+hi:'')+' points each</li><li>Press any option for the full details</li></ul></div>'+
  '<div class="cards rise">'+opts.map(function(o){var tr=TIERS[o.tier];
   return '<button type="button" class="card t-'+o.tier+'" data-id="'+o.id+'"><span class="pips">'+pips(o.p/10)+'</span>'+
    '<span class="ct">'+esc(o.t)+'</span><span class="cm"><b>'+o.p+' pts</b> '+tr.name+'</span>'+
    '<span class="cw">'+esc(o.when)+'</span>'+(o.own===true?'<span class="tag">Your own data</span>':o.own==='choice'?'<span class="tag">Can count as your own data</span>':'')+
    '<span class="inplan">In my plan</span></button>'}).join('')+'</div></section>'});
board.innerHTML=html;

// OPTION DETAILS
var dlg=document.getElementById('opt'),cur=null;
function show(id){var o=BYID[id],c=catOf(o),tr=TIERS[o.tier];cur=o;
 dlg.style.setProperty('--cat',c.glow);
 document.getElementById('optCat').textContent=c.name+': '+c.verb;
 document.getElementById('optTitle').textContent=o.t;
 document.getElementById('optChips').innerHTML='<span class="chip strong">'+o.p+' points</span><span class="chip">'+tr.name+'</span>'+(o.own===true?'<span class="chip own">Your own data</span>':o.own==='choice'?'<span class="chip own">Can count as your own data</span>':'');
 document.getElementById('optWhat').textContent=o.what;
 document.getElementById('optWhen').textContent=o.when;
 document.getElementById('optWhere').textContent=o.where;
 document.getElementById('optTime').textContent=tr.hours;
 var d=document.getElementById('optData');
 d.textContent=o.own===true?'This option counts toward the rule: at least one option using data you collected yourself.':o.own==='choice'?'This option counts toward the own data rule if you collect the data yourself. You will check a box in your plan.':'';
 var e=early(o);if(e[0]>1)d.textContent+=(d.textContent?' ':'')+'Plan to finish it in Q'+e[0]+' or later, because it '+e[1]+'.';
 d.hidden=!d.textContent;
 syncAdd();
 if(!dlg.open){if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')}}
function syncAdd(){var b=document.getElementById('optAdd');if(!cur)return;var on=!!inPlan(cur.id);b.textContent=on?'Remove from my plan':'Add to my plan';b.classList.toggle('go-on',!on);b.classList.toggle('quiet',on)}
function step(d){var i=OPTIONS.indexOf(cur);show(OPTIONS[(i+d+OPTIONS.length)%OPTIONS.length].id)}
board.addEventListener('click',function(e){var b=e.target.closest('.card');if(b)show(b.dataset.id)});
document.getElementById('optNext').addEventListener('click',function(){step(1)});
document.getElementById('optPrev').addEventListener('click',function(){step(-1)});
document.getElementById('optAdd').addEventListener('click',function(){toggle(cur.id);syncAdd()});
dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});

function toggle(id){var it=inPlan(id);if(it)plan.items.splice(plan.items.indexOf(it),1);else plan.items.push({id:id,q:'',own:false,share:false});save();render()}

// THE PLAN
var rowsEl=document.getElementById('rows');
function render(){
 // cards on the board
 document.querySelectorAll('.card').forEach(function(b){b.classList.toggle('on',!!inPlan(b.dataset.id))});
 // rows
 rowsEl.innerHTML=plan.items.map(function(it){var o=BYID[it.id],c=catOf(o),tr=TIERS[o.tier];
  return '<div class="row" data-id="'+o.id+'" style="--cat:'+c.glow+'"><div class="rt"><b>'+esc(o.t)+'</b><small>'+c.name+', '+tr.name+'</small></div>'+
   '<span class="rp">'+o.p+'</span>'+
   '<label class="rq"><span class="sr">Target quarter for '+esc(o.t)+'</span><select data-k="q"><option value="">Finish by...</option>'+
    [1,2,3,4].map(function(q){return '<option value="'+q+'"'+(it.q==q?' selected':'')+'>Q'+q+(q<early(o)[0]?' (too early)':'')+'</option>'}).join('')+'</select></label>'+
   '<div class="ropts">'+(o.own==='choice'?'<label><input type="checkbox" data-k="own"'+(it.own?' checked':'')+'> I will collect my own data</label>':'')+
    '<label><input type="checkbox" data-k="share"'+(it.share?' checked':'')+'> Share with a real audience (+5)</label></div>'+
   '<button type="button" class="rx" aria-label="Remove '+esc(o.t)+'">Remove</button></div>'}).join('');
 document.getElementById('empty').hidden=plan.items.length>0;
 stats()}
// Totals, rules and pacing only, so changing a quarter or a box keeps keyboard focus where it is.
function stats(){
 var tot=0,deep=0,quick=0,own=0,cats={},noQ=0,shares=0,byQ=[0,0,0,0],late=[];
 plan.items.forEach(function(it){var o=BYID[it.id];tot+=o.p;cats[o.cat]=1;if(o.tier==='deep')deep++;var e=early(o);if(it.q&&+it.q<e[0])late.push(o.t+' '+e[1]+', so it finishes in Q'+e[0]+' or later.');if(o.tier==='quick')quick++;
  if(o.own===true||(o.own==='choice'&&it.own))own++;if(it.share)shares++;if(it.q)byQ[it.q-1]+=o.p;else noQ++});
 var bonus=Math.min(10,shares*5),nc=Object.keys(cats).length;
 document.getElementById('totPts').textContent=tot;
 document.getElementById('tallyPts').textContent=tot;
 document.getElementById('bonusLine').textContent=bonus?'+'+bonus+' bonus if you share':'';
 document.getElementById('meterFill').style.transform='scaleX('+Math.min(1,tot/100)+')';
 var rules=[
  [tot>=100,'100 points planned',tot>=100?'You have '+tot+'.':'You need '+(100-tot)+' more.'],
  [deep>=1,'At least one Deep Dive',deep?'You have '+deep+'.':'Add a Deep Dive (30 or 40 points).'],
  [nc>=3,'Three or more categories','You have '+nc+' of 5.'],
  [own>=1,'Data you collect yourself',own?'You have '+own+'.':'Look for options tagged Your own data.'],
  [quick<=3,'No more than three Quick Digs','You have '+quick+'.'],
  [plan.items.length>0&&noQ===0,'Every option has a target quarter',noQ?noQ+' still need a quarter.':'Done.'],
  [late.length===0,'Finish dates fit each option',late.length?late.join(' '):'Done.'],
  [!!(plan.f.data||'').trim(),'Your data plan is written',(plan.f.data||'').trim()?'Done.':'Fill in where you will collect your own data, and how you will get there.']
 ];
 document.getElementById('rules').innerHTML=rules.map(function(r){return '<li class="'+(r[0]?'ok':'no')+'"><b>'+r[1]+'</b><small>'+r[2]+'</small></li>'}).join('');
 // pacing
 var run=0,short='';document.getElementById('pace').innerHTML=byQ.map(function(v,i){run+=v;var ok=run>=MIN[i];
  if(!ok&&!short)short='Quarter '+(i+1)+' needs '+(MIN[i]-run)+' more points.';
  return '<div class="pq '+(ok?'ok':'no')+'"><span class="bar" style="--h:'+Math.min(100,run)+'"></span><span class="min" style="--m:'+MIN[i]+'"></span><b>'+run+'</b><small>Q'+(i+1)+'<br>need '+MIN[i]+'</small></div>'}).join('');
 var paceTxt=plan.items.length?(short||'You are on pace every quarter.'):'Add options to see your pacing.';
 document.getElementById('paceMsg').textContent=paceTxt;
 // SPOKEN SUMMARY for screen readers, sent a moment after the last change so it is read once, not on every tap.
 var open=rules.filter(function(r){return !r[0]}).map(function(r){return r[1]});
 clearTimeout(liveT);liveT=setTimeout(function(){document.getElementById('liveSum').textContent=tot+' of 100 points planned. '+(open.length?open.length+' rules still open: '+open.join(', ')+'. ':'Every rule is met. ')+paceTxt},700);
}
var liveT=0;
rowsEl.addEventListener('change',function(e){var k=e.target.dataset.k,row=e.target.closest('.row');if(!k||!row)return;var it=inPlan(row.dataset.id);
 it[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;save();stats()});
rowsEl.addEventListener('click',function(e){var b=e.target.closest('.rx');if(b)toggle(b.closest('.row').dataset.id)});
['name','teacher','period','why','data'].forEach(function(k){var el=document.getElementById('f-'+k);el.value=plan.f[k]||'';
 el.addEventListener('input',function(){plan.f[k]=el.value;save();if(k==='data')stats()})});
// START OVER asks twice in the page itself (some frames block confirm boxes).
var clearBtn=document.getElementById('clearBtn'),armed=0;
clearBtn.addEventListener('click',function(){if(!armed){armed=setTimeout(function(){armed=0;clearBtn.textContent='Start over'},4000);clearBtn.textContent='Press again to clear everything';return}
 clearTimeout(armed);armed=0;clearBtn.textContent='Start over';
 plan={items:[],f:{}};save();['name','teacher','period','why','data'].forEach(function(k){document.getElementById('f-'+k).value=''});render()});

// PRINT: a plain paper contract in the printed KTUFSD style (Calibri, steel blue), with signature lines.
document.getElementById('printBtn').addEventListener('click',function(){var f=plan.f,tot=0;
 var sh=0,rows=plan.items.map(function(it){var o=BYID[it.id];tot+=o.p;if(it.share)sh++;return '<tr><td>'+esc(o.t)+'</td><td>'+catOf(o).name+'</td><td>'+o.p+'</td><td>'+(it.q?'Q'+it.q:'')+'</td><td>'+(o.tier==='deep'?'Yes':'')+'</td><td>'+(it.share?'Yes':'')+'</td></tr>'}).join('');
 for(var i=plan.items.length;i<8;i++)rows+='<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>';
 var bon=Math.min(10,sh*5);
 document.getElementById('printout').innerHTML='<div class="pbar">Read the Land: Honors ESS Year Project</div><h1>My Project Contract</h1>'+
  '<p>Plan your year. You can renegotiate at each quarterly checkpoint.</p>'+
  '<table class="pwho"><tr><th>Name</th><td>'+esc(f.name||'')+'</td><th>Teacher</th><td>'+esc(f.teacher||'')+'</td><th>Period</th><td>'+esc(f.period||'')+'</td></tr></table>'+
  '<table><thead><tr><th>Option title</th><th>Category</th><th>Pts</th><th>Target quarter</th><th>Deep Dive?</th><th>Share (+5)?</th></tr></thead><tbody>'+rows+
  '<tr><td colspan="2"><b>Total</b></td><td><b>'+tot+'</b></td><td colspan="3">'+(bon?'Bonus if shared: +'+bon+' (up to +10)':'')+'</td></tr></tbody></table>'+
  '<h2>My Deep Dive: what question or place is driving it, and why I chose it</h2><div class="pbox">'+esc(f.why||'')+'</div>'+
  '<h2>Where I will collect my own data, and how I will get there</h2><div class="pbox">'+esc(f.data||'')+'</div>'+
  '<table class="psig"><tr><td>Student signature</td><td>Parent or guardian signature</td><td>Teacher approval</td></tr><tr><td></td><td></td><td></td></tr></table>';
 try{window.print()}catch(e){}});
// COPY MY PLAN: plain text to paste into a Google Doc or Canvas, for when printing is not available.
function planText(){var f=plan.f,tot=0,sh=0,lines=['My Project Contract: Read the Land','Name: '+(f.name||''),'Teacher: '+(f.teacher||''),'Period: '+(f.period||''),''];
 plan.items.forEach(function(it){var o=BYID[it.id];tot+=o.p;if(it.share)sh++;lines.push(o.t+' | '+catOf(o).name+' | '+o.p+' pts | '+(it.q?'Q'+it.q:'no quarter yet')+(o.tier==='deep'?' | Deep Dive':'')+(it.share?' | share with an audience (+5)':''))});
 lines.push('','Total: '+tot+' points'+(sh?', plus up to +'+Math.min(10,sh*5)+' bonus if shared':''),'',
  'My Deep Dive: what question or place is driving it, and why I chose it:',f.why||'','',
  'Where I will collect my own data, and how I will get there:',f.data||'','',
  'Plan check:');
 [].forEach.call(document.querySelectorAll('#rules li'),function(li){lines.push((li.className==='ok'?'[x] ':'[ ] ')+li.querySelector('b').textContent)});
 lines.push('','Student signature: ____________________','Parent or guardian signature: ____________________','Teacher approval: ____________________');
 return lines.join('\n')}
document.getElementById('copyBtn').addEventListener('click',function(){var txt=planText(),msg=document.getElementById('copyMsg'),box=document.getElementById('copyBox');
 function done(ok){msg.textContent=ok?'Copied. Paste it into a Google Doc.':'Copy is blocked here. Your whole plan is in the box below: select all of it and copy it.';
  box.hidden=ok;if(!ok){box.value=txt;box.focus();box.select()}}
 try{navigator.clipboard.writeText(txt).then(function(){done(true)},function(){done(false)})}catch(e){done(false)}});
render();save();
})();
