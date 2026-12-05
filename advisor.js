/* =========================================================
   🧭 ФІНАНСОВИЙ РАДНИК для Financial Strategy 2026 PRO
   Підключення: <script src="advisor.js"></script> перед </body>
   (або вставте весь цей код у <script>…</script> перед </body>)
========================================================= */
(function(){
var G=function(id){return document.getElementById(id);};
var P_CUSH="Подушка безпеки",P_INV="Вкладення (депозит/ОВДП)",P_OTH="Інше";

function fz(){if(!Array.isArray(S.freeze))S.freeze=[];return S.freeze;}
function frozen(){return fz().filter(function(f){return f.active;}).reduce(function(s,f){return s+f.amount;},0);}
/* комісія за переказ на рахунок подушки: відсоток + фіксована сума (за замовчуванням 1% + 5 ₴), можна змінити в налаштуваннях і в діалозі */
function feeRule(){
 var p=S.settings.cushFeePct,f=S.settings.cushFeeFix;
 return{pct:(p===undefined||p===null||p==="")?1:(Number(p)||0),fix:(f===undefined||f===null||f==="")?5:(Number(f)||0)};
}
function feeOf(x){var r=feeRule();return x>0?Math.round((x*r.pct/100+r.fix)*100)/100:0;}
function feeRuleText(){var r=feeRule();return(r.pct?r.pct+"%":"")+((r.pct&&r.fix)?" + ":"")+(r.fix?r.fix+" ₴":"")||"без комісії";}
function ensureFeeCat(){
 var c="Комісії";
 try{
  if(S.cats&&S.cats.expense&&S.cats.expense.indexOf(c)<0&&!(typeof DEF_EXP!=="undefined"&&DEF_EXP.indexOf(c)>=0))S.cats.expense.push(c);
  if(S.cats&&S.cats.needs&&S.cats.needs.indexOf(c)<0)S.cats.needs.push(c); /* банківська комісія — не «бажання» */
 }catch(e){}
 return c;
}
function recordFee(from,fee,memo){
 if(!(fee>0.004))return;
 var f=Math.round(fee*100)/100;
 S.transactions.push({id:uid(),type:"expense",amount:f,amt:-f,date:today(),category:ensureFeeCat(),accountId:from,memo:memo||"Комісія за переказ на рахунок подушки",group:"expense"});
}
function cushId(){var id=(typeof S!=="undefined"&&S&&S.settings)?S.settings.cushAccId:null;return(id&&account(id))?id:null;}
function frozenBy(p){return fz().filter(function(f){return f.active&&f.purpose===p;}).reduce(function(s,f){return s+f.amount;},0)+((p===P_CUSH&&cushId())?accountBalance(cushId()):0);}
function addD(ds,n){var d=new Date(ds+"T00:00:00");d.setDate(d.getDate()+n);return fmtDate(d);}
function adv(l,t){return '<div class="item adv '+l+'">'+({r:"🔴",y:"🟡",b:"🔵",g:"🟢"}[l])+' '+esc(t)+'</div>';}

/* середні витрати за останні 90 днів */
function avgDaily(){
 var t=today(),from=addD(t,-90);
 var ex=S.transactions.filter(function(x){return x.type==="expense"&&x.date<=t&&x.date>=from&&x.category!=="Погашення боргу";});
 if(!ex.length)return{d:0,n:0};
 var first=ex.reduce(function(m,x){return x.date<m?x.date:m;},t);
 var span=Math.max(7,days(first,t));
 return{d:ex.reduce(function(s,x){return s+amt(x);},0)/span,n:days(first,t)};
}
/* ---------- ЄДИНЕ ДЖЕРЕЛО ПРАВДИ ПРО ПОДУШКУ ---------- */
/* Подушка = заморожені кошти з призначенням «Подушка безпеки» (а не залишки на рахунках).
   Усі розділи програми (розділ «Подушка», поради, вікно доходу, ШІ) беруть цифри звідси. */
function frozenAt(p,ds){
 return fz().filter(function(f){return f.purpose===p&&f.date<=ds&&(f.active||(f.released&&f.released>ds));})
  .reduce(function(s,f){return s+f.amount;},0)+((p===P_CUSH&&cushId())?accountBalanceUntil(cushId(),ds):0);
}
window.cushionSavingsAt=function(ds){return frozenAt(P_CUSH,ds);};
function mStr(m){return m===1?"1 місяць":(m<5?m+" місяці":m+" міс.");}
function cState(){
 var A=avgDaily(),ci=null;
 try{ci=cushionInfo();}catch(e){ci=null;}
 var saved=frozenBy(P_CUSH),E,target;
 if(ci&&!ci.noExp){E=ci.monthlyExp;target=ci.target;}
 else{E=A.d*30;target=Math.max(1,Number(S.settings.cushTarget)||6);}
 var months=E>0?saved/E:0,next=0,label="",nextM=0;
 if(E>0){
  var ms=[1,3,target].filter(function(x,i,arr){return x<=target&&arr.indexOf(x)===i;}).sort(function(x,y){return x-y;});
  for(var i=0;i<ms.length;i++){
   if(saved<E*ms[i]-0.5){nextM=ms[i];next=E*ms[i];label="запас на "+mStr(ms[i])+" витрат";break;}
  }
 }
 return{saved:saved,E:E,months:months,target:target,targetAmt:E*target,next:next,nextM:nextM,label:label,
  gap:next>0?Math.max(0,next-saved):0,done:E>0&&next===0};
}
/* основні надходження за 90 днів: як часто й у середньому скільки */
function mainIncomes(){
 var from=addD(today(),-90);
 var evs=S.transactions.filter(function(t){return t.type==="income"&&t.date>=from;});
 if(!evs.length)return{n:0,H:30,avg:0};
 var mx=evs.reduce(function(m,t){return Math.max(m,amt(t));},0);
 var main=evs.filter(function(t){return amt(t)>=mx*0.4;}).sort(function(x,y){return x.date<y.date?-1:1;});
 var n=main.length,H=30;
 if(n>=2){H=Math.round((days(main[0].date,main[n-1].date)-1)/(n-1));H=Math.max(14,Math.min(31,H));}
 return{n:n,H:H,avg:main.reduce(function(s,t){return s+amt(t);},0)/n};
}
function cushMonths(){return cState().months;}
function oweList(){
 return S.debts.filter(function(d){return d.type==="i_owe"&&debtRemaining(d)>0;})
  .sort(function(a,b){return (a.deadline||"9999")<(b.deadline||"9999")?-1:1;});
}
function goalList(){
 return S.goals.filter(function(g){return g.active!==false&&goalRemaining(g)>0;})
  .sort(function(a,b){return (a.deadline||"9999")<(b.deadline||"9999")?-1:1;});
}

/* ---------- план розподілу доходу ---------- */
function plan(inc,hyp){
 var A=avgDaily(),st=cState(),mi=mainIncomes();
 var free=totalBalance()-frozen()+(hyp?inc:0); /* у вікні доходу баланс уже містить цей дохід; для прикладу додаємо його */
 var H=mi.H,live=A.d*H,low=A.n<7;
 var owe=oweList(),debtAmt=0,debtName="";
 if(owe.length){
  debtName=owe[0].name;
  debtAmt=Math.min(debtRemaining(owe[0]),inc*0.1,Math.max(0,free-live));
  debtAmt=Math.floor(debtAmt/10)*10;
 }
 /* 1) базовий відсоток: вручну (Налаштування радника) або за етапом накопичення */
 var manual=Number(S.settings.advPct)||0;
 var stageBase=st.E<=0?20:(st.months<1?20:(st.months<3?15:10));
 var base=manual>0?manual:stageBase;
 /* 2) скільки можна заморозити, щоб решти вистачило на життя до наступного основного доходу */
 var room=low?Infinity:(free-live-debtAmt);
 var afford=low?100:(inc>0?Math.floor(Math.max(0,room)/inc*100):0);
 var pct=Math.min(base,afford);
 var amountF=Math.floor(inc*pct/100/10)*10;
 /* 3) призначення та обмеження метою */
 var goals=goalList(),purpose,gap=Infinity,goalName="";
 if(!st.done){purpose=P_CUSH;gap=st.E>0?st.gap:Infinity;}
 else if(goals.length){purpose="Ціль: "+goals[0].name;gap=goalRemaining(goals[0]);goalName=goals[0].name;}
 else purpose=P_INV;
 var capGoal=false;
 if(isFinite(gap)&&amountF>gap){amountF=Math.floor(Math.max(0,gap)/10)*10;capGoal=true;}
 var feeP=0;
 if(purpose===P_CUSH&&cushId()){ /* комісія за переказ списується додатково: враховуємо її в обмеженні «вистачить на життя» */
  if(!low&&isFinite(room)){while(amountF>0&&amountF+feeOf(amountF)>room+0.001)amountF-=10;if(amountF<0)amountF=0;}
  feeP=feeOf(amountF);
 }
 var after=free-amountF-feeP-debtAmt;
 return{A:A,st:st,mi:mi,H:H,live:live,low:low,free:free,room:room,afford:afford,manual:manual,stageBase:stageBase,base:base,fee:feeP,
  pct:pct,pctShown:inc>0?Math.round(amountF/inc*1000)/10:0,want:Math.round(inc*base/100),freeze:amountF,
  capped:pct<base,capGoal:capGoal,gap:gap,debtAmt:debtAmt,debtName:debtName,purpose:purpose,goalName:goalName,
  after:after,left:H,cm:st.months};
}
/* пояснення: чому саме такий відсоток і від чого він залежить */
function planWhy(p,inc){
 var L=[],st=p.st;
 if(p.manual>0)L.push(["b","Відсоток "+p.manual+"% встановлено вами вручну (Налаштування радника). Радник лише перевіряє, чи вистачить грошей на життя."]);
 else if(st.E<=0)L.push(["b","Даних про витрати ще мало, тому беру стандартні "+p.base+"% («спершу заплати собі»)."]);
 else if(st.done)L.push(["g","Подушка вже накопичена ("+money(st.saved)+" ≈ "+st.months.toFixed(1)+" міс. витрат), тому базовий відсоток "+p.base+"% іде не в подушку, а в «"+p.purpose+"»."]);
 else if(st.months<1)L.push(["b","Базовий відсоток "+p.base+"%: подушки ще немає (менше 1 міс. витрат), це найвища пріоритетність (правило 50/30/20)."]);
 else if(st.months<3)L.push(["b","Базовий відсоток "+p.base+"%: перший буфер уже є, але до мінімальних 3 місяців витрат ще далеко."]);
 else L.push(["b","Базовий відсоток "+p.base+"%: мінімум у 3 місяці вже є, тому темп нижчий — до цілі "+st.target+" міс."]);
 if(p.low)L.push(["y","Записів про витрати менше 7 днів, тож суму на життя не перевірено. Вносьте витрати — і радник точніше підбере відсоток."]);
 else L.push([p.capped?"y":"g","На життя до наступного основного доходу (≈"+p.H+" дн.) за вашими середніми витратами ("+money(p.A.d)+"/день) потрібно ≈"+money(p.live)+". Не заморожених коштів зараз "+money(p.free)+(p.debtAmt>0?", із них ≈"+money(p.debtAmt)+" на борг":"")+", тому без шкоди для життя можна заморозити не більше ≈"+money(Math.max(0,p.room))+" ("+p.afford+"% цього доходу)."]);
 if(p.capped)L.push(["y","Через це відсоток зменшено з "+p.base+"% до "+p.pct+"%."]);
 if(p.purpose===P_CUSH){
  L.push(["b","Мета — "+st.label+": "+money(st.next)+". Вже відкладено "+money(st.saved)+" ("+st.months.toFixed(1)+" міс.), не вистачає "+money(st.gap)+". Після заморожування буде "+money(st.saved+p.freeze)+" (≈"+Math.min(100,Math.round((st.saved+p.freeze)/st.next*100))+"% цієї мети)."]);
 }
 if(p.capGoal)L.push(["b","До мети лишилось "+money(Math.max(0,p.gap))+", тому більше заморожувати зараз не потрібно."]);
 if(p.fee>0)L.push(["b","Комісія за переказ на рахунок подушки ("+feeRuleText()+") ≈ "+money(p.fee)+" списується додатково: з рахунку піде ≈ "+money(p.freeze+p.fee)+", а на подушку надійде "+money(p.freeze)+". Її враховано в тому, що має вистачити на життя."]);
 if(p.debtAmt>0)L.push(["b","Борги: спрямуйте ≈"+money(p.debtAmt)+" на «"+p.debtName+"» — це зменшує навантаження швидше, ніж накопичення."]);
 var days_=p.A.d>0?Math.floor(Math.max(0,p.after)/p.A.d):0;
 L.push([p.after>0?"g":"y","Після цього на життя лишається ≈"+money(Math.max(0,p.after))+(p.A.d>0?" — це ≈"+days_+" дн. за вашими середніми витратами":"")+"."]);
 return L;
}

/* ---------- вікно «надійшов дохід» / ручне заморожування ---------- */
function modal(tx){
 var inc=tx?amt(tx):0,p=plan(inc);
 window.__advInc=inc;
 var cid=cushId(),cacc=cid?account(cid):null;
 var opts=[P_CUSH].concat(goalList().map(function(g){return "Ціль: "+g.name;}),[P_INV,P_OTH]);
 var headHtml="",whyHtml="",afterHtml="";
 if(tx){
  var W=planWhy(p,inc),last=W.pop();
  if(p.freeze>0&&cacc&&p.purpose===P_CUSH)headHtml=adv("g","Радник пропонує переказати "+money(p.freeze)+" ("+p.pctShown+"% від цього доходу) на рахунок подушки «"+cacc.name+"». Правило «спершу заплати собі»: відкладайте одразу, поки гроші не розійшлись.");
  else if(p.freeze>0)headHtml=adv("g","Радник пропонує заморозити "+money(p.freeze)+" ("+p.pctShown+"% від цього доходу) у «"+p.purpose+"». Правило «спершу заплати собі»: відкладайте одразу, поки гроші не розійшлись.");
  else headHtml=adv("y","Зараз заморожувати не рекомендую: "+(p.capGoal?"ціль уже закрита.":"усі не заморожені кошти потрібні на життя до наступного доходу. Відкладіть частину з наступного надходження."));
  whyHtml='<div class="item"><div class="itemTitle">Чому саме '+(p.freeze>0?p.pctShown+"%":"так")+'</div>'+
   W.map(function(x){return '<div class="small" style="margin:5px 0;line-height:1.45'+(x[0]==="y"?';color:var(--y)':'')+'">• '+esc(x[1])+'</div>';}).join("")+
   '<div class="small muted" style="margin-top:8px">Відсоток залежить від: етапу подушки (до 1 міс. — 20%, до 3 міс. — 15%, далі — 10%), від того, скільки лишається на життя до наступного доходу, і від того, скільки не вистачає до мети. Власний відсоток можна задати в «Налаштування радника».</div></div>';
  afterHtml=adv(last[0],last[1]);
 }
 var fromHtml="";
 if(cacc){
  var oacc=opAccounts(),srcId=(tx&&tx.accountId&&oacc.some(function(x){return x.id===tx.accountId;}))?tx.accountId:(oacc.slice().sort(function(x,y){return accountBalance(y.id)-accountBalance(x.id);})[0]||{}).id;
  fromHtml='<div class="field" id="advFromBox"><label>З якого рахунку переказати на «'+esc(cacc.name)+'»</label><select id="advFrom" onchange="advFeeUpdate()">'+oacc.map(function(x){return'<option value="'+esc(x.id)+'"'+(x.id===srcId?" selected":"")+'>'+esc(x.name)+" — "+money(accountBalance(x.id))+"</option>";}).join("")+"</select></div>"+
   '<div class="field" id="advFeeBox"><label>Комісія за переказ, ₴ (за правилом '+esc(feeRuleText())+'; можна змінити)</label><input id="advFee" type="number" step="0.01" min="0" oninput="window.advFeeEdited=true;advFeeUpdate()"><div class="small muted" id="advFeeLine" style="margin-top:4px"></div></div>';
 }
 window.advFeeEdited=false;
 G("modal").style.display="flex";
 G("modalContent").innerHTML=
  "<h2>🧭 "+(tx?"Радник: надійшов дохід":"Заморозити кошти")+"</h2>"+
  (tx?'<div class="muted small" style="margin-bottom:10px">+'+money(inc)+" • "+esc(tx.category||"")+"</div>":"")+
  headHtml+whyHtml+afterHtml+
  '<div class="field" style="margin-top:12px"><label>Скільки заморозити</label><input id="advAmt" type="number" step="0.01" min="0" value="'+(tx&&p.freeze>0?p.freeze:"")+'" oninput="advAmtInput()">'+
  (tx?'<div id="advPctNote" class="small muted" style="margin-top:4px">'+(p.freeze>0?"≈ "+p.pctShown+"% від цього доходу":"")+"</div>":"")+'</div>'+
  '<div class="field"><label>Призначення</label><select id="advPurpose" onchange="advPurposeChange()">'+opts.map(function(o){return '<option value="'+esc(o)+'"'+(o===p.purpose?" selected":"")+">"+esc(o)+"</option>";}).join("")+"</select></div>"+fromHtml+
  '<div class="small muted" style="margin-bottom:10px">'+(cacc?"Кошти, переказані на рахунок подушки «"+esc(cacc.name)+"», зникають із загального балансу й «Можна витратити сьогодні». Інше заморожене також не враховується в «Можна витратити сьогодні».":"Заморожені кошти не враховуються в «Можна витратити сьогодні». Щоб не було спокуси, переведіть їх на окремий рахунок чи депозит у банку.")+' </div>'+
  '<div class="row"><button class="btn green" id="advFreezeBtn" onclick="advDoFreeze()">❄️ Заморозити</button>'+
  (tx&&p.debtAmt>0?'<button class="btn yellow" onclick="closeModal();go(\'debts\')">💸 До боргів</button>':"")+
  (tx&&p.purpose===P_CUSH?'<button class="btn cyan" onclick="closeModal();advOpenCushion()">📋 План</button>':"")+
  '<button class="btn" onclick="closeModal()">Пізніше</button></div>';
 window.advPurposeChange();
}
window.advFeeUpdate=function(){
 var fe=G("advFee"),ln=G("advFeeLine"),am=G("advAmt");if(!fe||!am)return;
 var a=Number(String(am.value).replace(",","."))||0;
 if(!window.advFeeEdited)fe.value=a>0?feeOf(a).toFixed(2):"";
 var f=Math.max(0,Number(String(fe.value).replace(",","."))||0);
 var from=G("advFrom"),acc=from&&from.value?account(from.value):null,ca=cushId()?account(cushId()):null;
 if(ln)ln.textContent=a>0?("З рахунку"+(acc?" «"+acc.name+"»":"")+" буде списано "+money(a+f)+" ("+money(a)+" + комісія "+money(f)+"); на «"+(ca?ca.name:"подушку")+"» надійде "+money(a)+"."):"";
};
window.advPurposeChange=function(){
 var pu=G("advPurpose"),box=G("advFromBox"),btn=G("advFreezeBtn"),fb=G("advFeeBox");if(!pu)return;
 var cush=(pu.value===P_CUSH&&cushId());
 if(box)box.style.display=cush?"":"none";
 if(fb)fb.style.display=cush?"":"none";
 if(cush)window.advFeeUpdate();
 if(btn)btn.textContent=cush?"🛟 Перевести на рахунок подушки":"❄️ Заморозити";
};
window.advAmtInput=function(){
 if(typeof window.advFeeUpdate==="function")window.advFeeUpdate();
 var n=G("advPctNote"),v=Number(G("advAmt").value),i=window.__advInc;
 if(n)n.textContent=(i>0&&v>0)?"≈ "+(Math.round(v/i*1000)/10)+"% від цього доходу":"";
};
/* повідомлення про досягнення етапів подушки */
function cushDone(m,st){
 var owe=oweList(),goals=goalList(),L=[],fin=(m>=st.target);
 if(fin){
  L.push(["g","У подушці "+money(st.saved)+" — це ≈"+st.months.toFixed(1)+" міс. ваших витрат (мета "+st.target+" міс.)."]);
  L.push(["b","Що з нею робити: тримайте як страховку окремо від щоденних грошей і в доступному вигляді (рахунок або депозит, який можна зняти без втрат). У ризикові активи саму подушку вкладати не варто."]);
  L.push(["b","Нові доходи тепер спрямовуйте так: "+(owe.length?"1) борги («"+owe[0].name+"»), ":"")+(goals.length?"далі фінансові цілі («"+goals[0].name+"»), ":"")+"потім вкладення (депозит, ОВДП). Радник сам запропонує призначення при наступному доході."]);
  L.push(["y","Раз на кілька місяців перевіряйте подушку: якщо витрати зросли, її знову треба буде поповнити."]);
 }else if(m===1){
  L.push(["g","Перший буфер є: ≈"+money(st.saved)+" (1 місяць витрат). Це захист від дрібних несподіванок."]);
  L.push(["b","Що далі: "+(owe.length?"спрямуйте частину доходу на борг «"+owe[0].name+"», а ":"")+"продовжуйте відкладати до 3 місяців витрат ("+money(st.E*3)+")."]);
 }else{
  L.push(["g","Мінімальна подушка в 3 місяці витрат накопичена: ≈"+money(st.saved)+"."]);
  L.push(["b","Що далі: продовжуйте до цілі "+st.target+" міс. ("+money(st.targetAmt)+"), але вже повільніше. "+(owe.length?"Борги варто гасити швидше за накопичення.":"Паралельно можна розглянути перші вкладення.")]);
 }
 G("modal").style.display="flex";
 G("modalContent").innerHTML=
  "<h2>🎉 "+(fin?"Фінансова подушка накопичена!":"Подушка: досягнуто "+mStr(m)+" витрат")+"</h2>"+
  L.map(function(x){return adv(x[0],x[1]);}).join("")+
  '<div class="row" style="margin-top:12px">'+
  (fin?'<button class="btn cyan" onclick="closeModal();advOpenInvest()">📈 Куди вкласти</button>':"")+
  (goals.length||fin?'<button class="btn" onclick="closeModal();go(\'goals\')">🎯 До цілей</button>':"")+
  (owe.length?'<button class="btn yellow" onclick="closeModal();go(\'debts\')">💸 До боргів</button>':"")+
  '<button class="btn green" onclick="closeModal()">Зрозуміло</button></div>';
}
function doFreeze(){
 var a=Number(G("advAmt").value),pu=G("advPurpose").value;
 if(!a||a<=0){alert("Введіть суму");return;}
 var free=totalBalance()-frozen();
 var toCush=(pu===P_CUSH&&cushId()),fee0=0;
 if(toCush){var fe=G("advFee");fee0=fe?Math.max(0,Number(String(fe.value).replace(",","."))||0):feeOf(a);}
 if(a+fee0>free+0.001&&!confirm("Сума"+(fee0>0?" разом з комісією ("+money(a+fee0)+")":"")+" більша за доступний залишок ("+money(Math.max(0,free))+"). Все одно "+(toCush?"перевести":"заморозити")+"?"))return;
 var before=cState();
 if(pu===P_CUSH&&cushId()){ /* є окремий рахунок подушки: кошти реально переказуються на нього */
  var from=G("advFrom")?G("advFrom").value:"",ca=account(cushId());
  if(!from||!account(from)||from===cushId()){alert("Оберіть рахунок, з якого переказати кошти.");return;}
  if(a+fee0>accountBalance(from)+0.001&&!confirm("На рахунку «"+account(from).name+"» лише "+money(Math.max(0,accountBalance(from)))+" (потрібно "+money(a+fee0)+"). Баланс стане від'ємним. Продовжити?"))return;
  var amtR=Math.round(a*100)/100;
  S.transactions.push({id:uid(),type:"transfer",amount:amtR,amt:amtR,date:today(),category:"Переказ",fromAccountId:from,toAccountId:cushId(),memo:"Фінансова подушка",group:"transfer"});
  recordFee(from,fee0,"Комісія за переказ на рахунок подушки");
  markDirty();closeModal();refresh();
  cushMilestone(before);
  spendToast("🛟 Переказано "+money(amtR)+" на рахунок «"+ca.name+"»"+(fee0>0.004?"; комісія "+money(fee0)+" записана витратою":"")+". Ці кошти більше не входять у загальний баланс.");
  return;
 }
 fz().push({id:uid(),date:today(),amount:Math.round(a*100)/100,purpose:pu,active:true});
 markDirty();closeModal();refresh();
 if(pu===P_CUSH)cushMilestone(before);
}
function cushMilestone(before){
 var after=cState(),hit=0;
 [1,3,after.target].forEach(function(m){
  if(m<=after.target&&after.E>0&&before.saved<after.E*m-0.5&&after.saved>=after.E*m-0.5&&m>hit)hit=m;
 });
 if(hit)setTimeout(function(){cushDone(hit,after);},150);
}
/* ---------- РАХУНОК ДЛЯ ПОДУШКИ ---------- */
/* Окремий рахунок (наприклад «Моно Банк біла»): кошти на ньому не входять у загальний баланс, «Можна витратити сьогодні»
   та інші підрахунки, а прогрес подушки рахується з його балансу. */
function opAccounts(){var id=cushId();return S.accounts.filter(function(a){return a.active&&a.id!==id;});}
function cushAccInit(){
 if(S.settings.cushAccAuto)return;
 S.settings.cushAccAuto=1;
 if(!S.settings.cushAccId){
  var m=S.accounts.find(function(a){return/моно|mono/i.test(a.name)&&/біл/i.test(a.name);});
  if(m){S.settings.cushAccId=m.id;markDirty();setTimeout(cushMigrate,500);return;}
 }
 markDirty();
}
function cushAccUi(){
 var sel=G("advCushAcc");if(!sel)return;
 var key=S.accounts.map(function(a){return a.id+":"+a.name;}).join("|");
 if(sel.dataset.k!==key){
  sel.innerHTML='<option value="">— не використовувати (лише заморожування) —</option>'+S.accounts.map(function(a){return'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>';}).join("");
  sel.dataset.k=key;
 }
 if(document.activeElement!==sel)sel.value=cushId()||"";
 var fp=G("advFeePct"),ff=G("advFeeFix"),r_=feeRule();
 if(fp&&document.activeElement!==fp)fp.value=r_.pct;
 if(ff&&document.activeElement!==ff)ff.value=r_.fix;
 var st=G("advCushAccInfo");
 if(st)st.textContent=cushId()?("Зараз на рахунку «"+account(cushId()).name+"»: "+money(accountBalance(cushId()))+". Ці кошти не входять у загальний баланс."):"";
}
window.advSaveFee=function(){
 var p=Number(String(G("advFeePct").value).replace(",",".")),f=Number(String(G("advFeeFix").value).replace(",","."));
 S.settings.cushFeePct=(isFinite(p)&&p>=0)?p:0;S.settings.cushFeeFix=(isFinite(f)&&f>=0)?f:0;
 markDirty();refresh();
};
window.advFeeAddOpen=function(){
 var id=cushId();if(!id){alert("Спершу оберіть рахунок для фінансової подушки.");return;}
 var last=null;
 S.transactions.forEach(function(t){if(t.type==="transfer"&&t.toAccountId===id&&(!last||t.date>=last.date))last=t;});
 var accs=opAccounts(),def=(last&&accs.some(function(x){return x.id===last.fromAccountId;}))?last.fromAccountId:(accs[0]||{}).id;
 G("modal").style.display="flex";
 G("modalContent").innerHTML='<h2>➕ Записати комісію</h2>'+
  '<div class="small muted" style="margin-bottom:10px;line-height:1.5">Це створить витрату в категорії «Комісії» на обраному рахунку, щоб баланс у програмі збігався з банком.'+(last?' Для останнього переказу на подушку ('+money(last.amount)+') за правилом '+esc(feeRuleText())+' виходить '+money(feeOf(last.amount))+'.':'')+'</div>'+
  '<div class="field"><label>Сума комісії, ₴</label><input id="advFeeAmt" type="number" step="0.01" min="0" value="'+(last?feeOf(last.amount).toFixed(2):"")+'"></div>'+
  '<div class="field"><label>З якого рахунку списано</label><select id="advFeeAcc">'+accs.map(function(x){return'<option value="'+esc(x.id)+'"'+(x.id===def?" selected":"")+'>'+esc(x.name)+" — "+money(accountBalance(x.id))+"</option>";}).join("")+'</select></div>'+
  '<div class="row"><button class="btn green" onclick="advFeeAddDo()">💾 Записати</button><button class="btn" onclick="closeModal()">Скасувати</button></div>';
};
window.advFeeAddDo=function(){
 var v=Number(String(G("advFeeAmt").value).replace(",",".")),from=G("advFeeAcc")?G("advFeeAcc").value:"";
 if(!(v>0)||!from){alert("Вкажіть суму комісії та рахунок.");return;}
 recordFee(from,v,"Комісія за переказ на рахунок подушки");
 markDirty();closeModal();refresh();
 spendToast("✅ Комісію "+money(v)+" записано витратою в категорії «Комісії».");
};
window.advSaveCushAcc=function(v){
 if(v)S.settings.cushAccId=v;else delete S.settings.cushAccId;
 S.settings.cushAccAuto=1;markDirty();refresh();
 if(v)setTimeout(cushMigrate,200);
};
function cushMigrate(){ /* вже заморожену подушку переносимо на рахунок */
 var id=cushId();if(!id)return;
 var list=fz().filter(function(f){return f.active&&f.purpose===P_CUSH;});
 var sum=list.reduce(function(s,f){return s+f.amount;},0);
 if(!(sum>0.005))return;
 var ca=account(id),accs=opAccounts();
 if(!accs.length)return;
 var def=accs.slice().sort(function(x,y){return accountBalance(y.id)-accountBalance(x.id);})[0];
 G("modal").style.display="flex";
 G("modalContent").innerHTML='<h2>🛟 Перенести подушку на рахунок</h2>'+
  '<div class="small" style="margin-bottom:10px;line-height:1.5">Заморожено в подушці: <b>'+money(sum)+'</b>. Рахунок подушки «'+esc(ca.name)+'»: зараз <b>'+money(accountBalance(id))+'</b>. Переказом з обраного нижче рахунку я перенесу цю суму на «'+esc(ca.name)+'», а заморожені записи подушки зніму: гроші будуть уже на окремому рахунку й зникнуть із загального обліку.</div>'+
  '<div class="field"><label>З якого рахунку переказати</label><select id="advMigFrom">'+accs.map(function(a){return'<option value="'+esc(a.id)+'"'+(a.id===def.id?' selected':'')+'>'+esc(a.name)+' — '+money(accountBalance(a.id))+'</option>';}).join("")+'</select></div>'+
  '<div class="field"><label>Комісія за переказ, ₴ (за правилом '+esc(feeRuleText())+'; якщо комісії немає — 0)</label><input id="advMigFee" type="number" step="0.01" min="0" value="'+feeOf(sum).toFixed(2)+'"></div>'+
  '<div class="row"><button class="btn green" onclick="advMigDo(1)">🛟 Перенести '+money(sum)+'</button></div>'+
  '<div class="row" style="margin-top:6px"><button class="btn cyan" onclick="advMigDo(0)">Гроші вже на цьому рахунку: лише зняти заморожене</button><button class="btn" onclick="closeModal()">Пізніше</button></div>';
}
window.advMigDo=function(move){
 var id=cushId();if(!id)return;
 var list=fz().filter(function(f){return f.active&&f.purpose===P_CUSH;});
 var sum=Math.round(list.reduce(function(s,f){return s+f.amount;},0)*100)/100;
 if(!(sum>0))return;
 if(move){
  var from=G("advMigFrom")?G("advMigFrom").value:"";
  if(!from||!account(from)||from===id){alert("Оберіть рахунок, з якого переказати.");return;}
  var mf=G("advMigFee"),mfee=mf?Math.max(0,Number(String(mf.value).replace(",","."))||0):0;
  if(sum+mfee>accountBalance(from)+0.001&&!confirm("На рахунку «"+account(from).name+"» лише "+money(Math.max(0,accountBalance(from)))+" (потрібно "+money(sum+mfee)+"). Баланс стане від'ємним. Продовжити?"))return;
  S.transactions.push({id:uid(),type:"transfer",amount:sum,amt:sum,date:today(),category:"Переказ",fromAccountId:from,toAccountId:id,memo:"Перенесення подушки на окремий рахунок",group:"transfer"});
  recordFee(from,mfee,"Комісія за переказ на рахунок подушки");
 }
 list.forEach(function(f){f.active=false;f.released=today();f.migrated=true;});
 markDirty();closeModal();refresh();
 spendToast("🛟 "+(move?"Переказано "+money(sum)+" на рахунок «"+account(id).name+"»":"Заморожене в подушці ("+money(sum)+") знято")+". Тепер подушка рахується з балансу цього рахунку.");
};
function release(id){
 var f=fz().find(function(x){return x.id===id;});if(!f)return;
 var v=prompt("Скільки розморозити? (макс. "+f.amount+")",f.amount);
 if(v===null)return;
 v=Number(String(v).replace(",","."));
 if(!v||v<=0)return;
 if(v>=f.amount-0.001){f.active=false;f.released=today();}
 else f.amount=Math.round((f.amount-v)*100)/100;
 markDirty();refresh();
}
function savePct(){
 var v=Number(G("advPct").value);
 if(G("advPct").value===""||!v)delete S.settings.advPct;
 else if(v<1||v>90){alert("Вкажіть від 1 до 90 %");return;}
 else S.settings.advPct=v;
 markDirty();refresh();
}

/* ---------- поради радника ---------- */
function tips(){
 var out=[],a=analytics(),d=calculateSpend(),bal=totalBalance(),fr=frozen(),A=avgDaily(),cm=cushMonths();
 var ended=!!(S.settings.periodEnd&&today()>S.settings.periodEnd);
 if(A.n<7)out.push(["b","Записів про витрати ще мало (менше 7 днів). Вносьте всі витрати — тоді радник точно порахує, скільки можна заморожувати."]);
 if(fr>Math.max(0,bal)+0.01)out.push(["r","Заморожено ("+money(fr)+") більше, ніж є на рахунках ("+money(bal)+"). Розморозьте частину або перевірте, чи внесено всі доходи."]);
 if(a.income>0&&a.result<a.income*0.1)out.push(["y","Із доходу періоду лишається лише "+Math.max(0,(a.result/a.income*100)).toFixed(0)+"%. Мета — хоча б 10–20%: почніть із малого, але відкладайте одразу після надходження."]);
 if(!ended&&d.daysLeft>0&&d.daysLeft<=3&&d.carry>0)out.push(["g","До кінця періоду лишилось "+d.daysLeft+" дн., а невикористаний запас ліміту — "+money(d.carry)+". Заморозьте частину, поки вона не розійшлась."]);
 if(ended&&Math.max(0,bal-fr)>0)out.push(["y","Період завершився. Підсумуйте його й заморозьте частину залишку перед стартом нового."]);
 var E_=cState().E;if(E_>0&&cm<1)out.push(["b","Перша мета — подушка на 1 місяць витрат (≈"+money(E_)+"). Зараз покрито "+cm.toFixed(1)+" міс."]);
 if(!out.length)out.push(["g","Усе стабільно. Продовжуйте відкладати з кожного доходу за правилом «спершу заплати собі»."]);
 return out;
}

/* поради радника входять у загальний список порад (без повторів): тепер скрізь один список */
(function(){
 var _ba=window.buildAdvice;
 if(typeof _ba!=="function")return;
 window.buildAdvice=function(){
  var list=_ba.apply(this,arguments);
  try{
   var has=function(re){return list.some(function(x){return re.test(x.text);});};
   var add=[];
   tips().forEach(function(t){
    var text=t[1];
    if(/^Усе стабільно/.test(text))return;
    if(/^Перша мета — подушка/.test(text)&&has(/^Фінансова подушка/))return;
    if(/^Із доходу періоду лишається лише/.test(text)&&has(/^Резерв \d+% доходу/))return;
    if(/^Записів про витрати ще мало/.test(text)&&has(/ще немає операцій/))return;
    add.push({l:t[0],text:text});
   });
   var o={r:0,y:1,b:2,g:3};
   list=list.concat(add).map(function(x,i){return[x,i];}).sort(function(p,q){return(o[p[0].l]-o[q[0].l])||(p[1]-q[1]);}).map(function(p){return p[0];});
  }catch(e){}
  return list;
 };
})();
function adviceLabel(){
 var b=G("advAdvBtn"),f=G("recommendations");if(!b||!f)return;
 var n=0;try{n=buildAdvice().length;}catch(e){}
 var open=f.style.display==="block";
 b.style.display=(n>3||open)?"":"none";
 b.textContent=open?"Менше ▴":"Усі поради ("+n+") ▾";
}
window.advToggleAdvice=function(){
 var f=G("recommendations"),t=G("homeAdvice");if(!f||!t)return;
 var open=f.style.display==="block";
 f.style.display=open?"none":"block";t.style.display=open?"block":"none";
 adviceLabel();
};
/* «Фінансовий стан»: без рядків, що дублюють «Огляд періоду»; 50/30/20 — коротко, подробиці в «Бюджеті» */
function homeTidy(){
 ["stateBalance","stateIncome","stateExpense"].forEach(function(id){
  var e=G(id),l=(e&&e.closest)?e.closest(".statLine"):null;if(l)l.style.display="none";
 });
 var n=G("budgetNeeds"),card=(n&&n.closest)?n.closest(".card"):null;if(!card)return;
 if(!G("advBudgetMini")){
  Array.prototype.forEach.call(card.querySelectorAll(".statLine"),function(x){x.style.display="none";});
  var s=G("budgetSummary");if(s)s.style.display="none";
  var m=document.createElement("div");m.id="advBudgetMini";card.appendChild(m);
 }
 var box=G("advBudgetMini");if(!box)return;
 var an=analytics();
 if(!(an.income>0)){box.innerHTML='<div class="empty">У періоді ще немає доходів: розподіл з\'явиться після першого надходження.</div>';return;}
 var np=an.needs/an.income*100,wp=an.wants/an.income*100,rp=Math.max(0,an.result)/an.income*100,tot=Math.max(100,np+wp+rp);
 function seg(p,c){return'<div style="width:'+(p/tot*100)+'%;background:'+c+'"></div>';}
 box.innerHTML='<div class="small" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>🏠 Потреби <b>'+Math.round(np)+'%</b></span><span>🎉 Бажання <b>'+Math.round(wp)+'%</b></span><span>🛟 Резерв <b>'+Math.round(rp)+'%</b></span></div>'+
  '<div style="display:flex;height:8px;border-radius:6px;overflow:hidden;margin:8px 0;background:rgba(127,127,127,.2)">'+seg(np,"var(--b)")+seg(wp,"var(--y)")+seg(rp,"var(--g)")+'</div>'+
  '<div class="small muted">Орієнтир: 50 / 30 / 20. <a href="#" onclick="go(\'budget\');return false" style="color:var(--b);font-weight:700">Докладніше →</a></div>';
}
/* ---------- відображення ---------- */
function render(){
 if(typeof S==="undefined"||!S||!G("advKpi"))return;
  try{cushSection();}catch(e){}
 try{homeTidy();}catch(e){}
 try{adviceLabel();}catch(e){}
 var bal=totalBalance(),fr=frozen(),av=Math.max(0,bal-fr),A=avgDaily(),cm=cushMonths(),owe=oweList(),goals=goalList();
 var ccls=cm>=3?"green":(cm>=1?"yellow":"red");
 var steps=[
  [A.n>=14,"Облік","Вносьте всі доходи й витрати хоча б 2 тижні — радник спирається на ваші середні витрати."],
  [cm>=1,"Подушка на 1 місяць","Перший буфер: "+(cState().E>0?"≈"+money(cState().E):"сума з'явиться після запису витрат")+"."],
  [!owe.length,"Борги","Залишок: "+money(owe.reduce(function(s,d){return s+debtRemaining(d);},0))+". Погашайте спершу найближчі за терміном."],
  [cm>=3,"Подушка на 3 місяці","Захист від втрати доходу (ідеально — 6 міс.)."],
  [goals.length===0&&S.goals.length>0,"Цілі",goals.length?"Активних цілей: "+goals.length+". Заморожуйте під ціль «Ціль: …».":"Створіть ціль із дедлайном у розділі «Цілі»."],
  [false,"Вкладення","Депозит чи ОВДП — лише коли пункти вище виконано (див. нижче)."]
 ];
 var first=-1;steps.forEach(function(s,i){if(first<0&&!s[0])first=i;});
 var stepsHtml=steps.map(function(s,i){
  var ic=s[0]?"✅":(i===first?"👉":(i>first&&first>=0&&i===5?"🔒":"⬜"));
  return '<div class="item"><div class="itemTitle">'+ic+" "+(i+1)+". "+s[1]+'</div><div class="small muted">'+esc(s[2])+"</div></div>";
 }).join("");
 var list=fz().filter(function(f){return f.active;});
 var fHtml=list.length?list.map(function(f){
  return '<div class="item"><div class="row" style="justify-content:space-between"><div><b>❄️ '+money(f.amount)+'</b> <span class="badge">'+esc(f.purpose)+'</span><div class="small muted">з '+fd(f.date)+'</div></div><button class="btn smallBtn" onclick="advRelease(\''+f.id+'\')">🔓 Розморозити</button></div></div>';
 }).join(""):'<div class="empty">Заморожених коштів немає</div>';
 G("advKpi").innerHTML=
  '<div class="grid grid3">'+
  '<div class="kpi"><div class="label">❄️ ЗАМОРОЖЕНО</div><div class="value cyan" style="font-size:20px">'+money(fr)+"</div></div>"+
  '<div class="kpi"><div class="label">ДОСТУПНО</div><div class="value green" style="font-size:20px">'+money(av)+"</div></div>"+
  '<div class="kpi"><div class="label">🛟 ПОДУШКА</div><div class="value '+ccls+'" style="font-size:20px">'+cm.toFixed(1)+' з '+cState().target+' міс.</div><div class="progress" style="margin-top:8px"><div style="width:'+Math.min(100,cm/Math.max(1,cState().target)*100)+'%"></div></div></div>'+
  "</div>";
 G("advSteps").innerHTML=stepsHtml;
 G("advFrozen").innerHTML='<div class="head"><h3 style="margin:0">❄️ Заморожені кошти</h3><button class="btn cyan smallBtn" onclick="advManual()">+ Заморозити</button></div>'+fHtml;
 var ok=cm>=3&&!owe.length;
 var lk=G("advLock");
 if(lk){lk.textContent=ok?"🟢 Можна розглядати":"🔒 Спершу: подушка 3 міс. і борги";lk.className="badge "+(ok?"green":"yellow");}
 if(G("advPct"))G("advPct").placeholder="авто";
 try{cushAccInit();cushAccUi();}catch(e){}
 if(G("advGuard")&&document.activeElement!==G("advGuard"))G("advGuard").value=S.settings.advGuard==="block"?"block":"ask";
}

/* ---------- побудова розділу ---------- */
function link(u){return '<a href="https://'+u+'" target="_blank" rel="noopener" style="color:var(--c);font-weight:bold">'+u+"</a>";}
var TITLE_PANEL="📊 Огляд періоду"; /* назва першого згорнутого блоку на «Головній» — змінюйте тут */
var P={};
function mk(html,id){var d=document.createElement("div");d.className="card";if(id)d.id=id;d.innerHTML=html;return d;}

function build(){
 if(P.kpi)return;
 P.kpi=document.createElement("div");P.kpi.id="advKpi";
 
 P.steps=mk('<div id="advSteps"></div>');
 P.frozen=mk('<div id="advFrozen"></div>');
 P.settings=mk(
  '<div class="grid grid2"><div class="field" style="margin:0"><label>Відкладати з кожного доходу, % (порожньо = авто: за етапом подушки й тим, скільки лишається на життя)</label><input id="advPct" type="number" min="1" max="90" step="1"></div>'+
  '<div style="align-self:end"><button class="btn green" onclick="advSavePct()">💾 Зберегти</button></div></div>'+
  '<div class="field" style="margin:14px 0 0"><label>Рахунок для фінансової подушки</label><select id="advCushAcc" onchange="advSaveCushAcc(this.value)"></select><div class="small muted" id="advCushAccInfo" style="margin-top:6px"></div><div class="grid grid2" style="margin-top:10px"><div class="field" style="margin:0"><label>Комісія за переказ, %</label><input id="advFeePct" type="number" step="0.01" min="0" onchange="advSaveFee()"></div><div class="field" style="margin:0"><label>+ фіксована, ₴</label><input id="advFeeFix" type="number" step="0.01" min="0" onchange="advSaveFee()"></div></div><button class="btn cyan smallBtn" style="margin-top:8px" onclick="advFeeAddOpen()">➕ Записати комісію, яку вже списали</button><div class="small muted" style="margin-top:6px">Кошти на цьому рахунку не входять у загальний баланс, «Можна витратити сьогодні» та інші підрахунки; прогрес подушки рахується з його балансу. Коли ви підтверджуєте пропозицію радника, потрібна сума переказується на цей рахунок.</div></div>'+
  '<div class="field" style="margin:14px 0 0"><label>Витрата із заморожених коштів</label><select id="advGuard" onchange="advSaveGuard(this.value)"><option value="ask">❓ Питати підтвердження (рекомендовано)</option><option value="block">🛑 Забороняти (заморожені кошти недоторкані)</option></select><div class="small muted" style="margin-top:6px">Якщо витрата більша за доступні кошти (баланс мінус заморожене), програма попередить. Після підтвердження потрібна сума автоматично розморожується: спершу цілі, потім вкладення, подушка в останню чергу.</div></div>'+
  '<div class="small muted" style="margin-top:10px">Радник працює локально: усі розрахунки робляться в застосунку, дані нікуди не передаються. Це орієнтири, а не індивідуальна фінансова чи інвестиційна консультація.</div>');
 var dt='<div class="small muted" style="line-height:1.7;margin-top:8px">';
 P.invest=mk(
  '<div class="head"><span class="small muted">Статус розділу</span><span class="badge" id="advLock">—</span></div>'+
  '<div class="small muted" style="margin-bottom:12px">Лише після подушки ≥ 3 міс. і без боргів. Умови, ставки й податки змінюються: перед рішенням перевіряйте на офіційних сайтах. Нижче реальні канали та організації.</div>'+
  '<details class="item"><summary class="itemTitle" style="cursor:pointer">🏦 Банківський депозит (простіше й ліквідніше)</summary>'+dt+
   '1. Оберіть банк, що є учасником Фонду гарантування вкладів: перелік банків і поточна сума гарантії на '+link("fg.gov.ua")+'; ліцензії та реєстр банків на '+link("bank.gov.ua")+' (НБУ).<br>'+
   '2. Порівняйте ставки на офіційних сайтах і в застосунках банків: '+link("privatbank.ua")+', '+link("oschadbank.ua")+', '+link("monobank.ua")+', '+link("pumb.ua")+', '+link("raiffeisen.ua")+'. Для швидкого порівняння є агрегатор '+link("minfin.com.ua")+' (комерційний сайт, не офіційне джерело).<br>'+
   '3. Дивіться на строк, виплату відсотків, можливість поповнення та дострокового зняття.<br>'+
   '4. Тримайте суму в межах гарантії або розділіть між банками. Податок на відсотки уточніть на '+link("tax.gov.ua")+'.<br>'+
   '5. Відкрийте депозит у застосунку банку, збережіть договір, а тут позначте заморожену суму як «Вкладення».</div></details>'+
  '<details class="item"><summary class="itemTitle" style="cursor:pointer">🇺🇦 ОВДП / військові облігації</summary>'+dt+
   '1. Найпростіше через «Дію» ('+link("diia.gov.ua")+'): Послуги → «Військові облігації» → оберіть тип, банк чи брокера → підпишіть документи електронним підписом.<br>'+
   '2. Або напряму в застосунку банку: ПриватБанк (Приват24 → «Облігації», '+link("privatbank.ua")+'), Ощадбанк ('+link("oschadbank.ua")+'), monobank (розділ «Накопичення», '+link("monobank.ua")+'), Райффайзен ('+link("raiffeisen.ua")+'), ПУМБ ('+link("pumb.ua")+'), Укрексімбанк ('+link("eximb.com")+'), Укргазбанк ('+link("ukrgasbank.com")+'), ОТП Банк ('+link("otpbank.com.ua")+'). Перелік банків і опції змінюються, актуальне дивіться в застосунку.<br>'+
   '3. Умови випусків і результати аукціонів: '+link("mof.gov.ua")+' (Мінфін).<br>'+
   '4. За публікаціями 2026 року дохід фізосіб від ОВДП не оподатковується ПДФО та військовим збором; поточний режим перевірте на '+link("mof.gov.ua")+' або '+link("tax.gov.ua")+'.<br>'+
   '5. Ставка зазвичай фіксована: тримайте до погашення; продаж раніше можливий лише за ринковою ціною.</div></details>'+
  '<details class="item"><summary class="itemTitle" style="cursor:pointer">🧾 Де перевірити компанію чи платформу</summary>'+dt+
   '• Банки та фінансові установи: реєстри НБУ на '+link("bank.gov.ua")+'.<br>'+
   '• Брокери, інвестиційні фірми, торговці цінними паперами: ліцензії на '+link("nssmc.gov.ua")+' (НКЦПФР).<br>'+
   '• Гарантії за вкладами: '+link("fg.gov.ua")+'.<br>'+
   '• Немає в реєстрі — не вкладайте.</div></details>'+
  '<details class="item"><summary class="itemTitle" style="cursor:pointer">⛔ Чого уникати</summary>'+dt+
   '• «Гарантований» високий дохід, піраміди, невідомі «трейдери» та платформи.<br>'+
   '• Вкладення подушки безпеки в ризикові активи (акції, крипта).<br>'+
   '• Кредити чи позики заради інвестування.</div></details>'+
  '<div class="small muted" style="margin-top:10px">Це довідник, а не індивідуальна інвестиційна консультація.</div>',"advInvest");
 var nav=document.querySelector("nav"),home=nav&&nav.querySelector('button[onclick="go(\'home\')"]');
 var b=document.createElement("button");b.textContent="🧭 Радник";b.setAttribute("onclick","go('hAdv')");
 if(home)home.insertAdjacentElement("afterend",b);else if(nav)nav.appendChild(b);
}

/* ---------- підключення до застосунку ---------- */
var _tb0=window.totalBalance,_tbu0=window.totalBalanceUntil;
window.totalBalance=function(){var v=_tb0.apply(this,arguments),id=cushId();return id?v-accountBalance(id):v;};
window.totalBalanceUntil=function(ds){
 var v=_tbu0.apply(this,arguments),id=cushId();
 if(id)S.transactions.forEach(function(t){if(t.accountId!==id||t.date>ds)return;if(t.type==="income")v-=amt(t);if(t.type==="expense")v+=amt(t);});
 return v;
};
var _tb=window.totalBalance,_cs=window.calculateSpend,_rf=window.refresh,_st=window.saveTransaction,_sq=window.saveQuick;
window.calculateSpend=function(){ /* заморожені кошти не входять у «Можна витратити сьогодні» */
 var f=frozen();
 if(!f)return _cs.apply(this,arguments);
 window.totalBalance=function(){return _tb()-f;};
 try{return _cs.apply(this,arguments);}finally{window.totalBalance=_tb;}
};
window.refresh=function(){var r=_rf.apply(this,arguments);try{render();}catch(e){}try{calRender();}catch(e){}return r;};
/* у списках рахунків для звичайних доходів/витрат рахунок подушки не показуємо (він є лише в переказах) */
function stripCush(){
 var id=cushId();if(!id)return;
 ["expenseAccount","incomeAccount","quickAccount","debtPayAccount"].forEach(function(x){
  var el=G(x);if(!el||!el.options)return;
  Array.prototype.slice.call(el.options).forEach(function(o){if(o.value===id&&o.parentNode)o.parentNode.removeChild(o);});
 });
}
["populateSelectors","quickAdd","debtPayment"].forEach(function(n){
 var o=window[n];if(typeof o!=="function")return;
 window[n]=function(){var r=o.apply(this,arguments);try{stripCush();}catch(e){}return r;};
});
var _ra0=window.renderAccounts;
if(typeof _ra0==="function")window.renderAccounts=function(){
 var r=_ra0.apply(this,arguments);
 try{
  var id=cushId();
  if(id){
   var items=document.querySelectorAll("#accountsList .item"),idx=S.accounts.findIndex(function(x){return x.id===id;}),it=items[idx];
   if(it&&!it.querySelector(".advCushNote")){
    var t=it.querySelector(".itemTitle");if(t)t.insertAdjacentHTML("beforeend",' <span class="badge cyan">🛟 Рахунок подушки</span>');
    var n=document.createElement("div");n.className="small muted advCushNote";n.style.margin="4px 0";
    n.textContent="Кошти цього рахунку не входять у загальний баланс і «Можна витратити сьогодні». Враховуються лише в розділах про подушку.";
    var line=it.querySelector(".statLine");if(line&&line.insertAdjacentElement)line.insertAdjacentElement("afterend",n);
   }
  }
 }catch(e){}
 return r;
};
function onIncome(n){if(S.transactions.length>n){var t=S.transactions[S.transactions.length-1];if(t&&t.type==="income")setTimeout(function(){modal(t);},60);}}
/* ---------- ЗАХИСТ ЗАМОРОЖЕНИХ КОШТІВ ---------- */
/* Заморожені кошти не повинні випадково йти у витрати. Якщо витрата більша за доступні кошти
   (баланс мінус заморожене), програма питає підтвердження (або забороняє — за налаштуванням),
   а після підтвердження автоматично розморожує потрібну суму: спершу цілі, потім вкладення, подушку — в останню чергу. */
function spendToast(msg){
 var t=G("advGuardToast");
 if(!t){
  t=document.createElement("div");t.id="advGuardToast";
  t.style.cssText="position:fixed;left:12px;right:12px;bottom:150px;z-index:99997;padding:12px 14px;border-radius:12px;font-weight:700;font-size:14px;line-height:1.4;box-shadow:0 8px 28px rgba(0,0,0,.5);display:none;color:#fff;background:#8a5a00;max-width:520px;margin:0 auto;cursor:pointer";
  t.onclick=function(){t.style.display="none";};
  document.body.appendChild(t);
 }
 t.textContent=msg;t.style.display="block";
 setTimeout(function(){t.style.display="none";},7000);
}
function spendAsk(a,what){ /* null — усе гаразд; {over} — підтверджено; false — скасовано або заборонено */
 var fr=frozen();
 if(!(fr>0.005)||!(a>0))return null;
 var free=totalBalance()-fr;
 if(a<=free+0.005)return null;
 var over=Math.min(fr,a-Math.max(0,free));
 what=what||"Ця витрата ("+money(a)+")";
 var msg=what+" перевищує доступні кошти ("+money(Math.max(0,free))+"). Різниця "+money(over)+" — це заморожені кошти (подушка, цілі, вкладення). Заморожено зараз: "+money(fr)+".";
 if(S.settings.advGuard==="block"){
  alert(msg+"\n\nЗаморожені кошти захищені від витрат. Зменште суму або спершу розморозьте потрібну частину (Головна → Радник і поради → «Заморожені кошти»). Режим можна змінити в налаштуваннях радника.");
  return false;
 }
 if(!confirm(msg+"\n\nВитратити все одно? Тоді "+money(over)+" буде автоматично розморожено."))return false;
 return{over:over};
}
function spendRelease(g){
 if(!g||!(g.over>0))return;
 var need=g.over,rank={};rank[P_CUSH]=2;rank[P_INV]=1;
 var list=fz().filter(function(f){return f.active;}).sort(function(x,y){
  var rx=rank[x.purpose]||0,ry=rank[y.purpose]||0;
  return(rx-ry)||(x.date<y.date?1:(x.date>y.date?-1:0));
 });
 var freed=0,from={};
 list.forEach(function(f){
  if(need<=0.005)return;
  var take=Math.min(f.amount,need);
  if(take>=f.amount-0.001){f.active=false;f.released=today();}
  else f.amount=Math.round((f.amount-take)*100)/100;
  need-=take;freed+=take;from[f.purpose]=(from[f.purpose]||0)+take;
 });
 markDirty();refresh();
 spendToast("🔓 Розморожено "+money(freed)+" на цю витрату ("+Object.keys(from).map(function(k){return k+": "+money(from[k]);}).join("; ")+").");
}
function spendCheck(prefix){
 try{
  var el=G(prefix+"Amount");if(!el)return null;
  var a=Number(String(el.value).replace(",","."));
  return spendAsk(a);
 }catch(e){return null;}
}
window.advSpendAsk=spendAsk;window.advSpendRelease=spendRelease;
window.advSaveGuard=function(v){S.settings.advGuard=(v==="block")?"block":"ask";markDirty();refresh();};
window.saveTransaction=async function(type){
 var n=S.transactions.length,gd=null;
 if(type==="expense"){gd=spendCheck("expense");if(gd===false)return;}
 var r=await _st.apply(this,arguments);
 if(type==="income")onIncome(n);
 else if(gd&&S.transactions.length>n)spendRelease(gd);
 return r;
};
window.saveQuick=function(type){
 var n=S.transactions.length,gd=null;
 if(type==="expense"){gd=spendCheck("quick");if(gd===false)return;}
 var r=_sq.apply(this,arguments);
 if(type==="income")onIncome(n);
 else if(gd&&S.transactions.length>n)spendRelease(gd);
 return r;
};
/* та сама перевірка: збільшення суми при редагуванні витрати, підтвердження регулярного платежу, погашення боргу */
function numFrom(id){var el=G(id);return el?Number(String(el.value).replace(",",".")):0;}
var _se=window.saveEditTx;
if(typeof _se==="function")window.saveEditTx=function(id){
 var gd=null,t=null,before=0;
 try{
  t=S.transactions.find(function(x){return x.id===id;});
  if(t&&t.type==="expense"&&G("editAmount")){
   before=amt(t);
   var nw=numFrom("editAmount");
   if(nw>0&&nw-before>0.005){gd=spendAsk(nw-before,"Збільшення витрати на "+money(nw-before));if(gd===false)return;}
  }
 }catch(e){gd=null;}
 var r=_se.apply(this,arguments);
 if(gd&&t&&Math.abs(amt(t)-before)>0.004)spendRelease(gd);
 return r;
};
var _sr=window.saveRecConfirm;
if(typeof _sr==="function")window.saveRecConfirm=function(id,ds){
 var gd=null,n=S.transactions.length;
 try{var a=numFrom("rcAmount");if(a>0){gd=spendAsk(a,"Цей регулярний платіж ("+money(a)+")");if(gd===false)return;}}catch(e){gd=null;}
 var r=_sr.apply(this,arguments);
 if(gd&&S.transactions.length>n)spendRelease(gd);
 return r;
};
var _sd=window.saveDebtPayment;
if(typeof _sd==="function")window.saveDebtPayment=function(id){
 var gd=null,n=S.transactions.length;
 try{
  var d=S.debts.find(function(x){return x.id===id;});
  if(d&&d.type==="i_owe"){var a=numFrom("debtPayAmount");if(a>0){gd=spendAsk(a,"Цей платіж за боргом ("+money(a)+")");if(gd===false)return;}}
 }catch(e){gd=null;}
 var r=_sd.apply(this,arguments);
 if(gd&&S.transactions.length>n)spendRelease(gd);
 return r;
};
window.advIncomeModal=function(t){modal(t);};window.advDoFreeze=doFreeze;window.advRelease=release;window.advSavePct=savePct;window.advManual=function(){modal(null);};

/* ---------- вхід за відбитком пальця (WebAuthn) ---------- */
function bio(){
 var KEY="fin26_bio_cred";
 if(!window.PublicKeyCredential||!navigator.credentials)return;
 var exists=Array.prototype.some.call(document.querySelectorAll("button,label,h2,h3,.small,.muted"),function(e){return /відбит/i.test(e.textContent);});
 if(exists)return; /* у цій версії застосунку вхід за відбитком уже є */
 function b2s(b){var a=new Uint8Array(b),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);}
 function s2b(s){var t=atob(s),a=new Uint8Array(t.length);for(var i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a;}
 function rnd(n){return crypto.getRandomValues(new Uint8Array(n));}
 function has(){try{return !!localStorage.getItem(KEY);}catch(e){return false;}}
 function ui(){
  var lb=G("bioLoginBtn");if(lb)lb.style.display=has()?"":"none";
  var st=G("bioStatus");if(st)st.textContent=has()?"✅ Вхід за відбитком увімкнено на цьому пристрої.":"Вхід за відбитком вимкнено.";
 }
 async function enable(){
  try{
   var c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:"Financial Strategy"},user:{id:rnd(16),name:"user",displayName:"Користувач"},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required"},timeout:60000}});
   localStorage.setItem(KEY,b2s(c.rawId));ui();
   alert("Готово! На екрані входу з'явилась кнопка «Увійти за відбитком».");
  }catch(e){alert("Не вдалося увімкнути відбиток. Перевірте, що на пристрої налаштовано відбиток пальця, а застосунок відкрито за https.");}
 }
 async function loginBio(silent){
  try{
   await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:"public-key",id:s2b(localStorage.getItem(KEY)),transports:["internal"]}],userVerification:"required",timeout:60000}});
   G("loginPassword").value=S.password;
   login();
   G("loginPassword").value="";
  }catch(e){if(silent!==true)alert("Відбиток не підтверджено. Введіть пароль або PIN.");}
 }
 function disable(){if(!confirm("Вимкнути вхід за відбитком?"))return;try{localStorage.removeItem(KEY);}catch(e){}ui();}
 var lbtn=document.querySelector("#login .loginBox button.btn.primary");
 if(lbtn)lbtn.insertAdjacentHTML("afterend",'<button id="bioLoginBtn" class="btn green" style="width:100%;margin-top:10px;display:none" onclick="advBioLogin()">🖐 Увійти за відбитком</button>');
 var ps=G("pinStatus");
 if(ps)ps.insertAdjacentHTML("afterend",'<div class="field"><div id="bioStatus" class="small muted" style="margin-bottom:8px"></div><div class="row"><button class="btn green" onclick="advBioEnable()">🖐 Увімкнути вхід за відбитком</button><button class="btn red" onclick="advBioDisable()">Вимкнути</button></div><div class="small muted" style="margin-top:6px">Діє лише на цьому пристрої. Як і PIN, захищає від випадкового перегляду, але не шифрує дані.</div></div>');
 window.advBioEnable=enable;window.advBioLogin=loginBio;window.advBioDisable=disable;
 ui();
 /* автоматично пропонувати відбиток під час запуску застосунку */
 if(has())setTimeout(function(){var l=G("login");if(l&&l.style.display!=="none")loginBio(true);},600);
}

