(function(){
"use strict";
/* ---------- helpers ---------- */
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var num=function(v,d){var n=Number(v);return isFinite(n)?n:(d||0);};
var fmt=function(n){return Math.round(num(n)).toLocaleString("en-US");};
var clamp=function(n,a,b){return Math.min(b,Math.max(a,n));};
var str=function(v,n){return String(v==null?"":v).replace(/\s+/g," ").trim().slice(0,n);};
var pad=function(n){return String(n).padStart(2,"0");};
var dayKey=function(ts){var d=new Date(ts);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
var keyDate=function(k){var p=k.split("-").map(Number);return new Date(p[0],p[1]-1,p[2]);};
var dow=function(d){return (d.getDay()+6)%7;};
var addDays=function(k,n){var d=keyDate(k);d.setDate(d.getDate()+n);return dayKey(d.getTime());};
var timeOf=function(ts){return new Date(ts).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});};
var labelOf=function(list,v){for(var i=0;i<list.length;i++){if(list[i][0]===v)return list[i][1];}return "";};
var safeImg=function(s){return /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s||"")?s:"";};
var clone=function(o){return JSON.parse(JSON.stringify(o));};

var DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
var DAY_LONG=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
var WORKOUTS=[["rest","Rest"],["strength","Strength"],["cardio","Cardio"],["hiit","HIIT"],["sport","Sport"],["walk","Walk / yoga"]];
var WORK_TYPES=[["desk","Mostly seated"],["feet","On my feet"],["physical","Physical / heavy lifting"],["shift","Night or rotating shifts"]];
var GOALS=[["lose","Lose fat"],["maintain","Maintain"],["build","Build muscle"],["healthy","Eat healthier"]];
var DIETS=[["none","No rules"],["highprotein","High protein"],["mediterranean","Mediterranean"],["lowcarb","Lower carb"],["vegetarian","Vegetarian"],["vegan","Vegan"],["halal","Halal"],["pescatarian","Pescatarian"]];
var CUISINES=["Indian","Mexican","Mediterranean","Italian","Chinese","Japanese","Thai","Middle Eastern","American","Southern"];
var MEALS_PER=[["3","3 meals"],["3s","3 meals + snacks"],["2s","2 meals + snacks"]];
var COOK=[["quick","Under 20 min"],["mid","30 to 45 min"],["batch","I batch cook"]];
var MEAL_TYPES=[["breakfast","Breakfast"],["lunch","Lunch"],["dinner","Dinner"],["snack","Snack"],["drink","Drink"]];
var RATE_LABEL={good:"Good choice",okay:"Okay",limit:"Not great"};
var DV={fat:78,carbs:275,fiber:28,protein:50,sodium:2300};

var I={
  check:'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  dash:'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>',
  bang:'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v8M12 18.5v.5"/></svg>',
  prev:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  close:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plate:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/></svg>',
  cam:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
};
I.dumb='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>';
I.moon='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
I.clock='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
var RI={good:I.check,okay:I.dash,limit:I.bang};
function ring(pct,size,sw,color,inner,label){
  var r=(size-sw)/2,c=2*Math.PI*r,p=clamp(num(pct),0,100)/100,m=size/2;
  return '<div class="ring" style="width:'+size+'px;height:'+size+'px" role="img" aria-label="'+esc(label||"")+'"><svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" aria-hidden="true">'+
    '<circle class="trk" cx="'+m+'" cy="'+m+'" r="'+r+'" stroke-width="'+sw+'"/>'+
    (p>0?'<circle class="arc" cx="'+m+'" cy="'+m+'" r="'+r+'" stroke-width="'+sw+'" style="stroke:'+color+'" stroke-dasharray="'+(c*p).toFixed(2)+' '+c.toFixed(2)+'"/>':'')+
    '</svg><div class="ring-c">'+inner+'</div></div>';
}
function dc(state){
  var g=state==="rest"?I.moon:state==="done"?I.check:(state==="plan"||state==="now")?I.dumb:"";
  return '<span class="dc '+(state||"none")+'" aria-hidden="true">'+g+'</span>';
}
var pill=function(r){r=RATE_LABEL[r]?r:"okay";return '<span class="pill pill-'+r+'"><i>'+RI[r]+'</i>'+RATE_LABEL[r]+'</span>';};

/* ---------- state ---------- */
var DEFAULT_PROFILE={goal:"",kcal:2000,work:"",diet:"",schedule:["rest","rest","rest","rest","rest","rest","rest"],likes:[],likesText:"",avoid:"",meals:"3s",cook:"mid"};
var S={tab:"home",date:dayKey(Date.now()),mode:"pending",profile:clone(DEFAULT_PROFILE),profileState:"loading",
  meals:[],mealsState:"loading",plan:null,planLoading:true,planView:"intro",planState:"idle",planError:"",swap:null,planDay:dow(new Date()),
  caps:{loaded:false,images:false,slow:false},sheet:null};
var sample=null,db=null,root=null,sheetSeq=0,uid=null;
var MODS=[];

function cleanProfile(d){
  var p=Object.assign(clone(DEFAULT_PROFILE),d||{});
  var sc=Array.isArray(p.schedule)?p.schedule:[];
  p.schedule=DAYS.map(function(_,i){return labelOf(WORKOUTS,sc[i])?sc[i]:"rest";});
  p.likes=Array.isArray(p.likes)?p.likes.filter(function(x){return typeof x==="string";}).slice(0,12):[];
  p.kcal=clamp(num(p.kcal,2000)||2000,500,10000);
  ["likesText","avoid","goal","work","diet","meals","cook"].forEach(function(k){p[k]=str(p[k],200);});
  return p;
}

/* ---------- storage: private db space when available, else this device ---------- */
var LS="platecheck.v1.";
function lsGet(k,d){try{var v=localStorage.getItem(LS+k);return v?JSON.parse(v):d;}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(LS+k,JSON.stringify(v));return true;}catch(e){return false;}}
var saveTimer=null,saveChain=Promise.resolve(),planChain=Promise.resolve(),noteTimer=null;
function setNote(t,clear){var el=$("#saveNote");if(!el)return;el.textContent=t;clearTimeout(noteTimer);if(clear)noteTimer=setTimeout(function(){el.textContent="";},2400);}
function saveProfileSoon(){
  clearTimeout(saveTimer);setNote("Saving…");
  saveTimer=setTimeout(function(){
    var snap=clone(S.profile);
    if(S.mode==="db"){
      saveChain=saveChain.then(function(){return root.set(snap);}).then(function(){setNote("Saved",true);},function(){setNote("Couldn't save. Check your connection.");});
    }else{setNote(lsSet("profile",snap)?"Saved on this device":"Couldn't save",true);}
  },700);
}
function savePlan(){
  if(!S.plan)return;var snap=clone(S.plan);
  if(S.mode==="db"){
    planChain=planChain.then(function(){return root.collection("plans").doc("current").set(snap);}).catch(function(){toast("Couldn't save your plan. It's still on screen.");});
  }else{lsSet("plan",snap);}
}
function loadProfile(){
  S.profileState="loading";
  var done=false;
  var timer=setTimeout(function(){if(!done&&S.profileState==="loading"){S.profileState="unconfirmed";render();}},10000);
  if(S.mode==="db"){
    root.get().then(function(snap){
      done=true;clearTimeout(timer);
      if(snap.exists){S.profile=cleanProfile(snap.data());S.profileState="ready";}
      else if(snap.metadata&&snap.metadata.fromCache){S.profileState="unconfirmed";}
      else{S.profileState="ready";}
      render();
    },function(){done=true;clearTimeout(timer);S.profileState="unconfirmed";render();});
  }else{
    done=true;clearTimeout(timer);S.profile=cleanProfile(lsGet("profile",{}));S.profileState="ready";render();
  }
}
function loadMeals(){
  if(S.mode==="db"){
    var slow=setTimeout(function(){if(S.mealsState==="loading"){S.mealsState="slow";refresh("today");}},10000);
    root.collection("meals").orderBy("ts","desc").limit(500).onSnapshot(function(snap){
      clearTimeout(slow);
      S.meals=snap.docs.map(function(d){var o=d.data()||{};o.id=d.id;return o;});
      S.mealsState="ready";refresh("today");
    },function(){clearTimeout(slow);S.mealsState="error";refresh("today");});
  }else{S.meals=lsGet("meals",[]);S.mealsState="ready";refresh("today");}
}
function loadPlan(){
  function apply(p){
    if(p&&Array.isArray(p.options)){S.plan={options:p.options,chosen:p.chosen||null,days:Array.isArray(p.days)?p.days:[]};
      S.planView=S.plan.days.length?"week":(S.plan.options.length?"options":"intro");}
    S.planLoading=false;refresh("plan");
  }
  if(S.mode==="db"){root.collection("plans").doc("current").get().then(function(s){apply(s.exists?s.data():null);},function(){apply(null);});}
  else apply(lsGet("plan",null));
}
function addMeal(m){
  var id="m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  var meal=clone(m);meal.id=id;
  if(S.mode==="db")return root.collection("meals").doc(id).set(meal);
  S.meals=[meal].concat(S.meals);
  if(!lsSet("meals",S.meals))throw new Error("storage");
  return Promise.resolve();
}
function removeMeal(id){
  if(S.mode==="db")return root.collection("meals").doc(id).delete();
  S.meals=S.meals.filter(function(m){return m.id!==id;});lsSet("meals",S.meals);return Promise.resolve();
}

