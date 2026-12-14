// Heedifi HR tools (labs.heedifi.com): probation calculator, tipping consultation owner page and staff
// survey, probation clock owner page. No inline scripts (strict CSP). Private links carry their key in
// the URL fragment (#t= owner, #k= survey), which browsers never send to any server.
(function(){
'use strict';
var API='https://heedifi-api.heedifi.workers.dev';
var MODE=document.body.getAttribute('data-hr')||'';
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nl(s){return esc(s).replace(/\n/g,'<br>');}
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function parseDate(v){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return null;var d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return isNaN(d)||d.getUTCDate()!==+m[3]?null:d;}
function iso(d){return d.toISOString().slice(0,10);}
function fmt(d){if(typeof d==='string')d=parseDate(d);return d?d.getUTCDate()+' '+MONTHS[d.getUTCMonth()]+' '+d.getUTCFullYear():'';}
function addDays(d,n){return new Date(d.getTime()+n*86400000);}
function addMonths(d,n){var y=d.getUTCFullYear(),m=d.getUTCMonth()+n,day=d.getUTCDate();var last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return new Date(Date.UTC(y,m,Math.min(day,last)));}
function today(){var n=new Date();return new Date(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()));}
var LAW=parseDate('2027-01-01');
// Same rule as the API (src/hr.js protectionDate).
function protectedFrom(start){var six=addDays(addMonths(start,6),-1),two=addDays(addMonths(start,24),-1);if(two<LAW)return two;return six<LAW?LAW:six;}
function msg(html,kind){var m=$('hr-msg');if(!m)return;m.className='t-out'+(kind?' '+kind:'');m.innerHTML=html;m.hidden=!html;}
function frag(k){var m=new RegExp('[#&]'+k+'=([A-Za-z0-9_-]+)').exec(location.hash||'');return m?m[1]:null;}
function call(path,opt){opt=opt||{};var h={'Content-Type':'application/json'};if(opt.token)h.Authorization='Bearer '+opt.token;
  return fetch(API+path,{method:opt.method||'POST',headers:opt.method==='GET'?{}:h,credentials:'omit',body:opt.method==='GET'?undefined:JSON.stringify(opt.body||{})})
  .then(function(r){return r.json().catch(function(){return {};}).then(function(j){if(!r.ok){var e=new Error((j&&j.error&&j.error.message)||j.message||'Something went wrong. Please try again.');e.status=r.status;throw e;}return j;});});}
function busy(b,on,label){if(!b)return;if(on){b.dataset.label=b.textContent;b.textContent=label||'Working…';b.disabled=true;}else{b.textContent=b.dataset.label||b.textContent;b.disabled=false;}}
// Print one part of the page: copy it into #print-area (a direct child of body) and print only that.
function printOnly(id){var src=$(id);if(!src)return;var a=$('print-area');if(!a){a=document.createElement('div');a.id='print-area';document.body.appendChild(a);}
  a.innerHTML='';var c=src.cloneNode(true);c.removeAttribute('id');c.hidden=false;Array.prototype.forEach.call(c.querySelectorAll('[id]'),function(e){e.removeAttribute('id');});a.appendChild(c);
  document.body.classList.add('printing');window.print();setTimeout(function(){document.body.classList.remove('printing');a.innerHTML='';},500);}
function download(name,type,text){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}
document.addEventListener('click',function(ev){var t=ev.target&&ev.target.closest&&ev.target.closest('[data-print]');if(t){ev.preventDefault();printOnly(t.getAttribute('data-print'));}});
function badLink(e){msg('<p class="t-big"><strong>'+esc(e.message)+'</strong></p><p>Open the link in your order email. Lost it? <a href="/link/">Get it emailed again</a>, or email <a href="mailto:info@heedifi.com">info@heedifi.com</a> from the address you paid with.</p>','t-warn');}

// ---------- Free probation calculator ----------
(function(){var f=$('pc-form');if(!f)return;var out=$('pc-out');
f.addEventListener('submit',function(ev){ev.preventDefault();
  var s=parseDate($('pc-start').value),pm=parseInt($('pc-months').value,10);
  if(!s){out.innerHTML='<p class="t-warn">Enter a start date.</p>';out.hidden=false;return;}
  var p=protectedFrom(s),t=today(),r4=addMonths(s,4),r5=addMonths(s,5),pe=pm?addDays(addMonths(s,pm),-1):null;
  var already=p<=t;
  var rows='<tr><td>Month-4 probation review</td><td>'+fmt(r4)+'</td></tr><tr><td>Month-5 probation review</td><td>'+fmt(r5)+'</td></tr>'+(pe?'<tr><td>Probation ends</td><td>'+fmt(pe)+'</td></tr>':'');
  out.innerHTML='<p class="t-big">Unfair dismissal right starts: <strong>'+fmt(p)+'</strong></p>'+
   '<p>'+(already?'This person already has the right.':p.getTime()===LAW.getTime()?'This person will have 6 months\' service by then, so the right applies from 1 January 2027, when the change starts.':'That\'s 6 months\' continuous service, under the rules for dismissals from 1 January 2027.')+'</p>'+
   '<table class="t-table"><tbody>'+rows+'</tbody></table>'+
   '<p class="t-small">The date that counts is the effective date of termination, usually the last day of notice, not the day a decision is made. A guide only, not legal advice.</p>'+
   '<p><a class="btn btn-primary" href="#price">Do this for my whole team, £19</a></p>';
  out.hidden=false;out.focus();
  try{if(window.heedifiTrack)window.heedifiTrack('tool_used','probation-clock');}catch(e){}
});})();

// ---------- Tipping: owner page ----------
var VIEW={agree:'Agree',mostly_agree:'Mostly agree',unsure:'Not sure',disagree:'Disagree'};
var FAIR={yes:'Yes',partly:'Partly',no:'No',unsure:'Not sure'};
function countTable(title,obj,labels){var h='<table class="doc-table"><thead><tr><th>'+title+'</th><th>Answers</th></tr></thead><tbody>';Object.keys(obj).forEach(function(k){h+='<tr><td>'+esc(labels?labels[k]||k:k)+'</td><td>'+obj[k]+'</td></tr>';});return h+'</tbody></table>';}
function renderDocs(o){
  var s=o.summary,r=o.record,p=o.policy,n=o.notice,h='';
  h+='<article class="doc" id="d-summary"><h3>'+esc(s.title)+'</h3><ul class="doc-meta">'+s.meta.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'+
    '<h4>How staff feel about the proposal</h4>'+countTable('View',s.counts.views,VIEW)+countTable('Is the split fair?',s.counts.fair,FAIR)+countTable('Role group',s.counts.roles)+
    (s.themes.length?'<h4>Main themes</h4>'+s.themes.map(function(t){return '<p><strong>'+esc(t.title)+'.</strong> '+esc(t.summary)+(t.how_many?' <em>('+esc(t.how_many)+')</em>':'')+'</p>';}).join(''):'')+
    (s.suggestions.length?'<h4>Suggestions from staff</h4><ul>'+s.suggestions.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>':'')+
    '<p class="doc-note">'+esc(s.note)+'</p></article>';
  h+='<article class="doc" id="d-record"><h3>'+esc(r.title)+'</h3><ul class="doc-meta">'+r.meta.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'+
    '<h4>The proposal staff were asked about</h4><dl class="doc-dl"><dt>Who gets a share</dt><dd>'+nl(r.proposal.who_shares)+'</dd><dt>How the split is worked out</dt><dd>'+nl(r.proposal.how_split)+'</dd>'+(r.proposal.deductions?'<dt>Deductions</dt><dd>'+esc(r.proposal.deductions)+'</dd>':'')+(r.proposal.paid_when?'<dt>When paid</dt><dd>'+esc(r.proposal.paid_when)+'</dd>':'')+'</dl>'+
    '<h4>All answers (random order)</h4><div class="table-wrap"><table class="doc-table"><thead><tr><th>#</th><th>Role group</th><th>View</th><th>Fair?</th><th>Comments</th></tr></thead><tbody>'+
    r.answers.map(function(a,i){var ex=(a.extra||[]).map(function(x,j){return x?'<br><em>Q'+(j+1)+': '+esc(r.questions[j]||'')+'</em> '+esc(x):'';}).join('');return '<tr><td>'+(i+1)+'</td><td>'+esc(a.role)+'</td><td>'+esc(a.view)+'</td><td>'+esc(FAIR[a.fair]||'')+'</td><td>'+esc(a.comment||'')+ex+'</td></tr>';}).join('')+
    '</tbody></table></div><p class="doc-note">'+esc(r.keep)+'</p></article>';
  h+='<article class="doc" id="d-policy"><p class="doc-tag">Draft: check and edit before you adopt it</p><h3>'+esc(p.title)+'</h3>'+p.sections.map(function(x){return '<h4>'+esc(x[0])+'</h4><p>'+nl(x[1])+'</p>';}).join('')+'<p class="doc-note">'+esc(p.draft_note)+'</p></article>';
  h+='<article class="doc" id="d-notice"><h3>'+esc(n.title)+'</h3>'+n.body.map(function(x){return '<p>'+esc(x)+'</p>';}).join('')+'</article>';
  h+='<p class="hint">Sources: <a href="'+esc(o.sources[0])+'" rel="noopener">Acas: tips and service charges, January 2027 law changes</a>. Review your policy, with a new consultation, by '+fmt(o.review_by)+' at the latest. We\'ll email you before then.</p>';
  $('docs-out').innerHTML=h;
}
function qrSvg(text){if(!window.qrcode)return '';var q=window.qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),d='';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+4)+' '+(r+4)+'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" role="img" aria-label="QR code for the survey link"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';}
(function(){if(MODE!=='tipping-owner')return;var T=frag('t');
if(!T){badLink(new Error('This page needs your private link.'));return;}
var job=null;
function show(id){['setup','open','closing','docs'].forEach(function(s){$(s).hidden=(s!==id);});}
function fill(s){if(!s)return;$('s-employer').value=s.employer||'';$('s-venue').value=s.venue||'';
  Array.prototype.forEach.call(document.querySelectorAll('input[name=reason]'),function(i){i.checked=(i.value===(s.reason||'create'));});
  Array.prototype.forEach.call(document.querySelectorAll('input[name=tip_types]'),function(i){i.checked=(s.tip_types||[]).indexOf(i.value)>=0;});
  $('s-who').value=s.who_shares||'';$('s-split').value=s.how_split||'';$('s-deduct').value=s.deductions||'';$('s-when').value=s.paid_when||'';$('s-tronc').checked=!!s.tronc;$('s-troncmaster').value=s.troncmaster||'';
  var q=s.questions||[];$('s-q1').value=q[0]||'';$('s-q2').value=q[1]||'';$('s-q3').value=q[2]||'';$('s-days').value=String(s.window_days||7);$('s-contact').value=s.contact||'';}
function brief(){var r=document.querySelector('input[name=reason]:checked');return {employer:$('s-employer').value,venue:$('s-venue').value,reason:r?r.value:'create',
  tip_types:Array.prototype.filter.call(document.querySelectorAll('input[name=tip_types]'),function(i){return i.checked;}).map(function(i){return i.value;}),
  who_shares:$('s-who').value,how_split:$('s-split').value,deductions:$('s-deduct').value,paid_when:$('s-when').value,tronc:$('s-tronc').checked,troncmaster:$('s-troncmaster').value,
  questions:[$('s-q1').value,$('s-q2').value,$('s-q3').value].filter(function(x){return x.trim();}),window_days:parseInt($('s-days').value,10),contact:$('s-contact').value};}
function render(j){job=j;msg('');
  if(j.status==='setup'){show('setup');fill(j.setup);return;}
  if(j.status==='open'){show('open');var c=new Date(j.closes_at);var cs=c.toLocaleString('en-GB',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});
    $('o-closes').textContent=cs;$('o-link').value=j.survey_url;$('o-count').textContent=j.responses;
    $('o-wa').href='https://wa.me/?text='+encodeURIComponent('Please have your say on how tips are shared at '+((j.setup&&j.setup.venue)||'work')+'. It\'s anonymous and takes 2 minutes: '+j.survey_url);
    $('poster-venue').textContent=(j.setup&&j.setup.venue)||'';$('poster-closes').textContent='Closes '+cs+'.';$('poster-qr').innerHTML=qrSvg(j.survey_url);return;}
  if(j.status==='closing'){show('closing');return;}
  if(j.status==='delivered'&&j.outputs){show('docs');renderDocs(j.outputs);}}
function load(){return call('/hr/job',{token:T}).then(render).catch(badLink);}
load();
$('setup-form').addEventListener('submit',function(ev){ev.preventDefault();var b=ev.submitter||this.querySelector('[data-open]');busy(b,true,'Opening…');$('setup-err').textContent='';
  call('/hr/tipping/setup',{token:T,body:{brief:brief(),open:true}}).then(function(){return load();}).catch(function(e){$('setup-err').textContent=e.message;}).then(function(){busy(b,false);});});
$('setup-save').addEventListener('click',function(){var b=this;busy(b,true,'Saving…');$('setup-err').textContent='';
  call('/hr/tipping/setup',{token:T,body:{brief:brief(),open:false}}).then(function(){$('setup-err').textContent='Saved. Come back to this page from your order email at any time.';}).catch(function(e){$('setup-err').textContent=e.message;}).then(function(){busy(b,false);});});
$('o-copy').addEventListener('click',function(){var i=$('o-link');i.select();var b=this;(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).catch(function(){document.execCommand('copy');}).then(function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy link';},1500);});});
$('o-print').addEventListener('click',function(){printOnly('poster');});
$('o-close').addEventListener('click',function(){if(!window.confirm('Close the survey now? Staff won\'t be able to answer after this.'))return;var b=this;busy(b,true,'Closing…');
  call('/hr/tipping/close',{token:T}).then(load).catch(function(e){msg('<p>'+esc(e.message)+'</p>','t-warn');}).then(function(){busy(b,false);});});
})();

// ---------- Tipping: staff survey ----------
(function(){if(MODE!=='tipping-survey')return;var K=frag('k');
if(!K){msg('<p class="t-big"><strong>This survey link is incomplete.</strong></p><p>Ask your manager for the link again.</p>','t-warn');return;}
var qs=[];
call('/hr/survey?k='+encodeURIComponent(K),{method:'GET'}).then(function(s){
  if(!s.open){msg('<p class="t-big"><strong>This survey has closed.</strong></p><p>Thank you. Your employer will share a summary of what staff said.</p>');return;}
  $('sv-venue').textContent=(s.venue||'')+(s.employer?' · '+s.employer:'');
  var p=s.proposal,t={card_tips:'tips paid by card',cash_tips:'cash tips',service_charge:'service charges'};
  $('sv-proposal').innerHTML='<h2>The proposed policy</h2><dl class="doc-dl"><dt>Covers</dt><dd>'+esc((p.tip_types||[]).map(function(x){return t[x];}).join(', '))+'</dd><dt>Who gets a share</dt><dd>'+nl(p.who_shares)+'</dd><dt>How the split is worked out</dt><dd>'+nl(p.how_split)+'</dd>'+(p.deductions?'<dt>Deductions</dt><dd>'+esc(p.deductions)+'</dd>':'')+(p.paid_when?'<dt>When tips are paid</dt><dd>'+esc(p.paid_when)+'</dd>':'')+(p.tronc?'<dt>Tronc</dt><dd>Yes'+(p.troncmaster?', run by '+esc(p.troncmaster):'')+'</dd>':'')+'</dl>'+
    '<p class="hint">Closes '+esc(new Date(s.closes_at).toLocaleString('en-GB',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}))+'.'+(s.contact?' Questions: '+esc(s.contact)+'.':'')+'</p>';
  qs=s.questions||[];$('sv-extra').innerHTML=qs.map(function(q,i){return '<div><label for="sv-x'+i+'">'+(5+i)+'. '+esc(q)+' <span class="opt">(optional)</span></label><textarea id="sv-x'+i+'" maxlength="800"></textarea></div>';}).join('');
  $('survey').hidden=false;
}).catch(function(e){msg('<p class="t-big"><strong>'+esc(e.message)+'</strong></p>','t-warn');});
$('sv-form').addEventListener('submit',function(ev){ev.preventDefault();var v=document.querySelector('input[name=view]:checked'),f=document.querySelector('input[name=fair]:checked');
  if(!v){$('sv-err').textContent='Please answer question 1.';return;}
  var b=this.querySelector('button[type=submit]');busy(b,true,'Sending…');$('sv-err').textContent='';
  call('/hr/survey',{body:{k:K,answer:{view:v.value,fair:f?f.value:null,role:$('sv-role').value,comment:$('sv-comment').value,extra:qs.map(function(_,i){return $('sv-x'+i).value;})}}})
  .then(function(){$('survey').hidden=true;msg('<p class="t-big"><strong>Thank you, your answers are in.</strong></p><p>Your employer will share an anonymised summary of what staff said.</p>','t-paid');window.scrollTo(0,0);})
  .catch(function(e){$('sv-err').textContent=e.message;busy(b,false);});});
})();

// ---------- Probation clock: owner page ----------
(function(){if(MODE!=='probation-owner')return;var T=frag('t');
if(!T){badLink(new Error('This page needs your private link.'));return;}
var ics='';
function row(p){var tr=document.createElement('tr');p=p||{};
  tr.innerHTML='<td><input aria-label="Name" maxlength="80" class="p-name"></td><td><input aria-label="Start date" type="date" class="p-start"></td><td><select aria-label="Probation" class="p-m"><option value="3">3 months</option><option value="6">6 months</option><option value="0">None</option></select></td><td><button type="button" class="btn btn-ghost btn-sm p-del" aria-label="Remove">Remove</button></td>';
  tr.querySelector('.p-name').value=p.name||'';tr.querySelector('.p-start').value=p.start_date||'';tr.querySelector('.p-m').value=String(p.probation_months==null?6:p.probation_months);
  $('p-rows').appendChild(tr);}
function rows(){return Array.prototype.map.call($('p-rows').querySelectorAll('tr'),function(tr){return {name:tr.querySelector('.p-name').value.trim(),start_date:tr.querySelector('.p-start').value,probation_months:parseInt(tr.querySelector('.p-m').value,10)};}).filter(function(r){return r.name||r.start_date;});}
function results(r){var tb=$('p-timeline').querySelector('tbody');
  tb.innerHTML=r.timeline.map(function(p){return '<tr><td>'+esc(p.name)+'</td><td>'+fmt(p.start_date)+'</td><td>'+fmt(p.review_4)+'</td><td>'+fmt(p.review_5)+'</td><td>'+(p.probation_end?fmt(p.probation_end):'None')+'</td><td>'+fmt(p.protected_from)+(p.protected_now?' <span class="doc-tag">has the right</span>':'')+'</td></tr>';}).join('');
  $('p-letters').innerHTML='<h2>Letters</h2><p class="hint">Edit the parts in [square brackets] before you send them.</p>'+r.letters.map(function(l,i){return '<details class="letters"><summary>'+esc(l.name)+'</summary>'+['review_invite','extension','confirmation'].map(function(k,j){var id='l-'+i+'-'+j;return '<article class="doc letter" id="'+id+'"><h3>'+esc(l[k].title)+'</h3><p>'+nl(l[k].body)+'</p></article><p><button type="button" class="btn btn-secondary btn-sm" data-print="'+id+'">Print this letter</button> <button type="button" class="btn btn-ghost btn-sm" data-copy="'+id+'">Copy text</button></p>';}).join('')+'</details>';}).join('');
  $('results').hidden=false;}
function loadLetters(){return call('/hr/probation/letters',{token:T}).then(function(r){ics=r.ics;if(r.timeline.length)results(r);});}
call('/hr/job',{token:T}).then(function(j){if(j.kind!=='probation'){badLink(new Error('This link is for a different tool.'));return;}
  $('p-employer').value=j.employer||'';(j.staff&&j.staff.length?j.staff:[{},{},{}]).forEach(row);$('staff').hidden=false;if(j.staff&&j.staff.length)return loadLetters();}).catch(badLink);
$('p-add').addEventListener('click',function(){row();});
$('p-rows').addEventListener('click',function(ev){if(ev.target.classList.contains('p-del'))ev.target.closest('tr').remove();});
document.addEventListener('click',function(ev){var t=ev.target.closest&&ev.target.closest('[data-copy]');if(!t)return;var el=$(t.getAttribute('data-copy'));var txt=el.innerText;(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){t.textContent='Copied';setTimeout(function(){t.textContent='Copy text';},1500);}).catch(function(){});});
$('p-template').addEventListener('click',function(ev){ev.preventDefault();download('staff-list.csv','text/csv','name,start_date,probation_months\r\nAlex P,2026-06-02,6\r\nSam K,14/09/2026,6\r\n');});
function toIso(v){v=String(v||'').trim();var m=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(v);if(m)return m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);return v;}
function parseCsv(text){var out=[],lines=text.replace(/^﻿/,'').split(/\r?\n/).filter(function(l){return l.trim();});
  lines.forEach(function(l,i){var c=[],cur='',q=false;for(var k=0;k<l.length;k++){var ch=l[k];if(q){if(ch==='"'){if(l[k+1]==='"'){cur+='"';k++;}else q=false;}else cur+=ch;}else if(ch==='"')q=true;else if(ch===','){c.push(cur);cur='';}else cur+=ch;}c.push(cur);
    if(i===0&&/name/i.test(c[0]))return;var m=parseInt(c[2],10);out.push({name:(c[0]||'').trim(),start_date:toIso(c[1]),probation_months:isNaN(m)?6:m});});return out;}
$('p-csv').addEventListener('change',function(){var f=this.files&&this.files[0];if(!f)return;if(f.size>200000){$('p-err').textContent='That file is too big. Up to 200 people.';return;}
  var rd=new FileReader();rd.onload=function(){var list=parseCsv(String(rd.result));$('p-rows').innerHTML='';list.slice(0,200).forEach(row);$('p-err').textContent=list.length+' people loaded. Check them, then save.';};rd.readAsText(f);});
$('staff-form').addEventListener('submit',function(ev){ev.preventDefault();var b=this.querySelector('button[type=submit]');busy(b,true,'Saving…');$('p-err').textContent='';
  call('/hr/probation/staff',{token:T,body:{employer:$('p-employer').value,manager:$('p-manager').value,staff:rows()}}).then(function(){return loadLetters();}).then(function(){$('results').scrollIntoView({behavior:'smooth'});})
  .catch(function(e){$('p-err').textContent=e.message;}).then(function(){busy(b,false);});});
$('p-ics').addEventListener('click',function(){if(ics)download('probation-reviews.ics','text/calendar',ics);});
$('p-print').addEventListener('click',function(){printOnly('p-timeline');});
})();
})();