/* ---------- розмовний радник: міркує, пояснює, радить ---------- */
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function fmt(t){return esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");}
function eta(rem,per){
 if(rem<=0)return"уже досягнуто";
 if(per<=0)return null;
 var m=Math.ceil(rem/per);
 return m<=1?"приблизно за місяць":"приблизно за "+m+" міс. (≈"+fd(addD(today(),m*30))+")";
}
function ctx(){
 var a=analytics(),A=avgDaily(),bal=totalBalance(),fr=frozen();
 var incs=S.transactions.filter(function(t){return t.type==="income";}).sort(function(x,y){return x.date<y.date?1:-1;});
 var owe=oweList(),inc0=incs.length?amt(incs[0]):a.income,pl=plan(inc0),stt=cState();
 return{a:a,A:A,bal:bal,fr:fr,free:bal-fr,d:calculateSpend(),inc:inc0,owe:owe,
  oweSum:owe.reduce(function(s,x){return s+debtRemaining(x);},0),pct:pl.pct,pl:pl,st:stt,cm:stt.months,m:stt.E,goals:goalList()};
}
function think(q){
 var c=ctx(),l=q.toLowerCase(),R=[],T="",p;
 var mm=l.match(/(\d[\d\s]*(?:[.,]\d+)?)/),n=mm?Number(mm[1].replace(/\s/g,"").replace(",",".")):0;
 var free=Math.max(0,c.free);

 if(n>0&&/чи можу|чи можна|витрат|купит|дозволит|вистачить/.test(l)){
  var lim=c.d.amount;
  R.push("Сума покупки: "+money(n)+".","Доступно без заморожених коштів: "+money(free)+".","Ліміт на сьогодні: "+money(lim)+".");
  if(c.m>0)R.push("Ваші типові витрати ≈"+money(c.m)+"/міс., тож покупка — "+Math.round(n/c.m*100)+"% місячного рівня.");
  if(n>free)T="Ні, зараз це не вийде: доступно лише **"+money(free)+"**"+(c.fr>0?" (ще "+money(c.fr)+" заморожено — їх краще не чіпати)":"")+". Не вистачає **"+money(n-free)+"**. Можна відкласти покупку до наступного доходу або додати її в «План».";
  else if(n<=lim)T=pick(["Так, спокійно.","Можна."])+" **"+money(n)+"** вкладаються у сьогоднішній ліміт, після покупки на сьогодні лишиться ≈"+money(lim-n)+".";
  else{var k=c.d.daily>0?(n-lim)/c.d.daily:0;T="Гроші є, але це вийде за денний ліміт: покупка «з'їсть» приблизно **"+k.toFixed(1)+" дн.** вашого бюджету, і решту днів доведеться витрачати скромніше.";}
  if(c.m>0&&n>c.m*0.3&&n<=free)T+="\n\nСума значна (понад 30% місячних витрат). Дайте собі 24 години: якщо річ і далі потрібна — купуйте.";
  return{r:R,t:T};
 }

 if(/подушк|коли буде|прогноз|скільки часу/.test(l)){
  if(c.m<=0)return{r:["Витрат за 7+ днів ще немає."],t:"Щоб порахувати подушку, мені потрібні ваші витрати хоча б за тиждень. Вносьте їх, і я назву точну суму (ціль — 3 місяці витрат) та строк."};
  var st=c.st,target=st.next>0?st.next:st.targetAmt,cur=st.saved,per=c.pl.freeze,e=eta(target-cur,per);
  R.push("Місячні витрати ≈"+money(c.m)+" → "+(st.next>0?"найближча мета ("+st.label+"): ":"мета подушки: ")+money(target)+".","Вже в подушці (заморожено): "+money(cur)+".","З такого доходу ("+money(c.inc)+") радник пропонує заморожувати ≈ "+money(per)+" ("+c.pl.pctShown+"%).");
  T=st.done?"Подушка вже досягла цілі ("+st.target+" міс. витрат), чудово. Тепер можна рухатись до цілей і вкладень.":
   "Подушка покриває **"+c.cm.toFixed(1)+" міс.** витрат. До найближчої мети ("+st.label+") лишилось накопичити **"+money(target-cur)+"**"+(e?", і за такого темпу це "+e+".":". Додайте дохід, і я порахую строк.")+"\n\nПришвидшити можна двома шляхами: підняти відсоток відкладання або скоротити «бажання».";
  var cs=cushSummary();if(cs)T+="\n\n"+cs;
  return{r:R,t:T};
 }

 if(/скільки.*(відклад|заморож|накопич|кладу)|відкладат/.test(l)){
  p=plan(c.inc);
  planWhy(p,c.inc).forEach(function(x){R.push(x[1]);});
  var per2=p.freeze;
  T="З доходу "+money(c.inc)+" раджу заморожувати **"+money(per2)+"** ("+p.pctShown+"%) у «"+p.purpose+"». "+(p.capped?"Базово було б "+p.base+"%, але частину грошей потрібно лишити на життя до наступного доходу.":(p.manual>0?"Це ваш власний відсоток із Налаштувань радника.":"Це розрахунок радника за вашим етапом накопичення."))+"\n\nСуть правила: відкладайте одразу після надходження, поки гроші не розійшлись, а решту розподіляйте на життя. Відсоток можна змінити в «Налаштування радника».";
  return{r:R,t:T};
 }

 if(/чому|поясни|навіщо|обґрунт/.test(l)){
  return{r:["Пояснюю загальну логіку розрахунку."],t:"Ось як я міркую:\n\n1) **Спершу заплати собі.** Якщо відкладати «що залишиться», зазвичай не лишається нічого, тому відсоток замороджую одразу з доходу.\n2) **Відсоток залежить від етапу подушки:** до 1 міс. витрат — 20%, до 3 міс. — 15%, далі — 10% (або ваш власний із Налаштувань радника). Зараз: "+c.pl.base+"%.\n3) **Не відбираю в життя.** Решти після заморожування має вистачити на життя до наступного основного доходу за вашими середніми витратами, інакше відсоток зменшується.\n4) **Не більше, ніж треба:** сума не перевищує того, чого не вистачає до мети.\n5) **Порядок пріоритетів:** подушка → борги → цілі → вкладення. Без подушки будь-яка несподівана витрата змусить брати борг або продавати вкладення у невдалий момент."};
 }

 if(/борг|кредит|позик/.test(l)){
  if(!c.owe.length)return{r:["Активних боргів «Я винен» немає."],t:"Боргів, які ви винні, у застосунку немає, і це добре. Тоді весь резерв можна спрямувати на подушку й цілі."};
  R.push("Залишок ваших боргів: "+money(c.oweSum)+".","Подушка зараз: "+c.cm.toFixed(1)+" міс.");
  return{r:R,t:"Мій підхід такий. Спершу невелика подушка на 1 місяць, щоб непередбачена витрата не змусила брати новий борг. Потім усі вільні кошти спрямовуйте на борги, починаючи з того, що має найближчий термін або вищий відсоток. Зараз першочерговий — **«"+c.owe[0].name+"»** (залишок "+money(debtRemaining(c.owe[0]))+")."};
 }

 if(/вклад|інвест|депозит|овдп|облігац|куди/.test(l)){
  if(c.cm<3||c.owe.length){
   R.push("Подушка: "+c.cm.toFixed(1)+" з 3 міс.","Боргів: "+money(c.oweSum)+".");
   return{r:R,t:"Поки що рано вкладати. "+(c.cm<3?"Подушка покриває "+c.cm.toFixed(1)+" з 3 місяців. ":"")+(c.owe.length?"Є борги ("+money(c.oweSum)+"). ":"")+"Вкладення мають бути грішми, без яких ви спокійно проживете, інакше доведеться знімати їх у невдалий момент.\n\nКоли умови виконаються, відкрийте блок «Куди вкласти» нижче: там покрокові інструкції й посилання на офіційні джерела."};
  }
  return{r:["Подушка ≥ 3 міс. і боргів немає."],t:"Умови виконано. Найпростіші перевірені варіанти: банківський депозит у банку-учаснику Фонду гарантування вкладів та ОВДП через «Дію». Не вкладайте все в один інструмент: розділіть між ліквідним депозитом і ОВДП. Покрокові інструкції у блоці «Куди вкласти» нижче; умови й податки перевіряйте на офіційних сайтах. Це орієнтир, а не індивідуальна інвестиційна консультація."};
 }

 if(/швидше|заощад|скороти|економ|зекономит/.test(l)){
  var wants=c.a.list.filter(function(x){return needsList().indexOf(x[0])<0;}).slice(0,3);
  if(!wants.length)return{r:["Необов'язкових витрат у періоді майже немає."],t:"Економити зараз майже нема на чому: «бажань» у витратах немає. Швидше накопичувати допоможе перегляд тарифів у потребах (комуналка, інтернет, транспорт) або додатковий дохід."};
  var sv=wants.reduce(function(s,x){return s+x[1]*0.2;},0);
  wants.forEach(function(x){R.push("«"+x[0]+"»: "+money(x[1])+" за період.");});
  return{r:R,t:"Найпростіше підрізати те, без чого можна обійтись. Найбільші «бажання» зараз:\n"+wants.map(function(x){return "• "+x[0]+" — "+money(x[1]);}).join("\n")+"\n\nЯкщо скоротити кожну на 20%, це дасть ≈**"+money(sv)+"** за період. Заморожуйте цю суму одразу, інакше вона розійдеться на інше."};
 }

 if(/почат|що робити|з чого|порад|стратег|план/.test(l)){
  var s;
  if(c.A.n<14){R.push("Записів про витрати лише за "+c.A.n+" дн.");s="Починати треба з обліку. Вносьте всі доходи й витрати хоча б 2 тижні: на цих цифрах я рахую, скільки вам реально можна відкладати. Паралельно можете вже заморожувати хоча б 5-10% кожного доходу, щоб виробити звичку.";}
  else if(c.cm<1){R.push("Подушка: "+c.cm.toFixed(1)+" міс.");s="Перша мета: подушка на 1 місяць витрат (≈"+money(c.m)+"). Відкладайте "+c.pct+"% з кожного доходу й заморожуйте під «Подушка безпеки». Поки подушки немає, будь-яка несподіванка б'є по бюджету.";}
  else if(c.owe.length){R.push("Борги: "+money(c.oweSum)+".");s="Подушка на місяць уже є, тож час закривати борги. Спрямовуйте вільні кошти на «"+c.owe[0].name+"», а відкладання на подушку тимчасово зменште до мінімуму.";}
  else if(c.cm<3){R.push("Подушка: "+c.cm.toFixed(1)+" з 3 міс.");s="Лишилось добудувати подушку до 3 місяців витрат (≈"+money(c.m*3)+"). Тримайте темп "+c.pct+"% від доходу, і ця мета наближатиметься щомісяця.";}
  else if(c.goals.length){R.push("Активних цілей: "+c.goals.length+".");s="Фундамент збудовано. Тепер заморожуйте під ціль «"+c.goals[0].name+"»: це найближча за терміном.";}
  else{R.push("Подушка й борги в порядку, цілей немає.");s="Фундамент готовий. Поставте конкретну ціль із дедлайном у розділі «Цілі» або розгляньте вкладення (блок «Куди вкласти» нижче).";}
  return{r:R,t:s+"\n\nМоя стратегія: подушка → борги → цілі → вкладення. Спитайте «Чому саме так?», і я поясню логіку."};
 }

 return{r:[],t:"Я можу пояснити, скільки й чому відкладати, з чого почати, чи можна зробити покупку, як швидше накопичити, що робити з боргами та куди вкладати. Зараз: баланс "+money(c.bal)+", заморожено "+money(c.fr)+", подушка "+c.cm.toFixed(1)+" з 3 міс.\n\nСпробуйте, наприклад: «Чи можу я витратити 800 грн?»"};
}
/* ---------- ШІ-ПОМІЧНИК тепер знає все, що вміє радник ---------- */
/* Власні запити ШІ-помічника (кнопки) лишаються за ним; питання про відкладання, подушку,
   борги, вкладення, «чи можу витратити N» тощо обробляє логіка радника. */
var AI_OWN=["зроби повний аналіз","дай практичні поради","порівняй цей період","скільки я можу витратити сьогодні","на що я витрачаю найбільше","який прогрес по моїх","що у мене з боргами","зроби прогноз на кінець","проаналізуй мій бюджет"];
function advisorRoute(q){
 var l=String(q||"").toLowerCase(),i;
 for(i=0;i<AI_OWN.length;i++){if(l.indexOf(AI_OWN[i])===0)return false;}
 var mm=l.match(/(\d[\d\s]*(?:[.,]\d+)?)/),n=mm?Number(mm[1].replace(/\s/g,"").replace(",",".")):0;
 if(n>0&&l.indexOf("50/30/20")<0&&/чи можу|чи можна|купит|дозволит|вистачить|витратит/.test(l))return true;
 if(/подушк|коли буде|скільки часу/.test(l))return true;
 if(/скільки.*(відклад|заморож|накопич|кладу)|відкладат/.test(l))return true;
 if(/чому|поясни|навіщо|обґрунт/.test(l))return true;
 if(/борг|кредит|позик/.test(l)&&/чи |або|краще|спочатку|погаш|стратег|що робити|пріоритет/.test(l))return true;
 if(/вклад|інвест|депозит|овдп|облігац|куди (вклас|інвест|діт)/.test(l))return true;
 if(/швидше|заощад|скороти|економ|зекономит/.test(l))return true;
 if(/з чого|почат|стратег|що робити|покрокови|план дій/.test(l))return true;
 return false;
}
function wrapAI(){
 if(typeof window.processAIQuery!=="function"||window.processAIQuery.__adv)return;
 var orig=window.processAIQuery;
 var w=function(q){
  var o=null;
  try{if(advisorRoute(q))o=think(String(q));}catch(e){o=null;}
  if(!o)return orig.apply(this,arguments);
  appendAIMsg("ai",o.t);
  try{
   var box=G("aiMessages"),last=box&&box.lastElementChild;
   if(last&&o.r&&o.r.length){
    var det=document.createElement("details");det.style.marginTop="8px";
    det.innerHTML='<summary class="small muted" style="cursor:pointer">💭 Як я міркую</summary><div class="small muted" style="margin-top:6px">'+
     o.r.map(function(x){return"• "+esc(x).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");}).join("<br>")+'</div>';
    last.appendChild(det);
    box.scrollTop=box.scrollHeight;
   }
  }catch(e){}
 };
 w.__adv=1;window.processAIQuery=w;
 if(typeof window.initAI==="function"&&!window.initAI.__adv){
  var oi=window.initAI;
  var wi=function(){
   var box=G("aiMessages"),had=box&&box.children.length>0;
   var r=oi.apply(this,arguments);
   try{
    if(!had&&box&&box.children.length===1){
     var d=box.firstElementChild.lastElementChild;
     if(d)d.textContent+="\n\nЯ також фінансовий радник: поясню, скільки й чому відкладати, з чого почати, коли буде подушка, що краще — борги чи накопичення, і куди вкласти гроші. Кнопки швидких запитів — нижче.";
    }
   }catch(e){}
   return r;
  };
  wi.__adv=1;window.initAI=wi;
 }
}
function aiExtras(){
 wrapAI();
 var body=G("aiAssistant-body");
 if(!body||G("advAiQuick"))return;
 var q=body.querySelector(".aiQuick");if(!q)return;
 var qs=["З чого мені почати?","Скільки відкладати?","Чому саме так?","Як швидше накопичити?","Борги чи накопичення?","Коли буде подушка?","Куди вкласти гроші?"];
 var d=document.createElement("div");d.id="advAiQuick";d.className="quick aiQuick";d.style.marginTop="6px";
 d.innerHTML=qs.map(function(x){return'<button onclick="aiQuick(this.textContent)">'+x+'</button>';}).join("");
 q.insertAdjacentElement("afterend",d);
}

/* ---------- «Головна»: ліміт завжди видно, решта згортається ---------- */
function grp(id,title,sub,nodes){
 var w=document.createElement("div");w.id=id;w.style.marginTop="14px";
 w.innerHTML='<div class="card sectionToggle" onclick="toggleSection(\''+id+'\')"><div class="head" style="margin-bottom:0"><div><h2 style="margin:0">'+title+'</h2><div class="muted small">'+sub+'</div></div><span class="badge arrowBadge" id="'+id+'-arrow">▶</span></div></div><div id="'+id+'-body" class="sectionBody collapsed"></div>';
 var body=w.querySelector(".sectionBody");
 nodes.forEach(function(n){if(n){n.style.marginTop="0";body.appendChild(n);}});
 return w;
}
function homeLayout(){
 var home=G("home");if(!home||G("hFin"))return;
 var kpi=home.querySelector(":scope > .grid.grid4"),widget=home.querySelector(".dailyWidget");
 var quick=widget&&widget.querySelector(".quick"),dg=widget&&widget.querySelector(".dailyGrid");
 var pr=G("periodProgress"),prw=pr&&pr.parentNode&&pr.parentNode.parentNode;
 var advC=G("homeAdvice")&&G("homeAdvice").closest(".card");
 var st=home.querySelector(":scope > .grid.grid2");
 if(!kpi||!widget||!advC||!st||!quick||!dg||!prw)return;
 var rec=G("recommendations"),recCard=rec&&rec.closest(".card");
 if(recCard){var h2=recCard.querySelector("h2");if(h2)h2.style.display="none";if(recCard.parentNode)recCard.parentNode.style.gridTemplateColumns="1fr";}
 var g1=grp("hFin",TITLE_PANEL,"Баланс, доходи, витрати, ліміт і прогрес періоду",[kpi,quick,dg,prw]);
 var g2=grp("hAdv","🧭 Радник і поради","Підказки, план дій і налаштування радника",[]);
 var g3=grp("hState","🧠 Фінансовий стан та 50/30/20","Фінансовий бал і розподіл бюджету",[st]);
 [quick,dg,prw].forEach(function(n){n.style.marginTop="14px";});
 widget.style.marginTop="0";
 var body=g2.querySelector(".sectionBody");
 var ab=advC.querySelector("button");if(ab){ab.id="advAdvBtn";ab.setAttribute("onclick","advToggleAdvice()");}
 var ah=advC.querySelector("h3");if(ah)ah.textContent="💡 Поради";
 advC.id="advAdviceCard";
 if(rec){rec.style.display="none";advC.appendChild(rec);if(recCard&&recCard.parentNode)recCard.parentNode.removeChild(recCard);}
 body.appendChild(P.kpi);
 advC.style.marginTop="14px";body.appendChild(advC);
 var plan=document.createElement("div");plan.appendChild(P.steps);P.frozen.style.marginTop="14px";plan.appendChild(P.frozen);
 [
  grp("advGPlan","🪜 План дій крок за кроком","Етапи та заморожені кошти",[plan]),
  grp("advGInv","📈 Куди вкласти: перевірені інструменти (Україна)","Депозит, ОВДП та офіційні джерела",[P.invest]),
  grp("advGSet","⚙️ Налаштування радника","Відсоток відкладання",[P.settings])
 ].forEach(function(g){if(g)body.appendChild(g);});
 home.appendChild(g1);home.appendChild(g2);home.appendChild(g3);
 home.insertBefore(widget,home.firstChild);
}
/* ---------- ПОДУШКА: підсумок, розділ «Подушка», навігація ---------- */
function etaMonths(m){return m<=1?"≈ 1 міс. (до "+fd(addD(today(),30))+")":"≈ "+m+" міс. (до "+fd(addD(today(),Math.round(m*30.4375)))+")";}
function cushPace(p){ /* скільки місяців до найближчої мети за таким темпом */
 var perMonth=p.freeze>0?p.freeze*(30.4375/Math.max(14,p.H)):0,st=p.st;
 if(st.done||!(st.gap>0))return{perMonth:perMonth,m:0};
 return{perMonth:perMonth,m:perMonth>0?Math.ceil(st.gap/perMonth):0};
}
function cushSummary(){
 var st=cState(),mi=mainIncomes();
 if(st.E<=0)return "";
 if(st.done)return "Подушка вже досягла цілі, тож тепер можна спрямовувати доходи в цілі й вкладення.";
 var inc=mi.avg>0?mi.avg:0;if(!(inc>0))return "";
 var p=plan(inc,true),pc=cushPace(p);
 if(!(p.freeze>0))return "Зараз усі кошти потрібні на життя до наступного доходу, тож заморожувати нічого. Спершу скоротіть витрати.";
 return "Радник радить заморожувати ≈ "+p.pctShown+"% кожного основного доходу: з "+money(inc)+" це ≈ "+money(p.freeze)+(pc.m?", і мета «"+st.label+"» ("+money(st.next)+") буде досягнута "+etaMonths(pc.m)+".":".")+" Деталі: розділ «🛡️ Подушка».";
}
/* розділ «🛡️ Подушка» (з index.html): уточнюємо, що подушка = заморожені кошти, і додаємо пояснення відсотка */
function cushSection(){
 var body=G("cushion-body");if(!body||typeof S==="undefined"||!S)return;
 if(!G("advCushStyle")){
  var sty=document.createElement("style");sty.id="advCushStyle";
  sty.textContent='#cushMain button[onclick="cushToGoal()"]{display:none!important}';
  document.head.appendChild(sty);
 }
 var cm=G("cushMode");if(cm){var f=cm.closest?cm.closest(".field"):null;if(f)f.style.display="none";}
 var ab=G("cushAccBox");if(ab)ab.style.display="none";
 var sub=document.querySelector("#cushion > .sectionToggle .muted");
 if(sub&&sub.textContent.indexOf("заморож")<0)sub.textContent="Скільки місяців витрат покриває заморожена «Подушка безпеки»";
 var card=G("advCushInfo");
 if(!card){
  card=document.createElement("div");card.className="card";card.id="advCushInfo";
  body.insertBefore(card,body.firstChild);
 }
 var st=cState(),mi=mainIncomes(),h='<h3 style="margin:0 0 8px">Як працює подушка</h3>'+
  '<div class="small muted" style="margin-bottom:10px;line-height:1.5">Подушка — це кошти, які ви заморозили у «Подушка безпеки» (вікно радника після внесення доходу або кнопка «+ Заморозити»). Залишки на рахунках не враховуються, тому прогрес росте лише від замороженого.</div>';
 if(st.E<=0){
  h+=adv("b","Записів про витрати ще мало, тому розрахунок подушки з'явиться після кількох днів обліку.");
 }else{
  h+=adv(st.done?"g":(st.months<1?"r":(st.months<3?"y":"g")),"Заморожено "+money(st.saved)+" — це ≈ "+st.months.toFixed(1)+" міс. ваших витрат (≈ "+money(st.E)+" на місяць). "+(st.done?"Мета "+st.target+" міс. досягнута.":"Найближча мета — "+st.label+": "+money(st.next)+", не вистачає "+money(st.gap)+"."));
  var inc=mi.avg>0?mi.avg:0;
  if(inc>0&&!st.done){
   var p=plan(inc,true),pc=cushPace(p);
   h+='<div style="font-weight:800;margin:12px 0 6px">💰 Скільки відкладати з кожного доходу</div>';
   h+=adv(p.freeze>0?"g":"y",p.freeze>0?("З типового основного доходу ≈ "+money(inc)+" радник пропонує заморожувати ≈ "+money(p.freeze)+" ("+p.pctShown+"%)"+(pc.m?". За таким темпом мета буде досягнута "+etaMonths(pc.m)+".":"."))
    :"Зараз усі не заморожені кошти потрібні на життя до наступного доходу, тому заморожувати нічого.");
   h+='<div class="item"><div class="itemTitle">Чому саме такий відсоток</div>'+
    planWhy(p,inc).slice(0,-1).map(function(x){return '<div class="small" style="margin:5px 0;line-height:1.45'+(x[0]==="y"?';color:var(--y)':'')+'">• '+esc(x[1])+'</div>';}).join("")+
    '<div class="small muted" style="margin-top:8px">Відсоток залежить від етапу подушки (до 1 міс. — 20%, до 3 міс. — 15%, далі — 10%), від суми, що має лишитись на життя до наступного доходу, і від того, скільки не вистачає до мети. Власний відсоток задається в «Налаштування радника».</div></div>';
  }else if(st.done){
   h+=adv("g","Мету досягнуто. Нові доходи радник пропонуватиме спрямовувати в борги, цілі та вкладення («📈 Куди вкласти»).");
  }
 }
 h+='<div class="row" style="margin-top:10px"><button class="btn cyan smallBtn" onclick="advManual()">❄️ Заморозити зараз</button><button class="btn smallBtn" onclick="advOpenSettings()">⚙️ Змінити відсоток</button></div>';
 card.innerHTML=h;
}
function openAdvGroup(id){
 var g=G(id);
 if(G("hAdv-body")&&G("hAdv-body").classList.contains("collapsed"))toggleSection("hAdv");
 if(G(id+"-body")&&G(id+"-body").classList.contains("collapsed"))toggleSection(id);
 if(g)g.scrollIntoView({behavior:"smooth"});
}
window.advCushSection=cushSection;
window.advOpenCushion=function(){go("cushion");};
window.advOpenInvest=function(){openAdvGroup("advGInv");};
window.advOpenSettings=function(){openAdvGroup("advGSet");};
window.advOpenTips=function(){
 if(G("hAdv-body")&&G("hAdv-body").classList.contains("collapsed"))toggleSection("hAdv");
 var f=G("recommendations");if(f&&f.style.display!=="block")window.advToggleAdvice();
 var c=G("advAdviceCard");if(c)c.scrollIntoView({behavior:"smooth"});
};
function renameAI(){
 var ai=G("aiAssistant"),h=ai&&ai.querySelector("h2");
 if(h&&/ФІНАНСОВИЙ ШІ-ПОМІЧНИК/i.test(h.textContent))h.textContent="ШІ-ПОМІЧНИК";
 var st=ai&&ai.querySelector(".aiStatus");
 if(st&&/Локальний ШІ-аналітик активний/.test(st.textContent))st.textContent="● Локальний ШІ-аналітик і радник активний";
}

/* ---------- календар доходів і витрат ---------- */
var MON=["Січень","Лютий","Березень","Квітень","Травень","Червень","Липень","Серпень","Вересень","Жовтень","Листопад","Грудень"];
var calY=0,calM=0,calSel="";
function pad2(n){return String(n).padStart(2,"0");}
function shortMoney(n){
 if(S.settings.hideAmounts)return"••";
 n=Math.round(n);
 if(n>=10000)return Math.round(n/1000)+"к";
 if(n>=1000)return(n/1000).toFixed(1).replace(".",",")+"к";
 return String(n);
}
function calBuild(){
 if(G("calendar")||!G("history"))return;
 var st=document.createElement("style");
 st.textContent=".calGrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.calDow{text-align:center;font-size:11px;color:var(--muted);padding:4px 0}.calDay{min-height:56px;border:1px solid var(--line);border-radius:9px;padding:3px 4px;font-size:10px;line-height:1.35;cursor:pointer;background:rgba(7,17,31,.3);overflow:hidden}.calDay.off{border:0;background:none;cursor:default}.calDay.today{border-color:var(--c)}.calDay.over{border-color:var(--r)}.calDay.sel{box-shadow:0 0 0 2px var(--b)}.calN{font-weight:800;font-size:11px;color:var(--muted)}.calI{color:var(--g);font-weight:700}.calE{color:var(--r);font-weight:700}";
 document.head.appendChild(st);
 var t=today();calY=+t.slice(0,4);calM=+t.slice(5,7)-1;calSel=t;
 var sec=document.createElement("section");sec.id="calendar";
 sec.innerHTML='<div class="card sectionToggle" onclick="toggleSection(\'calendar\')"><div class="head" style="margin-bottom:0"><div><h2 style="margin:0">📅 Календар</h2><div class="muted small">Доходи й витрати по днях</div></div><span class="badge arrowBadge" id="calendar-arrow">▶</span></div></div>'+
  '<div id="calendar-body" class="sectionBody collapsed"><div class="card"><div id="calBox"></div></div></div>';
 G("history").insertAdjacentElement("afterend",sec);
 var nav=document.querySelector("nav"),hb=nav&&nav.querySelector('button[onclick="go(\'history\')"]');
 var b=document.createElement("button");b.textContent="📅 Календар";b.setAttribute("onclick","go('calendar')");
 if(hb)hb.insertAdjacentElement("afterend",b);else if(nav)nav.appendChild(b);
}
function calRender(){
 var el=G("calBox");
 if(!el||typeof S==="undefined"||!S)return;
 var key=calY+"-"+pad2(calM+1);
 var dim=new Date(calY,calM+1,0).getDate(),off=(new Date(calY,calM,1).getDay()+6)%7;
 var agg={},ti=0,te=0,maxE=0;
 S.transactions.forEach(function(t){
  if((t.type!=="income"&&t.type!=="expense")||String(t.date).slice(0,7)!==key)return;
  var o=agg[t.date]||(agg[t.date]={i:0,e:0});
  if(t.type==="income"){o.i+=amt(t);ti+=amt(t);}else{o.e+=amt(t);te+=amt(t);}
 });
 Object.keys(agg).forEach(function(k){if(agg[k].e>maxE)maxE=agg[k].e;});
 var lim=0;try{lim=calculateSpend().daily;}catch(e){}
 var tdy=today(),h="";
 ["Пн","Вт","Ср","Чт","Пт","Сб","Нд"].forEach(function(d){h+='<div class="calDow">'+d+"</div>";});
 for(var i=0;i<off;i++)h+='<div class="calDay off"></div>';
 for(var d=1;d<=dim;d++){
  var ds=key+"-"+pad2(d),o=agg[ds],cls="calDay",bg="";
  if(ds===tdy)cls+=" today";
  if(ds===calSel)cls+=" sel";
  if(o&&o.e>0){
   bg="background:rgba(255,100,124,"+(0.08+0.32*o.e/maxE).toFixed(2)+");";
   if(lim>0&&o.e>lim)cls+=" over";
  }else if(o&&o.i>0)bg="background:rgba(54,224,154,.14);";
  h+='<div class="'+cls+'" style="'+bg+'" onclick="advCalSel(\''+ds+'\')"><div class="calN">'+d+"</div>"+
   (o&&o.i?'<div class="calI">+'+shortMoney(o.i)+"</div>":"")+(o&&o.e?'<div class="calE">−'+shortMoney(o.e)+"</div>":"")+"</div>";
 }
 var det="";
 if(calSel&&calSel.slice(0,7)===key){
  var ops=S.transactions.filter(function(t){return t.date===calSel&&(t.type==="income"||t.type==="expense");});
  det='<h3 style="margin:16px 0 10px">📋 '+fd(calSel)+"</h3>"+(ops.length?ops.map(function(t){
   var inc=t.type==="income",ac=account(t.accountId);
   return '<div class="item"><div class="row" style="justify-content:space-between"><div><div class="itemTitle">'+(inc?"➕":"➖")+" "+esc(t.category||"Інше")+'</div><div class="small muted">'+esc(ac?ac.name:"")+(t.memo?" • "+esc(t.memo):"")+'</div></div><div style="text-align:right"><b class="'+(inc?"green":"red")+'">'+(inc?"+":"−")+money(amt(t))+'</b><div style="margin-top:6px"><button class="btn smallBtn" onclick="editTx(\''+t.id+'\')">✏️</button></div></div></div></div>';
  }).join(""):'<div class="empty">У цей день операцій немає</div>');
 }else det='<div class="small muted" style="margin-top:12px">Торкніться дня, щоб побачити операції.</div>';
 var kp=function(l,v,c){return '<div class="kpi" style="padding:10px"><div class="label" style="margin-bottom:4px">'+l+'</div><div class="value '+c+'" style="font-size:15px">'+money(v)+"</div></div>";};
 el.innerHTML=
  '<div class="head"><button class="btn smallBtn" onclick="advCalMove(-1)">◀</button><h3 style="margin:0">'+MON[calM]+" "+calY+'</h3><button class="btn smallBtn" onclick="advCalMove(1)">▶</button></div>'+
  '<div class="row" style="justify-content:center;margin-bottom:12px"><button class="btn cyan smallBtn" onclick="advCalMove(0)">Сьогодні</button></div>'+
  '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">'+kp("ДОХОДИ",ti,"green")+kp("ВИТРАТИ",te,"red")+kp("РЕЗУЛЬТАТ",ti-te,ti-te>=0?"green":"red")+"</div>"+
  '<div class="calGrid">'+h+"</div>"+
  '<div class="small muted" style="margin-top:10px">🟢 дохід • 🔴 витрата (темніше = більша сума) • червона рамка — понад поточний денний ліміт • блакитна — сьогодні</div>'+det;
}
window.advCalSel=function(ds){calSel=ds;calRender();};
window.advCalMove=function(n){
 if(n===0){var t=today();calY=+t.slice(0,4);calM=+t.slice(5,7)-1;calSel=t;}
 else{calM+=n;if(calM<0){calM=11;calY--;}if(calM>11){calM=0;calY++;}calSel="";}
 calRender();
};

build();
try{homeLayout();}catch(e){}try{renameAI();}catch(e){}
try{calBuild();}catch(e){}
try{aiExtras();}catch(e){}
try{bio();}catch(e){}
/* ---------- закріплені шапки розділів: багаторівнева навігація ---------- */
(function stickySectionHeaders(){
  var STYLE_ID='fin26-sticky-section-style';
  if(document.getElementById(STYLE_ID)) return;
  var style=document.createElement('style');
  style.id=STYLE_ID;
  style.textContent=
    'header{z-index:1300!important;}'+
    'section{scroll-margin-top:calc(var(--fin-hdr,90px) + 8px)!important;}'+
    'nav.fin26StickyNav{position:sticky!important;top:0!important;z-index:1200!important;}'+
    '.sectionToggle.fin26StickyHeader{position:sticky;z-index:1100;isolation:isolate;'+
      'background:var(--panel, #0b1727);box-shadow:0 5px 12px rgba(0,0,0,.22);'+
      'touch-action:pan-y;cursor:pointer;transition:box-shadow .18s ease,opacity .18s ease;}'+
    '.sectionToggle.fin26StickyHeader:after{content:"";position:absolute;left:8px;right:8px;bottom:-3px;height:5px;'+
      'border-radius:8px;background:linear-gradient(90deg,transparent,var(--c, #36d9ff),transparent);opacity:.22;pointer-events:none;}'+
    '.sectionToggle.fin26StickyHeader.fin26Unpinned{position:relative!important;top:auto!important;z-index:auto!important;box-shadow:none;}'+
    '.sectionToggle.fin26StickyHeader.fin26LongPressing{box-shadow:0 0 0 2px var(--c, #36d9ff),0 0 18px rgba(54,217,255,.28);}'+
    '.sectionBody:not(.collapsed){overflow:visible!important;}'+
    '.sectionBody:not(.collapsed)>.card{overflow:visible;}';
  document.head.appendChild(style);

  var nav=document.querySelector('nav');
  if(nav) nav.classList.add('fin26StickyNav');
  var pressTimer=null,pressTarget=null,longFired=false,startX=0,startY=0;
  var PRESS_MS=620;

  function getDepth(el){
    var depth=0,p=el.parentElement;
    while(p){if(p.classList&&p.classList.contains('sectionBody'))depth++;p=p.parentElement;}
    return depth;
  }
  function update(){
    var n=document.querySelector('header')||document.querySelector('nav');
    var navH=n?Math.ceil(n.getBoundingClientRect().height):0;
    document.documentElement.style.setProperty('--fin-hdr',navH+'px');
    document.querySelectorAll('.sectionToggle').forEach(function(el){
      if(!el.querySelector('.arrowBadge')) return;
      el.classList.add('fin26StickyHeader');
      var depth=getDepth(el);
      /* Кожен наступний рівень трохи накладається на попередній, економлячи висоту. */
      var top=navH+depth*46;
      el.style.top=top+'px';
      el.style.zIndex=String(1100+depth);
      if(!el.hasAttribute('data-fin26-pinned'))el.setAttribute('data-fin26-pinned','1');
      el.classList.toggle('fin26Unpinned',el.getAttribute('data-fin26-pinned')==='0');
    });
  }
  function cancelPress(){
    if(pressTimer)clearTimeout(pressTimer);
    pressTimer=null;
    if(pressTarget)pressTarget.classList.remove('fin26LongPressing');
    pressTarget=null;
  }
  function togglePin(el){
    var pin=el.getAttribute('data-fin26-pinned')!=='0';
    el.setAttribute('data-fin26-pinned',pin?'0':'1');
    el.classList.toggle('fin26Unpinned',pin);
    var h=el.querySelector('h2');
    var title=h?h.textContent.trim():'Розділ';
    el.setAttribute('aria-label',title+(pin?' — закріплення вимкнено':' — закріплено'));
    var note=el.querySelector('.fin26PinHint');
    if(!note){note=document.createElement('span');note.className='fin26PinHint';note.style.cssText='font-size:10px;opacity:.72;margin-left:6px;white-space:nowrap;';var head=el.querySelector('.head');if(head)head.appendChild(note);}
    if(note){note.textContent=pin?'↕ Вільно':'📌 Закріплено';setTimeout(function(){if(note&&note.parentNode)note.textContent='';},1400);}
  }
  document.addEventListener('pointerdown',function(e){
    var el=e.target.closest&&e.target.closest('.sectionToggle.fin26StickyHeader');
    if(!el||e.button!==undefined&&e.button!==0)return;
    cancelPress();pressTarget=el;longFired=false;startX=e.clientX||0;startY=e.clientY||0;
    pressTarget.classList.add('fin26LongPressing');
    pressTimer=setTimeout(function(){
      if(!pressTarget)return;
      longFired=true;togglePin(pressTarget);pressTarget.classList.remove('fin26LongPressing');
      /* Позначка прибирає звичайний клік, щоб довге натискання не згортало розділ. */
      pressTarget.setAttribute('data-fin26-suppress-click','1');
      setTimeout(function(){if(pressTarget)pressTarget.removeAttribute('data-fin26-suppress-click');},450);
    },PRESS_MS);
  },{passive:true});
  document.addEventListener('pointermove',function(e){
    if(!pressTarget)return;
    if(Math.abs((e.clientX||0)-startX)>12||Math.abs((e.clientY||0)-startY)>12)cancelPress();
  },{passive:true});
  ['pointerup','pointercancel','pointerleave'].forEach(function(type){document.addEventListener(type,cancelPress,{passive:true});});
  document.addEventListener('click',function(e){
    var el=e.target.closest&&e.target.closest('.sectionToggle.fin26StickyHeader');
    if(el&&el.getAttribute('data-fin26-suppress-click')==='1'){
      e.preventDefault();e.stopPropagation();el.removeAttribute('data-fin26-suppress-click');
    }
  },true);
  update();
  if(window.MutationObserver){
    var mo=new MutationObserver(function(){update();});
    mo.observe(document.body,{childList:true,subtree:true});
  }
  window.addEventListener('resize',update,{passive:true});
  if(window.ResizeObserver){var hdEl=document.querySelector('header');if(hdEl)try{new ResizeObserver(function(){update();}).observe(hdEl);}catch(e){}}
  window.addEventListener('orientationchange',function(){setTimeout(update,180);},{passive:true});
})();

})();

/* =========================================================
   🚦 ЛІМІТИ КАТЕГОРІЙ для Financial Strategy 2026 PRO
   Вбудовано в advisor.js (окремий limits.js не потрібен).
   Працює з будь-якою версією index.html. Дані — у S.limits
   (синхронізуються через JSONBin разом з рештою даних).
========================================================= */
(function(){
"use strict";
if(window.__finLimits)return; /* захист від подвійного підключення */
window.__finLimits=1;
var G=function(id){return document.getElementById(id);};
var built=false,toastTimer=null;

/* ---------- дані ---------- */
function lims(){
 if(!S.limits||typeof S.limits!=="object"||Array.isArray(S.limits))S.limits={};
 return S.limits;
}
function warnPct(){var v=Number(S.settings.limWarn);return(v>=10&&v<=99)?v:80;}
function pad(n){return String(n).padStart(2,"0");}
function ymd(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function A(t){return Math.abs(Number(t.amount||t.amt||0));}

/* Період ліміту: фінансовий період із налаштувань, а якщо його немає — поточний календарний місяць */
function range(){
 var s=S.settings.periodStart,e=S.settings.periodEnd;
 if(s&&e&&s<=e)return{s:s,e:e,custom:true};
 var n=new Date();
 return{s:ymd(new Date(n.getFullYear(),n.getMonth(),1)),e:ymd(new Date(n.getFullYear(),n.getMonth()+1,0)),custom:false};
}
function spentMap(r){
 var m={};
 S.transactions.forEach(function(t){
  if(t.type!=="expense"||!t.date||t.date<r.s||t.date>r.e)return;
  var c=t.category||"Інше";
  m[c]=(m[c]||0)+A(t);
 });
 return m;
}
function level(spent,limit){
 if(!(limit>0))return 0;
 var p=spent/limit*100;
 return p>=100?2:(p>=warnPct()?1:0);
}
function colorOf(l){return l===2?"var(--r)":(l===1?"var(--y)":"var(--g)");}
function rnd2(x){return Math.round(x*100)/100;}

/* ---------- сповіщення ---------- */
function toast(msg,lv){
 var t=G("limToast");
 if(!t){
  t=document.createElement("div");t.id="limToast";
  t.style.cssText="position:fixed;left:12px;right:12px;bottom:18px;z-index:99999;padding:13px 15px;border-radius:12px;font-weight:700;font-size:14px;line-height:1.4;box-shadow:0 8px 28px rgba(0,0,0,.5);display:none;cursor:pointer;color:#fff;max-width:520px;margin:0 auto";
  t.onclick=function(){t.style.display="none";};
  document.body.appendChild(t);
 }
 t.style.background=lv===2?"#c0344d":"#b58105";
 t.textContent=msg;t.style.display="block";
 clearTimeout(toastTimer);
 toastTimer=setTimeout(function(){t.style.display="none";},7000);
}

/* ---------- побудова розділу ---------- */
function ensure(){
 if(built||!S)return;
 var anchor=G("budget"),before=null;
 if(!anchor){before=G("settings");if(!before)return;}
 if(G("limits")){built=true;return;}
 var sec=document.createElement("section");sec.id="limits";
 sec.innerHTML=
  '<div class="card sectionToggle" onclick="toggleSection(\'limits\')"><div class="head" style="margin-bottom:0"><div><h2 style="margin:0">🚦 Ліміти категорій</h2><div class="muted small" id="limSub">Контроль витрат по категоріях</div></div><span class="badge arrowBadge" id="limits-arrow">▶</span></div></div>'+
  '<div id="limits-body" class="sectionBody collapsed">'+
   '<div class="card"><div id="limSummary"></div></div>'+
   '<div id="limList"></div>'+
   '<div class="card"><h2 style="margin-top:0">➕ Встановити ліміт</h2>'+
    '<div class="grid grid2">'+
     '<div class="field"><label>Категорія</label><select id="limCat"></select></div>'+
     '<div class="field"><label>Ліміт на період (<span id="limCur"></span>)</label><input id="limAmt" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Наприклад 5000"></div>'+
    '</div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
     '<button class="btn green" onclick="limSave()">💾 Зберегти ліміт</button>'+
     '<button class="btn cyan" onclick="limSuggest()">✨ Запропонувати за моїми витратами</button>'+
    '</div>'+
    '<div class="field" style="margin-top:14px;margin-bottom:6px"><label>Попереджати, коли використано (%)</label><input id="limWarn" type="number" min="10" max="99" step="1" inputmode="numeric" onchange="limWarnSave()"></div>'+
    '<div class="muted small">Ліміт діє на поточний фінансовий період, а якщо його не задано — на календарний місяць. Попередження з’являється одразу після запису витрати.</div>'+
   '</div>'+
  '</div>';
 if(anchor)anchor.insertAdjacentElement("afterend",sec);else before.parentNode.insertBefore(sec,before);
 var nav=document.querySelector("nav");
 if(nav&&!nav.querySelector('button[onclick="go(\'limits\')"]')){
  var b=document.createElement("button");b.textContent="🚦 Ліміти";b.setAttribute("onclick","go('limits')");
  var ref=nav.querySelector('button[onclick="go(\'goals\')"]');
  if(ref)ref.insertAdjacentElement("afterend",b);else nav.appendChild(b);
 }
 built=true;
}

function fillSelect(){
 var sel=G("limCat");if(!sel)return;
 var list;try{list=cats("expense");}catch(e){list=[];}
 var key=list.join("|");
 if(sel.dataset.k===key)return;
 var cur=sel.value;
 sel.innerHTML=list.map(function(c){return'<option value="'+esc(c)+'">'+esc(c)+'</option>';}).join("");
 if(cur&&list.indexOf(cur)>=0)sel.value=cur;
 sel.dataset.k=key;
}

/* ---------- відображення ---------- */
function render(){
 if(!S||!built)return;
 fillSelect();
 var cs=G("limCur");if(cs)cs.textContent=cur();
 var w=G("limWarn");if(w&&document.activeElement!==w)w.value=warnPct();

 var r=range(),sp=spentMap(r),L=lims();
 var names=Object.keys(L).filter(function(c){return Number(L[c])>0;});
 var t0=today();
 var total=Math.max(1,days(r.s,r.e));
 var el=t0<r.s?0:days(r.s,t0>r.e?r.e:t0);
 var left=(t0>r.e)?0:Math.max(0,days(t0<r.s?r.s:t0,r.e));

 var rows=names.map(function(c){
  var lim=Number(L[c]),s=sp[c]||0;
  return{c:c,lim:lim,s:s,p:s/lim*100,lv:level(s,lim)};
 }).sort(function(a,b){return b.p-a.p;});

 var over=rows.filter(function(x){return x.lv===2;}).length;
 var near=rows.filter(function(x){return x.lv===1;}).length;
 var sub=G("limSub");
 if(sub)sub.textContent=rows.length?("Перевищено: "+over+" · Близько до ліміту: "+near+" · Усього: "+rows.length):"Контроль витрат по категоріях";

 var sum=G("limSummary");
 if(sum){
  var head='<div class="muted small" style="margin-bottom:6px">Період: '+fd(r.s)+' — '+fd(r.e)+(r.custom?'':' (календарний місяць)')+(left>0?' · залишилось днів: '+left:'')+'</div>';
  if(!rows.length){
   sum.innerHTML=head+'<div>Ліміти ще не встановлені. Оберіть категорію нижче й вкажіть суму — або натисніть «✨ Запропонувати за моїми витратами».</div>';
  }else{
   var tl=0,ts=0;rows.forEach(function(x){tl+=x.lim;ts+=x.s;});
   var tp=tl>0?ts/tl*100:0;
   sum.innerHTML=head+
    '<div style="display:flex;justify-content:space-between;gap:8px;font-weight:800"><span>Разом по лімітах</span><span>'+money(ts)+' / '+money(tl)+'</span></div>'+
    '<div class="progress" style="margin:8px 0"><div style="width:'+Math.min(100,tp)+'%;background:'+colorOf(level(ts,tl))+'"></div></div>'+
    '<div class="small muted">'+(over?'🚨 Перевищено лімітів: '+over+'. ':'')+(near?'⚠️ Наближаються до ліміту: '+near+'. ':'')+(!over&&!near?'✅ Усе в межах лімітів.':'')+'</div>';
  }
 }

 var list=G("limList");if(!list)return;
 list.innerHTML=rows.map(function(x){
  var rest=x.lim-x.s,enc=encodeURIComponent(x.c);
  var line=rest>=0?('Залишилось: <b>'+money(rest)+'</b>'):('Перевищено на <b style="color:var(--r)">'+money(-rest)+'</b>');
  var pace="";
  if(x.lv<2&&el>0&&x.s>0){
   var daily=x.s/el,proj=daily*total;
   if(proj>x.lim){
    var dl=Math.max(0,Math.floor((x.lim-x.s)/daily));
    pace='<div class="small" style="margin-top:4px;color:var(--y)">⚠️ При такому темпі за період вийде ≈ '+money(proj)+' — ліміт закінчиться приблизно через '+dl+' дн.</div>';
   }else{
    pace='<div class="small muted" style="margin-top:4px">Прогноз до кінця періоду: ≈ '+money(proj)+'</div>';
   }
  }
  var perDay="";
  if(x.lv<2&&left>0&&rest>0)perDay='<div class="small muted" style="margin-top:2px">Щоб вкластись: ≈ '+money(rest/left)+' на день</div>';
  return'<div class="card" style="margin-bottom:8px;padding:12px">'+
   '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'+
    '<div style="font-weight:800">'+(x.lv===2?'🚨 ':(x.lv===1?'⚠️ ':'✅ '))+esc(x.c)+'</div>'+
    '<div style="white-space:nowrap">'+
     '<button class="btn smallBtn" onclick="limEdit(decodeURIComponent(\''+enc+'\'))">✏️</button> '+
     '<button class="btn red smallBtn" onclick="limDel(decodeURIComponent(\''+enc+'\'))">🗑</button>'+
    '</div>'+
   '</div>'+
   '<div class="small" style="margin:6px 0 6px;display:flex;justify-content:space-between;gap:8px"><span>'+money(x.s)+' з '+money(x.lim)+'</span><span style="font-weight:800;color:'+colorOf(x.lv)+'">'+Math.round(x.p)+'%</span></div>'+
   '<div class="progress"><div style="width:'+Math.min(100,x.p)+'%;background:'+colorOf(x.lv)+'"></div></div>'+
   '<div class="small" style="margin-top:6px">'+line+'</div>'+pace+perDay+
  '</div>';
 }).join("");
}

/* ---------- дії ---------- */
window.limSave=function(){
 var c=G("limCat").value,v=Number(String(G("limAmt").value).replace(",","."));
 if(!c){alert("Виберіть категорію");return;}
 if(!v||v<=0){alert("Введіть суму ліміту більше нуля");return;}
 lims()[c]=rnd2(v);
 G("limAmt").value="";
 markDirty();refresh();
};
window.limEdit=function(c){
 var L=lims();if(!(c in L))return;
 var v=prompt("Новий ліміт для «"+c+"» ("+cur()+"):",L[c]);
 if(v===null)return;
 v=Number(String(v).replace(",","."));
 if(!v||v<=0){alert("Введіть суму більше нуля");return;}
 L[c]=rnd2(v);markDirty();refresh();
};
window.limDel=function(c){
 if(!confirm("Видалити ліміт для «"+c+"»?"))return;
 delete lims()[c];markDirty();refresh();
};
window.limWarnSave=function(){
 var v=Number(G("limWarn").value);
 if(!v||v<10||v>99){alert("Вкажіть від 10 до 99 %");G("limWarn").value=warnPct();return;}
 S.settings.limWarn=Math.round(v);markDirty();refresh();
};
window.limSuggest=function(){
 var r=range(),len=Math.max(1,days(r.s,r.e));
 var now=new Date(),t0=ymd(now);
 var from=new Date(now.getFullYear(),now.getMonth(),now.getDate()-90),f0=ymd(from);
 var first=null,sums={};
 S.transactions.forEach(function(t){
  if(t.type!=="expense"||!t.date||t.date<f0||t.date>t0)return;
  if(first===null||t.date<first)first=t.date;
  var c=t.category||"Інше";
  if(c==="Погашення боргу")return;
  sums[c]=(sums[c]||0)+A(t);
 });
 if(first===null){alert("Поки немає витрат за останні 90 днів, щоб запропонувати ліміти.");return;}
 var span=Math.max(1,days(first,t0));
 if(span<14&&!confirm("Даних лише за "+span+" дн. — пропозиція буде неточною. Продовжити?"))return;
 var L=lims(),add=[];
 Object.keys(sums).forEach(function(c){
  if(Number(L[c])>0)return;
  var x=sums[c]/span*len;
  var v=x<200?Math.ceil(x/10)*10:Math.ceil(x/50)*50;
  if(v>0)add.push([c,v]);
 });
 if(!add.length){alert("Для всіх категорій із витратами ліміти вже встановлені.");return;}
 add.sort(function(a,b){return b[1]-a[1];});
 var txt=add.map(function(a){return"• "+a[0]+": "+a[1]+" "+cur();}).join("\n");
 if(!confirm("Запропоновані ліміти на період ("+len+" дн.) за середніми витратами:\n\n"+txt+"\n\nВстановити їх? Потім можна змінити кожен окремо."))return;
 add.forEach(function(a){L[a[0]]=a[1];});
 markDirty();refresh();
};

/* ---------- підключення до застосунку ---------- */
var _rf=window.refresh,_st=window.saveTransaction,_sq=window.saveQuick;

function snap(){var r=range();return{n:S.transactions.length,sp:spentMap(r)};}
function afterSave(b){
 try{
  if(!S||S.transactions.length<=b.n)return;
  var t=S.transactions[S.transactions.length-1];
  if(!t||t.type!=="expense")return;
  var c=t.category,lim=Number(lims()[c]);
  if(!(lim>0))return;
  var r=range();
  if(!t.date||t.date<r.s||t.date>r.e)return;
  var was=b.sp[c]||0,now=spentMap(r)[c]||0;
  var l0=level(was,lim),l1=level(now,lim);
  if(l1<=l0)return;
  if(l1===2)toast("🚨 «"+c+"»: ліміт перевищено — "+money(now)+" із "+money(lim)+" (понад ліміт на "+money(now-lim)+")",2);
  else toast("⚠️ «"+c+"»: використано "+Math.round(now/lim*100)+"% ліміту, залишилось "+money(lim-now),1);
 }catch(e){}
}

window.__limSnap=snap;window.__limAfter=afterSave; /* для швидкого запису */
if(typeof _rf==="function"){
 window.refresh=function(){
  var r=_rf.apply(this,arguments);
  try{ensure();render();}catch(e){}
  return r;
 };
}
if(typeof _st==="function"){
 window.saveTransaction=async function(type){
  var b=null;try{if(S)b=snap();}catch(e){}
  var r=await _st.apply(this,arguments);
  if(b&&type==="expense")afterSave(b);
  return r;
 };
}
if(typeof _sq==="function"){
 window.saveQuick=function(type){
  var b=null;try{if(S)b=snap();}catch(e){}
  var r=_sq.apply(this,arguments);
  if(b&&type==="expense")afterSave(b);
  return r;
 };
}

/* Підстраховка: якщо refresh() ще не викликався до завершення завантаження */
window.addEventListener("load",function(){
 setTimeout(function(){try{ensure();render();}catch(e){}},500);
});
})();

/* =========================================================
   ⚡ ШВИДКИЙ ЗАПИС · 📊 ПІДСУМОК ТИЖНЯ · 🔍 ДУБЛІ ОПЕРАЦІЙ
   Вбудовано в advisor.js (окремі файли не потрібні).
   • «кава 85», «вчора таксі 140», «+5000 зарплата», «12.10 продукти 320»
   • підсумок за тиждень + порівняння з попереднім
   • попередження про схожу (дубльовану) операцію + пошук дублів в історії
========================================================= */
(function(){
"use strict";
if(window.__finQuick)return;
window.__finQuick=1;
var G=function(id){return document.getElementById(id);};
function pad(n){return String(n).padStart(2,"0");}
function ymd(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function A(t){return Math.abs(Number(t.amount||t.amt||0));}
function rnd2(x){return Math.round(x*100)/100;}
function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);}
function mondayOf(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x;}
function cap(s){s=String(s||"");return s.charAt(0).toUpperCase()+s.slice(1);}
function wordsOf(s){return String(s||"").toLowerCase().split(/[\s,.;:!?()]+/).filter(Boolean);}
function stem(w){return w.slice(0,Math.max(3,Math.min(5,w.length-1)));}

/* ---------- 1. РОЗБІР РЯДКА ---------- */
function parse(raw){
 var s=String(raw||"").trim().replace(/\s+/g," ");
 if(!s)return null;
 var type="expense";
 if(s.charAt(0)==="+"){type="income";s=s.slice(1).trim();}
 var tokens=s.split(" "),now=new Date(),date=ymd(now);
 var numRe=/^(\d+(?:[.,]\d+)?)(к|k|тис|грн|₴)?$/i;
 var dateIdx=-1,shift=null,dd=null;
 tokens.forEach(function(tk,i){
  var l=tk.toLowerCase();
  if(l==="сьогодні"&&dateIdx<0){dateIdx=i;shift=0;}
  else if(l==="вчора"&&dateIdx<0){dateIdx=i;shift=-1;}
  else if(l==="позавчора"&&dateIdx<0){dateIdx=i;shift=-2;}
 });
 if(dateIdx<0){
  tokens.forEach(function(tk,i){
   if(dateIdx>=0)return;
   var m=tk.match(/^(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?$/);
   if(!m)return;
   var d=+m[1],mo=+m[2];
   if(d<1||d>31||mo<1||mo>12)return;
   var others=tokens.filter(function(x,j){return j!==i&&numRe.test(x);});
   if(!others.length)return;
   dateIdx=i;dd={d:d,m:mo,y:m[3]?(+m[3]<100?2000+(+m[3]):+m[3]):null};
  });
 }
 if(shift!==null)date=ymd(addDays(now,shift));
 else if(dd){
  var y=dd.y||now.getFullYear(),dt=new Date(y,dd.m-1,dd.d);
  if(!dd.y&&dt>now)dt=new Date(y-1,dd.m-1,dd.d);
  date=ymd(dt);
 }
 var rest=tokens.filter(function(x,i){return i!==dateIdx;});
 var ai=-1;
 rest.forEach(function(x,i){if(numRe.test(x))ai=i;});
 if(ai<0)return{type:type,amount:0,date:date,memo:rest.join(" ")};
 var m2=rest[ai].match(numRe),amount=parseFloat(m2[1].replace(",","."));
 if(m2[2]&&/^(к|k|тис)$/i.test(m2[2]))amount*=1000;
 var memo=rest.filter(function(x,i){return i!==ai&&!/^(грн|₴|uah|гривень|гривні)$/i.test(x);}).join(" ");
 return{type:type,amount:rnd2(amount),date:date,memo:cap(memo)};
}

/* ---------- 2. КАТЕГОРІЯ: назва → історія → словник ---------- */
var KW={
 expense:[
  ["Харчування",["харч","їж","продукт","магазин","супермаркет","сільпо","атб","варус","novus","новус","ашан","кава","кав","чай","обід","вечер","сніданок","хліб","молок","мяс","м'яс","овоч","фрукт","пекар","піц","бургер","макдон","kfc","шаурм","перекус","ресторан","кафе"]],
  ["Інтернет",["інтернет","wifi","wi-fi","вайфай","провайдер"]],
  ["Комуналка",["комун","світло","електр","газ","вода","водоканал","опален","тепло","квартплат","сміття"]],
  ["Транспорт",["проїзд","маршрутк","метро","автобус","трамвай","тролейб","таксі","uber","bolt","бензин","паливо","пальне","заправк","парков","укрзалізниц","квиток","поїзд"]],
  ["Одяг",["одяг","взутт","куртк","штан","футболк","кросівк","светр","джинс"]],
  ["Техніка",["техніка","телефон","навушник","зарядк","ноутбук","кабель","powerbank"]],
  ["Подарок",["подарун","подарок","квіт","букет"]],
  ["Послуги",["стрижк","перукар","ремонт","пральн","хімчист","мобіл","зв'язок","звязок","послуг"]]
 ],
 income:[
  ["Зарплата",["зарплат","зп","аванс","премі"]],
  ["Соціальна УБД",["убд","соціал","виплат"]],
  ["Борг повернули",["повернули","повернув","борг"]]
 ]
};
function resolve(text,type){
 var list=cats(type),words=wordsOf(text),i,j;
 if(!words.length)return null;
 /* а) слово збігається з назвою категорії */
 for(i=0;i<list.length;i++){
  var cl=list[i].toLowerCase();
  if(cl==="інше"||cl==="погашення боргу")continue;
  var cs=cl.slice(0,Math.max(4,cl.length-2));
  for(j=0;j<words.length;j++){if(words[j]===cl||(words[j].length>=4&&words[j].indexOf(cs)===0))return{cat:list[i],how:"назва"};}
 }
 /* б) що ви раніше обирали для схожого коментаря */
 var votes={},joined=words.join(" ");
 S.transactions.forEach(function(t){
  if(t.type!==type||!t.memo||!t.category)return;
  var m=String(t.memo).toLowerCase(),mw=wordsOf(m);
  words.forEach(function(w){
   if(w.length<3)return;
   if(mw.some(function(x){return x===w||(stem(x)===stem(w)&&Math.abs(x.length-w.length)<=3);}))votes[t.category]=(votes[t.category]||0)+1;
  });
  if(m.trim()===joined)votes[t.category]=(votes[t.category]||0)+3;
 });
 var best=null,bv=0;
 Object.keys(votes).forEach(function(c){
  if(list.indexOf(c)<0||c==="Погашення боргу")return;
  var v=votes[c]-(c==="Інше"?0.5:0);
  if(v>bv){bv=v;best=c;}
 });
 if(best)return{cat:best,how:"історія"};
 /* в) вбудований словник */
 var dict=KW[type]||[];
 for(i=0;i<dict.length;i++){
  if(list.indexOf(dict[i][0])<0)continue;
  for(j=0;j<words.length;j++){
   for(var k=0;k<dict[i][1].length;k++){if(words[j].indexOf(dict[i][1][k])===0)return{cat:dict[i][0],how:"словник"};}
  }
 }
 return null;
}
function defAccount(type){
 var cid=S.settings&&S.settings.cushAccId;
 var act=(S.accounts||[]).filter(function(a){return a.active!==false&&a.id!==cid;});
 if(!act.length)return null;
 for(var i=S.transactions.length-1;i>=0;i--){
  var t=S.transactions[i];
  if(t.type===type&&t.accountId){var a=act.filter(function(x){return x.id===t.accountId;})[0];if(a)return a;}
 }
 return act[0];
}

/* ---------- 3. ДУБЛІ ---------- */
function dupFind(type,amount,date,category){
 return S.transactions.filter(function(t){
  return t.type===type&&t.date===date&&(t.category||"")===category&&Math.abs(A(t)-amount)<0.005;
 });
}
function dupMsg(t){
 return"Схожа операція вже є:\n«"+(t.memo||"без коментаря")+"» · "+money(A(t))+" · "+fd(t.date)+" · "+t.category+"\n\nЦе не випадковий повтор? Усе одно зберегти?";
}

/* ---------- 4. ЗБЕРЕЖЕННЯ ---------- */
var undoId=null,toastT=null;
function qToast(msg,id){
 var t=G("qeToast");
 if(!t){
  t=document.createElement("div");t.id="qeToast";
  t.style.cssText="position:fixed;left:12px;right:12px;bottom:84px;z-index:99998;padding:12px 14px;border-radius:12px;font-weight:700;font-size:14px;line-height:1.4;box-shadow:0 8px 28px rgba(0,0,0,.5);display:none;align-items:center;gap:10px;color:#fff;background:#12603f;max-width:520px;margin:0 auto";
  document.body.appendChild(t);
 }
 undoId=id||null;
 t.innerHTML='<span style="flex:1">'+esc(msg)+'</span>'+(id?'<button class="btn smallBtn" style="color:#fff" onclick="qeUndo()">↩ Скасувати</button>':'');
 t.style.display="flex";
 clearTimeout(toastT);toastT=setTimeout(function(){t.style.display="none";},8000);
}
window.qeUndo=function(){
 var t=G("qeToast");if(t)t.style.display="none";
 if(!undoId)return;
 var id=undoId;undoId=null;
 S.transactions=S.transactions.filter(function(x){return x.id!==id;});
 markDirty();refresh();
};
function commit(p){
 var d=dupFind(p.type,p.amount,p.date,p.category);
 if(d.length&&!confirm(dupMsg(d[0])))return false;
 var gd=null;
 if(p.type==="expense"&&typeof window.advSpendAsk==="function"){gd=window.advSpendAsk(p.amount);if(gd===false)return false;}
 var b=null;try{if(window.__limSnap)b=window.__limSnap();}catch(e){}
 var t={id:uid(),type:p.type,amount:p.amount,amt:p.type==="expense"?-p.amount:p.amount,date:p.date,category:p.category,accountId:p.accountId,memo:p.memo||"",group:p.type};
 S.transactions.push(t);
 markDirty();
 var inp=G("qeInput");if(inp)inp.value="";
 var h=G("qeHint");if(h)h.textContent="";
 refresh();
 try{if(gd&&typeof window.advSpendRelease==="function")window.advSpendRelease(gd);}catch(e){}
 try{if(b&&p.type==="expense"&&window.__limAfter)window.__limAfter(b);}catch(e){}
 if(p.type==="income"&&typeof window.advIncomeModal==="function")setTimeout(function(){try{window.advIncomeModal(t);}catch(e){}},80);
 qToast((p.type==="income"?"✅ Дохід: ":"✅ Витрата: ")+(p.memo?p.memo+" — ":"")+money(p.amount)+" → "+p.category+" ("+fd(p.date)+")",t.id);
 return true;
}
window.qeGo=function(){
 var inp=G("qeInput");if(!inp)return;
 var p=parse(inp.value);
 if(!p||!(p.amount>0)){alert("Не бачу суми. Приклад: «кава 85» або «вчора таксі 140»");return;}
 var acc=defAccount(p.type);
 if(!acc){alert("Спочатку створіть рахунок у розділі «Рахунки».");return;}
 p.accountId=acc.id;
 var r=resolve(p.memo,p.type);
 window.__qeP=p;
 var list=cats(p.type).filter(function(c){return c!=="Погашення боргу";});
 var def=(r&&list.indexOf(r.cat)>=0)?r.cat:(list.indexOf("Інше")>=0?"Інше":list[0]);
 var cid2=S.settings&&S.settings.cushAccId;
 var accs=(S.accounts||[]).filter(function(a){return a.active!==false&&a.id!==cid2;});
 G("modal").style.display="flex";
 G("modalContent").innerHTML=
  '<h2>'+(p.type==="income"?'⚡ Куди зарахувати дохід?':(r?'⚡ Підтвердьте витрату':'⚡ Оберіть категорію'))+'</h2>'+
  '<div class="muted small" style="margin-bottom:10px">'+esc(p.memo||"Без коментаря")+' — <b>'+money(p.amount)+'</b> ('+fd(p.date)+').'+(r?'':' Наступного разу програма запам’ятає ваш вибір для такого коментаря.')+'</div>'+
  '<div class="field"><label>Категорія</label><select id="qePickCat">'+list.map(function(c){return'<option value="'+esc(c)+'"'+(c===def?' selected':'')+'>'+esc(c)+'</option>';}).join("")+'</select></div>'+
  '<div class="field"><label>Рахунок</label><select id="qePickAcc">'+accs.map(function(a){return'<option value="'+esc(a.id)+'"'+(a.id===acc.id?' selected':'')+'>'+esc(a.name)+'</option>';}).join("")+'</select></div>'+
  '<div class="row"><button class="btn green" id="qePickBtn" onclick="qePickSave()">'+(r?'✅ Підтвердити':'💾 Зберегти')+'</button><button class="btn" onclick="closeModal()">Скасувати</button></div>';
 setTimeout(function(){var b=G("qePickBtn");if(b)try{b.focus();}catch(e){}},60);
};
window.qePickSave=function(){
 var p=window.__qeP;if(!p)return;
 p.category=G("qePickCat").value;p.accountId=G("qePickAcc").value;
 closeModal();commit(p);window.__qeP=null;
};
window.qePreview=function(){
 var h=G("qeHint"),inp=G("qeInput");if(!h||!inp)return;
 var p=parse(inp.value);
 if(!inp.value.trim()||!p){h.textContent="";return;}
 if(!(p.amount>0)){h.textContent="Додайте суму, наприклад: кава 85";return;}
 var r=null;try{r=resolve(p.memo,p.type);}catch(e){}
 h.textContent="→ "+(p.type==="income"?"дохід":"витрата")+" "+p.amount+" "+cur()+" · "+(r?r.cat:"категорію оберете після натискання")+" · "+fd(p.date);
};

/* перевірка схожих операцій у звичайних формах */
var _st=window.saveTransaction,_sq=window.saveQuick;
function guard(prefix,type){
 try{
  var amount=Number(G(prefix+"Amount").value),date=G(prefix+"Date").value,cat=G(prefix+"Category").value;
  if(!(amount>0)||!date||!cat||cat===NEW_CAT)return true;
  var d=dupFind(type,Math.abs(amount),date,cat);
  if(d.length)return confirm(dupMsg(d[0]));
 }catch(e){}
 return true;
}
if(typeof _st==="function"){
 window.saveTransaction=function(type){
  if(!guard(type==="expense"?"expense":"income",type))return;
  return _st.apply(this,arguments);
 };
}
if(typeof _sq==="function"){
 window.saveQuick=function(type){
  if(!guard("quick",type))return;
  return _sq.apply(this,arguments);
 };
}

/* ---------- 5. ЗВІТИ: ТИЖДЕНЬ І КАЛЕНДАРНИЙ МІСЯЦЬ ---------- */
var rpMode="week",rpOff=0;
var MONTHS=["січень","лютий","березень","квітень","травень","червень","липень","серпень","вересень","жовтень","листопад","грудень"];
var DOW=["Нд","Пн","Вт","Ср","Чт","Пт","Сб"];
function pd(s){var p=String(s).split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
function rpRange(mode,off){
 var now=new Date(),td=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(mode==="month"){
  var f=new Date(td.getFullYear(),td.getMonth()+off,1),l=new Date(f.getFullYear(),f.getMonth()+1,0);
  var partial=l>td,e=partial?td:l,el=Math.round((e-f)/864e5)+1;
  var pf=new Date(f.getFullYear(),f.getMonth()-1,1),pl=new Date(f.getFullYear(),f.getMonth(),0);
  var pe=partial?addDays(pf,el-1):pl;if(pe>pl)pe=pl;
  return{mode:mode,off:off,s:ymd(f),e:ymd(e),ps:ymd(pf),pe:ymd(pe),elapsed:el,total:l.getDate(),partial:partial,
   title:cap(MONTHS[f.getMonth()])+" "+f.getFullYear()+(partial?" (триває)":"")};
 }
 var mon=addDays(mondayOf(td),off*7),sun=addDays(mon,6);
 var part=sun>td,e2=part?td:sun,el2=Math.round((e2-mon)/864e5)+1,pm=addDays(mon,-7);
 return{mode:mode,off:off,s:ymd(mon),e:ymd(e2),ps:ymd(pm),pe:ymd(addDays(pm,el2-1)),elapsed:el2,total:7,partial:part,
  title:(off===0?"Цей тиждень":(off===-1?"Минулий тиждень":"Тиждень"))+": "+fd(ymd(mon))+" — "+fd(ymd(sun))};
}
function sumRange(s,e){
 var r={exp:0,inc:0,cats:{},icats:{},max:null,dates:{},n:0};
 S.transactions.forEach(function(t){
  if(!t.date||t.date<s||t.date>e)return;
  if(t.type==="expense"){
   var a=A(t);r.exp+=a;r.n++;r.dates[t.date]=1;
   var c=t.category||"Інше";r.cats[c]=(r.cats[c]||0)+a;
   if(!r.max||a>A(r.max))r.max=t;
  }else if(t.type==="income"){
   var b=A(t);r.inc+=b;r.n++;r.dates[t.date]=1;
   var k=t.category||"Інше";r.icats[k]=(r.icats[k]||0)+b;
  }
 });
 return r;
}
function delta(cur_,prev,good){ /* good: "down" — менше це добре (витрати) */
 if(!(prev>0))return cur_>0?'<span class="muted">нове</span>':"";
 var p=Math.round((cur_-prev)/prev*100);
 if(p===0)return'<span class="muted">= як раніше</span>';
 var up=p>0,ok=(good==="down")?!up:up;
 return'<span style="color:'+(ok?"var(--g)":"var(--r)")+';font-weight:700">'+(up?"▲ +":"▼ ")+p+'%</span>';
}
function firstTxDate(){
 var m=null;
 S.transactions.forEach(function(t){if(t.date&&(t.type==="expense"||t.type==="income")&&(m===null||t.date<m))m=t.date;});
 return m;
}
function catRow(n,sum,total,prev){
 var share=total>0?sum/total*100:0;
 return'<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px" class="small"><span>'+esc(n)+'</span><span><b>'+money(sum)+'</b> · '+Math.round(share)+'% · '+delta(sum,prev,"down")+'</span></div>'+
  '<div class="progress"><div style="width:'+Math.min(100,share)+'%;background:var(--b)"></div></div></div>';
}
function barRows(rows){ /* rows: [{l,exp,inc}] */
 var mx=0;rows.forEach(function(x){if(x.exp>mx)mx=x.exp;});
 return rows.map(function(x){
  var w=mx>0?x.exp/mx*100:0;
  return'<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px" class="small"><span style="width:52px;flex:none" class="muted">'+x.l+'</span><div class="progress" style="flex:1"><div style="width:'+w+'%;background:var(--b)"></div></div><span style="width:92px;flex:none;text-align:right"><b>'+money(x.exp)+'</b></span></div>';
 }).join("");
}
function rpRender(){
 var box=G("qeWeekBox");if(!box||!S)return;
 var bw=G("rpModeWeek"),bm=G("rpModeMonth");
 if(bw)bw.style.opacity=rpMode==="week"?"1":".55";
 if(bm)bm.style.opacity=rpMode==="month"?"1":".55";
 var r=rpRange(rpMode,rpOff),c=sumRange(r.s,r.e),p=sumRange(r.ps,r.pe);
 var ttl=G("rpTitle");if(ttl)ttl.textContent=r.title;
 var nx=G("rpNext");if(nx){nx.disabled=rpOff>=0;nx.style.opacity=rpOff>=0?".35":"1";}
 var first=firstTxDate(),pv=G("rpPrev");
 if(pv){var noMore=!first||r.s<=first;pv.disabled=noMore;pv.style.opacity=noMore?".35":"1";}
 var unit=rpMode==="month"?"місяць":"тиждень";
 var h='<div class="muted small" style="margin-bottom:10px">'+fd(r.s)+' — '+fd(r.e)+(r.partial?' ('+r.elapsed+' з '+r.total+' дн.)':'')+' · порівняння з '+fd(r.ps)+' — '+fd(r.pe)+'</div>';
 if(!c.n&&!p.n){box.innerHTML=h+'<div class="empty">За цей '+unit+' записів немає.</div>';return;}
 var daily=r.elapsed>0?c.exp/r.elapsed:0;
 var noRec=Math.max(0,r.elapsed-Object.keys(c.dates).length);
 h+='<div class="grid grid2" style="margin-bottom:10px">'+
  '<div class="kpi"><div class="label">ВИТРАТИ</div><div class="value red">'+money(c.exp)+'</div><div class="small">'+delta(c.exp,p.exp,"down")+'</div></div>'+
  '<div class="kpi"><div class="label">ДОХОДИ</div><div class="value green">'+money(c.inc)+'</div><div class="small">'+delta(c.inc,p.inc,"up")+'</div></div>'+
  '<div class="kpi"><div class="label">РІЗНИЦЯ</div><div class="value" style="color:'+((c.inc-c.exp)>=0?"var(--g)":"var(--r)")+'">'+money(c.inc-c.exp)+'</div></div>'+
  '<div class="kpi"><div class="label">В СЕРЕДНЬОМУ ЗА ДЕНЬ</div><div class="value">'+money(daily)+'</div></div>'+
 '</div>';
 /* розподіл по днях тижня або по тижнях місяця */
 var rows=[];
 if(rpMode==="week"){
  var d0=pd(r.s),d1=pd(r.e);
  for(var d=d0;d<=d1;d=addDays(d,1)){var x=sumRange(ymd(d),ymd(d));rows.push({l:DOW[d.getDay()]+" "+d.getDate(),exp:x.exp});}
 }else{
  var ms=pd(r.s),me=pd(r.e),mon=mondayOf(ms);
  while(mon<=me){
   var ws=mon<ms?ms:mon,we=addDays(mon,6);if(we>me)we=me;
   var y=sumRange(ymd(ws),ymd(we));rows.push({l:ws.getDate()+"–"+we.getDate(),exp:y.exp});
   mon=addDays(mon,7);
  }
 }
 if(rows.length>1)h+='<div style="font-weight:800;margin:6px 0">Витрати '+(rpMode==="week"?"по днях":"по тижнях")+'</div>'+barRows(rows);
 /* категорії витрат */
 var names=Object.keys(c.cats).sort(function(x,y){return c.cats[y]-c.cats[x];});
 if(names.length){
  h+='<div style="font-weight:800;margin:12px 0 6px">Витрати за категоріями</div>';
  names.slice(0,5).forEach(function(n){h+=catRow(n,c.cats[n],c.exp,p.cats[n]||0);});
  if(names.length>5){
   h+='<details><summary class="small muted" style="cursor:pointer;margin-bottom:6px">Ще '+(names.length-5)+' категорій</summary>'+
    names.slice(5).map(function(n){return catRow(n,c.cats[n],c.exp,p.cats[n]||0);}).join("")+'</details>';
  }
 }
 /* доходи за категоріями */
 var inames=Object.keys(c.icats).sort(function(x,y){return c.icats[y]-c.icats[x];});
 if(inames.length){
  h+='<div style="font-weight:800;margin:12px 0 6px">Доходи за категоріями</div>';
  inames.forEach(function(n){h+='<div class="small" style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px"><span>'+esc(n)+'</span><span><b class="green">'+money(c.icats[n])+'</b> · '+delta(c.icats[n],p.icats[n]||0,"up")+'</span></div>';});
 }
 if(c.max)h+='<div class="small" style="margin-top:10px">💥 Найбільша витрата: <b>'+money(A(c.max))+'</b> — '+esc(c.max.memo||c.max.category||"")+' ('+fd(c.max.date)+')</div>';
 /* висновки */
 var ins=[];
 if(p.exp>0&&c.exp>0){
  var pc=Math.round((c.exp-p.exp)/p.exp*100),cmp=r.partial?"ті самі дні попереднього "+(rpMode==="month"?"місяця":"тижня"):"попередній "+unit;
  if(pc>=5)ins.push("Витрати на "+pc+"% більші, ніж за "+cmp+".");
  else if(pc<=-5)ins.push("Витрати на "+Math.abs(pc)+"% менші, ніж за "+cmp+". Гарний темп!");
  else ins.push("Витрати майже на рівні, як за "+cmp+".");
 }
 var gc=null,gd=0;
 Object.keys(c.cats).forEach(function(n){var dd=c.cats[n]-(p.cats[n]||0);if(dd>gd){gd=dd;gc=n;}});
 if(gc&&c.exp>0&&gd>=c.exp*0.1)ins.push("Найбільше зросла категорія «"+gc+"»: +"+money(gd)+".");
 if(c.inc>0)ins.push("Витрати становлять "+Math.round(c.exp/c.inc*100)+"% доходів за цей відрізок"+(c.inc>=c.exp?", лишилось "+money(c.inc-c.exp)+".":", тобто витрачено більше, ніж надійшло."));
 if(rpMode==="month"&&r.partial&&r.elapsed>=3){
  var fc=c.exp/r.elapsed*r.total;
  ins.push("За поточним темпом (≈"+money(daily)+"/день) витрати за весь місяць складуть ≈"+money(fc)+".");
 }
 if(r.partial&&noRec>=(rpMode==="month"?Math.max(3,Math.round(r.elapsed*0.4)):2))ins.push("Є дні без записів ("+noRec+" з "+r.elapsed+"): можливо, не всі витрати внесені.");
 if(ins.length)h+='<div class="item" style="margin-top:10px"><div class="small">'+ins.map(function(x){return"• "+esc(x);}).join("<br>")+'</div></div>';
 box.innerHTML=h;
}
window.rpSet=function(mode){rpMode=mode;rpOff=0;rpRender();};
window.rpMove=function(dir){
 if(dir>0&&rpOff>=0)return;
 rpOff+=dir;rpRender();
};
window.qeWk=function(v){rpMode="week";rpOff=(v==="prev")?-1:0;rpRender();}; /* сумісність зі старою назвою */

/* ---------- 6. ПОШУК ДУБЛІВ В ІСТОРІЇ ---------- */
function dupGroups(){
 var g={};
 S.transactions.forEach(function(t){
  if(t.type!=="expense"&&t.type!=="income")return;
  var k=[t.type,t.date,A(t).toFixed(2),t.category||"",t.accountId||""].join("|");
  (g[k]=g[k]||[]).push(t);
 });
 return g;
}
window.qeDupScan=function(){
 var box=G("qeDupBox");if(!box)return;
 var g=dupGroups();
 var keys=Object.keys(g).filter(function(k){return g[k].length>1;}).sort(function(a,b){return g[b][0].date<g[a][0].date?-1:1;}).slice(0,40);
 if(!keys.length){box.innerHTML='<div class="small" style="color:var(--g)">✅ Дублів не знайдено.</div>';return;}
 box.innerHTML='<div class="small muted" style="margin-bottom:8px">Знайдено груп: '+keys.length+'. Це можуть бути й справжні повтори (дві однакові покупки за день) — перевіряйте перед видаленням.</div>'+
 keys.map(function(k){
  var a=g[k],t=a[0];
  return'<div class="item" style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center">'+
   '<div class="small"><b>'+fd(t.date)+'</b> · '+esc(t.category||"")+' · <b>'+money(A(t))+'</b> × '+a.length+'<div class="muted">'+a.map(function(x){return esc(x.memo||"без коментаря");}).join(" | ")+'</div></div>'+
   '<button class="btn red smallBtn" style="white-space:nowrap" onclick="qeDupFix(\''+encodeURIComponent(k)+'\')">Лишити 1</button></div></div>';
 }).join("");
};
window.qeDupFix=function(enc){
 var k=decodeURIComponent(enc),a=dupGroups()[k];
 if(!a||a.length<2){window.qeDupScan();return;}
 if(!confirm("Залишити одну операцію, а ще "+(a.length-1)+" видалити?"))return;
 var kill={};
 a.slice(1).forEach(function(t){
  kill[t.id]=1;
  try{
   if(t.recId&&S.recurring){var rr=S.recurring.filter(function(x){return x.id===t.recId;})[0];if(rr)rr.handled=(rr.handled||[]).filter(function(d){return d!==t.recDate;});}
   if(t.photos&&typeof photoDel==="function")t.photos.forEach(function(p){try{photoDel(p.id).catch(function(){});}catch(e){}});
  }catch(e){}
 });
 S.transactions=S.transactions.filter(function(t){return!kill[t.id];});
 markDirty();refresh();window.qeDupScan();
};

/* ---------- 7. ПОБУДОВА ІНТЕРФЕЙСУ ---------- */
var built=false;
function repSeen(k){var l=S.settings.repSeen;return(Array.isArray(l)&&l.indexOf(k)>=0)||S.settings.weekSeen===k;}
function repMark(k){
 var l=Array.isArray(S.settings.repSeen)?S.settings.repSeen.slice():[];
 if(l.indexOf(k)<0)l.push(k);
 S.settings.repSeen=l.slice(-12);
}
function repKey(){ /* нагадування: 1–2 числа — підсумок минулого місяця, нд/пн — тижня */
 var d=new Date(),dom=d.getDate(),dow=d.getDay(),c=[];
 if(dom<=2){var pm=new Date(d.getFullYear(),d.getMonth()-1,1);c.push({key:"m"+pm.getFullYear()+"-"+pad(pm.getMonth()+1),mode:"month",off:-1,title:"Підсумок місяця готовий"});}
 if(dow===0)c.push({key:"w"+ymd(mondayOf(d)),mode:"week",off:0,title:"Підсумок тижня готовий"});
 if(dow===1)c.push({key:"w"+ymd(addDays(mondayOf(d),-7)),mode:"week",off:-1,title:"Підсумок тижня готовий"});
 for(var i=0;i<c.length;i++)if(!repSeen(c[i].key))return c[i];
 return null;
}
function ensure(){
 if(!S)return;
 var home=G("home");
 if(home&&!G("qeCard")){
  var c=document.createElement("div");c.className="card";c.id="qeCard";c.style.marginTop="14px";
  c.innerHTML='<div style="font-weight:800;margin-bottom:8px">⚡ Швидкий запис</div>'+
   '<div style="display:flex;gap:8px"><input id="qeInput" type="text" autocomplete="off" enterkeyhint="done" placeholder="кава 85" style="flex:1;min-width:0" oninput="qePreview()" onkeydown="if(event.key===\'Enter\'){event.preventDefault();qeGo();}"><button class="btn green" onclick="qeGo()">➕</button></div>'+
   '<div id="qeHint" class="small muted" style="margin-top:6px;min-height:16px"></div>'+
   '<div class="muted small" style="margin-top:2px">Приклади: «вчора таксі 140» · «12.10 продукти 320» · «+5000 зарплата»</div>'+
   '<div id="qeWeekBanner" style="display:none;margin-top:10px"></div>';
  var w=home.querySelector(".dailyWidget");
  if(w)w.insertAdjacentElement("afterend",c);else home.insertBefore(c,home.firstChild);
 }
 if(!built&&!G("weekly")){
  var anchor=G("calendar")||G("history")||G("budget");
  if(anchor){
   var sec=document.createElement("section");sec.id="weekly";
   sec.innerHTML=
    '<div class="card sectionToggle" onclick="toggleSection(\'weekly\')"><div class="head" style="margin-bottom:0"><div><h2 style="margin:0">📊 Звіти: тиждень і місяць</h2><div class="muted small">Доходи й витрати за тиждень чи календарний місяць · пошук дублів</div></div><span class="badge arrowBadge" id="weekly-arrow">▶</span></div></div>'+
    '<div id="weekly-body" class="sectionBody collapsed">'+
     '<div class="card"><div style="display:flex;gap:8px;margin-bottom:10px"><button class="btn primary" id="rpModeWeek" onclick="rpSet(\'week\')">Тиждень</button><button class="btn primary" id="rpModeMonth" onclick="rpSet(\'month\')">Місяць</button></div>'+
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><button class="btn smallBtn" id="rpPrev" onclick="rpMove(-1)">◀</button><div id="rpTitle" style="flex:1;text-align:center;font-weight:800"></div><button class="btn smallBtn" id="rpNext" onclick="rpMove(1)">▶</button></div>'+
      '<div id="qeWeekBox"></div></div>'+
     '<div class="card"><h2 style="margin-top:0">🔍 Дублі операцій</h2><div class="muted small" style="margin-bottom:10px">Перевірка історії на однакові записи (дата, сума, категорія, рахунок).</div><button class="btn cyan" onclick="qeDupScan()">Перевірити історію</button><div id="qeDupBox" style="margin-top:10px"></div></div>'+
    '</div>';
   anchor.insertAdjacentElement("afterend",sec);
   var nav=document.querySelector("nav");
   if(nav&&!nav.querySelector('button[onclick="go(\'weekly\')"]')){
    var b=document.createElement("button");b.textContent="📊 Звіти";b.setAttribute("onclick","go('weekly')");
    var ref=nav.querySelector('button[onclick="go(\'calendar\')"]')||nav.querySelector('button[onclick="go(\'history\')"]');
    if(ref)ref.insertAdjacentElement("afterend",b);else nav.appendChild(b);
   }
   built=true;
  }
 }else if(G("weekly"))built=true;
 /* картка завжди одразу після «Можна витратити сьогодні» */
 var card=G("qeCard"),wd=home&&home.querySelector(".dailyWidget");
 if(card&&wd&&wd.nextElementSibling!==card)wd.insertAdjacentElement("afterend",card);
}
function banner(){
 var el=G("qeWeekBanner");if(!el||!S)return;
 var wk=repKey();
 if(!wk){el.style.display="none";return;}
 el.style.display="block";
 el.innerHTML='<div class="item" style="cursor:pointer;border-color:rgba(90,169,255,.4);background:rgba(90,169,255,.08)" onclick="qeWeekOpen()"><div class="itemTitle">📊 '+wk.title+'</div><div class="small muted">Натисніть, щоб переглянути витрати, доходи та порівняння</div></div>';
}
window.qeWeekOpen=function(){
 var wk=repKey();
 if(wk){rpMode=wk.mode;rpOff=wk.off;repMark(wk.key);try{persist();}catch(e){}}
 rpRender();banner();go("weekly");
};

var _rf=window.refresh;
window.refresh=function(){
 var r=_rf?_rf.apply(this,arguments):undefined;
 try{ensure();rpRender();banner();}catch(e){}
 return r;
};
window.addEventListener("load",function(){
 setTimeout(function(){try{ensure();rpRender();banner();}catch(e){}},600);
});
})();

/* =========================================================
   🏷️ ВЕРСІЯ ПРОГРАМИ В ШАПЦІ
   Кожна зміна коду = новий номер нижче (1.0 → 1.1 → 1.2 …).
   Дата в дужках — коли ця версія вперше запустилась на цьому пристрої.
========================================================= */
(function(){
"use strict";
var APP_REV="3.2";
window.APP_REV=APP_REV;
/* ЖУРНАЛ ЗМІН: з кожною новою версією додавайте запис ЗВЕРХУ */
var CHANGELOG=[
 ["3.2",["Комісія за переказ на рахунок подушки: за замовчуванням 1% + 5 ₴ (як у вас: 119,60 від 11 460 ₴); правило змінюється в налаштуваннях радника, а в діалозі переказу комісію можна відредагувати.","З рахунку списується сума + комісія, на подушку надходить сума; комісія записується окремою витратою в категорії «Комісії» і враховується в рекомендованій сумі (щоб лишилось на життя).","Кнопка «➕ Записати комісію, яку вже списали» дозволяє додати комісію за переказ, який ви зробили раніше."],"05.12.2026"],
 ["3.1",["Окремий рахунок для фінансової подушки (наприклад, «Моно Банк біла»): Налаштування радника → «Рахунок для фінансової подушки». Коли ви підтверджуєте пропозицію радника, потрібна сума переказується на цей рахунок.","Кошти на рахунку подушки не входять у загальний баланс, «Можна витратити сьогодні» та інші підрахунки; прогрес подушки рахується з балансу цього рахунку. У списках рахунків для звичайних доходів і витрат цей рахунок не пропонується.","Вже заморожену подушку можна одразу перенести на цей рахунок (переказом або, якщо гроші вже там, лише зняттям заморожування)."],"05.12.2026"],
 ["3.0",["Захист заморожених коштів тепер діє й коли ви збільшуєте суму вже збереженої витрати, підтверджуєте регулярний платіж або погашаєте борг. Програма так само попереджає, а після підтвердження автоматично розморожує потрібну суму (або забороняє, якщо обрано такий режим)."],"07.11.2026"],
 ["2.9",["Захист заморожених коштів: якщо витрата більша за доступні кошти (баланс мінус заморожене), програма попереджає, скільки з неї припадає на заморожене, і просить підтвердження. Після підтвердження потрібна сума автоматично розморожується (спершу цілі, потім вкладення, подушка в останню чергу).","У налаштуваннях радника можна обрати режим «Забороняти» — тоді заморожені кошти недоторкані.","Перевірка діє однаково для звичайної витрати, швидких кнопок на Головній і «⚡ Швидкого запису»."],"07.11.2026"],
 ["2.8",["Новий розділ «📊 Звіти»: доходи й витрати за тиждень і за календарний місяць (з 1-го по останнє число), а не лише за фінансовий період.","Стрілками ◀ ▶ можна переглядати попередні тижні та місяці; показано розподіл витрат по днях чи по тижнях, усі категорії витрат і доходів, порівняння з попереднім відрізком і прогноз витрат до кінця поточного місяця.","На початку місяця (1–2 числа) на Головній з'являється нагадування про готовий підсумок місяця."],"22.10.2026"],
 ["2.7",["Прибрано повтори між розділами: замість трьох списків порад тепер одна картка «💡 Поради» (три головні та кнопка «Усі поради»), а поради радника входять до загального списку без дублів.","У «Фінансовому стані» немає рядків «Баланс, Доходи, Витрати» (вони є в «Огляді періоду»), у блоці радника немає другого «Загального балансу».","50/30/20 на Головній стало коротким (відсотки та смужка), подробиці лишились у розділі «Бюджет».","Другу форму переказу від радника прибрано: лишилась кнопка «🔁 Переказ» у розділі «Рахунки»."],"16.10.2026"],
 ["2.6",["У журналі змін біля кожної версії тепер вказано дату її створення."],"16.10.2026"],
 ["2.5",["Розділ «Подушка»: прибрано дубль — другий «План накопичення» (6/12/24 міс.) і другий прогноз у «Деталях», які рахували інакше. Лишився один план від радника: відсоток від кожного доходу та строк до мети.","Перевірено, що вікно доходу однакове для звичайного внесення, швидкого доходу й «⚡ Швидкого запису»."],"15.10.2026"],
 ["2.4",["Подушка тепер скрізь рахується лише із замороженої «Подушки безпеки», а не із залишків на рахунках: розділ «Подушка», поради, вікно доходу, ШІ-помічник і вкладка радника показують однакові цифри.","Вікно радника при доході стало зрозумілішим: пропонований відсоток, блок «Чому саме такий відсоток» (етап подушки, скільки потрібно на життя, скільки не вистачає до мети) і сума, що лишається на життя. Те саме вікно тепер і після «⚡ Швидкого запису».","Радник повідомляє, коли подушка досягла 1 місяця, 3 місяців і цілі, і радить, що робити далі: борги, цілі чи вкладення.","Прибрано дубль «План накопичення подушки»: пояснення відсотка тепер у розділі «🛡️ Подушка». Приховано застарілі налаштування «рахунки подушки» та кнопку «Створити ціль «Фінансова подушка»».","Виправлено: без даних про витрати радник не обнуляє пропоновану суму."],"15.10.2026"],
 ["2.3",["Виправлено розумну суму в вікні радника при доході: тепер мета подушки рахується за вже відкладеними (замороженими) коштами, а не за всім балансом, у який входить щойно отриманий дохід. Тому пропонується очікувані ≈10–20% від доходу, а не мізерна сума.","Надбавка за «понаднормовий» дохід тепер порівнюється зі звичайним доходом за місяць, а не із середнім розміром одного надходження.","Сума «на день» у вікні показується лише коли до кінця періоду більше одного дня."],"14.10.2026"],
 ["2.2",["Після підтвердження доходу радник показує вікно з розумною сумою для заморожування в подушку: за рекомендованим відсотком з плану накопичення, з надбавкою за дохід понад звичайний, з урахуванням мети, коштів на життя до кінця періоду та боргів.","Вікно радника тепер з'являється і після доходу, внесеного через «⚡ Швидкий запис»."],"14.10.2026"],
 ["2.1",["Новий блок «🛟 План накопичення подушки» (Головна → Радник і поради): скільки відкладати з кожного доходу (10/20/30%), строки до мети, збалансований розподіл доходу, де скоротити витрати, етапи й поради.","Біля поради про малу подушку з'явилось посилання «Як накопичити: покроковий план».","ШІ-помічник у відповіді про подушку тепер радить конкретний відсоток і суму."],"14.10.2026"],
 ["2.0",["Захист від копіювання: активація за кодом пристрою. Програма працює лише на пристроях, для яких власник видав ключ (вмикається окремо).","У вікні версії (натисніть на номер у шапці) показано код цього пристрою."],"13.10.2026"],
 ["1.9",["Тема сама міняється за часом доби: вдень світла, ввечері й уночі темна (за замовчуванням з 07:00 до 19:00).","У Налаштуваннях → «Вигляд і валюта» можна вибрати інший режим (темна, світла, як у системі) або змінити години перемикання.","Кнопка 🌗 у шапці в автоматичному режимі міняє тему лише до найближчої зміни."],"13.10.2026"],
 ["1.8",["Програма підлаштовується під поворот екрана: у горизонтальному режимі шапка стає компактною, а таблиці та картки розкладаються в 2–4 колонки.","Враховано вирізи екрана (чубчик) збоку при повороті.","Маніфест більше не блокує портретну орієнтацію (оновлений manifest.json)."],"13.10.2026"],
 ["1.7",["Швидкий запис: перед збереженням витрати показується вікно з підставленими категорією й рахунком. Можна змінити їх або просто натиснути «Підтвердити»."],"13.10.2026"],
 ["1.6",["Натискання на номер версії в шапці відкриває це вікно зі списком змін."],"13.10.2026"],
 ["1.5",["Інструкція доповнена блоком «Нові можливості»: ліміти, швидкий запис, підсумок тижня, дублі, ШІ-помічник із радником, версія.","Кроки в інструкції нумеруються підряд, без повторів."],"13.10.2026"],
 ["1.4",["Виправлено оновлення: нова версія підхоплюється одразу при запуску, а не лише після другого відкриття (оновлений sw.js)."],"13.10.2026"],
 ["1.3",["Швидкий запис: для доходу завжди обирається рахунок і категорія."],"13.10.2026"],
 ["1.2",["Чат «Запитайте радника» прибрано з Головної.","Усі знання радника перенесено в ШІ-помічник: другий ряд кнопок і блок «Як я міркую»."],"12.10.2026"],
 ["1.1",["Розділи при прокрутці йдуть під шапку з меню, а не поверх неї."],"12.10.2026"],
 ["1.0",["Ліміти категорій із прогнозом і попередженнями.","Швидкий запис одним рядком.","Підсумок тижня та пошук дублів операцій.","Номер версії в шапці."],"12.10.2026"]
];
function li(items){return items.map(function(x){return'<div style="margin:5px 0;line-height:1.45">• '+x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+'</div>';}).join("");}
function showLog(){
 var m=document.getElementById("modal"),c=document.getElementById("modalContent");
 if(!m||!c)return;
 var cur=CHANGELOG[0],old=CHANGELOG.slice(1);
 c.innerHTML='<h2>🏷️ Версія '+APP_REV+'</h2>'+
  '<div class="muted small">Встановлена '+installDate()+'</div>'+
  ((window.finDeviceCode&&window.finDeviceCode())?'<div class="muted small">Код пристрою: <b style="font-family:monospace;letter-spacing:1px">'+window.finDeviceCode()+'</b></div>':'')+
  '<div style="font-weight:800;margin:14px 0 4px">🆕 Що нового'+(cur[2]?' <span class="muted small" style="font-weight:400">· створена '+cur[2]+'</span>':'')+'</div>'+li(cur[1])+
  (old.length?'<details style="margin-top:14px"><summary class="small muted" style="cursor:pointer">Попередні версії</summary>'+
   old.map(function(o){return'<div style="font-weight:800;margin:10px 0 2px">Версія '+o[0]+(o[2]?' <span class="muted small" style="font-weight:400">· '+o[2]+'</span>':'')+'</div>'+li(o[1]);}).join("")+'</details>':'')+
  '<div class="row" style="margin-top:16px"><button class="btn" onclick="closeModal()">Закрити</button></div>';
 m.style.display="flex";
}
function p2(n){return String(n).padStart(2,"0");}
function installDate(){
 var KEY="fin26_rev_v1",now=new Date(),today=p2(now.getDate())+"."+p2(now.getMonth()+1)+"."+now.getFullYear();
 try{
  var o=JSON.parse(localStorage.getItem(KEY)||"null");
  if(o&&o.v===APP_REV&&o.d)return o.d;
  localStorage.setItem(KEY,JSON.stringify({v:APP_REV,d:today}));
 }catch(e){}
 return today;
}
function put(){
 var logo=document.querySelector("header .logo");
 if(!logo)return;
 var el=document.getElementById("advVer");
 if(!el){el=document.createElement("small");el.id="advVer";logo.appendChild(el);}
 el.style.letterSpacing="0";el.style.cursor="pointer";el.title="Що нового";
 el.onclick=function(e){if(e&&e.stopPropagation)e.stopPropagation();showLog();};
 el.innerHTML='<span style="border-bottom:1px dotted currentColor">Версія '+APP_REV+'</span> <span style="font-size:8px;opacity:.7">('+installDate()+')</span>';
}
put();
window.addEventListener("load",put);
})();

/* =========================================================
   📖 ІНСТРУКЦІЯ: нові можливості (додається до вікна «Інструкція»)
   Кроки нумеруються заново підряд, тож дублів номерів не буде.
========================================================= */
(function(){
"use strict";
var STEPS=[
 ["🚦","Ліміти категорій","Меню → «🚦 Ліміти». Оберіть категорію, вкажіть суму ліміту на період і збережіть. Програма показує, скільки витрачено й скільки залишилось, прогноз до кінця періоду та скільки можна витрачати на день. Після запису витрати з'являється попередження, коли використано задану частку ліміту (за замовчуванням 80%) і коли ліміт перевищено. Кнопка «✨ Запропонувати за моїми витратами» ставить ліміти за середніми витратами за останні 90 днів. Ліміти діють на ваш фінансовий період, а якщо його не задано — на календарний місяць.","Ліміти"],
 ["⚡","Швидкий запис одним рядком","На Головній під «Можна витратити сьогодні» напишіть, наприклад: «кава 85», «вчора таксі 140», «12.10 продукти 320», «2к одяг» або «+5000 зарплата» (плюс означає дохід). Під полем видно, як програма зрозуміла запис. Категорію вона підбирає за назвою, за вашими минулими записами й за вбудованим словником; якщо не впевнена — запитає. Перед збереженням програма показує вікно, де категорія й рахунок уже підставлені: змініть їх за потреби або просто натисніть «Підтвердити». Кнопка «↩ Скасувати» одразу після запису прибирає його.","Головна"],
 ["📊","Звіти за тиждень і місяць","Меню → «📊 Звіти»: перемикайте «Тиждень» і «Місяць» (календарний, з 1-го по останнє число), а стрілками ◀ ▶ переглядайте попередні тижні та місяці. Показано витрати, доходи, різницю, середнє за день, розподіл витрат по днях тижня чи по тижнях місяця, усі категорії витрат і доходів із порівнянням з попереднім відрізком, найбільшу витрату та висновки; для поточного місяця ще й прогноз витрат до його кінця. Незавершений тиждень чи місяць порівнюється з тими самими днями попереднього. У неділю й понеділок (тиждень) та 1–2 числа (місяць) на Головній з'являється нагадування, що підсумок готовий.","Звіти"],
 ["🔍","Дублі операцій","Якщо ви зберігаєте операцію, яка збігається з наявною (дата, сума, категорія), програма попередить і попросить підтвердження. У розділі «📊 Звіти» → «🔍 Дублі операцій» кнопка «Перевірити історію» показує групи однакових записів, а «Лишити 1» видаляє зайві. Це можуть бути й справжні повтори (дві однакові покупки за день), тому перевіряйте перед видаленням.","Звіти"],
 ["🤖","ШІ-помічник тепер і радник","ШІ-помічник відповідає також як фінансовий радник. Під звичайними кнопками є другий ряд: «З чого мені почати?», «Скільки відкладати?», «Чому саме так?», «Як швидше накопичити?», «Борги чи накопичення?», «Коли буде подушка?», «Куди вкласти гроші?». Можна писати й своїми словами, наприклад «чи можу я витратити 500 грн?». У відповідях радника є блок «💭 Як я міркую».","ШІ-помічник"],
 ["🧭","Радник і поради на Головній","Блок «Радник і поради» на Головній містить картку «💡 Поради» (три головні поради та кнопка «Усі поради» з повним списком, у якому є й поради радника), покроковий план дій, блок «Куди вкласти» з інструкціями та налаштування радника. Переказ між рахунками робиться кнопкою «🔁 Переказ» у розділі «Рахунки». Окремого чату «Запитайте радника» більше немає: усі його відповіді тепер у ШІ-помічнику.","Головна"],
 ["📱","Поворот екрана","Телефон можна тримати і вертикально, і горизонтально: програма підлаштовується. У горизонтальному режимі шапка з меню займає один компактний рядок, а картки розкладаються в кілька колонок. Якщо програма не повертається, вимкніть блокування повороту екрана в налаштуваннях телефону й за потреби перевстановіть іконку програми на головний екран.","Налаштування"],
 ["🏷️","Версія програми в шапці та оновлення","У шапці під назвою програми видно «Версія N (дата)»: номер програми та день, коли ця версія вперше запустилась на цьому пристрої. Нова версія підхоплюється при запуску; якщо з'явився банер «Доступна нова версія», натисніть «Оновити». Натисніть на номер версії, щоб побачити, що нового. Якщо номер не змінився після оновлення, повністю закрийте програму й відкрийте її знову.","Налаштування"],
 ["🕒","Тема за часом доби","Тема сама міняється: вдень світла, ввечері й уночі темна (за замовчуванням світла з 07:00, темна з 19:00). Налаштування → «Вигляд і валюта»: оберіть режим «🕒 За часом доби», «Темна», «Світла» або «Авто (як у системі)» і за потреби змініть години перемикання. Кнопка 🌗 у шапці в автоматичному режимі міняє тему лише до найближчої зміни, потім автоперемикання продовжується.","Налаштування"],
 ["🔑","Активація за кодом пристрою","Якщо власник увімкнув захист, при першому запуску на новому пристрої з'являється екран «Програму не активовано» з кодом пристрою. Натисніть 📋, надішліть код власнику, вставте отриманий ключ і натисніть «Активувати». Код пристрою видно й пізніше: натисніть на номер версії в шапці. Після очищення даних сайту чи перевстановлення програми код зміниться, і потрібен новий ключ.","Налаштування"],
 ["🛟","Подушка та заморожування доходу","Фінансова подушка — це кошти, які ви заморозили в «Подушка безпеки»; залишки на рахунках не враховуються. Коли ви вносите дохід (у звичайній формі чи через «⚡ Швидкий запис»), одразу з'являється вікно радника: він пропонує, який відсоток цього доходу заморозити, і пояснює чому. Відсоток залежить від етапу подушки (до 1 міс. витрат — 20%, до 3 міс. — 15%, далі — 10%) та від того, щоб решти доходу вистачило на життя до наступного основного доходу за вашими середніми витратами; суму можна змінити прямо у вікні. Власний відсоток задається в «Радник і поради» → «Налаштування радника» (порожньо — рахує сам). Коли подушка досягає 1 місяця, 3 місяців і цілі, радник повідомляє про це й радить, що робити далі (борги, цілі, вкладення). Прогрес і пояснення також є в розділі «🛡️ Подушка».","Радник"],
 ["🔒","Захист заморожених коштів","Заморожені кошти не повинні йти у витрати. Якщо витрата більша за доступні кошти (баланс мінус заморожене), програма попередить і покаже, скільки з цієї суми припадає на заморожене. За замовчуванням вона питає підтвердження: якщо ви погоджуєтесь, потрібна сума автоматично розморожується (спершу цілі, потім вкладення, подушка в останню чергу). Режим можна змінити на «Забороняти»: Головна → Радник і поради → Налаштування радника → «Витрата із заморожених коштів». Перевірка однакова для звичайного внесення, кнопок швидкого додавання та «⚡ Швидкого запису», а також для збільшення суми при редагуванні витрати, підтвердження регулярних платежів і погашення боргів.","Радник"],
 ["🛟","Рахунок для фінансової подушки","Налаштування радника → «Рахунок для фінансової подушки»: оберіть окремий рахунок (наприклад, «Моно Банк біла»). Тоді, коли ви підтверджуєте пропозицію радника відкласти в подушку, потрібна сума переказується на цей рахунок (можна обрати, з якого саме). Кошти на рахунку подушки не входять у загальний баланс, «Можна витратити сьогодні» та інші підрахунки, а прогрес подушки рахується з його балансу. Сума, що вже була заморожена в подушці, переноситься на цей рахунок разом з вибором: через переказ або, якщо гроші вже там, лише зняттям заморожування. У розділі «Рахунки» цей рахунок має позначку 🛟. Щоб скористатися подушкою, зробіть переказ з нього кнопкою «🔁 Переказ». Не забудьте реально перевести гроші в банку. Комісія за такий переказ (за замовчуванням 1% + 5 ₴, можна змінити в налаштуваннях і прямо у вікні переказу) записується окремою витратою в категорії «Комісії», а потрібну суму радник враховує в тому, що має вистачити на життя. Якщо комісію вже списали, запишіть її кнопкою «➕ Записати комісію, яку вже списали» там само.","Налаштування"]
];
function esc2(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function build(){
 var box=document.querySelector("#instructionModal .instrSteps");
 if(!box||document.getElementById("advInstrDiv"))return;
 var h='<div class="instrDivider" id="advInstrDiv">🆕 НОВІ МОЖЛИВОСТІ</div>';
 STEPS.forEach(function(s){
  h+='<div class="instrStep"><div class="instrNum">0</div><div class="instrBody">'+
   '<div class="instrTitle"><span class="instrIcon">'+s[0]+'</span> '+esc2(s[1])+'</div>'+
   '<div class="instrText">'+esc2(s[2])+'</div><span class="instrTag">'+esc2(s[3])+'</span></div></div>';
 });
 box.insertAdjacentHTML("beforeend",h);
 var steps=box.querySelectorAll(".instrStep");
 for(var j=0;j<steps.length;j++){
  var tt=steps[j].querySelector(".instrTitle"),tx=steps[j].querySelector(".instrText");
  if(tt&&tx&&/Фінансова подушка/.test(tt.textContent)&&tt.textContent.indexOf("Подушка та заморожування")<0){
   tx.textContent="Розділ «🛡️ Подушка» показує, на скільки місяців витрат вистачить замороженої «Подушки безпеки» (заморожена сума ÷ середні місячні витрати). Залишки на рахунках не враховуються. Тут видно рівень (до 1 міс. — критично, 1–3 — початковий, 3–6 — добре, 6+ — дуже добре), скільки не вистачає до цілі, скільки відкладати з доходу та приблизну дату. У налаштуваннях розрахунку можна вибрати, які витрати враховувати, за скільки останніх періодів усереднювати й цільову подушку в місяцях.";
  }
 }
 var n=box.querySelectorAll(".instrStep .instrNum");
 for(var i=0;i<n.length;i++)n[i].textContent=String(i+1);
}
build();
window.addEventListener("load",build);
})();

/* =========================================================
   📱 ПІДЛАШТУВАННЯ ПІД ПОВОРОТ ЕКРАНА
   Горизонтальний режим: компактна шапка, більше колонок, відступи від вирізів екрана.
========================================================= */
(function(){
"use strict";
if(window.__finOrient)return;
window.__finOrient=1;
var css=
 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%;}'+
 'body{padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);}'+
 '#qeToast,#limToast{left:max(12px,env(safe-area-inset-left,0px))!important;right:max(12px,env(safe-area-inset-right,0px))!important;}'+
 '@media (orientation:landscape) and (max-height:520px){'+
  'header .headerInner{flex-direction:row!important;align-items:center!important;gap:10px!important;padding:5px 12px!important;}'+
  'header .logo{font-size:15px!important;white-space:nowrap;flex:0 0 auto;}'+
  'header .logo small:not(#advVer){display:none!important;}'+
  'header nav{flex:1 1 auto;min-width:0;width:auto!important;padding:2px 0!important;}'+
  'header nav button{padding:7px 9px!important;font-size:13px;}'+
  '.container{padding:8px 12px!important;}'+
  '.grid2,.grid3,.grid4,.periodBox{grid-template-columns:repeat(2,minmax(0,1fr))!important;}'+
  '.aiMessages{height:min(330px,50vh)!important;}'+
  '.modal{padding:8px!important;}'+
  '.modalBox,.instructionBox{max-height:calc(100vh - 16px)!important;}'+
  '#qeToast{bottom:56px!important;}#limToast{bottom:10px!important;}'+
 '}'+
 '@media (orientation:landscape) and (max-height:520px) and (min-width:900px){'+
  '.grid3{grid-template-columns:repeat(3,minmax(0,1fr))!important;}'+
  '.grid4{grid-template-columns:repeat(4,minmax(0,1fr))!important;}'+
 '}';
var st=document.createElement("style");st.id="advOrient";st.textContent=css;
(document.head||document.documentElement).appendChild(st);
/* на випадок, якщо система тримає застарілий блок орієнтації */
try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(e){}
function kick(){setTimeout(function(){try{window.dispatchEvent(new Event("resize"));}catch(e){}},250);}
window.addEventListener("orientationchange",kick);
try{if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener("change",kick);}catch(e){}
})();

/* =========================================================
   🕒 ТЕМА ЗА ЧАСОМ ДОБИ
   Режим «За часом доби»: світла вдень, темна ввечері й уночі. Години змінюються в Налаштуваннях.
   Інші режими (темна, світла, як у системі) працюють як раніше.
========================================================= */
(function(){
"use strict";
if(window.__finTheme)return;
window.__finTheme=1;
var G=function(id){return document.getElementById(id);};
var KEY="fin26_theme_ovr",mem=null;
function mins(s,def){var m=String(s||def).match(/^(\d{1,2}):(\d{2})$/);if(!m)m=String(def).match(/^(\d{1,2}):(\d{2})$/);return(+m[1])*60+(+m[2]);}
function cfg(){var st=S.settings;return{a:mins(st.themeDayFrom,"07:00"),b:mins(st.themeNightFrom,"19:00")};}
function isDay(d){var c=cfg(),n=d.getHours()*60+d.getMinutes();return c.a<c.b?(n>=c.a&&n<c.b):(n>=c.a||n<c.b);}
function nextBoundary(d){
 var c=cfg(),best=null;
 [c.a,c.b].forEach(function(m){
  for(var k=0;k<2;k++){
   var t=new Date(d.getFullYear(),d.getMonth(),d.getDate()+k,Math.floor(m/60),m%60,0,0);
   if(t>d&&(best===null||t<best))best=t;
  }
 });
 return best?best.getTime():d.getTime()+3600000;
}
function setOvr(t){
 var o={t:t,until:nextBoundary(new Date())};
 mem=o;
 try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}
}
function clearOvr(){mem=null;try{localStorage.removeItem(KEY);}catch(e){}}
function ovr(){
 var o=mem;
 if(!o){try{o=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){o=null;}}
 if(o&&o.until>Date.now())return o.t;
 if(o)clearOvr();
 return null;
}
function eff(){return ovr()||(isDay(new Date())?"light":"dark");}

var _ap=window.applyTheme;
window.applyTheme=function(){
 try{
  if(S&&S.settings){
   /* одноразово вмикаємо автоматичний режим за часом доби */
   if(!S.settings.themeAutoMig){S.settings.themeAutoMig=1;S.settings.theme="time";if(typeof markDirty==="function")markDirty();}
   if(S.settings.theme==="time"){
    var e=eff();
    document.documentElement.dataset.theme=e;
    var m=document.querySelector('meta[name="theme-color"]');
    if(m)m.content=e==="light"?"#eef3f9":"#07111f";
    return;
   }
  }
 }catch(err){}
 return _ap?_ap.apply(this,arguments):undefined;
};

var _st=window.setTheme;
window.setTheme=function(v){clearOvr();return _st?_st.apply(this,arguments):undefined;};

var _tt=window.toggleTheme;
window.toggleTheme=function(){
 if(S&&S.settings&&S.settings.theme==="time"){
  var cur=document.documentElement.dataset.theme==="light"?"light":"dark";
  setOvr(cur==="light"?"dark":"light");
  window.applyTheme();
  return;
 }
 return _tt?_tt.apply(this,arguments):undefined;
};

window.advThemeSave=function(){
 var d=G("advThemeDay"),n=G("advThemeNight");
 if(!d||!n)return;
 if(!d.value||!n.value||d.value===n.value){
  alert("Вкажіть різний час для світлої та темної теми.");
  d.value=S.settings.themeDayFrom||"07:00";n.value=S.settings.themeNightFrom||"19:00";
  return;
 }
 S.settings.themeDayFrom=d.value;S.settings.themeNightFrom=n.value;
 clearOvr();markDirty();window.applyTheme();
};

function ui(){
 if(!S||!S.settings)return;
 var sel=G("themeSel");if(!sel)return;
 if(!sel.querySelector('option[value="time"]')){
  var o=document.createElement("option");o.value="time";o.textContent="🕒 За часом доби";
  sel.insertBefore(o,sel.firstChild);
 }
 if(!G("advThemeTimes")){
  var f=sel.closest?sel.closest(".field"):sel.parentNode;
  var d=document.createElement("div");d.id="advThemeTimes";d.className="field";
  d.innerHTML='<label>Для режиму «За часом доби»: світла з — темна з</label>'+
   '<div style="display:flex;gap:8px"><input type="time" id="advThemeDay" style="flex:1;min-width:0" onchange="advThemeSave()"><input type="time" id="advThemeNight" style="flex:1;min-width:0" onchange="advThemeSave()"></div>'+
   '<div class="small muted" style="margin-top:6px">За замовчуванням світла з 07:00, темна з 19:00. Кнопка 🌗 у шапці в цьому режимі міняє тему лише до найближчої зміни.</div>';
  f.insertAdjacentElement("afterend",d);
 }
 var t=G("advThemeDay"),n=G("advThemeNight");
 if(t&&document.activeElement!==t)t.value=S.settings.themeDayFrom||"07:00";
 if(n&&document.activeElement!==n)n.value=S.settings.themeNightFrom||"19:00";
 if(document.activeElement!==sel)sel.value=S.settings.theme||"dark";
}

function tick(){try{if(S&&S.settings&&S.settings.theme==="time")window.applyTheme();}catch(e){}}
setInterval(tick,30000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)tick();});
window.addEventListener("focus",tick);
window.addEventListener("pageshow",tick);

var _rf=window.refresh;
if(typeof _rf==="function"){
 window.refresh=function(){
  var r=_rf.apply(this,arguments);
  try{ui();}catch(e){}
  return r;
 };
}
window.addEventListener("load",function(){setTimeout(function(){try{ui();if(S&&S.settings)window.applyTheme();}catch(e){}},500);});
try{if(typeof S!=="undefined"&&S&&S.settings)window.applyTheme();}catch(e){}
})();