/* ---------- derived ---------- */
function mealsFor(k){return S.meals.filter(function(m){return m.day===k;}).sort(function(a,b){return a.ts-b.ts;});}
function sumMeals(ms){var t={cal:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0,sodium:0};
  ms.forEach(function(m){t.cal+=num(m.calories);t.protein+=num(m.protein);t.carbs+=num(m.carbs);t.fat+=num(m.fat);t.fiber+=num(m.fiber);t.sugar+=num(m.sugar);t.sodium+=num(m.sodium);});return t;}
function defaultMealType(){var h=new Date().getHours();return h<10?"breakfast":h<14?"lunch":h<17?"snack":h<21?"dinner":"snack";}
var toastTimer=null;
function toast(msg){var el=$("#toast");el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.hidden=true;},3800);}
function aiHost(){var K=window.PlateCheckKey;return K?K.info().host:"the AI";}
function copyFor(code,reason){
  var host=aiHost(),groq=window.PlateCheckKey&&window.PlateCheckKey.provider()==="groq";
  switch(code){
    case "no_key":return "Add your "+host+" API key in Setup first.";
    case "bad_key":return host+" rejected your API key. Check it in Setup and paste it again.";
    case "no_credit":return "Your Anthropic account has no credit left. Add credit in the Anthropic Console, then try again.";
    case "bad_model":return groq?"Groq doesn't offer the AI model this app asked for any more. The model names are at the top of ai.js.":"The AI model name in ai.js isn't available on your account. Update the names at the top of that file.";
    case "offline":return "Couldn't reach "+host+". Check your connection and try again.";
    case "sampling_disabled":case "capability_disabled":case "not_declared":case "capability_removed":return "Claude isn't available for your account here.";
    case "rate_limited":{
      if(groq){var gr=String(reason||"").split(":"),wait=gr[1]?" (about "+gr[1]+")":"";
        return gr[0]==="daily"?"You've used today's free Groq allowance. Try again later"+wait+", or switch to Claude in Setup.":"Groq's free plan is limited per minute. Wait a moment and try again"+wait+".";}
      return reason==="usage_limit"?"You've reached your Claude usage limit for now. Try again later.":"Too many requests at once. Wait a minute, then try again.";}
    case "session_expired":return "Your session expired. Reload the page and sign in again.";
    case "image_rejected":case "images_unavailable":return "That photo couldn't be read. Try a different one, or describe the meal instead.";
    case "refused":return "I couldn't assess that one. Try a clearer photo or describe it in words.";
    default:return "Something went wrong reading that. Try again, or add a few details.";
  }
}

/* ---------- shared label pieces ---------- */
function nrow(label,val,unit,dv,ind){var pct=dv?Math.round(val/dv*100)+"%":"";
  return '<div class="nrow'+(ind?' ind':'')+'"><span>'+label+' <b>'+fmt(val)+unit+'</b></span><span class="pct">'+pct+'</span></div>';}
function nutriRows(t){
  return '<div class="nhead">% Daily Value*</div>'+nrow("Total fat",t.fat,"g",DV.fat)+nrow("Carbohydrate",t.carbs,"g",DV.carbs)+
    nrow("Fiber",t.fiber,"g",DV.fiber,1)+nrow("Sugars",t.sugar,"g",0,1)+nrow("Protein",t.protein,"g",DV.protein)+nrow("Sodium",t.sodium,"mg",DV.sodium);}
function shareBlock(t){
  var kp=t.protein*4,kc=t.carbs*4,kf=t.fat*9,tot=kp+kc+kf;
  var pc=function(v){return tot?Math.round(v/tot*100):0;};
  var bar=tot?'<div class="share" role="img" aria-label="Share of calories: protein '+pc(kp)+' percent, carbs '+pc(kc)+' percent, fat '+pc(kf)+' percent">'+
    (kp?'<i class="p" style="flex:'+kp+'"></i>':'')+(kc?'<i class="c" style="flex:'+kc+'"></i>':'')+(kf?'<i class="f" style="flex:'+kf+'"></i>':'')+'</div>':'<div class="share empty"></div>';
  var leg='<ul class="legend"><li><span class="dot p"></span>Protein <b>'+fmt(t.protein)+' g</b>'+(tot?' · '+pc(kp)+'%':'')+'</li>'+
    '<li><span class="dot c"></span>Carbs <b>'+fmt(t.carbs)+' g</b>'+(tot?' · '+pc(kc)+'%':'')+'</li>'+
    '<li><span class="dot f"></span>Fat <b>'+fmt(t.fat)+' g</b>'+(tot?' · '+pc(kf)+'%':'')+'</li></ul>';
  return '<p class="eyebrow" style="margin-bottom:6px">Where the calories come from</p>'+bar+leg;
}

