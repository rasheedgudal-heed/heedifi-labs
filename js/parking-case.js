/* Private parking case page (labs /parking/case/#t=...). Talks only to the Heedifi API.
   The link token stays in the URL fragment (never sent to the site host). Phase 2: the API refuses
   these calls until the service is switched on. */
(function(){
var API='https://heedifi-api.heedifi.workers.dev';
var t=(location.hash.match(/t=([A-Za-z0-9_-]{43})/)||[])[1];
var $=function(id){return document.getElementById(id);};
var msg=$('pc-msg');
var GROUNDS={paidexit:'Camera car park: I paid in full before leaving',freereg:'Free camera car park: I entered my registration before leaving',exit:'I couldn\'t physically get out in time',chose:'I read the terms and chose not to park',duty:'Emergency, health, breakdown or funeral vehicle on duty',typo:'I paid but made a small typo in my number plate',emergency:'Illness, an emergency, or a medical appointment or childcare overran',breakdown:'My car broke down',machine:'The payment machines didn\'t work',directions:'I stopped to check directions, or followed instructions',signs:'The signs were missing, hidden or unclear',wrongreg:'I paid but entered the wrong number plate',notentered:'I was allowed to park but my registration wasn\'t entered',permit:'I had a valid permit but it wasn\'t on display',badge:'I had a valid Blue Badge but it wasn\'t on display',grace:'I was 10 minutes or less over my time',other:'None of these'};
function say(s){msg.textContent=s;msg.hidden=!s;}
function post(path,body){return fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(Object.assign({t:t},body||{}))}).then(function(r){return r.json().catch(function(){return{};}).then(function(j){if(!r.ok){var e=new Error((j&&j.error&&j.error.message)||j.message||'Something went wrong. Please try again.');e.status=r.status;throw e;}return j;});});}
function fmt(d){try{return new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric'});}catch(e){return d;}}
function shrink(file){return new Promise(function(res,rej){var img=new Image();var u=URL.createObjectURL(file);img.onload=function(){var s=Math.min(1,1600/Math.max(img.width,img.height));var c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.72));};img.onerror=function(){rej(new Error('That file could not be opened as a photo.'));};img.src=u;});}
var form=$('pc-details'),sel=$('f-ground');
Object.keys(GROUNDS).forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=GROUNDS[k];sel.appendChild(o);});
function fill(f){if(!f)return;['operator','pcn','vrm','notice','event_date','issue_date','amount','car_park','name'].forEach(function(k){var el=form.elements[k];if(el&&f[k]!=null&&f[k]!=='')el.value=f[k];});}
function render(v){
  $('pc-photo').hidden=!!v.fields;form.hidden=!!v.fields;$('pc-case').hidden=!v.fields;
  if(!v.fields){$('pc-photo').hidden=false;return;}
  var tb=$('pc-timeline').querySelector('tbody');tb.textContent='';
  (v.timeline||[]).forEach(function(x){var tr=document.createElement('tr');var a=document.createElement('td');a.textContent=fmt(x.date);var b=document.createElement('td');b.textContent=x.label;tr.appendChild(a);tr.appendChild(b);tb.appendChild(tr);});
  var second=v.letters&&v.letters.second&&(v.status==='rejected'||v.status==='second_stage'||v.status==='lost');
  $('pc-letter-h').textContent=second?'Your POPLA or IAS appeal':'Your appeal letter to the operator';
  $('pc-letter').value=(second?v.letters.second:v.letters&&v.letters.operator)||'';
  var up=$('pc-updates');up.textContent='';
  function btn(label,fn){var b=document.createElement('button');b.type='button';b.className='btn btn-secondary btn-sm';b.textContent=label;b.addEventListener('click',fn);up.appendChild(b);up.appendChild(document.createTextNode(' '));}
  function upd(body){say('Saving…');post('/parking/update',body).then(function(v2){say('');render(v2);}).catch(function(e){say(e.message);});}
  var closed={cancelled:'Cancelled. Well done.',reduced:'Reduced to £20.',paid_off:'Marked as paid.',lost:v.refund==='done'?'Final decision recorded. £5 has been refunded to your card.':'Final decision recorded. Your £5 refund is being processed.'};
  if(closed[v.status]){var p=document.createElement('p');p.textContent=closed[v.status];up.appendChild(p);return;}
  if(v.status==='ready'||v.status==='new')btn('I\'ve sent the appeal',function(){upd({event:'appealed'});});
  if(v.status==='ready'||v.status==='appealed'){btn('The operator rejected it',function(){
    if($('pc-rej'))return;var box=document.createElement('div');box.id='pc-rej';box.className='t-out';
    function field(id,label,el){var l=document.createElement('label');l.htmlFor=id;l.textContent=label;el.id=id;box.appendChild(l);box.appendChild(el);return el;}
    var s1=document.createElement('select');[['popla','POPLA'],['ias','IAS'],['other','Something else']].forEach(function(o){var x=document.createElement('option');x.value=o[0];x.textContent=o[1];s1.appendChild(x);});
    field('r-svc','Which appeals service does the rejection letter name?',s1);
    var c=document.createElement('input');c.maxLength=20;field('r-code','Verification code on the letter (if any)',c);
    var d=document.createElement('input');d.type='date';field('r-dl','Deadline on the letter (if any)',d);
    var why=document.createElement('textarea');why.maxLength=1500;field('r-why','Their reason for rejecting it (optional)',why);
    var go=document.createElement('button');go.type='button';go.className='btn btn-primary btn-sm';go.textContent='Write my POPLA or IAS appeal';
    go.addEventListener('click',function(){upd({event:'rejected',service:s1.value,code:c.value,deadline:d.value||null,reason:why.value});});
    box.appendChild(go);up.appendChild(box);});}
  if(v.status==='rejected')btn('I\'ve sent the POPLA or IAS appeal',function(){upd({event:'second_sent'});});
  if(v.status==='second_stage'){var lab=document.createElement('label');lab.textContent='Not cancelled? Add a photo of the final decision for £5 back';lab.htmlFor='pc-lost';var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.id='pc-lost';inp.addEventListener('change',function(){if(!inp.files[0])return;shrink(inp.files[0]).then(function(img){upd({event:'lost',image:img});}).catch(function(e){say(e.message);});});up.appendChild(lab);up.appendChild(inp);}
  btn('It was cancelled',function(){upd({event:'cancelled'});});btn('It was cut to £20',function(){upd({event:'reduced'});});btn('I paid it',function(){upd({event:'paid_off'});});
}
if(!t){say('This page needs the private link from your order email.');return;}
post('/parking/case').then(function(v){say('');render(v);}).catch(function(e){say(e.status===404?'This service is not open yet.':e.message);});
$('pc-file').addEventListener('change',function(ev){var f=ev.target.files[0];if(!f)return;say('Reading your ticket…');shrink(f).then(function(img){return post('/parking/read',{image:img});}).then(function(r){say('Check the details we read, then save.');fill(r.fields);form.hidden=false;}).catch(function(e){say(e.message+' You can type the details in instead.');form.hidden=false;});});
$('pc-skip').addEventListener('click',function(){form.hidden=false;form.elements.operator.focus();});
form.addEventListener('submit',function(ev){ev.preventDefault();var fd={};['operator','pcn','vrm','notice','event_date','issue_date','amount','car_park','name'].forEach(function(k){fd[k]=form.elements[k].value||null;});
  say('Writing your appeal…');post('/parking/details',{fields:fd,ground:sel.value,story:form.elements.story.value,evidence:form.elements.evidence.value.split('\n').map(function(s){return s.trim();}).filter(Boolean)}).then(function(v){say('');render(v);}).catch(function(e){say(e.message);});});
$('pc-copy').addEventListener('click',function(){var ta=$('pc-letter');ta.select();try{navigator.clipboard.writeText(ta.value);}catch(e){document.execCommand('copy');}});
$('pc-dl').addEventListener('click',function(){var b=new Blob([$('pc-letter').value],{type:'text/plain'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='parking-appeal.txt';document.body.appendChild(a);a.click();a.remove();});
})();