/* =========================================================
   🔗 Посилання «Як накопичити» біля поради про малу подушку
========================================================= */
(function(){
"use strict";
var _ra=window.renderAdviceItems;
if(typeof _ra!=="function")return;
window.renderAdviceItems=function(list){
 var html=_ra.apply(this,arguments);
 try{
  var link='<div class="small" style="margin-top:6px"><a href="#" onclick="advOpenCushion();return false" style="color:var(--b);font-weight:700">📋 Як накопичити: покроковий план →</a></div>';
  (list||[]).forEach(function(x){
   if(x&&x.l!=="g"&&String(x.text).indexOf("Фінансова подушка")===0){
    var t=esc(x.text),k=html.indexOf(t+"</div>");
    if(k>=0)html=html.slice(0,k+t.length)+link+html.slice(k+t.length);
   }
  });
 }catch(e){}
 return html;
};
})();

/* =========================================================
   🧹 Розділ «Подушка»: прибираємо дублі, що рахували інакше за радника
   (другий «План накопичення» 6/12/24 міс. і другий прогноз у «Деталях»)
========================================================= */
(function(){
"use strict";
var _rc=window.renderCushion;
if(typeof _rc!=="function")return;
function tidy(){
 var main=document.getElementById("cushMain");if(!main)return;
 var cards=main.querySelectorAll(".card");
 for(var i=0;i<cards.length;i++){
  var h=cards[i].querySelector("h3");if(!h)continue;
  var t=h.textContent.trim();
  if(t==="План накопичення")cards[i].style.display="none";
  if(t==="Деталі"){
   var s=cards[i].querySelectorAll(".small.muted"),last=s[s.length-1];
   if(last&&last.parentNode===cards[i])last.style.display="none";
  }
 }
}
window.renderCushion=function(){
 var r=_rc.apply(this,arguments);
 try{tidy();if(typeof window.advCushSection==="function")window.advCushSection();}catch(e){}
 return r;
};
})();