/* ---------- weekly chart ---------- */
function weekBlock(){
  var target=S.profile.kcal,today=new Date(),days=[],i;
  for(i=6;i>=0;i--){var d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-i),k=dayKey(d.getTime()),ms=mealsFor(k);
    days.push({k:k,d:d,cal:Math.round(sumMeals(ms).cal),n:ms.length});}
  var maxCal=Math.max.apply(null,days.map(function(x){return x.cal;}).concat([0]));
  var raw=Math.max(target*1.15,maxCal*1.08),step=raw<=3000?500:1000,yMax=Math.ceil(raw/step)*step;
  var W=320,H=158,L=38,R=8,T=16,B=24,pw=W-L-R,ph=H-T-B,slot=pw/7,bw=26;
  var y=function(v){return T+ph-v/yMax*ph;};
  var g="",v;
  for(v=0;v<=yMax;v+=step){g+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="'+(L-6)+'" y="'+(y(v)+3)+'" text-anchor="end">'+fmt(v)+'</text>';}
  var bars="";
  days.forEach(function(x,j){
    var cx=L+j*slot+slot/2,bx=cx-bw/2,sel=x.k===S.date,lab=DAYS[dow(x.d)];
    var full=x.d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})+": "+(x.n?fmt(x.cal)+" calories":"nothing logged");
    var shape="";
    if(x.cal>0){var by=y(x.cal),h=T+ph-by,r=Math.min(7,h);
      shape=h<=4?'<rect class="bar'+(sel?' on':'')+'" x="'+bx+'" y="'+by+'" width="'+bw+'" height="'+h+'"/>':
        '<path class="bar'+(sel?' on':'')+'" d="M'+bx+','+(T+ph)+'V'+(by+r)+'Q'+bx+','+by+' '+(bx+r)+','+by+'H'+(bx+bw-r)+'Q'+(bx+bw)+','+by+' '+(bx+bw)+','+(by+r)+'V'+(T+ph)+'Z"/>';
      if(sel)shape+='<text class="sel halo" x="'+cx+'" y="'+Math.max(10,by-4)+'" text-anchor="middle">'+fmt(x.cal)+'</text>';}
    bars+='<g role="button" tabindex="0" data-act="pick-day" data-day="'+x.k+'" aria-label="'+esc(full)+'"><title>'+esc(full)+'</title><rect class="hit" x="'+(cx-slot/2)+'" y="'+T+'" width="'+slot+'" height="'+(ph+B)+'"/>'+shape+
      '<text class="'+(sel?'sel':'')+'" x="'+cx+'" y="'+(H-8)+'" text-anchor="middle">'+lab+'</text></g>';
  });
  var ty=y(target);
  var tl='<line class="tgt" x1="'+L+'" x2="'+(W-R)+'" y1="'+ty+'" y2="'+ty+'"/><text class="halo" x="'+(L+6)+'" y="'+(ty-5)+'" text-anchor="start">Target '+fmt(target)+'</text>';
  var logged=days.filter(function(x){return x.n>0;}),avg=logged.length?Math.round(logged.reduce(function(s,x){return s+x.cal;},0)/logged.length):0;
  var rows=days.map(function(x){return '<tr><td>'+esc(x.d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"}))+'</td><td>'+x.n+'</td><td>'+(x.n?fmt(x.cal):"—")+'</td></tr>';}).join("");
  return '<section class="card stack"><div><h2 class="h2">Last 7 days</h2><p class="hint">'+(logged.length?'Average '+fmt(avg)+' kcal across '+logged.length+' logged '+(logged.length===1?'day':'days')+'. Tap a bar to open that day.':'Your daily calories show up here once you log meals.')+'</p></div>'+
    '<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Calories per day for the last 7 days">'+g+tl+bars+'</svg>'+
    '<details><summary>View as table</summary><table><thead><tr><th>Day</th><th>Meals</th><th>Calories</th></tr></thead><tbody>'+rows+'</tbody></table></details></section>';
}

/* ---------- Today ---------- */
function mealRow(m){
  var th=safeImg(m.thumb);
  return '<li><button type="button" class="meal" data-act="open-meal" data-id="'+esc(m.id)+'"><span class="thumb">'+(th?'<img alt="" src="'+th+'">':I.plate)+'</span>'+
    '<span class="meal-main"><strong>'+esc(m.name)+'</strong><span class="meta">'+esc(labelOf(MEAL_TYPES,m.type)||"Meal")+' · '+esc(timeOf(m.ts))+'</span></span>'+
    '<span class="meal-side"><b>'+fmt(m.calories)+' <small>kcal</small></b>'+pill(m.rating)+'</span></button></li>';
}
function exampleCard(){
  return '<section class="card example stack"><p class="eyebrow">Example, not your data</p>'+
    '<div class="row-between"><div><h3 class="h3">Chicken burrito bowl</h3><span class="meta">What a snap gives you</span></div><b style="font-size:20px">640 kcal</b></div>'+
    pill("good")+'<p style="margin:0">Lean protein and plenty of fiber. Sodium runs a bit high from the sauces.</p>'+
    '<div class="swp"><div><span class="arrow">White rice → brown rice or cauliflower rice</span><br><span class="why">Slower energy release, about 60 fewer calories.</span></div></div>'+
    '<p class="hint">Tap the camera button to log your first one.</p></section>';
}
function modDay(k){var r={};MODS.forEach(function(m){if(m&&m.dayInfo){try{Object.assign(r,m.dayInfo(k)||{});}catch(e){}}});return r;}
function weekStrip(){
  var mon=addDays(S.date,-dow(keyDate(S.date))),today=dayKey(Date.now()),P=S.profile,h="";
  var hasSched=P.schedule.some(function(x){return x!=="rest";});
  for(var i=0;i<7;i++){
    var k=addDays(mon,i),dt=keyDate(k),sch=P.schedule[i],train=!!sch&&sch!=="rest",fut=k>today,n=mealsFor(k).length;
    var st=modDay(k).done?"done":(train?(k===today?"now":"plan"):(hasSched?"rest":""));
    h+='<button type="button" class="day" data-act="pick-day" data-day="'+k+'" aria-pressed="'+(k===S.date)+'" aria-label="'+esc(dt.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})+(n?", "+n+(n===1?" meal":" meals")+" logged":"")+(train?", "+(labelOf(WORKOUTS,sch)||"workout"):""))+'"'+(fut?' disabled':'')+'>'+DAYS[i]+'<b>'+dt.getDate()+'</b>'+dc(st)+'<i class="ml'+(n?' on':'')+'"></i></button>';
  }
  return '<div class="days" role="group" aria-label="This week">'+h+'</div>';
}
function modCards(){var h="";MODS.forEach(function(m){if(m&&m.todayCard){try{h+=m.todayCard(S.date)||"";}catch(e){}}});return h;}
function renderToday(){
  var el=$("#view-today"),P=S.profile,ms=mealsFor(S.date),t=sumMeals(ms),target=P.kcal;
  var d=keyDate(S.date),isToday=S.date===dayKey(Date.now()),hasSched=P.schedule.some(function(x){return x!=="rest";});
  var wk=labelOf(WORKOUTS,P.schedule[dow(d)]);
  var sub=d.toLocaleDateString("en-US",{month:"long",day:"numeric"})+(hasSched?" · "+wk+" day":"");
  var rem=target-t.cal,over=rem<0,pct=clamp(t.cal/target*100,0,100);
  var h='<div class="datebar"><div><h1 class="h1">'+(isToday?"Today":esc(d.toLocaleDateString("en-US",{weekday:"long"})))+'</h1><p class="sub">'+esc(sub)+'</p></div>'+
    '<div class="datebtns"><button type="button" class="icon-btn" data-act="day-prev" aria-label="Previous day">'+I.prev+'</button>'+
    '<button type="button" class="icon-btn" data-act="day-next" aria-label="Next day"'+(isToday?' disabled':'')+'>'+I.next+'</button></div></div>';
  h+=weekStrip();
  if(!isToday)h+='<button type="button" class="link" data-act="day-today" style="align-self:flex-start">Back to today</button>';
  h+='<section class="label" aria-label="Totals"><div class="label-top"><span class="label-title">Totals</span><span class="label-note">'+ms.length+(ms.length===1?' meal':' meals')+' logged</span></div><div class="thick"></div>'+
    '<div class="ringrow">'+ring(pct,132,13,over?"var(--warn)":"var(--s1)",'<span class="hero-n">'+fmt(t.cal)+'</span><span class="ring-u">kcal</span>',fmt(t.cal)+' of '+fmt(target)+' calories')+
    '<div class="ringside"><p class="side-n">'+fmt(Math.abs(rem))+'</p><p class="side-l">'+(over?'kcal over your target':'kcal left today')+'</p><p class="side-l">Target '+fmt(target)+'</p></div></div><div class="mid"></div>'+
    shareBlock(t)+'<div class="thin"></div>'+nutriRows(t)+'<p class="fine">* Percent of a daily reference for a 2,000-calorie diet.</p></section>';
  if(S.caps.images)h+='<div class="btn-row"><button type="button" class="btn" data-act="upload">Upload a photo</button><button type="button" class="btn" data-act="type-meal">Type a meal instead</button></div>';
  else h+='<div class="btn-row"><button type="button" class="btn" data-act="type-meal">Type a meal</button></div>';
  if(S.mealsState==="loading"){h+='<section class="card stack"><span class="skel" style="width:60%"></span><span class="skel" style="width:90%"></span><span class="skel" style="width:75%"></span></section>';}
  else if(S.mealsState==="error"){h+='<div class="err">Couldn\'t load your saved meals. Meals you add now may not show up until the connection returns.</div>';}
  else{
    if(S.mealsState==="slow")h+='<p class="hint">Still connecting to your saved meals…</p>';
    if(ms.length)h+='<section class="card"><h2 class="h2">'+(isToday?"Eaten today":"Eaten this day")+'</h2><ul class="meals">'+ms.map(mealRow).join("")+'</ul></section>';
    else h+=exampleCard();
  }
  h+=modCards()+weekBlock();
  h+='<p class="fine">Calories and nutrients from a photo are estimates, usually in the right range but not exact. This is general nutrition information, not medical advice.</p>';
  el.innerHTML=h;
}

