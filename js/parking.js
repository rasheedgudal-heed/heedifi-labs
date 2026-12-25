/* Parking ticket checker (labs /parking/). Runs in the browser only: answers never leave the page.
   Counts (no personal data): tool_used parking-checker once per page view, notify_clicked parking. */
(function(){
var CODE_DATE='21 December 2026';
function track(e,d,once){try{if(window.heedifiTrack)window.heedifiTrack(e,d,once);}catch(x){}}
function el(t,c,txt){var n=document.createElement(t);if(c)n.className=c;if(txt!=null)n.textContent=txt;return n;}
function link(href,txt){var a=el('a',null,txt);a.href=href;return a;}
function para(parts){var p=el('p');parts.forEach(function(x){p.appendChild(typeof x==='string'?document.createTextNode(x):x);});return p;}
var NO='No charge should have been issued',C='You may have grounds to have it cancelled',T='You may have grounds to have it cut to £20';
var R={
  paidexit:{tone:'ok',head:NO,why:'The new Code\'s Appeals Charter says no charge should be issued in a camera (ANPR) car park where you paid in full before leaving. For stays over 24 hours, payment within 24 hours of arrival counts.',ev:true,evtext:'your payment receipt or app record'},
  freereg:{tone:'ok',head:NO,why:'The Appeals Charter says no charge should be issued in a free camera car park where you entered your registration at the machine before leaving.',ev:true,evtext:'anything that shows you entered it, such as a photo or the time you did it'},
  exit:{tone:'ok',head:NO,why:'The Appeals Charter says no charge should be issued where you physically couldn\'t leave in time, for example because of queueing traffic inside the car park.',ev:false},
  chose:{tone:'ok',head:NO,why:'The Appeals Charter says no charge should be issued where you read the terms and chose not to park.',ev:false},
  duty:{tone:'ok',head:NO,why:'The Appeals Charter says no charge should be issued to emergency services vehicles on duty, health workers on an emergency call displaying the required badge, breakdown and recovery vehicles removing a vehicle, or hearses and funeral cars.',ev:true,evtext:'a record of the call-out or job'},
  typo:{tone:'ok',head:C,why:'The Appeals Charter says a charge should be cancelled on appeal where you made a minor keying error in your number plate when paying, such as 0 instead of O.',ev:true,evtext:'your payment receipt or app record'},
  emergency:{tone:'ok',head:C,why:'The Appeals Charter says a charge should be cancelled on appeal, with reliable evidence, where an unavoidable emergency or illness, or a medical appointment or childcare that overran, held you up.',ev:true,evtext:'reliable evidence, such as an appointment letter or a medical note'},
  breakdown:{tone:'ok',head:C,why:'The Appeals Charter says a charge should be cancelled on appeal, with evidence, where your vehicle broke down.',ev:true,evtext:'a recovery or garage record'},
  machine:{tone:'ok',head:C,why:'The Appeals Charter says a charge should be cancelled on appeal where the payment machines were out of order and there was no reasonable other way to pay.',ev:true,evtext:'photos of the machine and the time you tried to pay'},
  directions:{tone:'ok',head:C,why:'The Appeals Charter says a charge should be cancelled on appeal where you paused on a private road to check directions, or followed instructions from the emergency services or the landowner or operator.',ev:true,evtext:'anything that backs up what happened, such as a dashcam clip or a note of who told you'},
  signs:{tone:'ok',head:C,why:'The Appeals Charter says a charge should be cancelled on appeal where the operator broke the Code in a way linked to the charge, or that stopped you following the terms. Missing or unclear signs are an example.',ev:true,evtext:'photos of the signs, or where signs should have been'},
  wrongreg:{tone:'ok',head:T,why:'The Appeals Charter says the charge should be cut to £20, payable within 14 days, where you paid but entered the wrong number plate, such as a partner\'s or your previous car.',ev:true,evtext:'your payment receipt or app record'},
  notentered:{tone:'ok',head:T,why:'The Appeals Charter says the charge should be cut to £20, payable within 14 days, where you were allowed to park but your registration wasn\'t entered on the machine.',ev:true,evtext:'proof you were allowed to park, such as a booking or a note from the business'},
  permit:{tone:'ok',head:T,why:'The Appeals Charter says the charge should be cut to £20, payable within 14 days, where a valid permit wasn\'t on display but you can supply it.',ev:true,evtext:'the permit, or proof it was valid on the day'},
  badge:{tone:'ok',head:T,why:'The Appeals Charter says the charge should be cut to £20 where a valid Blue Badge wasn\'t on display and you supply it. This applies the first time; after that it\'s up to the operator.',ev:true,evtext:'a copy of your valid Blue Badge'},
  grace:{tone:'warn',head:'You may have grounds, if you were 10 minutes or less over',why:'The new Code says operators must allow a grace period of at least 10 minutes at the end of your parking time before issuing a charge.',ev:false},
  other:{tone:'warn',head:'None of the Charter situations fits, but you can still appeal',why:'The Appeals Charter lists specific situations. Outside them you can still appeal, for example if the notice has wrong details, or if you were the keeper but not the driver (the Code says the keeper isn\'t presumed to be the driver).',ev:false}
};
function show(out,nodes){out.textContent='';nodes.forEach(function(n){out.appendChild(n);});out.hidden=false;out.focus();}
function val(f,n){var x=f.querySelector('input[name="'+n+'"]:checked');return x?x.value:'';}
var f=document.getElementById('pk-form'),out=document.getElementById('pk-out');
if(f&&out){
  var evSet=document.getElementById('pk-ev-set'),dSet=document.getElementById('pk-debt-set');
  function syncEv(){var w=val(f,'what');var need=R[w]&&R[w].ev;if(evSet)evSet.hidden=!need;if(dSet)dSet.hidden=val(f,'stage')!=='debt';}
  f.addEventListener('change',function(){syncEv();track('tool_used','parking-checker',true);});
  syncEv();
  f.addEventListener('submit',function(ev){
    ev.preventDefault();
    var who=val(f,'who'),when=val(f,'when'),what=val(f,'what'),evd=val(f,'ev'),amt=val(f,'amt'),stage=val(f,'stage'),dl=val(f,'dl');
    var miss=[];if(!who)miss.push('who sent it');if(who==='private'){if(!when)miss.push('the date');if(!what)miss.push('what happened');if(!amt)miss.push('the amount');if(!stage)miss.push('where you are now');}
    if(miss.length){show(out,[el('p','t-big t-warn','Please answer: '+miss.join(', ')+'.')]);return;}
    track('tool_used','parking-checker',true);
    if(who==='council'){show(out,[el('p','t-big','This checker is for private parking tickets'),el('p',null,'Council and police tickets follow a different process: you challenge the council first, then go to an independent tribunal. The notice explains how. The private parking Code doesn\'t apply to them.')]);return;}
    var r=R[what],n=[];
    if(when==='old'){
      n.push(el('p','t-big t-warn','The new Code may not cover this ticket'));
      n.push(el('p',null,'The new Private Parking Code of Practice covers charges issued from '+CODE_DATE+'. Yours was issued earlier, so the industry\'s own code that applied then (the Sector Single Code) is the one to use. You can still appeal: what happened may still be a good reason, but don\'t quote the new Code\'s clauses.'));
    }else{
      n.push(el('p','t-big t-'+r.tone,r.head));
      n.push(el('p',null,r.why));
      if(r.ev){n.push(el('p',null,evd==='yes'?'Attach '+r.evtext+' to your appeal.':'You will need '+r.evtext+'. Get it before you appeal if you can. If your evidence isn\'t enough, the Code says the operator should give you a fair chance to send more.'));}
      n.push(el('p','t-small','Operators are expected to follow the new Code. If they don\'t, they risk losing access to DVLA keeper details.'));
    }
    if(amt==='over100'&&when==='new')n.push(el('p',null,'The new Code caps private parking charges at £100. If your notice asks for more, say so in your appeal.'));
    var next=el('ul','t-list');
    function li(parts){var x=el('li');parts.forEach(function(p){x.appendChild(typeof p==='string'?document.createTextNode(p):p);});next.appendChild(x);}
    if(stage==='notice'){li(['Appeal to the operator in writing, using the method on the notice. Paying usually ends your appeal.']);li([when==='new'?'Under the new Code you have 28 days from when the notice reached you to appeal, and the operator should reply within 28 days.':'Check the appeal deadline printed on your notice.']);}
    if(stage==='rejected'){li(['Appeal to the independent service named on the rejection letter: ',link('/parking/popla-appeal/','POPLA'),' or the ',link('/parking/ias-appeal/','IAS'),'. You need the code on that letter.']);li(['Check the deadline on the rejection letter.']);if(when==='new')li(['If you appealed within 28 days, the early payment discount should stay open for 14 days after the rejection.']);}
    if(stage==='debt'){if(dl==='yes'&&when==='new')li(['This letter may not follow the Code: debt fees are limited to £70 on top of a charge of up to £100, and letters shouldn\'t use words like "fine", "penalty", "bailiff" or "summons". Say so when you reply.']);li(['A debt letter is not a court claim. ',link('/parking/dcbl-letter/','What a debt letter means'),'.']);li(['Reply in writing if you dispute the charge, and keep copies.']);}
    if(stage==='claim'){li(['A Letter of Claim gives you 30 days from the date on the letter to reply, using the Reply Form that comes with it. Court papers have their own deadline: don\'t miss it.']);li(['Get free advice from Citizens Advice or National Debtline. We don\'t help with court defences.']);}
    n.push(el('p',null,'What to do next:'));n.push(next);
    n.push(para(['Want the deadlines tracked and the letters written for you? ',link('#notify','See what\'s coming'),'.']));
    n.push(el('p','t-small','You may have grounds to appeal; nobody can promise an outcome. General information, not legal advice.'));
    show(out,n);
  });
}
var nb=document.getElementById('pk-notify'),nm=document.getElementById('pk-notify-msg');
if(nb){nb.addEventListener('click',function(){track('notify_clicked','parking',true);nb.disabled=true;nb.textContent='Thanks, noted';if(nm)nm.textContent='Thanks. We\'ve counted your interest: no email or details were taken. Bookmark this page, because the service will go live here.';});}
})();