/* ---------- Setup ---------- */
function themeCard(){
  var T=window.PlateCheckTheme;if(!T)return "";var cur=T.pref();
  return '<section class="card stack"><h2 class="h2">Appearance</h2><p class="hint">Dark is easier on the eyes at night. Light is easier to read in sunlight.</p>'+
    '<div class="chips" role="group" aria-label="Appearance">'+[["dark","Dark"],["light","Light"],["system","Match my phone"]].map(function(x){
      return '<button type="button" class="chip" aria-pressed="'+(cur===x[0])+'" data-act="theme" data-val="'+x[0]+'">'+x[1]+'</button>';}).join("")+'</div></section>';
}
function chipGroup(field,list,multi){
  var cur=S.profile[field];
  return '<div class="chips" role="group">'+list.map(function(x){var v=Array.isArray(x)?x[0]:x,l=Array.isArray(x)?x[1]:x,on=multi?cur.indexOf(v)>-1:cur===v;
    return '<button type="button" class="chip" aria-pressed="'+on+'" data-act="set" data-field="'+field+'" data-val="'+esc(v)+'" data-multi="'+(multi?1:0)+'">'+esc(l)+'</button>';}).join("")+'</div>';
}
function keyCard(){
  var K=window.PlateCheckKey;if(!K)return "";var has=K.has(),I=K.info();
  var chips=K.list().map(function(p){return '<button type="button" class="chip" aria-pressed="'+(p.id===I.id)+'" data-act="provider" data-val="'+p.id+'">'+esc(p.label)+(p.hasKey?' · key saved':'')+'</button>';}).join("");
  return '<section class="card stack"><h2 class="h2">AI connection</h2><p class="hint">Pick the AI that reads your meals and builds your plans. Each one uses your own key, stored only on this phone and sent only to that provider.</p>'+
    '<div class="chips" role="group" aria-label="AI provider">'+chips+'</div>'+
    '<p class="hint">'+esc(I.blurb)+'</p>'+
    '<div class="field"><label for="apiKey">'+esc(I.host)+' API key</label><input id="apiKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+(has?'Saved. Paste a new key to replace it':esc(I.placeholder))+'"></div>'+
    '<p class="hint">Get a key at <a class="link" href="'+esc(I.url)+'" target="_blank" rel="noopener">'+esc(I.where)+'</a>. It is shown only once, so copy it right away.</p>'+
    '<div class="btn-row"><button type="button" class="btn primary" data-act="save-key">Save key</button>'+(has?'<button type="button" class="btn" data-act="clear-key">Remove key</button>':'')+'</div></section>';
}
function renderSetup(){
  var el=$("#view-setup"),P=S.profile;
  if(S.profileState!=="ready"){
    el.innerHTML='<h1 class="h1">Make it<em class="hl-b">yours.</em></h1>'+(S.profileState==="loading"?
      '<section class="card stack"><p class="hint">'+(S.caps.slow?'Taking longer than usual to connect…':'Loading your saved setup…')+'</p><span class="skel" style="width:70%"></span><span class="skel" style="width:90%"></span></section>':
      '<section class="card stack"><p style="margin:0">Couldn\'t confirm your saved setup, so editing is paused to avoid overwriting it.</p><button type="button" class="btn primary" data-act="retry-profile">Try again</button></section>')+themeCard();
    return;
  }
  var sched=DAYS.map(function(dn,i){return '<div class="sched"><label class="lbl" for="sc'+i+'">'+dn+'</label><select id="sc'+i+'" data-sched="'+i+'">'+
    WORKOUTS.map(function(w){return '<option value="'+w[0]+'"'+(P.schedule[i]===w[0]?' selected':'')+'>'+esc(w[1])+'</option>';}).join("")+'</select></div>';}).join("");
  el.innerHTML='<div><h1 class="h1">Dial in<em class="hl-g">your game plan.</em></h1><p class="lede">The more this knows about your day, the better the ratings and meal plans fit.</p></div>'+keyCard()+themeCard()+
    '<section class="card stack"><h2 class="h2">Goal</h2>'+chipGroup("goal",GOALS)+
    '<div class="field"><label for="kcal">Daily calorie target</label><input id="kcal" type="number" inputmode="numeric" min="500" max="10000" step="50" value="'+esc(P.kcal)+'"><p class="hint">2,000 is the usual reference. Use the number your doctor or dietitian gave you, if you have one.</p></div></section>'+
    '<section class="card stack"><h2 class="h2">Your work</h2><p class="hint">What a typical workday asks of your body.</p>'+chipGroup("work",WORK_TYPES)+'</section>'+
    '<section class="card stack"><h2 class="h2">Workouts this week</h2><p class="hint">Plans put more fuel around training days.</p>'+sched+'</section>'+
    '<section class="card stack"><h2 class="h2">Food you like</h2><div class="field"><span class="lbl">Eating style</span>'+chipGroup("diet",DIETS)+'</div>'+
    '<div class="field"><span class="lbl">Cuisines you enjoy</span>'+chipGroup("likes",CUISINES,true)+'</div>'+
    '<div class="field"><label for="likesText">Other foods you love</label><input id="likesText" type="text" maxlength="200" value="'+esc(P.likesText)+'" placeholder="e.g. lentils, salmon, paneer, berries"></div>'+
    '<div class="field"><label for="avoid">Allergies or foods to avoid</label><input id="avoid" type="text" maxlength="200" value="'+esc(P.avoid)+'" placeholder="e.g. peanuts, shellfish, mushrooms"></div>'+
    '<div class="field"><span class="lbl">Meals per day</span>'+chipGroup("meals",MEALS_PER)+'</div>'+
    '<div class="field"><span class="lbl">Time you have to cook</span>'+chipGroup("cook",COOK)+'</div></section>'+
    '<p class="fine">Your meals and setup are saved only on this phone. Photos are sent to '+esc(aiHost())+' for analysis and only a small thumbnail is kept.</p>';
}

/* ---------- photo prep ---------- */
function loadImg(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();
  im.onload=function(){res(im);};im.onerror=function(){rej(new Error("decode"));};im.src=u;});}
async function prepareImage(file){
  var bmp;
  try{bmp=await createImageBitmap(file,{imageOrientation:"from-image"});}catch(e){bmp=await loadImg(file);}
  var w=bmp.width||bmp.naturalWidth,h=bmp.height||bmp.naturalHeight;
  if(!w||!h)throw new Error("size");
  function draw(max){var s=Math.min(1,max/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);return c;}
  var blob=await new Promise(function(r){draw(1280).toBlob(r,"image/jpeg",0.85);});
  if(!blob)throw new Error("encode");
  return {blob:blob,preview:draw(720).toDataURL("image/jpeg",0.72),thumb:draw(144).toDataURL("image/jpeg",0.6)};
}

/* ---------- prompt + normalizing ---------- */
function profileLine(){
  var P=S.profile,k=dayKey(Date.now()),wk=labelOf(WORKOUTS,P.schedule[dow(new Date())]),tm=mealsFor(k),tt=sumMeals(tm);
  return ["goal: "+(labelOf(GOALS,P.goal)||"not specified"),"typical workday: "+(labelOf(WORK_TYPES,P.work)||"not specified"),
    "today's activity: "+(wk||"unknown")+" day","eating style: "+(labelOf(DIETS,P.diet)||"no rules"),
    "avoid or allergic to: "+(str(P.avoid,200)||"nothing listed"),"daily calorie target: "+P.kcal,
    "already eaten today: "+Math.round(tt.cal)+" kcal in "+tm.length+" meals"].join("; ");
}
function buildMealPrompt(sh){
  var hasPhoto=!!sh.photo,note=str(sh.note,500);
  return "You are a practical, non-judgmental nutrition coach inside a meal-logging app. "+
  (hasPhoto?"Look at the attached photo and estimate what the person is eating or drinking. ":"Estimate what the person describes below. ")+"\n"+
  "Person: "+profileLine()+".\n"+"Notes from the person: "+(note||"none")+".\n"+
  "Rules: estimate portions from visual cues (plate size, utensils, packaging) and state your assumptions. Give a calorie range to show honest uncertainty. "+
  "\"effects\" are general nutrition effects only (energy, fullness, blood sugar swings, recovery after training, sodium and water retention). No diagnosis, no medical claims, no shaming. "+
  "If something they listed as an allergy or avoid item appears in the meal, say so first in the verdict. "+
  "\"swaps\" are 1 to 3 realistic swaps that stay close to what they chose (same cuisine and format), each with its approximate calorie change. If the meal is already good, keep the swaps to one optional upgrade. "+
  "\"score\" is 1 to 10 for how well this meal supports their goal today. "+
  (hasPhoto?"If the image shows no food or drink, set isFood to false and explain briefly in verdict.\n":"")+
  "Reply with only one JSON object, no other text:\n"+
  '{"isFood":true,"mealName":"short name","mealType":"breakfast|lunch|dinner|snack|drink","items":[{"name":"","portion":"","calories":0}],"calories":0,"calorieLow":0,"calorieHigh":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"sugar":0,"sodium":0,"score":7,"rating":"good|okay|limit","verdict":"one plain sentence","effects":[{"title":"","detail":"under 20 words","tone":"good|watch"}],"swaps":[{"from":"","to":"","why":"","calorieChange":0}],"assumptions":"one sentence"}\n'+
  "Units: calories in kcal, protein/carbs/fat/fiber/sugar in grams, sodium in mg. effects has 2 to 4 items.";
}
function normalizeMeal(r){
  var o=(r&&typeof r==="object"&&!Array.isArray(r))?r:{};
  var items=(Array.isArray(o.items)?o.items:[]).slice(0,10).map(function(i){i=i||{};return {name:str(i.name,60),portion:str(i.portion,50),calories:Math.max(0,Math.round(num(i.calories)))};}).filter(function(i){return i.name;});
  var cal=Math.round(num(o.calories));if(!cal&&items.length)cal=items.reduce(function(s,i){return s+i.calories;},0);
  var g=function(k){return Math.max(0,Math.round(num(o[k])));};
  var score=clamp(Math.round(num(o.score,5)),1,10);
  var rating=(o.rating==="good"||o.rating==="okay"||o.rating==="limit")?o.rating:(score>=7?"good":score>=4?"okay":"limit");
  var effects=(Array.isArray(o.effects)?o.effects:[]).slice(0,4).map(function(e){e=e||{};return {title:str(e.title,40),detail:str(e.detail,170),tone:e.tone==="watch"?"watch":"good"};}).filter(function(e){return e.title||e.detail;});
  var swaps=(Array.isArray(o.swaps)?o.swaps:[]).slice(0,3).map(function(s){s=s||{};return {from:str(s.from,60),to:str(s.to,90),why:str(s.why,170),change:Math.round(num(s.calorieChange))};}).filter(function(s){return s.from||s.to;});
  var low=Math.round(num(o.calorieLow,cal*0.85)),high=Math.round(num(o.calorieHigh,cal*1.15));
  return {isFood:o.isFood!==false&&(cal>0||items.length>0),name:str(o.mealName,70)||"Meal",type:o.mealType==="drink"?"drink":"",
    calories:cal,low:Math.min(low,cal),high:Math.max(high,cal),protein:g("protein"),carbs:g("carbs"),fat:g("fat"),fiber:g("fiber"),sugar:g("sugar"),sodium:g("sodium"),
    score:score,rating:rating,verdict:str(o.verdict,230),effects:effects,swaps:swaps,items:items,assumptions:str(o.assumptions,260)};
}

/* ---------- sheet ---------- */
function openSheet(init){S.sheet=Object.assign({id:++sheetSeq,stage:"describe",photo:null,note:"",result:null,mealType:"",error:"",ctl:null,saved:false,confirm:false},init);renderSheet();
  var s=$(".sheet");if(s)s.focus();}
function closeSheet(){var sh=S.sheet;if(sh&&sh.ctl&&sh.stage==="analyzing")sh.ctl.abort();S.sheet=null;renderSheet();var f=$("#fab");if(f&&!$("#fabWrap").hidden)f.focus();}
function resultBody(sh){
  var a=sh.result,img=sh.photo?sh.photo.preview:safeImg(a.thumb),h="";
  if(img)h+='<img class="photo" alt="Your meal" src="'+img+'" style="'+(sh.photo?'':'max-height:150px')+'">';
  var rc=a.rating==="good"?"var(--good)":a.rating==="okay"?"var(--warn)":"var(--bad)";
  h+='<div class="scorebox">'+ring(a.score*10,88,10,rc,'<span class="ring-n" style="font-size:28px">'+a.score+'</span><span class="ring-u">of 10</span>',a.score+' out of 10 for your goal')+
    '<div class="stack" style="gap:8px;align-items:flex-start">'+pill(a.rating)+'<span class="score">for your goal</span></div></div><p class="verdict">'+esc(a.verdict||"")+'</p>';
  h+='<section class="label" aria-label="Estimated nutrition"><div class="label-top"><span class="label-title">This meal</span><span class="label-note">Estimated from your '+(sh.photo||a.thumb?'photo':'description')+'</span></div><div class="thick"></div>'+
    '<div class="hero"><span class="hero-n">'+fmt(a.calories)+'</span><span class="hero-u">kcal</span></div><p class="range">Likely between '+fmt(a.low)+' and '+fmt(a.high)+'</p><div class="mid"></div>'+
    shareBlock(a)+'<div class="thin"></div>'+nutriRows(a)+'<p class="fine">* Percent of a daily reference for a 2,000-calorie diet.</p></section>';
  if(a.effects.length)h+='<section class="card"><h2 class="h2">What it does for your body</h2><ul class="fx">'+a.effects.map(function(e){
    return '<li class="'+e.tone+'"><span class="ic">'+(e.tone==="watch"?I.bang:I.check)+'</span><div><b>'+esc(e.title)+'</b><span>'+esc(e.detail)+'</span></div></li>';}).join("")+'</ul></section>';
  if(a.swaps.length)h+='<section class="card"><h2 class="h2">Try instead</h2><div class="swp">'+a.swaps.map(function(s){
    return '<div><span class="arrow">'+esc(s.from)+' → '+esc(s.to)+(s.change?' ('+(s.change>0?'+':'−')+Math.abs(s.change)+' kcal)':'')+'</span><br><span class="why">'+esc(s.why)+'</span></div>';}).join("")+'</div></section>';
  if(a.items.length)h+='<details class="card"><summary>What I saw</summary><ul class="items">'+a.items.map(function(i){
    return '<li><span>'+esc(i.name)+(i.portion?' <span class="meta">· '+esc(i.portion)+'</span>':'')+'</span><b>'+fmt(i.calories)+'</b></li>';}).join("")+'</ul>'+(a.assumptions?'<p class="hint" style="margin-top:8px">'+esc(a.assumptions)+'</p>':'')+'</details>';
  if(!sh.saved){
    h+='<div class="field"><span class="lbl">Count it as</span><div class="chips" role="group">'+MEAL_TYPES.map(function(m){
      return '<button type="button" class="chip" data-act="mt" data-val="'+m[0]+'" aria-pressed="'+(sh.mealType===m[0])+'">'+m[1]+'</button>';}).join("")+'</div></div>';
    h+='<details class="card"><summary>Not quite right? Add details</summary><div class="field" style="margin-top:8px"><label for="note">What should I know?</label><textarea id="note" maxlength="500" placeholder="e.g. it was two cups, dressing on the side, made with butter">'+esc(sh.note)+'</textarea><button type="button" class="btn" data-act="sheet-run">Re-check</button></div></details>';
  }
  return h;
}
function renderSheet(){
  var rt=$("#sheetRoot"),sh=S.sheet;
  if(!sh){rt.innerHTML="";document.body.style.overflow="";return;}
  document.body.style.overflow="hidden";
  var title="Add a meal",body="",bar="";
  if(sh.stage==="describe"){
    body='<p class="hint">Describe what is on the plate, with portions if you know them.</p><div class="field"><label for="note">What did you eat or drink?</label><textarea id="note" maxlength="500" placeholder="e.g. two scrambled eggs, buttered toast, large coffee with cream">'+esc(sh.note)+'</textarea></div>';
    bar='<button type="button" class="btn" data-act="sheet-close">Cancel</button><button type="button" class="btn primary" id="runBtn" data-act="sheet-run"'+(sh.note.trim()?'':' disabled')+'>Estimate nutrition</button>';
  }else if(sh.stage==="analyzing"){
    title="Reading your meal";
    body=(sh.photo?'<img class="photo" alt="Your meal" src="'+sh.photo.preview+'">':(sh.note?'<p class="verdict">'+esc(sh.note)+'</p>':''))+
      '<div class="stack" aria-live="polite"><span class="skel" style="width:55%;height:22px"></span><span class="skel" style="width:95%"></span><span class="skel" style="width:80%"></span><span class="skel" style="width:88%"></span><p class="hint">'+(!sh.ctl?'Preparing your photo…':'Estimating calories and nutrients. This can take up to a minute.')+'</p></div>';
    bar='<button type="button" class="btn" data-act="sheet-stop">Stop</button>';
  }else if(sh.stage==="error"){
    title="Couldn't read that";
    body=(sh.photo?'<img class="photo" alt="Your meal" src="'+sh.photo.preview+'">':'')+'<div class="err">'+esc(sh.error)+'</div>';
    bar='<button type="button" class="btn" data-act="sheet-close">Close</button>'+(sh.noRetry?'':'<button type="button" class="btn primary" data-act="sheet-run">Try again</button>');
  }else{
    title=sh.result.name;body=resultBody(sh);
    if(sh.saved){bar=sh.confirm?'<button type="button" class="btn" data-act="sheet-keep">Keep it</button><button type="button" class="btn primary" data-act="sheet-delete">Yes, remove</button>':
      '<button type="button" class="btn" data-act="sheet-close">Close</button><button type="button" class="btn" data-act="sheet-confirm">Remove from log</button>';}
    else bar='<button type="button" class="btn" data-act="sheet-close">Discard</button><button type="button" class="btn primary" data-act="sheet-save">Add to today</button>';
  }
  rt.innerHTML='<div class="back" data-act="backdrop"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1">'+
    '<div class="sheet-head"><h2 class="h2" id="sheetTitle">'+esc(title)+'</h2><button type="button" class="icon-btn" data-act="sheet-close" aria-label="Close">'+I.close+'</button></div>'+
    '<div class="sheet-in">'+body+'</div><div class="sheet-bar">'+bar+'</div></div></div>';
  var s=$(".sheet");if(s&&sh.stage!=="describe")s.focus();
}

/* ---------- analysis flow ---------- */
async function runAnalysis(){
  var sh=S.sheet;if(!sh)return;
  if(!sample){sh.stage="error";sh.error="Meal analysis isn't available in this view.";sh.noRetry=true;renderSheet();return;}
  sh.stage="analyzing";sh.error="";sh.ctl=new AbortController();renderSheet();
  var opts={signal:sh.ctl.signal,modelTier:"default"};if(sh.photo)opts.images=sh.photo.blob;
  try{
    var r=await sample.json(buildMealPrompt(sh),opts);
    if(S.sheet!==sh)return;
    var a=normalizeMeal(r);
    if(!a.isFood){sh.stage="error";sh.noRetry=true;sh.error=a.verdict||"I couldn't see food or a drink there. Try another photo.";}
    else{sh.result=a;sh.stage="result";sh.mealType=a.type==="drink"?"drink":(sh.mealType||defaultMealType());}
  }catch(e){
    if(S.sheet!==sh)return;
    if(e&&e.code==="cancelled"){if(sh.result){sh.stage="result";}else{sh.stage=sh.photo?"error":"describe";sh.error="Stopped. You can try again whenever you like.";}}
    else{sh.error=copyFor(e&&e.code,e&&e.reason);if(sh.result){sh.stage="result";toast(sh.error);}else sh.stage="error";}
  }
  sh.ctl=null;renderSheet();
}
async function startPhoto(file){
  openSheet({stage:"analyzing"});var sh=S.sheet;
  try{
    var p=await prepareImage(file);
    if(S.sheet!==sh)return;
    sh.photo=p;runAnalysis();
  }catch(e){if(S.sheet===sh){S.sheet=null;renderSheet();}toast("Couldn't read that photo. Try a JPEG or PNG, or describe the meal instead.");}
}
async function saveMeal(){
  var sh=S.sheet;if(!sh||!sh.result)return;
  var a=sh.result,ts=Date.now();
  var meal={ts:ts,day:dayKey(ts),type:sh.mealType||defaultMealType(),name:a.name,calories:a.calories,low:a.low,high:a.high,protein:a.protein,carbs:a.carbs,fat:a.fat,fiber:a.fiber,sugar:a.sugar,sodium:a.sodium,
    score:a.score,rating:a.rating,verdict:a.verdict,effects:a.effects,swaps:a.swaps,items:a.items,assumptions:a.assumptions,thumb:sh.photo?sh.photo.thumb:""};
  try{await addMeal(meal);S.sheet=null;renderSheet();S.date=dayKey(ts);S.tab="today";render();window.scrollTo(0,0);toast("Added to today");}
  catch(e){toast("Couldn't save that meal. Try again.");}
}

/* ---------- plan: prompts ---------- */
function setupSummary(){
  var P=S.profile,sched=DAYS.map(function(d,i){return d+": "+(labelOf(WORKOUTS,P.schedule[i])||"Rest");}).join(", ");
  var likes=P.likes.concat(P.likesText?[str(P.likesText,200)]:[]).join(", ")||"no stated preference";
  return ["Goal: "+(labelOf(GOALS,P.goal)||"not specified"),"Typical workday: "+(labelOf(WORK_TYPES,P.work)||"not specified"),
    "Weekly workouts: "+sched,"Eating style: "+(labelOf(DIETS,P.diet)||"no rules"),"Foods and cuisines they like: "+likes,
    "Must avoid (allergies, dislikes): "+(str(P.avoid,200)||"nothing listed"),"Daily calorie target: about "+P.kcal+" kcal",
    "Meals per day: "+(labelOf(MEALS_PER,P.meals)||"3 meals + snacks"),"Time to cook: "+(labelOf(COOK,P.cook)||"30 to 45 min")].join("\n");
}
function buildOptionsPrompt(){
  return "You are a practical nutrition coach designing weekly meal plans inside an app. The person:\n"+setupSummary()+"\n\n"+
  "Offer exactly three alternative weekly eating approaches for them to choose between. They must differ in how the week is organized (for example batch-cook and reuse, quick no-cook assembly, or one hearty cooked dinner a day), not only in ingredients. "+
  "All three must respect the cuisines they like, their eating style and foods to avoid, and match energy to their workday and training days (more fuel and carbs around workouts, lighter on rest days). No medical advice.\n"+
  "Reply with only a JSON array of 3 objects, no other text:\n"+
  '[{"name":"2 to 4 word name","approach":"one sentence on how the week works","fits":"1 or 2 sentences linking it to their work and workouts","restKcal":0,"trainKcal":0,"protein":0,"sampleDay":[{"slot":"Breakfast","meal":"..."},{"slot":"Lunch","meal":"..."},{"slot":"Dinner","meal":"..."},{"slot":"Snack","meal":"..."}],"keyFoods":["...","...","..."],"prep":"how much time it takes"}]\n'+
  "restKcal and trainKcal are average daily calories on rest and workout days. protein is grams per day.";
}
function buildWeekPrompt(o){
  return "Build the full 7-day meal plan for this person using the approach below.\nThe person:\n"+setupSummary()+"\n\nApproach: \""+o.name+"\": "+o.approach+" "+o.prep+"\n"+
  "Write exactly 7 lines, Monday to Sunday. Each line is one complete JSON object and nothing else, with no code fences and no blank lines:\n"+
  '{"day":"Mon","note":"one short tip about timing food around that day\'s workout or work","meals":[{"slot":"Breakfast","name":"short meal name","detail":"main ingredients with portions","kcal":0,"protein":0}]}\n'+
  "Include the meals and snacks their meals-per-day setting asks for. On workout days add or adjust a meal or snack for before or after training. Aim for about "+(o.trainKcal||S.profile.kcal)+" kcal on workout days and "+(o.restKcal||S.profile.kcal)+" on rest days. "+
  "Reuse ingredients across days so shopping stays short. Use only foods that fit their eating style and avoid list.";
}
function buildSwapPrompt(di,m){
  var day=S.plan.days[di],tot=day.meals.reduce(function(s,x){return s+x.kcal;},0);
  return "Suggest 3 alternatives for one meal in a weekly plan. Keep calories within about 10% of "+m.kcal+" and protein similar. The alternatives must fit the person's eating style and avoid list.\nThe person:\n"+setupSummary()+
  "\n\nMeal to replace: "+m.slot+": "+m.name+" ("+m.detail+") on a "+(labelOf(WORKOUTS,S.profile.schedule[di])||"Rest")+" day. The day totals about "+tot+" kcal.\n"+
  'Reply with only a JSON array of 3 objects: [{"name":"","detail":"main ingredients with portions","kcal":0,"protein":0}]';
}
function normMeal(m,slot){m=m||{};return {slot:slot||str(m.slot,24)||"Meal",name:str(m.name,80),detail:str(m.detail,150),kcal:Math.max(0,Math.round(num(m.kcal))),protein:Math.max(0,Math.round(num(m.protein)))};}
function normalizeOptions(r){
  var arr=Array.isArray(r)?r:(r&&Array.isArray(r.options)?r.options:[]);
  return arr.slice(0,3).map(function(o,i){o=o||{};
    return {id:"abc".charAt(i),name:str(o.name,40),approach:str(o.approach,220),fits:str(o.fits,260),restKcal:Math.round(num(o.restKcal)),trainKcal:Math.round(num(o.trainKcal)),protein:Math.round(num(o.protein)),
      sampleDay:(Array.isArray(o.sampleDay)?o.sampleDay:[]).slice(0,6).map(function(s){s=s||{};return {slot:str(s.slot,24),meal:str(s.meal,100)};}).filter(function(s){return s.meal;}),
      keyFoods:(Array.isArray(o.keyFoods)?o.keyFoods:[]).slice(0,5).map(function(f){return str(f,30);}).filter(Boolean),prep:str(o.prep,140)};
  }).filter(function(o){return o.name&&o.approach;});
}
function normDay(o){
  if(!o||!Array.isArray(o.meals))return null;
  var meals=o.meals.slice(0,7).map(function(m){return normMeal(m);}).filter(function(m){return m.name;});
  return meals.length?{note:str(o.note,170),meals:meals}:null;
}

/* ---------- plan: actions ---------- */
function refresh(tab){if(S.tab===tab||(S.tab==="home"&&tab==="today"))render();}
async function planOptions(){
  if(!sample){toast("Meal plans aren't available in this view.");return;}
  S.planState="options";S.planError="";S.planCtl=new AbortController();refresh("plan");
  try{
    var r=await sample.json(buildOptionsPrompt(),{signal:S.planCtl.signal,modelTier:"default",cache:false});
    var opts=normalizeOptions(r);
    if(!opts.length)throw {code:"invalid_json"};
    S.plan={options:opts,chosen:S.plan?S.plan.chosen:null,days:S.plan?S.plan.days:[]};S.planView="options";savePlan();
  }catch(e){if(!e||e.code!=="cancelled")S.planError=copyFor(e&&e.code,e&&e.reason);}
  S.planState="idle";S.planCtl=null;refresh("plan");
}
async function buildWeek(id){
  var opt=S.plan&&S.plan.options.filter(function(o){return o.id===id;})[0];if(!opt||!sample)return;
  S.plan.chosen=opt;S.plan.days=[];S.planView="week";S.planState="building";S.planError="";S.swap=null;S.planCtl=new AbortController();refresh("plan");
  var pending="";
  function eat(line){line=line.trim();if(line.charAt(0)!=="{")return;var o;try{o=JSON.parse(line);}catch(e){return;}
    var d=normDay(o);if(d&&S.plan.days.length<7){S.plan.days.push(d);refresh("plan");}}
  try{
    await sample(buildWeekPrompt(opt),{signal:S.planCtl.signal,modelTier:"default",cache:false,onText:function(u){var lines=(pending+u.delta).split("\n");pending=lines.pop();lines.forEach(eat);}});
    eat(pending);
  }catch(e){if(!e||e.code!=="cancelled")S.planError=copyFor(e&&e.code,e&&e.reason);}
  S.planState="idle";S.planCtl=null;
  if(S.plan.days.length<7&&!S.planError)S.planError="Only "+S.plan.days.length+" of 7 days came through. Build the week again to finish it.";
  if(S.plan.days.length)savePlan();
  refresh("plan");
}
async function swapMeal(di,mi){
  var day=S.plan&&S.plan.days[di],m=day&&day.meals[mi];if(!m||!sample)return;
  var sw={day:di,m:mi,state:"loading",alts:[],error:""};S.swap=sw;S.swapCtl=new AbortController();refresh("plan");
  try{
    var r=await sample.json(buildSwapPrompt(di,m),{signal:S.swapCtl.signal,modelTier:"quick",cache:false});
    if(S.swap!==sw)return;
    var alts=(Array.isArray(r)?r:[]).slice(0,3).map(function(x){return normMeal(x,m.slot);}).filter(function(x){return x.name;});
    if(!alts.length)throw {code:"invalid_json"};
    sw.alts=alts;sw.state="ready";
  }catch(e){if(S.swap!==sw)return;if(e&&e.code==="cancelled")S.swap=null;else{sw.state="error";sw.error=copyFor(e&&e.code,e&&e.reason);}}
  refresh("plan");
}

/* ---------- plan: render ---------- */
function optionCard(o){
  var stats=[];if(o.trainKcal)stats.push('<div><b>'+fmt(o.trainKcal)+'</b><span>kcal on workout days</span></div>');
  if(o.restKcal)stats.push('<div><b>'+fmt(o.restKcal)+'</b><span>kcal on rest days</span></div>');if(o.protein)stats.push('<div><b>'+fmt(o.protein)+' g</b><span>protein a day</span></div>');
  return '<article class="card stack"><h3 class="h3">'+esc(o.name)+'</h3><p style="margin:0">'+esc(o.approach)+'</p>'+(o.fits?'<p class="fits" style="margin:0">'+esc(o.fits)+'</p>':'')+
    (stats.length?'<div class="opt-stats">'+stats.join("")+'</div>':'')+
    (o.sampleDay.length?'<div><p class="eyebrow">A day on this plan</p><ul class="sample">'+o.sampleDay.map(function(s){return '<li><span>'+esc(s.slot)+'</span><div>'+esc(s.meal)+'</div></li>';}).join("")+'</ul></div>':'')+
    (o.keyFoods.length?'<div class="chips">'+o.keyFoods.map(function(f){return '<span class="chip-s">'+esc(f)+'</span>';}).join("")+'</div>':'')+
    (o.prep?'<p class="fine" style="margin:0">'+esc(o.prep)+'</p>':'')+
    '<button type="button" class="btn primary" data-act="build" data-id="'+o.id+'">Build this week</button></article>';
}
function swapArea(di,mi){
  var sw=S.swap;
  if(sw&&sw.day===di&&sw.m===mi){
    if(sw.state==="loading")return '<div class="stack"><span class="skel" style="width:80%"></span><span class="skel" style="width:60%"></span><button type="button" class="link" data-act="swap-cancel" style="align-self:flex-start">Stop</button></div>';
    if(sw.state==="error")return '<div class="err">'+esc(sw.error)+'</div><button type="button" class="link" data-act="swap-cancel">Close</button>';
    return '<div class="alts">'+sw.alts.map(function(a,i){return '<button type="button" class="alt" data-act="pick-alt" data-i="'+i+'"><b>'+esc(a.name)+'</b><span class="meta">'+esc(a.detail)+' · '+fmt(a.kcal)+' kcal · '+fmt(a.protein)+' g protein</span></button>';}).join("")+
      '</div><button type="button" class="link" data-act="swap-cancel">Keep the original</button>';
  }
  return '<button type="button" class="link" data-act="swap" data-day="'+di+'" data-m="'+mi+'">Swap this meal</button>';
}
function weekView(){
  var plan=S.plan,c=plan.chosen,days=plan.days,building=S.planState==="building",di=clamp(S.planDay,0,6);
  var dayTot=function(d){return d.meals.reduce(function(s,m){return {k:s.k+m.kcal,p:s.p+m.protein};},{k:0,p:0});};
  var avgK=0,avgP=0;days.forEach(function(d){var t=dayTot(d);avgK+=t.k;avgP+=t.p;});if(days.length){avgK/=days.length;avgP/=days.length;}
  var h='<section class="card stack"><div class="row-between"><h2 class="h2">'+esc(c.name)+'</h2>'+(building?'<span class="tag">Building…</span>':'')+'</div><p style="margin:0">'+esc(c.approach)+'</p>'+
    (days.length?'<p class="hint">Averages about '+fmt(avgK)+' kcal and '+fmt(avgP)+' g protein a day.</p>':'')+
    '<div class="btn-row">'+(building?'<button type="button" class="btn" data-act="plan-stop">Stop</button>':
      '<button type="button" class="btn" data-act="plan-view" data-view="options">See other options</button><button type="button" class="btn" data-act="build" data-id="'+esc(c.id)+'">Rebuild week</button>')+'</div></section>';
  h+='<div class="days" role="group" aria-label="Day of the week">'+DAYS.map(function(dn,i){var built=i<days.length;
    return '<button type="button" class="day" data-act="day-sel" data-i="'+i+'" aria-pressed="'+(i===di)+'" aria-label="'+dn+', '+esc(labelOf(WORKOUTS,S.profile.schedule[i])||"Rest")+'"'+(built?'':' disabled')+'>'+dn+dc(built&&S.profile.schedule.some(function(x){return x!=="rest";})?(S.profile.schedule[i]!=="rest"?"plan":"rest"):"")+'</button>';}).join("")+'</div>';
  var d=days[di];
  if(d){var t=dayTot(d);
    h+='<section class="card"><div class="row-between"><h2 class="h2">'+DAY_LONG[di]+'</h2><span class="tag">'+esc(labelOf(WORKOUTS,S.profile.schedule[di])||"Rest")+'</span></div>'+
      '<p class="hint">'+fmt(t.k)+' kcal · '+fmt(t.p)+' g protein</p>'+(d.note?'<p style="margin:8px 0 0">'+esc(d.note)+'</p>':'')+
      d.meals.map(function(m,mi){return '<div class="pm"><span class="slot">'+esc(m.slot)+'</span><div><div class="nm">'+esc(m.name)+'</div><div class="dt">'+esc(m.detail)+'</div></div>'+
        '<div class="kc">'+fmt(m.kcal)+' kcal<br>'+fmt(m.protein)+' g protein</div><div class="swap">'+swapArea(di,mi)+'</div></div>';}).join("")+'</section>';
  }else if(building){h+='<section class="card stack"><span class="skel" style="width:45%;height:20px"></span><span class="skel" style="width:90%"></span><span class="skel" style="width:70%"></span><span class="skel" style="width:85%"></span></section>';}
  return h;
}
function renderPlan(){
  var el=$("#view-plan"),P=S.profile,plan=S.plan;
  var train=P.schedule.map(function(w,i){return w!=="rest"?DAYS[i]+" "+labelOf(WORKOUTS,w):"";}).filter(Boolean);
  var likes=P.likes.concat(P.likesText?[P.likesText]:[]).join(", ");
  var h='<div><h1 class="h1">Fuel the work.<em class="hl-b">Enjoy the play.</em></h1><p class="lede">Meal plans built around your workouts, your work week and the food you like.</p></div>';
  h+='<section class="card"><div class="row-between"><h2 class="h2">What I\'m planning around</h2><button type="button" class="link" data-act="tab" data-tab="setup">Edit</button></div>'+
    '<dl class="facts"><div><dt>Workday</dt><dd>'+esc(labelOf(WORK_TYPES,P.work)||"Not set")+'</dd></div><div><dt>Workouts</dt><dd>'+(train.length?esc(train.join(", ")):"None set")+'</dd></div>'+
    '<div><dt>Eating style</dt><dd>'+esc(labelOf(DIETS,P.diet)||"No rules")+'</dd></div><div><dt>Likes</dt><dd>'+esc(likes||"Not set")+'</dd></div><div><dt>Avoid</dt><dd>'+esc(P.avoid||"Nothing listed")+'</dd></div></dl>'+
    ((!P.work||!train.length)?'<p class="nudge">Add your workday and workouts in Setup so the plans fit your training.</p>':'')+'</section>';
  if(S.planLoading&&S.mode!=="local"){h+='<section class="card stack"><span class="skel" style="width:60%"></span><span class="skel" style="width:85%"></span></section>';}
  else if(S.planState==="options"){h+='<section class="card stack" aria-live="polite"><h2 class="h2">Thinking up three directions</h2><span class="skel" style="width:90%"></span><span class="skel" style="width:75%"></span><span class="skel" style="width:85%"></span><p class="hint">This can take up to a minute.</p><button type="button" class="btn" data-act="plan-stop">Stop</button></section>';}
  else if(S.planView==="week"&&plan&&plan.chosen){h+=weekView();}
  else if(plan&&plan.options.length){
    h+='<div><h2 class="h2">Pick a direction</h2><p class="hint">Three different ways to eat this week. Choose one and I\'ll build all seven days.</p></div>'+plan.options.map(optionCard).join("")+
      '<div class="btn-row"><button type="button" class="btn" data-act="plan-options">Show me different options</button>'+(plan.days.length?'<button type="button" class="btn" data-act="plan-view" data-view="week">Back to my week</button>':'')+'</div>';
  }else{
    h+='<section class="card stack"><h2 class="h2">Pick your direction</h2><p style="margin:0">I\'ll suggest three different ways to eat this week. You choose one, then I\'ll build the full seven days with a swap option on every meal.</p>'+
      '<button type="button" class="btn primary" data-act="plan-options"'+(S.caps.loaded&&!sample?' disabled':'')+'>Show me 3 plan options</button>'+(S.caps.loaded&&!sample?'<p class="hint">Meal plans aren\'t available in this view.</p>':'')+'</section>';
  }
  if(S.planError)h+='<div class="err">'+esc(S.planError)+'</div>';
  h+='<p class="fine">Plans are general nutrition suggestions, not medical advice. If you have a health condition, check changes to your eating with your doctor or dietitian.</p>';
  el.innerHTML=h;
}

/* ---------- render + events ---------- */
function render(){
  ["home","today","plan","setup","train","body","compete"].forEach(function(t){var v=$("#view-"+t);if(v)v.hidden=S.tab!==t;});
  $$(".tab").forEach(function(b){b.setAttribute("aria-current",b.dataset.tab===(S.tab==="compete"?"home":S.tab)?"page":"false");});
  $("#fabWrap").hidden=S.tab!=="today";
  if(S.tab==="today")renderToday();else if(S.tab==="plan")renderPlan();else if(S.tab==="setup")renderSetup();
  else{var m=MODS.filter(function(x){return x&&x.tab===S.tab;})[0],v=$("#view-"+S.tab);if(m&&v)m.render(v);}
}
function needSample(){
  if(!S.caps.loaded){toast("Still connecting. Try again in a moment.");return false;}
  if(!sample){toast("Meal analysis isn't available in this view.");return false;}
  if(window.PlateCheckKey&&!window.PlateCheckKey.has()){S.tab="setup";render();window.scrollTo(0,0);toast("Add your "+aiHost()+" API key first.");return false;}
  return true;
}
function toggleChip(btn){
  var f=btn.dataset.field,v=btn.dataset.val,P=S.profile;
  if(btn.dataset.multi==="1"){P[f]=P[f].indexOf(v)>-1?P[f].filter(function(x){return x!==v;}):P[f].concat(v);}
  else P[f]=P[f]===v?"":v;
  var grp=btn.closest(".chips");
  $$(".chip",grp).forEach(function(b){var on=btn.dataset.multi==="1"?P[f].indexOf(b.dataset.val)>-1:P[f]===b.dataset.val;b.setAttribute("aria-pressed",on);});
  saveProfileSoon();
}
document.addEventListener("click",function(e){
  var el=e.target.closest("[data-act]");if(!el)return;
  var a=el.dataset.act,sh=S.sheet;
  switch(a){
    case "backdrop":if(e.target===el&&sh&&sh.stage!=="analyzing")closeSheet();break;
    case "tab":S.tab=el.dataset.tab;render();window.scrollTo(0,0);break;
    case "snap":if(!needSample())break;if(S.caps.images)$("#fileCam").click();else openSheet({stage:"describe"});break;
    case "upload":if(needSample())$("#fileLib").click();break;
    case "type-meal":if(needSample())openSheet({stage:"describe"});break;
    case "day-prev":S.date=addDays(S.date,-1);renderToday();break;
    case "day-next":if(S.date<dayKey(Date.now())){S.date=addDays(S.date,1);renderToday();}break;
    case "day-today":S.date=dayKey(Date.now());renderToday();break;
    case "pick-day":S.date=el.dataset.day;renderToday();window.scrollTo(0,0);break;
    case "open-meal":{var m=S.meals.filter(function(x){return x.id===el.dataset.id;})[0];
      if(m)openSheet({stage:"result",saved:true,mealType:m.type,result:Object.assign({effects:[],swaps:[],items:[],low:m.calories,high:m.calories},m)});break;}
    case "sheet-close":closeSheet();break;
    case "sheet-stop":if(sh&&sh.ctl)sh.ctl.abort();else closeSheet();break;
    case "sheet-run":if(sh){var n=$("#note");if(n)sh.note=n.value;runAnalysis();}break;
    case "sheet-save":saveMeal();break;
    case "sheet-confirm":if(sh){sh.confirm=true;renderSheet();}break;
    case "sheet-keep":if(sh){sh.confirm=false;renderSheet();}break;
    case "sheet-delete":if(sh&&sh.result){removeMeal(sh.result.id).then(function(){S.sheet=null;renderSheet();render();toast("Removed from your log");},function(){toast("Couldn't remove that meal. Try again.");});}break;
    case "mt":if(sh){sh.mealType=el.dataset.val;$$('[data-act="mt"]').forEach(function(b){b.setAttribute("aria-pressed",b.dataset.val===sh.mealType);});}break;
    case "set":toggleChip(el);break;
    case "theme":if(window.PlateCheckTheme){window.PlateCheckTheme.set(el.dataset.val);$$('[data-act="theme"]').forEach(function(b){b.setAttribute("aria-pressed",b.dataset.val===el.dataset.val);});}break;
    case "save-key":{var kv=(($("#apiKey")||{}).value||"").trim();
      if(!window.PlateCheckKey.valid(kv)){var KI=window.PlateCheckKey.info();toast("That doesn't look like a "+KI.host+" key. It starts with "+KI.start);break;}
      window.PlateCheckKey.set(kv);renderSetup();toast("Key saved. Tap Today, then the camera button.");break;}
    case "provider":window.PlateCheckKey.setProvider(el.dataset.val);renderSetup();break;
    case "clear-key":window.PlateCheckKey.clear();renderSetup();toast("Key removed from this phone");break;
    case "retry-profile":loadProfile();render();break;
    case "plan-options":if(needSample())planOptions();break;
    case "build":buildWeek(el.dataset.id);break;
    case "plan-view":S.planView=el.dataset.view;render();window.scrollTo(0,0);break;
    case "plan-stop":if(S.planCtl)S.planCtl.abort();break;
    case "day-sel":S.planDay=Number(el.dataset.i);S.swap=null;renderPlan();break;
    case "swap":swapMeal(Number(el.dataset.day),Number(el.dataset.m));break;
    case "swap-cancel":if(S.swapCtl)S.swapCtl.abort();S.swap=null;renderPlan();break;
    case "pick-alt":{var sw=S.swap;if(sw&&sw.alts[Number(el.dataset.i)]){S.plan.days[sw.day].meals[sw.m]=sw.alts[Number(el.dataset.i)];S.swap=null;savePlan();renderPlan();}break;}
  }
});
document.addEventListener("input",function(e){
  var t=e.target;
  if(t.id==="kcal"){var v=num(t.value);if(v>=500&&v<=10000){S.profile.kcal=Math.round(v);saveProfileSoon();}}
  else if(t.id==="likesText"){S.profile.likesText=t.value.slice(0,200);saveProfileSoon();}
  else if(t.id==="avoid"){S.profile.avoid=t.value.slice(0,200);saveProfileSoon();}
  else if(t.id==="note"&&S.sheet){S.sheet.note=t.value;var b=$("#runBtn");if(b)b.disabled=!t.value.trim();}
});
document.addEventListener("change",function(e){
  var t=e.target;
  if(t.id==="kcal"){var v=num(t.value);if(!(v>=500&&v<=10000))t.value=S.profile.kcal;}
  if(t.dataset&&t.dataset.sched!==undefined){var i=Number(t.dataset.sched);S.profile.schedule=S.profile.schedule.map(function(w,j){return j===i?t.value:w;});saveProfileSoon();}
});
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&S.sheet){if(S.sheet.stage==="analyzing"&&S.sheet.ctl)S.sheet.ctl.abort();else closeSheet();return;}
  if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches('g[role="button"]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}));}
});
["fileCam","fileLib"].forEach(function(id){$("#"+id).addEventListener("change",function(e){var f=e.target.files&&e.target.files[0];e.target.value="";if(f)startPhoto(f);});});

/* ---------- start ---------- */
async function initCaps(){
  var c=window.claude;
  if(c&&typeof c.use==="function"){
    var got=await Promise.all(["sample","db","user"].map(function(n){return Promise.resolve().then(function(){return c.use(n);}).catch(function(){return null;});}));
    sample=got[0];var dbn=got[1],us=got[2];
    if(sample){try{var lim=await sample.limits();S.caps.images=!!(lim&&lim.images);}catch(e){S.caps.images=false;}}
    if(dbn&&us){try{uid=await us.id();}catch(e){uid=null;}if(uid){db=dbn;root=db.doc("data/users/"+uid+"/profile");S.mode="db";}}
  }
  if(S.mode!=="db")S.mode="local";
  S.caps.loaded=true;
  loadProfile();loadMeals();loadPlan();
}
var ctx={S:S,$:$,$$:$$,esc:esc,num:num,fmt:fmt,clamp:clamp,str:str,pad:pad,dayKey:dayKey,keyDate:keyDate,addDays:addDays,dow:dow,
  DAYS:DAYS,DAY_LONG:DAY_LONG,WORKOUTS:WORKOUTS,WORK_TYPES:WORK_TYPES,labelOf:labelOf,toast:toast,lsGet:lsGet,lsSet:lsSet,copyFor:copyFor,
  render:render,refresh:refresh,needSample:needSample,saveProfileSoon:saveProfileSoon,prepareImage:prepareImage,I:I,safeImg:safeImg,clone:clone,ring:ring,dc:dc,
  sample:function(){return sample;}};
MODS=(window.PlateCheckModules||[]).map(function(f){try{return f(ctx);}catch(e){if(window.console)console.error(e);return null;}});
render();
setTimeout(function(){if(!S.caps.loaded){S.caps.slow=true;refresh("setup");}},10000);
initCaps();
})();
