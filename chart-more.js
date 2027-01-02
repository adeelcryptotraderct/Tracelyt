// Tracelyt Technical Analysis: the extra windows and panels.
// The tool groups with their flyouts, the Settings window and templates, the side panel (Watchlist, Objects, Details), Compare, Replay,
// the settings window of a single drawing and the right-click menu of a drawing.
// Everything lives inside this one function, and only the names the page needs are handed out at the bottom.
(()=>{
const SHORT={KeyT:"tl",KeyH:"hl",KeyV:"vl",KeyC:"cross",KeyF:"fib",KeyJ:"info"};
const svgI=k=>IC28[k]?`<svg viewBox="0 0 28 28">${IC28[k]}</svg>`:`<svg viewBox="0 0 20 20">${TINFO[k]?TINFO[k][1]:""}</svg>`;
const tName=k=>(TINFO[k]?TINFO[k][0]:k).split(":")[0];
const HK={};for(const c in SHORT)HK[SHORT[c]]="Alt+"+c.slice(3);HK.meas="Shift + click";   // the shortcut shown beside a tool
const LOCK='<svg viewBox="0 0 20 20"><rect x="4.5" y="9" width="11" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 016 0V9"/></svg>';
const TRASH='<svg viewBox="0 0 20 20"><path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6"/></svg>';
const pcol=v=>v>=0?"pos":"neg";
const fvol=v=>v>=1e9?(v/1e9).toFixed(2)+"B":v>=1e6?(v/1e6).toFixed(2)+"M":v>=1e3?(v/1e3).toFixed(1)+"K":Math.round(v)+"";

// ================= tool groups (the left toolbar) =================
let GT=ST("c.gt",{});if(!GT||typeof GT!="object")GT={};
const gcur=g=>g.t.includes(GT[g.id])?GT[g.id]:g.t[0];
function tgBuild(){
 $("tg").innerHTML=TGROUPS.map(g=>{const cur=gcur(g);
  return`<div class="tgw"><button class="tb" data-tool="${cur}" data-g="${g.id}" title="${esc(TINFO[cur][0])}">${svgI(cur)}</button>${g.t.length>1||g.t.includes("emoji")?`<span class="tga" data-fly="${g.id}" title="${esc(g.n)}: more tools"></span>`:""}</div>`}).join("")}
function tgSync(tool){
 let ch=false;
 for(const g of TGROUPS){const b=document.querySelector('#tg [data-g="'+g.id+'"]');if(!b)continue;
  const has=g.t.includes(tool);if(has&&GT[g.id]!==tool){GT[g.id]=tool;ch=true}
  const cur=gcur(g);if(b.dataset.tool!==cur){b.dataset.tool=cur;b.title=TINFO[cur][0];b.innerHTML=svgI(cur)}
  b.classList.toggle("on",has)}
 if(ch)SV("c.gt",GT);
 fvSync(tool)}
// on a phone or tablet the small arrow of a group is too small for a finger: a tap on the button opens the whole list of the group, and a tap on the tool in use puts it away
const touchUI=()=>PHW()||matchMedia("(hover:none) and (pointer:coarse)").matches;
function tgClick(b){const g=TGROUPS.find(x=>x.id==b.dataset.g),t=DR.st().tool;
 if(touchUI()&&g&&(t=="cur"||!g.t.includes(t))&&g.t.length>1&&!(g.id=="cur"&&t!="cur")){flyOpen(g.id,b.parentNode);return}
 closePops();DR.tool(b.dataset.tool);toolHint()}
// phone: after a tool is chosen the menus go away, so the whole chart is free, and one line says what to do
function toolHint(){if(!touchUI())return;const k=DR.st().tool;if(k=="cur"||k=="dotc"||k=="arrc")return;phMenu("");const T=TOOLS[k],n=T?T.n:0;
 toast(tName(k)+": "+(k=="eraser"?"tap a drawing to remove it":k=="zoom"?"draw a box over the part you want to see":k=="brush"||k=="hilite"?"draw with your finger":k=="long"||k=="short"||k=="pos"?"tap the entry price":T&&T.vn?"tap every point, tap the last one again to finish":k=="hl"||k=="vl"||k=="text"||n==1?"tap the chart":n>2?"tap "+n+" points, one after the other":k=="chan"?"tap two points, then a third for the second line":"tap the first point, then the second"),3200)}
function flyOpen(gid,anchor){
 const g=TGROUPS.find(x=>x.id==gid),f=$("fly");if(!g)return;
 if(f.classList.contains("on")&&f.dataset.g==gid){closePops();return}
 closePops();const cur=DR.st().tool;f.dataset.g=gid;
 f.innerHTML=(g.h?"":`<div class="gh">${esc(g.n)}</div>`)+g.t.map(k=>(g.h&&g.h[k]?`<div class="gh">${esc(g.h[k])}</div>`:"")+`<button class="fli ${k==cur&&(k!="cur"||DR.cm()=="cross")||cur=="cur"&&(k=="dotc"&&DR.cm()=="dot"||k=="arrc"&&DR.cm()=="arrow")?"on":""}" data-ft="${k}" title="${esc(TINFO[k][0])}">${svgI(k)}<span>${esc(tName(k))}</span>${HK[k]?`<kbd>${HK[k]}</kbd>`:""}${fvStar(k)}</button>`).join("")+
  (g.t.includes("emoji")?`<div class="emo">${EMOJIS.map(e=>`<button data-emo="${e}" class="${e==DR.emo()?"on":""}" title="Use this emoji">${e}</button>`).join("")}</div>`:"");
 f.classList.add("on");f.scrollTop=0;
 const r=anchor.getBoundingClientRect(),w=f.offsetWidth,h=f.offsetHeight,phone=PHW();
 if(phone){f.style.left="0px";f.style.top="auto"}   // a sheet at the bottom, see #fly in the phone styles
 else{f.style.left=(r.right+6)+"px";f.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+"px"}}

// ================= favourites: a small bar on the chart with the drawing tools you use most =================
const FV0=["tl","hl","fib","rect","long","text"];
let FV=ST("c.fav",null);FV=Array.isArray(FV)?FV.filter((k,i,a)=>typeof k=="string"&&k!="cur"&&TINFO[k]&&a.indexOf(k)==i).slice(0,30):FV0.slice();
let FVP=ST("c.fvp",null);if(!FVP||typeof FVP!="object"||!isFinite(FVP.x)||!isFinite(FVP.y))FVP=null;
let FVZ=ST("c.fvpz",null);if(!FVZ||typeof FVZ!="object"||!isFinite(FVZ.x)||!isFinite(FVZ.y))FVZ=null;
let ZEN=false;   // focus mode: only the chart and the favourites bar stay on the screen
const fvOn=()=>{const v=ST("c.fvon","");return v?v=="on":!PHW()};
const fvStar=k=>k=="cur"?"":`<i class="fst ${FV.includes(k)?"on":""}" data-fav="${k}" role="button" aria-label="${FV.includes(k)?"Remove from":"Add to"} the favourites bar" title="${FV.includes(k)?"Remove from the favourites bar":"Add to the favourites bar"}">${FV.includes(k)?"★":"☆"}</i>`;
function fvBuild(){
 const b=$("fvb");if(!b)return;
 $("fvl").innerHTML=FV.length?FV.map(k=>`<button class="fvt" data-fvt="${k}" title="${esc(TINFO[k][0])}" aria-label="${esc(tName(k))}">${svgI(k)}</button>`).join(""):`<span class="fvh">Click the ☆ next to a tool to put it here</span>`;
 b.classList.toggle("on",ZEN?FV.length>0:fvOn());fvSync(DR.st().tool);fvPlace()}
function fvSync(tool){
 document.querySelectorAll("#fvl .fvt").forEach(x=>x.classList.toggle("on",x.dataset.fvt==tool));
 const t=$("fv");if(t){const on=fvOn();t.classList.toggle("on",on);t.title=on?"Hide the favourites bar":"Show the favourites bar (the tools you starred)"}}
function fvPlace(){
 const b=$("fvb"),w=$("cw");if(!b||!w||!b.classList.contains("on"))return;
 const P=ZEN?FVZ:FVP,W=Math.max(0,w.clientWidth-b.offsetWidth),H=Math.max(0,w.clientHeight-b.offsetHeight-(PHW()?28:0));   // on a phone it may not lie on the dates
 if(!P){
  if(ZEN){   // focus mode: in the middle at the bottom, just above the time scale
   b.style.right="auto";b.style.left=Math.round(Math.max(0,(w.clientWidth-(G.padR||72)-b.offsetWidth)/2))+"px";b.style.top=Math.round(Math.max(0,H-40))+"px";return}
  b.style.left=b.style.top="";b.style.right="";return}
 b.style.right="auto";b.style.left=Math.round(Math.min(1,Math.max(0,P.x))*W)+"px";b.style.top=Math.round(Math.min(1,Math.max(0,P.y))*H)+"px"}
// focus mode: the chart and the favourites bar only (the page around them is hidden; Esc or the Exit button come back)
function zenSet(on){
 on=!!on;if(on==ZEN)return;ZEN=on;
 document.body.classList.toggle("zen",on);
 document.querySelectorAll(".pop.on,#cm.on,#tfd.on,#fly.on").forEach(p=>p.classList.remove("on"));
 try{parent!==window&&parent.postMessage({t:"zen",on},"*")}catch(e){}
 const z=$("zenb");if(z)z.classList.toggle("on",on);
 fvBuild();
 requestAnimationFrame(()=>{window.dispatchEvent(new Event("resize"));fvPlace()});
 if(on&&!document.documentElement.classList.contains("pfs"))toast("Focus mode. Press Esc to bring everything back.",3500)}
function fvBar(){SV("c.fvon",fvOn()?"off":"on");fvBuild()}
function fvStarClick(el){
 const k=el.dataset.fav,i=FV.indexOf(k);
 if(i<0){if(FV.length>=30){toast("The favourites bar holds up to 30 tools.");return}FV.push(k)}else FV.splice(i,1);
 SV("c.fav",FV);const on=FV.includes(k);
 el.classList.toggle("on",on);el.textContent=on?"★":"☆";el.title=on?"Remove from the favourites bar":"Add to the favourites bar";el.setAttribute("aria-label",on?"Remove from the favourites bar":"Add to the favourites bar");
 if(!fvOn()){SV("c.fvon","on")}
 fvBuild()}
function fvDragStart(e){
 const g=$("fvg"),b=$("fvb"),w=$("cw");if(e.button>0)return;const zz=ZEN;
 const r=b.getBoundingClientRect(),c=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
 try{g.setPointerCapture(e.pointerId)}catch(x){}
 const mv=ev=>{const W=Math.max(1,c.width-r.width),H=Math.max(1,c.height-r.height);
  const q={x:Math.min(1,Math.max(0,(ev.clientX-c.left-dx)/W)),y:Math.min(1,Math.max(0,(ev.clientY-c.top-dy)/H))};if(zz)FVZ=q;else FVP=q;fvPlace()};
 const up=()=>{g.removeEventListener("pointermove",mv);g.removeEventListener("pointerup",up);g.removeEventListener("pointercancel",up);if(zz)SV("c.fvpz",FVZ);else SV("c.fvp",FVP)};
 g.addEventListener("pointermove",mv);g.addEventListener("pointerup",up);g.addEventListener("pointercancel",up);e.preventDefault()}

// ================= a window in the middle of the page =================
let MDL=null;
function mdlShow(html,k){const b=$("mbx");b.className="mbx";if(k=="in")b.classList.add("ind");b.dataset.k=k||"";b.innerHTML=html;$("mdl").classList.add("on");$("mdl").classList.toggle("see",k=="in");b.style.transform="";MDL={k}}
function mdlClose(){if(window.tabNwOff)tabNwOff();$("mdl").classList.remove("on");$("mbx").innerHTML="";$("mbx").dataset.k="";MDL=null}

// ================= Settings =================
const ST_TABS=[["sym","Symbol"],["sl","Status line"],["sc","Scales and lines"],["cv","Canvas"],["tp","Templates"]];
const TZS=[["","Your computer's time zone"],["UTC","UTC"],["Asia/Karachi","Karachi"],["Asia/Dubai","Dubai"],["Asia/Riyadh","Riyadh"],["Asia/Kolkata","India"],["Asia/Dhaka","Dhaka"],["Asia/Singapore","Singapore"],["Asia/Hong_Kong","Hong Kong"],["Asia/Shanghai","Shanghai"],["Asia/Tokyo","Tokyo"],["Australia/Sydney","Sydney"],["Europe/Istanbul","Istanbul"],["Europe/London","London"],["Europe/Berlin","Berlin, Paris"],["America/New_York","New York"],["America/Chicago","Chicago"],["America/Los_Angeles","Los Angeles"]];
const row=(l,c)=>`<div class="row"><label>${l}</label>${c}</div>`;
const chk=(k,l,v)=>row(l,`<input type="checkbox" data-u="${k}" ${v?"checked":""}>`);
const nbx=(k,l,v,a,b)=>row(l,`<input type="number" data-u="${k}" value="${v}" min="${a}" max="${b}" step="1">`);
const opt=(k,l,o,v,at)=>row(l,`<select ${at||"data-u"}="${k}">${o.map(x=>`<option value="${x[0]}" ${String(x[0])==String(v)?"selected":""}>${esc(x[1])}</option>`).join("")}</select>`);
const col=(k,l,v,at)=>row(l,`<input type="color" ${at||"data-u"}="${k}" value="${v}">`);
const LSTY=[[0,"Solid"],[1,"Dashed"],[2,"Dotted"]];
function stBody(t){
 if(t=="sym")return`<h4>Numbers</h4>`+opt("prec","Decimals on the price scale",[[-1,"Automatic"]].concat([0,1,2,3,4,5,6,7,8].map(n=>[n,String(n)])),UI.prec)+
  `<h4>Time</h4>`+opt("tz","Time zone",TZS,UI.tz)+`<p class="note">The time zone changes the times under the chart and the daily reset of VWAP. The candles themselves do not move.</p>`+
  `<h4>Candles</h4>`+chk("pc","Colour the candles by the previous close (green when the close is above the close of the candle before)",UI.pc)+opt("rbS","Size of a step (Renko, Kagi, Point and Figure, Range)",RBS,UI.rbS)+
  `<p class="note">Chart type, colours and themes are in <a href="#" data-go="look" style="color:#ffb27a">Chart look</a>.</p>`;
 if(t=="sl")return`<h4>What the line at the top left shows</h4>`+[["name","Coin, timeframe and market"],["ohlc","Open, high, low, close"],["chg","Change of the candle"],["vol","Volume"],["ind","Indicator values"]].map(r=>row(r[1],`<input type="checkbox" data-us="${r[0]}" ${UI.sl[r[0]]?"checked":""}>`)).join("");
 if(t=="sc")return`<h4>Price scale</h4>`+opt("scale","Scale type",[["auto","Normal"],["log","Logarithmic"],["pct","Percent"]],UI.scale)+
  chk("inv","Upside down (invert the scale, Alt+I)",UI.inv)+`<p class="note">Percent shows the change from the first candle on the screen. It is switched on by itself while you compare coins.</p>`+
  `<h4>Lines and labels</h4>`+chk("lastLine","Line at the last price",UI.lastLine)+chk("lastLbl","Label of the last price",UI.lastLbl)+chk("cd","Time left on the candle",UI.cd)+chk("pcl","Line at the previous close",UI.pcl)+chk("hl","High and low price labels",UI.hl)+chk("alLine","Thin dashed line at price alerts (the bell tag on the price scale is always shown)",UI.alLine);
 if(t=="cv")return`<h4>Background</h4>`+opt("bgG","Type",[[0,"Solid"],[1,"Gradient (top to bottom)"]],UI.bgG?1:0)+col("bg","Colour",AP.bg,"data-ap")+(UI.bgG?col("bg2","Second colour",UI.bg2):"")+
  `<h4>Grid</h4>`+chk("gridV","Vertical lines",UI.gridV)+chk("gridH","Horizontal lines",UI.gridH)+opt("gridS","Line style",LSTY,UI.gridS)+col("grid","Grid colour",AP.grid,"data-ap")+
  `<h4>Cursor</h4>`+opt("cs","Crosshair style",LSTY,UI.cs)+row("Crosshair colour",`<span><input type="color" data-u="cc" value="${UI.cc||(TH.light?"#4a5578":"#8b97b8")}"> <button class="chip" data-ccd="1">Default</button></span>`)+
  `<h4>Pictures</h4>`+chk("shotLogo","Put the Tracelyt logo and name in the corner of saved and copied pictures",UI.shotLogo)+`<h4>Text and margins</h4>`+nbx("fs","Scale text size (px)",UI.fs,8,18)+col("tx","Scale text colour",AP.tx,"data-ap")+nbx("top","Top margin (%)",UI.top,0,40)+nbx("bot","Bottom margin (%)",UI.bot,0,40)+nbx("rb","Empty space on the right (bars)",UI.rb,0,60)+
  `<h4>Extras</h4>`+chk("cmp","Compact bars: smaller buttons and text (good for a small laptop). Off: the larger buttons",UI.cmp)+chk("anim","Smooth animations: menus fade in and buttons change colour softly. Off: nothing moves (lighter on a slow phone). They switch off by themselves on a slow device",UI.anim)+chk("mv","Smooth movement of the chart: zoom, sliding on after a drag, the price scale and the last price move softly. Off: everything jumps to its place at once",UI.mv)+chk("volOv","Volume bars on top of the price chart, half see-through (like TradingView). Off: a strip of their own under the prices",UI.volOv)+chk("wm","Watermark: the coin name behind the chart",UI.wm)+chk("rg","Range bar under the chart (1D, 5D, 1M ...)",UI.rg);
 if(t=="tp"){const T=ST("c.tpl",{}),ks=Object.keys(T);
  return`<h4>Save the way your chart looks</h4><p class="note" style="margin-top:2px">A template keeps the chart type, colours, these settings and your indicators. It does not keep drawings or the coin.</p>
   <div class="row"><input type="text" id="tpn" maxlength="30" placeholder="Name of the template" style="flex:1"><button class="chip" data-tps="1">Save</button></div>
   <h4>Your templates</h4>`+(ks.length?ks.map(k=>`<div class="tpr"><span class="n">${esc(k)}</span><button class="chip" data-tpa="${esc(k)}">Use</button><button class="chip ic" data-tpd="${esc(k)}" title="Delete" aria-label="Delete">${TRASH}</button></div>`).join(""):`<div class="mut" style="padding:6px 0">None yet.</div>`)}
 return""}
let stTab="sym";
function stOpen(tab){
 if(tab)stTab=tab;
 mdlShow(`<div class="mh"><b>Settings</b><button class="chip" data-mx="1">Close</button></div><div class="mb"><div class="mt">${ST_TABS.map(t=>`<button data-stt="${t[0]}" class="${t[0]==stTab?"on":""}">${t[1]}</button>`).join("")}</div><div class="mc" id="mcc">${stBody(stTab)}</div></div><div class="mf"><button class="chip" data-str="1">Reset all settings</button><button class="chip on" data-mx="1">Done</button></div>`,"st")}
function uiApply(){$("rg").style.display=UI.rg?"":"none";document.documentElement.classList.toggle("big",!UI.cmp);animSync();try{box.style.background=UI.bgG?AP.bg:bgDepth()}catch(e){}size()}
function uSet(k,v){const o=JSON.parse(JSON.stringify(UI));o[k]=v;uiSet(o);saveUI();uiApply()}
function tplApply(n){const t=ST("c.tpl",{})[n];if(!t)return;
 const a=Object.assign({},AP0);for(const k in AP0){const v=t.ap&&t.ap[k];if(typeof AP0[k]=="boolean"){if(typeof v=="boolean")a[k]=v}else if(k=="ct"){if(CTS.includes(v))a.ct=v}else if(HEXC.test(v))a[k]=v}
 AP=a;uiSet(t.ui);saveUI();IND.setAll(t.ind);apApply(1);uiApply()}
function stClick(e){
 const b=e.target.closest("button,a");if(!b)return;
 if(b.dataset.mx){mdlClose();return}
 if(b.dataset.stt){stTab=b.dataset.stt;stOpen();return}
 if(b.dataset.go=="look"){e.preventDefault();mdlClose();popTo("ap");return}
 if(b.dataset.ccd){uSet("cc","");stOpen();return}
 if(b.dataset.str){uiSet({});saveUI();AP=Object.assign({},AP0);apApply(1);uiApply();stOpen();toast("Settings are back to the default.");return}
 if(b.dataset.tps){const n=($("tpn").value||"").trim().slice(0,30),T=ST("c.tpl",{});if(!n){toast("Type a name for the template first.");return}
  if(!T[n]&&Object.keys(T).length>=20){toast("You can keep up to 20 templates.");return}
  T[n]={ap:Object.assign({},AP),ui:JSON.parse(JSON.stringify(UI)),ind:IND.list().map(IND.snap)};SV("c.tpl",T);stOpen();toast("Template saved: "+n);return}
 if(b.dataset.tpa){tplApply(b.dataset.tpa);toast("Template used: "+b.dataset.tpa);return}
 if(b.dataset.tpd){const T=ST("c.tpl",{});delete T[b.dataset.tpd];SV("c.tpl",T);stOpen();return}}
function stInput(e){
 const i=e.target;
 if(i.dataset.u!=null){const k=i.dataset.u;let v;
  if(i.type=="checkbox")v=i.checked;else if(i.type=="number")v=+i.value;else if(k=="bgG")v=i.value=="1";else if(k=="prec"||k=="gridS"||k=="cs")v=+i.value;else v=i.value;
  if(i.type=="number"&&!isFinite(v))return;
  if(e.type=="input"&&i.type!="color"&&i.type!="number")return;
  uSet(k,v);if(k=="bgG"||k=="prec")stOpen()}
 else if(i.dataset.us){const o=JSON.parse(JSON.stringify(UI));o.sl[i.dataset.us]=i.checked;uiSet(o);saveUI();paint()}
 else if(i.dataset.ap&&HEXC.test(i.value)){AP[i.dataset.ap]=i.value;apApply(1)}}

// ================= side panel =================
let RPS=ST("c.rps",{open:false,tab:"wl"});if(!RPS||typeof RPS!="object")RPS={open:false,tab:"wl"};if(!["bk","wl","tp","ob","dt"].includes(RPS.tab))RPS.tab="wl";if(PANE)RPS.open=false;
const DEFWL=["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT","XRPUSDT","DOGEUSDT"];
let WL=[];
// several lists, each with its own name. WLS: all of them. The coins of the open one are WL, and they are always kept in c.wl too (the alerts on "my watchlist" and the small charts read that)
let WLS={a:"",L:[]};const WLMAX=20,wlCur=()=>WLS.L.find(l=>l.id==WLS.a),wlId=()=>"w"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),wlNum=l=>l.w.filter(x=>x.sym).length;
const wlClean=a=>(Array.isArray(a)?a:[]).filter(x=>x&&(typeof x.h=="string"||(SRCOK(x.src)&&(x.src=="idx"?IDX.has(x.sym):okSym(x.sym))))).slice(0,80);
const wlsRead=()=>{const o=ST("c.wls",null),s=new Set();return o&&Array.isArray(o.L)?o.L.filter(l=>l&&typeof l.id=="string"&&!s.has(l.id)&&s.add(l.id)).slice(0,WLMAX).map(l=>({id:l.id,n:String(l.n||"My list").slice(0,30),w:wlClean(l.w)})):[]};
// f changes the newest saved state, so a list made in another browser tab is not lost
function wlsPut(f){const L=wlsRead();WLS.L=L.length?L:WLS.L;if(f)f();SV("c.wls",{a:WLS.a,L:WLS.L})}
const saveWL=()=>{SV("c.wl",WL);wlsPut(()=>{const l=wlCur();if(l)l.w=WL;else WLS.L.push({id:WLS.a,n:"My list",w:WL})})};
function wlsInit(){const o=ST("c.wls",null),old=ST("c.wl",null);WLS.L=wlsRead();if(!WLS.L.length)WLS.L=[{id:"w0",n:"My list",w:wlClean(Array.isArray(old)?old:DEFWL.map(s=>({src:"spot",sym:s})))}];WLS.a=o&&WLS.L.some(l=>l.id==o.a)?o.a:WLS.L[0].id;const l=wlCur();if(Array.isArray(old))l.w=wlClean(old);WL=l.w}
function wlGo(id){if(id==WLS.a)return;wlsPut(()=>{if(WLS.L.some(l=>l.id==id))WLS.a=id});WL=(wlCur()||WLS.L[0]).w;WLS.a=(wlCur()||WLS.L[0]).id;SV("c.wl",WL);wlSecBox(false);wlName();rpWl();$("rpc").scrollTop=0;wlFetch();wlLiveSync()}
const wlName=()=>{const e=$("wtn"),l=wlCur();if(e&&l){e.querySelector("b").textContent=l.n;e.title="Your lists. Open: "+l.n}};
const wlFree=n=>{n=String(n||"").trim().slice(0,30)||"List "+(WLS.L.length+1);const has=x=>WLS.L.some(l=>l.n.toLowerCase()==x.toLowerCase());if(!has(n))return n;for(let i=2;;i++){const m=n.slice(0,26)+" "+i;if(!has(m))return m}};
function wlNew(n,w){if(WLS.L.length>=WLMAX){toast("You can keep up to "+WLMAX+" lists.");return}const l={id:wlId(),n:"",w:JSON.parse(JSON.stringify(w||[]))};wlsPut(()=>{l.n=wlFree(n);WLS.L.push(l)});wlGo(l.id);return l}
function wlRen(n){n=n.trim().slice(0,30);if(!n)return;wlsPut(()=>{const l=wlCur();if(l&&l.n!=n){l.n="";l.n=wlFree(n)}});wlName()}
function wlDel(){if(WLS.L.length<2)return;const i=WLS.L.findIndex(l=>l.id==WLS.a),gone=WLS.a,nx=WLS.L[i?i-1:1].id;wlGo(nx);wlsPut(()=>{WLS.L=WLS.L.filter(l=>l.id!=gone)})}
// a coin to another list: with mv it leaves this one
function wlSend(i,id,mv){const x=WL[i],t=WLS.L.find(l=>l.id==id);if(!x||!x.sym||!t)return;if(t.w.some(q=>q.src==x.src&&q.sym==x.sym)){if(!mv){toast(nm(x.sym)+" is already in "+t.n+".");return}}else if(wlNum(t)>=60){toast(t.n+" is full. A list holds up to 60 coins.");return}
 wlsPut(()=>{const l=WLS.L.find(q=>q.id==id);if(l&&!l.w.some(q=>q.src==x.src&&q.sym==x.sym))l.w.push({src:x.src,sym:x.sym})});if(mv){WL=WL.filter(q=>q!==x);saveWL();rpWl();wlLiveSync()}toast(nm(x.sym)+(mv?" moved to ":" copied to ")+t.n+".")}
const WP={};   // last prices of the watchlist coins
function rpToggle(){RPS.open=!RPS.open;if(!PHW())SV("c.rps",RPS);rpShow()}
function rpClose(){if(PHW()&&RPS.open){RPS.open=false;rpShow()}}   // phone only: the list covers the whole chart
// the list of favourite coins: the + in the search window and Alt+W use these
const wlHas=(src,sym)=>WL.some(x=>x.src==src&&x.sym==sym);
function wlToggle(src,sym){if(!src||!sym||(src=="idx"&&!IDX.has(sym)))return"";if(wlHas(src,sym)){WL=WL.filter(x=>!(x.src==src&&x.sym==sym));saveWL();if(RPS.open&&RPS.tab=="wl")rpWl();wlLiveSync();return"out"}
 if(WL.filter(x=>x.sym).length>=60){toast("You can keep up to 60 coins.");return""}WL.push({src,sym});saveWL();if(RPS.open&&RPS.tab=="wl")rpWl();wlFetch();wlLiveSync();return"in"}
function wlAddCur(){
 if(wlHas(sel.src,sel.sym)){toast(nm(sel.sym)+" is already in your list.");return}if(wlToggle(sel.src,sel.sym)=="in")toast(nm(sel.sym)+" added to your list.")}
// on a phone the favourites list is the first thing you see when the page opens (a link to one coin goes straight to its chart)
function rpFav(){if(!PHW())return;let deep=false;try{deep=!!sessionStorage["c.deep"];sessionStorage.removeItem("c.deep")}catch(e){}const t=TAB.L[TAB.c];if(deep||t&&t.lay&&LT[t.lay.t].n==2)return;RPS.open=true;RPS.tab="wl";rpShow()}   // with two charts the page opens on the charts
function rpShow(){const p=$("rp");if(!PHW()&&RPS.tab=="dt")RPS.tab="wl";p.classList.toggle("on",!!RPS.open);p.dataset.t=RPS.tab;$("rph").firstChild.textContent={bk:"Orderbook",tp:"Tape",ob:"Objects"}[RPS.tab]||"";document.querySelectorAll("#rr [data-rr]").forEach(b=>{const o=!!RPS.open&&b.dataset.rr==RPS.tab;b.classList.toggle("on",o);if(b.dataset.rr!="al")b.setAttribute("aria-pressed",o)});$("rpt").classList.toggle("on",!!RPS.open);
 document.querySelectorAll("#rp [data-rt]").forEach(b=>b.classList.toggle("on",b.dataset.rt==RPS.tab));
 OBK.show();if(RPS.open){rpRender();if(RPS.tab=="wl")wlFetch();else if(RPS.tab=="dt")dtFetch()}
 wlLiveSync();setTimeout(size,30)}
function rpRender(){$("rpc").classList.toggle("wlp",RPS.tab=="wl");if(RPS.open&&RPS.tab=="wl")WDT.show();if(!RPS.open||RPS.tab=="bk")return;if(RPS.tab=="wl")rpWlFrame();else if(RPS.tab=="ob")rpOb();else if(RPS.tab=="tp")OF.tape();else rpDt()}
function rpWlFrame(){const c=$("rpc");
 if(!$("wll")){c.innerHTML=`<div class="wt"><button type="button" id="wtn" data-wla="lists" aria-haspopup="menu" aria-expanded="false"><b></b><svg viewBox="0 0 18 18"><path d="M5.500 7.500L9 11l3.500-3.500"/></svg></button><i class="wtf"></i><button type="button" data-wla="find" title="Add a coin to the list" aria-label="Add a coin to the list"><svg viewBox="0 0 18 18"><path d="M9 3.500v11M3.500 9h11"/></svg></button><button type="button" id="wtm" data-wla="menu" title="More" aria-label="More" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 18 18"><circle cx="4" cy="9" r="1.300"/><circle cx="9" cy="9" r="1.300"/><circle cx="14" cy="9" r="1.300"/></svg></button><div id="wtp" role="menu"></div><div id="wtl" role="menu"></div></div><div class="wa" id="wsb" style="display:none"><input type="text" id="wla" maxlength="24" placeholder="Section name" aria-label="Section name" autocomplete="off" spellcheck="false"><button class="chip" data-wla="sec">Add</button></div><div class="wc" aria-hidden="true"><span>Symbol</span><span>Last</span><span>Chg</span><span>Chg%</span></div><div id="wll"></div>`;wlDragInit($("wll"));wlRowInit($("wll"))}
 wlName();rpWl()}
// ---- move a coin (or a section title) up or down by dragging it, like in TradingView. A mouse drags the whole row; on a phone the small grip on the left does, so the rest of the row still scrolls the list.
// The other rows slide aside while you drag, and the list is only changed when you let go.
const WD={s:null};
function wlDragInit(L){if(!L)return;
 L.addEventListener("pointerdown",e=>{
  if(WD.s||(e.pointerType=="mouse"&&e.button!==0)||e.target.closest("button"))return;
  const r=e.target.closest(".wl,.wh");if(!r||r.parentNode!==L||r.classList.contains("cl"))return;   // a folded section stays where it is
  const touch=e.pointerType!="mouse";if(touch&&!e.target.closest(".wg"))return;
  const sc=$("rpc"),rows=[...L.children].filter(c=>c.dataset.wi!==undefined);
  WD.s={id:e.pointerId,L,sc,rows,i:rows.indexOf(r),y:e.clientY,sc0:sc.scrollTop,go:false,t:rows.indexOf(r),cy:e.clientY};
  if(WD.s.i<0){WD.s=null;return}
  window.addEventListener("pointermove",wlDragMove);window.addEventListener("pointerup",wlDragEnd);window.addEventListener("pointercancel",wlDragEnd)});
 L.addEventListener("dragstart",e=>e.preventDefault())}
function wlDragStart(){const s=WD.s;s.go=true;const k=s.sc.scrollTop;
 s.tops=s.rows.map(r=>{const b=r.getBoundingClientRect();return{m:b.top+b.height/2+k,h:b.height}});   // where every row sits (in the scrolled list) before anything moves
 document.documentElement.classList.add("wdg");s.rows[s.i].classList.add("wd");s.rows.forEach((r,j)=>{if(j!=s.i)r.classList.add("ws")});
 try{window.getSelection().removeAllRanges()}catch(e){}
 s.raf=requestAnimationFrame(wlDragTick)}
function wlDragPlace(){const s=WD.s;if(!s||!s.go)return;
 const dy=s.cy-s.y+(s.sc.scrollTop-s.sc0),me=s.tops[s.i],c=me.m+dy;let t=0;
 s.tops.forEach((q,j)=>{if(j!=s.i&&q.m<c)t++});s.t=t;
 s.rows.forEach((r,j)=>{if(j==s.i){r.style.transform="translateY("+dy+"px)";return}
  const sh=s.i<t&&j>s.i&&j<=t?-me.h:s.i>t&&j>=t&&j<s.i?me.h:0;r.style.transform=sh?"translateY("+sh+"px)":""})}
// near the top or the bottom of the list it scrolls by itself
function wlDragTick(){const s=WD.s;if(!s||!s.go)return;const b=s.sc.getBoundingClientRect();let v=0;if(s.cy<b.top+34)v=-Math.min(14,(b.top+34-s.cy)/3+2);else if(s.cy>b.bottom-34)v=Math.min(14,(s.cy-b.bottom+34)/3+2);
 if(v){const o=s.sc.scrollTop;s.sc.scrollTop=o+v;if(s.sc.scrollTop!==o)wlDragPlace()}
 s.raf=requestAnimationFrame(wlDragTick)}
function wlDragMove(e){const s=WD.s;if(!s||e.pointerId!==s.id)return;s.cy=e.clientY;
 if(!s.go){if(Math.abs(e.clientY-s.y)<5&&Math.abs(e.clientX-(s.x0===undefined?(s.x0=e.clientX):s.x0))<5)return;if(e.pointerType!="mouse")e.preventDefault();wlDragStart()}
 wlDragPlace()}
function wlDragEnd(e){const s=WD.s;if(!s||e.pointerId!==s.id)return;
 window.removeEventListener("pointermove",wlDragMove);window.removeEventListener("pointerup",wlDragEnd);window.removeEventListener("pointercancel",wlDragEnd);
 if(!s.go){WD.s=null;return}
 cancelAnimationFrame(s.raf);const t=s.t,i=s.i,drop=e.type!="pointercancel";
 document.documentElement.classList.remove("wdg");s.rows.forEach(r=>{r.classList.remove("wd","ws");r.style.transform=""});
 // the click that follows a drag must not open the coin
 const nc=ev=>{ev.stopPropagation();ev.preventDefault()};window.addEventListener("click",nc,true);setTimeout(()=>window.removeEventListener("click",nc,true),60);
 WD.s=null;
 if(drop&&t!==i){const m=WL.splice(i,1)[0];WL.splice(t,0,m);saveWL()}
 rpWl();if(drop&&t!==i)wlLiveSync()}
function rpWl(){const L=$("wll");if(!L||WD.s&&WD.s.go)return;let hd=0;
 L.innerHTML=WL.length?WL.map((x,i)=>{
  if(x.h!==undefined){hd=x.c?1:0;return`<div class="wh${x.c?" cl":""}" data-wi="${i}" data-wsec="${i}" title="Click to fold or open this section"><span class="wg" title="Drag to move" aria-hidden="true"><svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor"><circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/><circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/></svg></span><svg class="wv" viewBox="0 0 14 14"><path d="M3.500 5.500L7 9l3.500-3.500"/></svg><span>${esc(x.h)}</span><button class="x" data-wlx="${i}" title="Remove this section" aria-label="Remove">✕</button></div>`}
  const q=WP[x.src+x.sym],on=x.src==sel.src&&x.sym==sel.sym;
  return`<div class="wl ${on?"on":""}${hd?" hid":""}" data-wls="${i}" data-wi="${i}"><span class="wg" title="Drag to move" aria-hidden="true"><svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor"><circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/><circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/></svg></span><span class="n" title="${esc(wlT(x))}">${wlB(x.src,x.sym)}<span>${wlS(x)}</span>${x.src!="idx"&&EX.exOf(x.src)!="binance"&&!/^X(AU|AG)USD$/.test(x.sym)?`<small>${esc(EX.EXN[EX.exOf(x.src)])}</small>`:""}</span><span class="p">${q?wlN(x.src,x.sym,q.p):"…"}</span><span class="d ${q&&isFinite(q.c)?pcol(q.c):"mut"}">${wlD(q,x)}</span><span class="c ${q&&isFinite(q.c)?pcol(q.c):"mut"}">${q&&isFinite(q.c)?(q.c>=0?"+":"")+q.c.toFixed(2)+"%":""}</span><button class="x" data-wlx="${i}" title="Remove" aria-label="Remove">✕</button></div>`}).join(""):`<div class="wn">Your list is empty. Press + to add a coin.</div>`}
// the round sign of a coin: its first letter on a colour of its own
const WBC={BTC:"#f0871a",ETH:"#5f79e0",SOL:"#8a4de8",BNB:"#c99a06",XRP:"#4d6a8f",DOGE:"#a98d2b",ADA:"#2b62d9",LINK:"#3560d8",LTC:"#5673b8",TRX:"#d93a3a",AVAX:"#dc4444",XAU:"#b98a1e",PAXG:"#b98a1e",XAG:"#7f8ca3",USDT:"#1f9a77",TOTAL:"#4a5a92",TOTAL2:"#4a5a92",TOTAL3:"#4a5a92",OTHERS:"#4a5a92"},wlBs=s=>EX.split(s)[0]||s;
function wlB(src,sym){const b=src=="idx"?nm(sym).replace(/\.D$/,""):wlBs(sym).replace(/^10+/,"");let h=0;for(const c of b)h=(h*31+c.charCodeAt(0))%360;return`<i class="wb" style="--h:${WBC[b]||"hsl("+h+" 46% 42%)"}" aria-hidden="true">${esc(b[0]||"?")}</i>`}
// BTCUSDT, and .P behind a perpetual contract
const wlS=x=>{const t=TRF.short(x.src,x.sym);if(t)return`<b>${esc(t)}</b><span class="q">.P</span>`;if(x.src=="idx")return`<b>${esc(nm(x.sym))}</b>`;const N0=EX.exOf(x.src)=="binance"&&NAMES[x.sym],b=N0?nm(x.sym):wlBs(x.sym);return`<b>${esc(b)}</b><span class="q">${esc(N0||EX.exOf(x.src)!="binance"&&!/^X(AU|AG)USD$/.test(x.sym)?"":x.sym.slice(b.length))}${EX.isFut(x.src)?".P":""}</span>`},wlT=x=>x.src=="idx"?IDX.desc(x.sym):TRF.name(x.src,x.sym)?TRF.desc(x.src,x.sym):EX.lbl(x.src,x.sym)+", "+EX.srcName(x.src);
// ---- live prices for the favourites list, like a TradingView watchlist: one websocket per Binance market (spot, perpetual) for all the coins in the list.
// The other exchanges and any coin the stream has not covered are asked over the normal way every few seconds, with a time limit so one slow answer can never freeze the list.
let WSEQ=0;
// The % and the dollar change of a row are counted from the start of today's daily candle: 05:00 AM in Pakistan, which is 00:00 UTC, when the exchanges begin their day
// (the same as the Chg column of TradingView). The last 24 hours of the exchange are kept as c24 and d24 and are shown only if the day open cannot be loaded.
// DO[key]={o,day}: the price at the start of today. DOF[key]: the exchange did not answer, do not ask again before this time.
const DO={},DOF={},wlDay=()=>Math.floor(Date.now()/864e5),wlRef=k=>{const d=DO[k];return d&&d.day==wlDay()?d.o:0};
function wlSet(src,sym,p,c,op,own){if(!(p>0))return;const k=src+sym,o=WP[k],cc=isFinite(c)?c:(o?o.c24:NaN);
 WP[k]={p,c24:cc,d24:op>0?p-op:(isFinite(cc)?p-p/(1+cc/100):NaN),own:!!own,t:Date.now(),v:++WSEQ};wlCalc(k)}
function wlCalc(k){const q=WP[k];if(!q)return;const r=q.own?0:wlRef(k);
 if(r>0){q.c=(q.p-r)/r*100;q.d=q.p-r}   // since the day opened
 else if(q.own||DOF[k]>Date.now()){q.c=q.c24;q.d=q.d24}   // the market charts bring their own day numbers; a coin whose day open could not be loaded shows the 24 hour change until it can
 else{q.c=NaN;q.d=NaN}}   // the day open is on its way: price only for a moment
function wlRe(k){const q=WP[k];if(q){wlCalc(k);q.v=++WSEQ}}
// the change in dollars (like the Chg column of a TradingView watchlist), written with the same number of decimals as the price
// the price of a row is written for that coin (or market chart) itself, never in the style of the chart that is open: with USDT.D open it used to get a % after it
const wlN=(src,sym,v)=>src=="idx"?(IDX.has(sym)?IDX.fmt(sym).tag(v):String(v)):nfc(v);
function wlD(q,x){if(!q||!isFinite(q.d))return"";const sg=q.d<0?"-":"+",v=Math.abs(q.d);
 if(x&&x.src=="idx"){return IDX.kind(x.sym)=="cap"?sg+IDX.fmt(x.sym).tag(v):sg+v.toFixed(2)}   // a size: +23.45B, a share of the market: +0.12 (points)
 const s=nfc(q.p),m=/\.(\d+)\s*$/.exec(s),dec=m?m[1].length:0;return sg+nfmt(dec,dec).format(v)}
const WLV={hi:{},ws:{},sub:{spot:new Set(),fut:new Set()},tr:{spot:0,fut:0},tt:{},lt:{},msg:0,pt:0,ban:0,bad:{},fl:[],ft:0};
const wlOn=()=>RPS.open&&RPS.tab=="wl"&&!document.hidden&&VIS;
const wlLive=()=>Date.now()-WLV.msg<12000;
function wlWanted(src){const s=new Set();for(const x of WL)if(x.sym&&x.src==src&&/^[A-Z0-9]{2,}$/.test(x.sym))s.add(x.sym.toLowerCase()+"@miniTicker");return s}
function wlConn(src){
 if(WLV.ws[src]||WLV.tt[src])return;let w;try{w=new WebSocket(WSU[src])}catch(e){return}
 WLV.ws[src]=w;WLV.sub[src]=new Set();
 w.onopen=()=>{if(WLV.ws[src]!==w)return;WLV.tr[src]=0;WLV.lt[src]=Date.now();wlSub(src)};
 w.onmessage=m=>{try{const d=JSON.parse(m.data).data;if(!d||d.e!=="24hrMiniTicker")return;const o=+d.o,c=+d.c;WLV.msg=WLV.lt[src]=Date.now();wlSet(src,d.s,c,o>0?(c-o)/o*100:NaN,o);wlSchedule()}catch(e){}};
 w.onclose=()=>{if(WLV.ws[src]!==w)return;WLV.ws[src]=null;WLV.sub[src]=new Set();if(wlOn()&&wlWanted(src).size)WLV.tt[src]=setTimeout(()=>{WLV.tt[src]=0;if(wlOn())wlConn(src)},Math.min(20000,2000*(++WLV.tr[src])))};
 w.onerror=()=>{try{w.close()}catch(e){}}}
function wlSub(src){const w=WLV.ws[src];if(!w||w.readyState!==1)return;const want=wlWanted(src),have=WLV.sub[src],add=[...want].filter(s=>!have.has(s)),del=[...have].filter(s=>!want.has(s));
 try{if(add.length)w.send(JSON.stringify({method:"SUBSCRIBE",params:add,id:1}));if(del.length)w.send(JSON.stringify({method:"UNSUBSCRIBE",params:del,id:2}))}catch(e){return}
 WLV.sub[src]=want}
// the streams run only while the list is on the screen; closing the panel or leaving the page stops them
function wlLiveSync(){
 for(const src of["spot","fut"]){
  if(wlOn()&&wlWanted(src).size){if(!WLV.ws[src])wlConn(src);else wlSub(src)}
  else{clearTimeout(WLV.tt[src]);WLV.tt[src]=0;const w=WLV.ws[src];if(w){WLV.ws[src]=null;w.onclose=w.onmessage=w.onerror=null;try{w.close()}catch(e){}}WLV.sub[src]=new Set()}}}
function wlVis(v){wlLiveSync();if(v&&RPS.open&&RPS.tab=="wl")wlFetch()}
function wlSchedule(){if(WLV.pt)return;WLV.pt=setTimeout(()=>{WLV.pt=0;wlPaint()},250)}
function wlClearFl(){WLV.ft=0;for(const p of WLV.fl)p.className="p";WLV.fl.length=0}
// only the numbers that changed are written into the list (no rebuild), and a price that moved flashes green or red for a moment
function wlPaint(){if(!RPS.open||RPS.tab!="wl"||WD.s&&WD.s.go)return;const L=$("wll");if(!L)return;if(L.children.length!==WL.length){rpWl();return}
 for(let i=0;i<WL.length;i++){const x=WL[i];if(x.h!==undefined)continue;const q=WP[x.src+x.sym],r=L.children[i];if(!q||!r||r._v===q.v)continue;
  const p=r.querySelector(".p"),c=r.querySelector(".c"),dl=r.querySelector(".d");if(!p||!c||!dl)continue;
  const dir=r._pp!==undefined?(q.p>r._pp?1:q.p<r._pp?-1:0):0;r._v=q.v;r._pp=q.p;
  const pt=wlN(x.src,x.sym,q.p);if(p.textContent!==pt)p.textContent=pt;
  const ok=isFinite(q.c),ct=ok?(q.c>=0?"+":"")+q.c.toFixed(2)+"%":"",cc="c "+(ok?pcol(q.c):"mut");
  if(c.textContent!==ct)c.textContent=ct;if(c.className!==cc)c.className=cc;
  const dt=wlD(q,x),dc="d "+(ok?pcol(q.c):"mut");if(dl.textContent!==dt)dl.textContent=dt;if(dl.className!==dc)dl.className=dc;
  if(dir){p.className="p "+(dir>0?"fu":"fd");WLV.fl.push(p)}}
 if(WLV.fl.length&&!WLV.ft)WLV.ft=setTimeout(wlClearFl,700);
 const t=$("wtn");if(t)t.classList.toggle("lv",wlLive());WDT.live()}
async function wlGet(u){if(!/fapi/.test(u)&&typeof banLeft=="function"&&banLeft()>0)return null;const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
 try{const r=await fetch(u,{cache:"no-store",signal:c.signal});if(r.status==429||r.status==418){if(!/fapi/.test(u)&&typeof banSet=="function")banSet(r);WLV.ban=Date.now()+Math.min(300,+r.headers.get("retry-after")||60)*1000;return null}return r.ok?await r.json():null}catch(e){return null}finally{clearTimeout(t)}}
// the price at the start of today's daily candle of one coin: Binance from its own server (the host that answered last goes first), the other exchanges through the same adapters as the charts
async function wlOpenOf(src,sym){const t0=wlDay()*864e5;let a=null;
 if(EX.exOf(src)=="binance"){const H=HOSTS[src];for(let j=0;j<H.length&&!a;j++){const i=((WLV.hi[src]||0)+j)%H.length;if(Date.now()<WLV.ban)return 0;
   const r=await wlGet(H[i]+"/klines?symbol="+sym+"&interval=1d&limit=2");if(Array.isArray(r)&&r.length){WLV.hi[src]=i;a=r.map(x=>({t:+x[0],o:+x[1],c:+x[4]}))}}}
 else{try{a=await EX.k(src,sym,"1d",2)}catch(e){}}
 if(!a||!a.length)return 0;
 const td=a.find(x=>x.t==t0);if(td&&td.o>0)return td.o;   // today's candle
 const y=a.find(x=>x.t==t0-864e5);return y&&y.c>0?y.c:0}   // the new candle is not there yet in the first seconds of the day: the close of yesterday is the same price
// the up and down keys walk through the watchlist, like TradingView (section names are skipped; at the end it stays there)
let WLKT=0;
function wlStep(d,rep){const n=performance.now();if(rep&&n-WLKT<140)return true;WLKT=n;const it=WL.filter(x=>x.sym);if(!it.length)return false;
 const i=it.findIndex(x=>x.src==sel.src&&x.sym==sel.sym),j=i<0?(d>0?0:it.length-1):Math.max(0,Math.min(it.length-1,i+d));if(j==i)return true;
 pickSym(it[j].src,it[j].sym);if(RPS.open&&RPS.tab=="wl"){rpWl();const e=document.querySelector("#wll .wl.on");if(e)e.scrollIntoView({block:"nearest"})}return true}
let WLOR=0;
async function wlOpens(it){if(WLOR)return;const now=Date.now(),need=[],seen=new Set();
 for(const x of it){if(x.src=="idx"||!x.sym||!EX.ok(x.src))continue;const k=x.src+x.sym;if(seen.has(k)||wlRef(k)>0||DOF[k]>now)continue;seen.add(k);need.push({k,src:x.src,sym:x.sym})}
 if(!need.length)return;WLOR=1;
 try{let i=0;await Promise.all(Array.from({length:Math.min(6,need.length)},async()=>{for(;;){const n=need[i++];if(!n)return;
   const o=await wlOpenOf(n.src,n.sym);if(o>0){DO[n.k]={o,day:wlDay()};delete DOF[n.k]}else DOF[n.k]=Date.now()+(Date.now()<WLV.ban?15e3:6e4);
   wlRe(n.k);wlSchedule()}}))}finally{WLOR=0}}
async function wlFetch(){
 wlOpens(WL.filter(x=>x.sym));
 const it=WL.filter(x=>x.sym);if(!it.length)return;const now=Date.now(),jobs=[],gate=now<WLV.ban;
 const stale=x=>{const k=x.src+x.sym,q=WP[k];return(!q||now-WLV.lt[x.src]>12000||!(WLV.lt[x.src]>0)||now-q.t>20000)&&!(WLV.bad[k]>now)};   // the coins the stream is already giving are not asked again
 const sp=[...new Set(it.filter(x=>x.src=="spot"&&stale(x)).map(x=>x.sym))],fu=[...new Set(it.filter(x=>x.src=="fut"&&stale(x)).map(x=>x.sym))];
 const one=async(src,s)=>{for(const h of HOSTS[src]){if(Date.now()<WLV.ban)return;const t=await wlGet(h+"/ticker/24hr?symbol="+s);if(t&&t.symbol){wlSet(src,t.symbol,+t.lastPrice,+t.priceChangePercent,+t.openPrice);return}}WLV.bad[src+s]=Date.now()+12e4};
 if(sp.length&&!gate)jobs.push((async()=>{for(const h of HOSTS.spot){if(Date.now()<WLV.ban)return;const a=await wlGet(h+"/ticker/24hr?symbols="+encodeURIComponent(JSON.stringify(sp)));if(Array.isArray(a)){for(const t of a)wlSet("spot",t.symbol,+t.lastPrice,+t.priceChangePercent,+t.openPrice);return}}
  await Promise.all(sp.slice(0,30).map(s=>one("spot",s)))})());   // one wrong name makes the batch fail: ask one by one
 if(!gate)for(const s of fu.slice(0,30))jobs.push(one("fut",s));
 {const ix=[...new Set(it.filter(x=>x.src=="idx"&&IDX.has(x.sym)).map(x=>x.sym))];   // the market charts: one list of 24 hour prices for all of them, asked at most every 12 seconds
  const miss=ix.some(k=>!WP["idx"+k]);   // a chart that was just added is asked for at once; the rest every 12 seconds
  if(ix.length&&!gate&&!WLV.ixb&&now-(WLV.ix||0)>(miss?1500:12000)){WLV.ix=now;WLV.ixb=1;jobs.push(IDX.quote(ix).then(o=>{for(const k of ix){const v=o[k];if(v)wlSet("idx",k,v.p,v.o>0?(v.p-v.o)/v.o*100:NaN,v.o,true)}}).catch(()=>{WLV.ix=Date.now()-6000}).finally(()=>{WLV.ixb=0}))}}
 for(const src of[...new Set(it.map(x=>x.src).filter(s=>s!="idx"&&EX.exOf(s)!="binance"&&EX.ok(s)))])jobs.push((async()=>{await EX.ticks(src);for(const x of it)if(x.src==src){const t=EX.tick(src,x.sym);if(t&&t.p>0)wlSet(src,x.sym,t.p,t.c)}})());   // the other exchanges: the numbers that came with their coin list
 await Promise.all(jobs);wlPaint()}
// the top line of the list, like TradingView: + opens the search window (a coin you press there goes to the list), the three dots open a small menu
function wlLists(on){const p=$("wtl"),b=$("wtn");if(!p||!b)return;if(on){wlMenu(false);WLS.L=(L=>L.length?L:WLS.L)(wlsRead());const c=wlCur();if(c)c.w=WL;const one=WLS.L.length<2,B=(a,t,x)=>`<button type="button" role="menuitem" data-wla="${a}"${x||""}>${t}</button>`;
  p.innerHTML=`<div class="wll">${WLS.L.map(l=>`<button type="button" role="menuitemradio" aria-checked="${l.id==WLS.a}" class="${l.id==WLS.a?"on":""}" data-wla="go" data-id="${esc(l.id)}"><span>${esc(l.n)}</span><small>${wlNum(l)}</small></button>`).join("")}</div>`+B("new","New list",' class="nw"')+`<hr>`+B("ren","Rename")+B("copy","Make a copy")+B("clear","Remove all coins",WL.length?"":" disabled")+B("del","Delete this list",one?' disabled title="You need at least one list"':"")}
 p.classList.toggle("on",!!on);b.setAttribute("aria-expanded",on?"true":"false")}
// the menu of one coin in the list: right click with the mouse, hold with a finger
function wlRow(i,x,y){const it=WL[i],p=$("cm");if(!it||!it.sym)return;closePops();const O=WLS.L.filter(l=>l.id!=WLS.a),pk=(t,m)=>O.map(l=>`<button data-wlr="${m}" data-i="${i}" data-id="${esc(l.id)}">${t} ${esc(l.n)}</button>`).join("");let m=$("wrm");if(!m){m=document.createElement("div");m.id="wrm";m.setAttribute("role","menu");document.body.appendChild(m);m.addEventListener("click",e=>{const b=e.target.closest("[data-wlr]");if(!b)return;const j=+b.dataset.i,k=b.dataset.wlr;m.classList.remove("on");if(WL[j]!==m._x)return;if(k=="tab")tabOpen(WL[j].src,WL[j].sym);else if(k=="x"){WL.splice(j,1);saveWL();rpWl();wlLiveSync()}else if(k=="new"){const q=WL[j],l=wlNew("",[{src:q.src,sym:q.sym}]);if(l)wlSecBox(true,"ren")}else wlSend(j,b.dataset.id,k=="mv")})}
 m._x=it;m.innerHTML=`<p>${esc(nm(it.sym))}</p><button data-wlr="tab" data-i="${i}">Open in a new tab</button>${pk("Move to","mv")}${pk("Copy to","cp")}<button data-wlr="new" data-i="${i}">Copy to a new list</button><button data-wlr="x" data-i="${i}">Remove from this list</button>`;m.classList.add("on");const r=m.getBoundingClientRect();m.style.left=Math.max(6,Math.min(x,innerWidth-r.width-6))+"px";m.style.top=Math.max(6,Math.min(y,innerHeight-r.height-6))+"px"}
function wlRowInit(L){let t=0,h=0;const row=e=>{const r=e.target.closest(".wl");return r&&r.dataset.wls!=null?+r.dataset.wls:-1};
 L.addEventListener("contextmenu",e=>{const i=row(e);if(i<0)return;e.preventDefault();clearTimeout(t);if(!h)wlRow(i,e.clientX,e.clientY)});
 L.addEventListener("touchstart",e=>{h=0;clearTimeout(t);const i=row(e);if(i<0||e.touches.length>1||e.target.closest(".wg,button"))return;const q=e.touches[0],x=q.clientX,y=q.clientY;t=setTimeout(()=>{h=1;wlRow(i,x,y)},520)},{passive:true});
 for(const n of["touchmove","touchcancel"])L.addEventListener(n,()=>clearTimeout(t),{passive:true});L.addEventListener("touchend",e=>{clearTimeout(t);if(h){e.preventDefault();setTimeout(()=>{h=0},60)}})}
document.addEventListener("pointerdown",e=>{const m=$("wrm");if(m&&m.classList.contains("on")&&!e.target.closest("#wrm"))m.classList.remove("on");const p=$("wtl");if(p&&p.classList.contains("on")&&!e.target.closest("#wtl,#wtn"))wlLists(false)},true);
document.addEventListener("keydown",e=>{const m=$("wrm");if(e.key=="Escape"&&m&&m.classList.contains("on")){m.classList.remove("on");e.stopPropagation()}},true);
function wlMenu(on){const p=$("wtp"),m=$("wtm");if(!p||!m)return;if(on)wlLists(false);if(on)p.innerHTML=`<button type="button" role="menuitem" data-wla="cur">Add ${esc(nm(sel.sym))} (this chart)</button><button type="button" role="menuitem" data-wla="secq">Add section</button><p>Ready lists (stocks and commodities)</p>${Object.keys(TRF.PACK).map(k=>`<button type="button" role="menuitem" data-wla="pk" data-pk="${k}">${TRF.PACK[k][0]}</button>`).join("")}<p>Drag a coin up or down to move it.</p>`;p.classList.toggle("on",!!on);m.setAttribute("aria-expanded",on?"true":"false")}
// a ready list: a heading and its names, only those that Binance really has and that are not in the list yet
async function wlPack(k){const P=TRF.PACK[k];if(!P)return;await TRF.load("fut");const have=P[1].filter(b=>TRF.of("fut",b+"USDT")),add=have.filter(b=>!wlHas("fut",b+"USDT")),n=WL.filter(x=>x.sym).length;
 if(!have.length){toast("The list of Binance could not be loaded. Try again in a minute.");return}if(!add.length){toast(P[0]+": all of them are already in your list.");return}
 if(n+add.length>60){toast("You can keep up to 60 coins. There is room for "+Math.max(0,60-n)+" more.");return}
 const at=WL.findIndex(x=>x.h==P[0]),it=add.map(b=>({src:"fut",sym:b+"USDT"}));if(at<0)WL.push({h:P[0]},...it);else WL.splice(at+1,0,...it);
 saveWL();rpWl();wlFetch();wlLiveSync();toast(P[0]+": "+add.length+" added.");const l=$("wll")&&[...$("wll").children][at<0?WL.length-it.length-1:at];if(l)l.scrollIntoView({block:"nearest"})}
// one line to type in: the name of a section, of a new list, or a new name for this list
let WBX="";function wlSecBox(on,k){const b=$("wsb");if(!b)return;WBX=on?k||"":"";b.style.display=on?"":"none";const i=$("wla"),l=wlCur();i.placeholder=WBX=="new"?"Name of the new list":WBX=="ren"?"New name":"Section name";i.setAttribute("aria-label",i.placeholder);i.maxLength=WBX?30:24;b.querySelector("button").textContent=WBX=="ren"?"Save":WBX=="new"?"Create":"Add";i.value=WBX=="ren"&&l?l.n:"";if(on){$("rpc").scrollTop=0;i.focus();if(i.value)i.select()}}
function wlAddSec(){const v=($("wla").value||"").trim(),k=WBX;if(k){wlSecBox(false);if(k=="new")wlNew(v);else if(v)wlRen(v);return}if(!v){wlSecBox(false);return}WL.push({h:v.slice(0,24)});saveWL();wlSecBox(false);rpWl();const l=$("wll").lastElementChild;if(l)l.scrollIntoView({block:"nearest"})}
document.addEventListener("pointerdown",e=>{const p=$("wtp");if(p&&p.classList.contains("on")&&!e.target.closest("#wtp,#wtm"))wlMenu(false)},true);
// objects: drawings and indicators on this chart
function rpOb(){const c=$("rpc"),dr=DR.items().reverse(),ind=IND.list();let h="";
 h+=`<div class="wh"><span>Drawings (${dr.length})</span></div>`;
 h+=dr.length?dr.map(d=>`<div class="ob ${d.sel?"on":""} ${d.hid?"off":""}" data-obd="${d.id}"><i style="background:${d.c}"></i><span class="n">${esc(d.x?d.name+": "+d.x:d.name)}</span><button data-obh="${d.id}" class="${d.hid?"":"on"}" title="Show or hide" aria-label="Show or hide">${EYE}</button><button data-obl="${d.id}" class="${d.lk?"on":""}" title="Lock" aria-label="Lock">${LOCK}</button><button data-obx="${d.id}" title="Delete" aria-label="Delete">${TRASH}</button></div>`).join(""):`<div class="wn">No drawings on this coin yet.</div>`;
 h+=`<div class="wh"><span>Indicators (${ind.length})</span></div>`;
 h+=ind.length?ind.map(d=>`<div class="ob ${d.on?"":"off"}" data-obi="${d.id}"><i style="background:${d.c[0]}"></i><span class="n">${esc(IND.label(d))}</span><button data-obit="${d.id}" class="${d.on?"on":""}" title="Show or hide" aria-label="Show or hide">${EYE}</button><button data-obix="${d.id}" title="Remove" aria-label="Remove">${TRASH}</button></div>`).join(""):`<div class="wn">No indicators.</div>`;
 if(CMP.length){h+=`<div class="wh"><span>Compared coins (${CMP.length})</span></div>`+CMP.map(m=>`<div class="ob" data-obc="${m.id}"><i style="background:${m.col}"></i><span class="n">${esc(nm(m.sym))}${EX.isFut(m.src)?".P":""}</span><button data-obcx="${m.id}" title="Remove" aria-label="Remove">${TRASH}</button></div>`).join("")}
 c.innerHTML=h}
// ================= under the watchlist: the details of the coin on the chart, and the two edges that can be dragged =================
const WDT=(()=>{const C={};let mn=ST("c.wdm",0)?1:0,tk=0,last="";
const key=()=>sel.src+"|"+sel.sym,vis=()=>RPS.open&&RPS.tab=="wl"&&!PHW()&&!PANE;
// a year of daily candles, read once for a coin; after that only the newest two
async function load(){const k=key(),src=sel.src,sym=sel.sym,o=C[k];if(src=="idx"||!vis()||mn||document.hidden||!VIS||o&&(o.b||Date.now()-o.at<(o.a?3e4:2e4)))return;const q=C[k]=o||{a:null,at:0};q.b=1;
 try{const a=await getK(src,sym,"1d",q.a?2:370);if(a&&a.length){if(!q.a)q.a=a;else for(const x of a){const l=q.a[q.a.length-1];if(x.t==l.t)q.a[q.a.length-1]=x;else if(x.t>l.t)q.a.push(x)}}else if(!q.a)q.e=1}catch(e){if(!q.a)q.e=1}
 q.at=Date.now();q.b=0;const ks=Object.keys(C);if(ks.length>40)delete C[ks[0]];if(k==key())draw()}
function px(){const w=WP[sel.src+sel.sym];if(w&&Date.now()-w.t<15e3)return w.p;if(!MS.rpOn&&K.length)return K[K.length-1].c;const q=C[key()];return q&&q.a?q.a[q.a.length-1].c:NaN}
// the change since the close of the day N days ago; for the year so far, since the last close of the old year
function perf(a,p){const D=864e5,l=a[a.length-1].t,at=t=>{if(a[0].t>t)return NaN;for(let i=a.length-1;i>=0;i--)if(a[i].t<=t)return(p/a[i].c-1)*100;return NaN},y=Date.UTC(new Date(l).getUTCFullYear(),0,1);return[["1W",at(l-7*D)],["1M",at(l-30*D)],["3M",at(l-91*D)],["6M",at(l-182*D)],["YTD",at(y-D)],["1Y",at(l-365*D)]]}
const pct=v=>isFinite(v)?(v>=0?"+":"")+(Math.abs(v)>=1e3?Math.round(v).toLocaleString("en"):v.toFixed(2))+"%":"none yet",N=v=>wlN(sel.src,sel.sym,v);
const rng=(t,l,h,p)=>`<div class="rg"><span>${N(l)}</span><em>${t}</em><span>${N(h)}</span><u style="--w:${(h>l?Math.max(0,Math.min(1,(p-l)/(h-l)))*100:50).toFixed(1)}%"></u></div>`;
function body(){const day=sel.src=="idx"&&sel.tf=="1d"&&!MS.rpOn&&K.length>8,q=sel.src=="idx"?(day?{a:K}:null):C[key()],p=px(),x={src:sel.src,sym:sel.sym},idx=sel.src=="idx",quote=idx?"":EX.split(sel.sym)[1]||"",US=/^(USD|USDT|USDC|FDUSD)$/.test(quote)?"$":"";
 let h=`<div class="s1">${esc(idx?"Market chart, calculated by Tracelyt":EX.srcName(sel.src)+(TRF.desc(sel.src,sel.sym)?" · "+TRF.desc(sel.src,sel.sym):""))}</div><div class="pr"><b>${isFinite(p)?N(p):"…"}</b><i>${esc(quote)}</i></div>`;
 const why=idx?`<p class="s1" style="margin:16px 0 0;line-height:1.5">${esc(IDX.desc(sel.sym))} Tracelyt counts it from the 125 biggest coins: their supply from CoinGecko, their candles from Binance. It agrees with TradingView to about 0.1 point. Coins that Binance does not list move together with the other altcoins.</p>`:"";
 if(idx&&!q){const w=WP[sel.src+sel.sym];return h+(w&&isFinite(w.c)?`<div class="pc ${pcol(w.c)}">${wlD(w,x)} &nbsp;${pct(w.c)}</div>`:"")+'<p class="s1" style="margin:12px 0 0">Open the 1D chart to see its ranges and performance here.</p>'+why}
 if(!q||!q.a)return h+(q&&q.e?'<div class="s1" style="margin-top:10px">The daily candles did not load. Trying again by itself.</div>':"");
 const a=q.a,d=a[a.length-1],o=d.o,ch=p-o,hi=Math.max(d.h,p),lo=Math.min(d.l,p),Y=a.slice(-365),yh=Math.max(hi,...Y.map(k=>k.h)),yl=Math.min(lo,...Y.map(k=>k.l)),m=a.slice(-31,-1),av=m.length?m.reduce((s,k)=>s+(k.v||0),0)/m.length:0;
 h+=`<div class="pc ${pcol(ch)}">${wlD({p,d:ch},x)} &nbsp;${pct(ch/o*100)}</div>`+rng("Range of the day",lo,hi,p)+rng(Y.length>=364?"52 week range":"Range of "+Y.length+" days",yl,yh,p);
 h+=`<h5>Key numbers</h5><div class="ks"><div><span>Open of the day</span>${N(o)}</div>${d.v>0?`<div><span>Volume today</span>${US}${fvol(d.v)}</div>`:""}${av>0?`<div><span>Average volume, 30 days</span>${US}${fvol(av)}</div>`:""}</div>`;
 return h+`<h5>Performance</h5><div class="pf">${perf(a,p).map(r=>`<div class="${isFinite(r[1])?pcol(r[1]):""}"><b class="${isFinite(r[1])?"":"mut"}">${pct(r[1])}</b><small>${r[0]}</small></div>`).join("")}</div>`+why}
function draw(){const e=$("wdt");if(!e||!vis())return;const k=key();if(!$("wdb")||e._k!=k){e._k=k;last="";const x={src:sel.src,sym:sel.sym};e.innerHTML=`<i id="wdg" title="Drag to make the details taller or smaller"></i><div class="wdh">${wlB(sel.src,sel.sym)}<b>${wlS(x)}</b><button type="button" class="wx" data-wdx="1"><svg viewBox="0 0 18 18"><path d="M5 7.500L9 11.500l4-4"/></svg></button></div><div id="wdb"></div>`}
 e.classList.toggle("min",!!mn);const b=e.querySelector(".wx");b.title=mn?"Show the details":"Hide the details";b.setAttribute("aria-label",b.title);b.setAttribute("aria-expanded",!mn);if(mn)return;const h=body();if(h!==last){last=h;$("wdb").innerHTML=h}}
function live(){if(tk||mn||!vis())return;tk=setTimeout(()=>{tk=0;draw()},900)}
function show(){if(!vis())return;draw();load()}
function grab(id,mv,end){const go=e=>{const g=e.target.closest("#"+id);if(!g||e.button>0)return;e.preventDefault();g.classList.add("on");let r=0,l=e;try{g.setPointerCapture(e.pointerId)}catch(x){}const m=q=>{l=q;if(!r)r=requestAnimationFrame(()=>{r=0;mv(l)})},u=()=>{g.classList.remove("on");g.removeEventListener("pointermove",m);g.removeEventListener("pointerup",u);g.removeEventListener("pointercancel",u);end()};g.addEventListener("pointermove",m);g.addEventListener("pointerup",u);g.addEventListener("pointercancel",u)};$("rp").addEventListener("pointerdown",go)}
function init(){const R=$("rp"),w=ST("c.rpw",0),h=ST("c.wdh",0),W=v=>{R.style.setProperty("--rpw",Math.round(Math.max(270,Math.min(v,innerWidth*.45,620)))+"px")},H=v=>{R.style.setProperty("--wdh",(Math.max(.15,Math.min(.7,v))*100).toFixed(1)+"%")};if(w>0)W(w);if(h>0)H(h);
 grab("rpw",e=>{W(R.getBoundingClientRect().right-e.clientX);size()},()=>{SV("c.rpw",R.offsetWidth);size()});grab("wdg",e=>{const r=R.getBoundingClientRect();H((r.bottom-e.clientY)/r.height)},()=>SV("c.wdh",+($("wdt").offsetHeight/R.offsetHeight).toFixed(3)));
 R.addEventListener("dblclick",e=>{if(e.target.id=="rpw"){R.style.removeProperty("--rpw");SV("c.rpw",0);size()}else if(e.target.id=="wdg"){R.style.removeProperty("--wdh");SV("c.wdh",0)}});
 setInterval(()=>{if(vis()&&!document.hidden&&VIS){load();live()}},3e3)}
return{show,live,init,min:()=>{mn=mn?0:1;SV("c.wdm",mn);show()},_:{C,perf}}})();
window.WDT=WDT;
let DTX=null;
async function dtFetch(){if(sel.src=="idx")return;const key=sel.src+sel.sym;let ok=null;
 if(EX.exOf(sel.src)!="binance"){await EX.ticks(sel.src);const t=EX.tick(sel.src,sel.sym);if(key==sel.src+sel.sym){DTX=t?{symbol:sel.sym,ex:1,lastPrice:t.p,priceChangePercent:t.c,highPrice:t.h,lowPrice:t.l,quoteVolume:t.v}:{symbol:sel.sym,ex:2};if(RPS.open&&RPS.tab=="dt")rpDt()}return}
 for(const h of HOSTS[sel.src]){try{const r=await fetch(h+"/ticker/24hr?symbol="+sel.sym);if(!r.ok)continue;ok=await r.json();break}catch(e){}}
 if(ok&&ok.symbol&&key==sel.src+sel.sym){DTX=ok;if(RPS.open&&RPS.tab=="dt")rpDt()}}
function rpDt(){const c=$("rpc"),t=DTX&&DTX.symbol==sel.sym?DTX:null;
 if(sel.src=="idx"){c.innerHTML=`<div class="dt"><div class="big">${esc(nm(sel.sym))}</div><div class="mut">${esc(IDX.desc(sel.sym))}</div><div class="wn" style="padding:10px 0">This chart is calculated by Tracelyt from the 125 biggest coins (their supply from CoinGecko and their candles from Binance). Only these 125 coins count, the same way TradingView does it (TOTAL, BTC.D, USDT.D ... agree with its numbers to about 0.1 point). Coins that Binance does not list move together with the other altcoins, and stablecoins are kept at their size. Coin details and alerts work on coins only. You can add this chart to your watchlist.</div></div>`;return}
 if(!t){c.innerHTML=`<div class="dt"><div class="big">${esc(nm(sel.sym))}</div><div class="mut">${esc(EX.lbl(sel.src,sel.sym))} · ${esc(EX.srcName(sel.src))}</div><div class="wn" style="padding:10px 0">Loading the details of this coin…</div></div>`;return}
 if(t.ex){const f=x=>x!=null&&isFinite(x)&&x>0,r=(a,b)=>`<div class="row"><span class="mut">${a}</span><span>${b}</span></div>`,ch=t.priceChangePercent;
  c.innerHTML=`<div class="dt"><div class="big">${esc(nm(sel.sym))} ${f(t.lastPrice)?`<span class="${isFinite(ch)?pcol(ch):"mut"}" style="font-size:15px">${nf(t.lastPrice)}</span>`:""}</div><div class="mut">${esc(EX.lbl(sel.src,sel.sym))} · ${esc(EX.srcName(sel.src))} · last 24 hours${TRF.desc(sel.src,sel.sym)?"<br>"+esc(TRF.desc(sel.src,sel.sym))+". It follows the price; it is not the real thing itself.":""}</div>
   <div style="margin-top:8px">${t.ex==2?`<div class="wn">This exchange did not give 24 hour numbers for this coin.</div>`:r("Change",isFinite(ch)?`<b class="${pcol(ch)}">${ch>=0?"+":""}${ch.toFixed(2)}%</b>`:"not given")+(f(t.highPrice)?r("High",nf(t.highPrice)):"")+(f(t.lowPrice)?r("Low",nf(t.lowPrice)):"")+(f(t.quoteVolume)?r("Volume (quote)","$"+fvol(t.quoteVolume)):"")}</div></div>`;return}
 const ch=+t.priceChangePercent,r=(a,b)=>`<div class="row"><span class="mut">${a}</span><span>${b}</span></div>`;
 c.innerHTML=`<div class="dt"><div class="big">${esc(nm(sel.sym))} <span class="${pcol(ch)}" style="font-size:15px">${nf(+t.lastPrice)}</span></div><div class="mut">${esc(EX.lbl(sel.src,sel.sym))} · ${esc(EX.srcName(sel.src))} · last 24 hours${TRF.desc(sel.src,sel.sym)?"<br>"+esc(TRF.desc(sel.src,sel.sym))+". It follows the price; it is not the real thing itself.":""}</div>
  <div style="margin-top:8px">${r("Change",`<b class="${pcol(ch)}">${ch>=0?"+":""}${ch.toFixed(2)}% (${nf(+t.priceChange)})</b>`)}${r("High",nf(+t.highPrice))}${r("Low",nf(+t.lowPrice))}${r("Open",nf(+t.openPrice))}${r("Volume (USDT)","$"+fvol(+t.quoteVolume))}${r("Volume ("+esc(nm(sel.sym))+")",fvol(+t.volume))}${r("Trades",(+t.count).toLocaleString())}</div></div>`}
function moreSync(){if(!RPS.open)return;if(RPS.tab=="wl")WDT.show();if(RPS.tab=="ob")rpOb();else if(RPS.tab=="wl")rpWl()}
function panelClick(e){
 if(e.target.closest(".wg"))return;
 const b=e.target.closest("button,.wl,.ob,[data-wsec]");if(!b)return;const d=b.dataset;
 if(d.wsec!=null){const x=WL[+d.wsec];if(x&&x.h!==undefined){if(x.c)delete x.c;else x.c=1;saveWL();rpWl()}return}
 if(d.rpx){rpToggle();return}
 if(d.wdx){WDT.min();return}
 if(d.rt){RPS.tab=d.rt;SV("c.rps",RPS);rpShow();return}
 if(d.wla=="menu"){wlMenu(!$("wtp").classList.contains("on"));return}
 if(d.wla=="lists"){wlLists(!$("wtl").classList.contains("on"));return}
 if((d.wla=="del"||d.wla=="clear")&&!b.classList.contains("sure")){b.classList.add("sure");b.textContent=d.wla=="del"?"Press again to delete it":"Press again to empty it";return}
 if(d.wla){wlMenu(false);wlLists(false)}
 if(d.wla=="go"){wlGo(d.id);return}
 if(d.wla=="new"||d.wla=="ren"){wlSecBox(true,d.wla);return}
 if(d.wla=="copy"){const l=wlCur();if(wlNew(l.n+" copy",WL))wlSecBox(true,"ren");return}
 if(d.wla=="clear"){WL=[];saveWL();rpWl();wlLiveSync();return}
 if(d.wla=="del"){wlDel();return}
 if(d.wla=="find"){EX.openSearch("",true);return}
 if(d.wla=="cur"){wlAddCur();return}
 if(d.wla=="pk"){wlMenu(false);wlPack(d.pk);return}
 if(d.wla=="secq"){wlSecBox(true);return}
 if(d.wla=="sec"){wlAddSec();return}
 if(d.wlx!=null){e.stopPropagation();WL.splice(+d.wlx,1);saveWL();rpWl();wlLiveSync();return}
 if(d.wls!=null){const x=WL[+d.wls];if(x&&x.sym){if(PHW()){RPS.open=false;rpShow()}pickSym(x.src,x.sym)}return}
 if(d.obh){e.stopPropagation();const x=DR.find(d.obh);if(x)DR.field(x.id,"hid",!x.hid);return}
 if(d.obl){e.stopPropagation();const x=DR.find(d.obl);if(x)DR.field(x.id,"lk",!x.lk);return}
 if(d.obx){e.stopPropagation();DR.del(d.obx);return}
 if(d.obit){e.stopPropagation();const m=IND.toggle(d.obit);if(m)toast(m);return}
 if(d.obix){e.stopPropagation();IND.remove(d.obix);return}
 if(d.obcx){e.stopPropagation();cmpDel(d.obcx);return}
 if(d.obd){const x=DR.find(d.obd);if(x){if(x.hid)DR.field(x.id,"hid",false);DR.select(x.id)}return}
 if(d.obi){popTo("ip");return}}

// ================= Compare =================
const CCOL=["#ff8a2a","#b388ff","#2fd18b"];
let CP=[];
const saveCP=()=>SV("c.cmp",CMP.map(m=>({src:m.src,sym:m.sym,col:m.col})));
let cmpId=0,cmpGen=0;
async function cmpFill(m,gen){   // fetch the closes of the compared coin so they cover the candles on the screen
 try{let a=await getK(m.src,m.sym,sel.tf,1000);if(gen!==cmpGen)return;for(const k of a)m.map.set(k.t,k.c);
  let first=a.length?a[0].t:0,pages=0;
  while(first>K[0].t&&pages<30&&(a.length>=999||TFX[sel.tf]&&a.length)){a=await getK(m.src,m.sym,sel.tf,1000,first-1);if(gen!==cmpGen||!a.length)break;for(const k of a)m.map.set(k.t,k.c);first=a[0].t;pages++}
  m.err=false}catch(e){m.err=true}
 if(gen===cmpGen)paint()}
function cmpAdd(src,sym){sym=(sym||"").toUpperCase().replace(/\.P$/,"").replace(/[^A-Z0-9]/g,"");if(!EX.split(sym)[1])sym+="USDT";
 if(!okSym(sym)){toast("That is not a coin name.");return}
 if(LIST[src].length&&!LIST[src].includes(sym)){toast(EX.srcName(src)+" has no coin called "+sym+".");return}
 if(sym==sel.sym&&src==sel.src){toast("That is the coin you are looking at.");return}
 if(CMP.some(m=>m.src==src&&m.sym==sym)){toast(nm(sym)+" is already compared.");return}
 if(CMP.length>=3){toast("You can compare up to 3 coins. Remove one first.");return}
 const used=CMP.map(m=>m.col),m={id:"c"+(++cmpId),src,sym,col:CCOL.find(c=>!used.includes(c))||CCOL[0],map:new Map(),cb:null};
 CMP.push(m);saveCP();cmpFill(m,cmpGen);cmpRender();paint();if(RPS.open)moreSync()}
function cmpDel(id){const i=CMP.findIndex(m=>m.id==id);if(i<0)return;CMP.splice(i,1);saveCP();cmpRender();paint();if(RPS.open)moreSync()}
function cmpReload(){   // the main coin or timeframe changed: fetch the compared coins again
 if(CP&&CP.length&&!CMP.length){for(const x of CP)CMP.push({id:"c"+(++cmpId),src:x.src,sym:x.sym,col:HEXC.test(x.col)?x.col:CCOL[CMP.length%3],map:new Map(),cb:null});CP=null}
 cmpGen++;for(let i=CMP.length-1;i>=0;i--)if(CMP[i].src==sel.src&&CMP[i].sym==sel.sym)CMP.splice(i,1);
 for(const m of CMP){m.map=new Map();m.cb=null;cmpFill(m,cmpGen)}saveCP();if(RPS.open)moreSync()}
// Undo and Redo: this list of compared coins
function cmpSet(a){a=(Array.isArray(a)?a:[]).filter(x=>x&&EX.ok(x.src)&&okSym(x.sym)&&!(x.src==sel.src&&x.sym==sel.sym)).slice(0,3);const old=CMP.slice();CMP.length=0;
 for(const x of a){const o=old.find(m=>m.src==x.src&&m.sym==x.sym),m=o||{id:"c"+(++cmpId),src:x.src,sym:x.sym,col:HEXC.test(x.col)?x.col:CCOL[CMP.length%3],map:new Map(),cb:null};CMP.push(m);if(!o&&K.length)cmpFill(m,cmpGen)}
 saveCP();cmpRender();paint();if(RPS.open)moreSync()}
function cmpMore(){const gen=cmpGen;for(const m of CMP)cmpFill(m,gen)}   // older candles were loaded: fetch the same for the compared coins
async function cmpPoll(){if(!CMP.length||!K.length||document.hidden||MS.rpOn)return;const gen=cmpGen;
 for(const m of CMP){try{const a=await getK(m.src,m.sym,sel.tf,2);if(gen!==cmpGen)return;for(const k of a)m.map.set(k.t,k.c)}catch(e){}}paint()}
function cmpText(i){const k=K[i];if(!k||!CMP.length)return"";let h="";
 for(const m of CMP){const v=m.map.get(k.rt||k.t);h+=`<br><span style="color:${m.col}">${esc(nm(m.sym))}${EX.isFut(m.src)?".P":""} <b>${v!=null?nfc(v):m.err?"no data":"…"}</b></span>`}return h}
function cmpRender(){const p=$("cmp");
 p.innerHTML=`<div class="ph"><b>Compare</b><button class="chip" id="cmx">Close</button></div>
  <p class="mut" style="margin:8px 0 2px">Draw other coins on the same chart. The scale changes to percent, so you can see which coin moved more.</p>
  <div class="sec">Add a coin</div><div class="opts"><input type="text" id="cmi" maxlength="24" placeholder="For example ETH" autocomplete="off" spellcheck="false" style="flex:1;min-width:100px;text-transform:uppercase"><select id="cms">${EX.SRCS.map(s=>`<option value="${s}">${esc(EX.srcName(s))}</option>`).join("")}</select><button class="chip" id="cma">Add</button></div>
  <div class="sec">On this chart</div>`+(CMP.length?CMP.map(m=>`<div class="irow"><i style="width:12px;height:12px;border-radius:50%;background:${m.col};display:inline-block"></i><span class="nm">${esc(nm(m.sym))}${m.src!="spot"?` <small class='mut'>${esc(EX.srcName(m.src))}</small>`:""}</span><button class="chip ic" data-cmd="${m.id}" title="Remove" aria-label="Remove">${XI}</button></div>`).join(""):`<div class="mut" style="padding:6px 0">None. Only the coin you are looking at is drawn.</div>`);
 if($("cms"))$("cms").value=sel.src=="idx"?"spot":sel.src}
function cmpClick(e){const b=e.target.closest("button");if(!b)return;
 if(b.id=="cmx")closePops();else if(b.id=="cma"){const v=$("cmi").value.trim();if(v)cmpAdd($("cms").value,v)}else if(b.dataset.cmd)cmpDel(b.dataset.cmd)}

// ================= Replay =================
// the replay itself is in chart-rep.js. Here: where its bar stands
// the bar can be dragged anywhere on the chart, by the dots or by any empty part of it. The place is kept (as a share of the free room, so it stays on the chart when the window changes).
// Without a chosen place it stands in the middle above the time scale, and above the favourites bar if that is there
let RPP=ST("c.rpp",null);if(RPP&&!(RPP.x>=0&&RPP.x<=1&&RPP.y>=0&&RPP.y<=1))RPP=null;
function rpPlace(){
 const b=$("rpb"),w=$("cw");if(!b||!w||!b.classList.contains("on"))return;
 const W=Math.max(0,w.clientWidth-b.offsetWidth),H=Math.max(0,w.clientHeight-b.offsetHeight);let x,y;
 if(RPP){x=RPP.x*W;y=RPP.y*H}
 else{x=Math.min(W,Math.max(0,(w.clientWidth-(G.padR||72)-b.offsetWidth)/2));y=Math.max(0,H-(PHW()?34:78));   // the small zoom buttons are below it
  const f=$("fvb");if(f&&f.classList.contains("on")&&f.offsetWidth){const l=f.offsetLeft,t=f.offsetTop;if(l<x+b.offsetWidth+6&&l+f.offsetWidth>x-6&&t<y+b.offsetHeight+6&&t+f.offsetHeight>y-6)y=t>=b.offsetHeight+8?t-b.offsetHeight-8:Math.min(H,t+f.offsetHeight+8)}}
 b.style.left=Math.round(x)+"px";b.style.top=Math.round(y)+"px"}
function rpDragStart(e){
 const b=$("rpb"),w=$("cw");if(e.button>0||e.target.closest("button,select,input,label,.rpl"))return;
 const r=b.getBoundingClientRect(),c=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top,x0=e.clientX,y0=e.clientY;let on=false;
 try{b.setPointerCapture(e.pointerId)}catch(x){}
 const mv=ev=>{if(!on&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<4)return;on=true;b.classList.add("mv");const W=Math.max(1,c.width-b.offsetWidth),H=Math.max(1,c.height-b.offsetHeight);
  RPP={x:Math.min(1,Math.max(0,(ev.clientX-c.left-dx)/W)),y:Math.min(1,Math.max(0,(ev.clientY-c.top-dy)/H))};rpPlace()};
 const up=()=>{b.classList.remove("mv");b.removeEventListener("pointermove",mv);b.removeEventListener("pointerup",up);b.removeEventListener("pointercancel",up);if(on)SV("c.rpp",RPP)};
 b.addEventListener("pointermove",mv);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);e.preventDefault()}

// ================= settings window of one drawing =================
let DSID=null,DSTAB="st";
const dtl=t=>{const d=new Date(t);return d.getFullYear()+"-"+two(d.getMonth()+1)+"-"+two(d.getDate())+"T"+two(d.getHours())+":"+two(d.getMinutes())};
function dsPts(d){const T=TOOLS[d.k];
 if(T)return d.q.map((q,i)=>[T.n>1?"Point "+(i+1):"Point",q.t,q.p,i]);
 if(d.k=="hl")return[["Price",d.a.t,d.a.p,0,"p"]];if(d.k=="vl")return[["Time",d.a.t,d.a.p,0,"t"]];
 if(d.k=="brush")return[];
 if(d.k=="pos")return[["Entry",d.a.t,d.a.p,0],["Target",d.b.t,d.b.p,1]];
 return d.b?[["Point 1",d.a.t,d.a.p,0],["Point 2",d.b.t,d.b.p,1]]:[["Point",d.a.t,d.a.p,0]]}
// ---- small pieces used by the settings window of a drawing ----
const chk2=(k,l,v)=>row(l,`<input type="checkbox" data-df="${k}" ${v?"checked":""}>`);
const dsSel=(k,l,o,v,ty)=>row(l,`<select data-df="${k}" data-ty="${ty||"n"}">${o.map(x=>`<option value="${x[0]}" ${String(x[0])==String(v)?"selected":""}>${esc(x[1])}</option>`).join("")}</select>`);
const pct=v=>Math.round(v*100);
const dsCol=(k,l,v)=>row(l,`<input type="color" data-df="${k}" value="${v}">`);
const dsRng=(ok,o)=>`<input type="range" data-df="${ok}" min="0" max="100" value="${pct(o)}" title="How strong the colour is"><b class="pc">${pct(o)}%</b>`;
// a colour, with a slider for how see-through it is, and (when sk is given) a switch in front of it
const dsCop=(l,ck,c,ok,o,sk,on)=>row(l,`<span class="cc">${sk?`<input type="checkbox" data-df="${sk}" ${on?"checked":""}>`:""}<input type="color" data-df="${ck}" value="${c}">${ok?dsRng(ok,o):""}</span>`);
const dsNum=(k,l,v,a,b,st)=>row(l,`<input type="number" data-df="${k}" value="${v}" min="${a}" max="${b}" step="${st||1}">`);
const opts=(a,v,suf)=>{a=a.slice();if(!a.includes(v))a.push(v);a.sort((x,y)=>x-y);return a.map(n=>[n,n+suf])};
const WOP=w=>opts([1,2,3,4,5,6],w,w==1?" px":" px"),SZOP=s=>opts([10,11,12,13,14,16,18,20,24,28,32,40,48],s," px");
const FAD={reg:.3,xabcd:.15,cypher:.15,hs:.15,tri:.15,tcyc:.5,vwap:.05};
window.faOf=d=>typeof d.fa=="number"?d.fa:d.k=="rect"?.2:FAD[d.k]||.2;   // how strong the colour inside a drawing is
const LINEK=["tl","ray","arrow","ext"],TXTK=["tl","ray","arrow","ext","info","angle","hl","hray","vl","rect","ell","gbox","tri3","rrect","prange"],LBK=["reg","gfan","xabcd","abcd","tri","cypher","drives","hs","elliott","ellc","elltri","elldc","elltc","gsq"];
const labelable=d=>TXTK.includes(d.k);
const lineRows=d=>dsCop("Line colour","c",d.c,"lo",lca(d))+dsSel("w","Line width",WOP(d.w),d.w)+dsSel("s","Line style",LSTY,d.s);
const bgRows=(d,l,def)=>dsCop(l||"Background","fc",HEXC.test(d.fc||"")?d.fc:d.c,"fa",typeof d.fa=="number"?d.fa:def,"fb",d.fb!==false);
const fvRows=d=>{const L=fibAll(d);return`<h4>Levels</h4><div class="fvs">`+L.map((q,i)=>`<div class="fv"><input type="checkbox" data-fv="on" data-i="${i}" ${q[1]?"checked":""}><input type="number" data-fv="v" data-i="${i}" value="${q[0]}" step="any" min="-100" max="100"><input type="color" data-fv="c" data-i="${i}" value="${HEXC.test(q[2]||"")?q[2]:"#8b97b8"}"><button class="chip" data-fvdel="${i}" title="Remove this level">×</button></div>`).join("")+`</div><div class="fvb"><button class="chip" data-fvadd="1">+ Add a level</button> <button class="chip" data-fvreset="1">Back to the usual levels</button></div>`};
function dsStyle(d){const T=TOOLS[d.k],k=d.k;let h="";
 if(LINEK.includes(k)){h+=lineRows(d)+`<h4>Ends</h4>`+chk2("el","Extend to the left",dfl(d,"el"))+chk2("er","Extend to the right",dfl(d,"er"))+dsSel("c1","Start",[[0,"Normal"],[1,"Arrow"]],dfl(d,"c1")?1:0,"b")+dsSel("c2","End",[[0,"Normal"],[1,"Arrow"]],dfl(d,"c2")?1:0,"b")+
  `<h4>Show</h4>`+chk2("lp","Price labels",!!d.lp)+chk2("lm","Point in the middle",!!d.lm)+chk2("st","Numbers (change, bars, angle)",!!d.st)}
 else if(k=="hl")h+=lineRows(d)+chk2("lp","Price label on the scale",d.lp!==false);
 else if(k=="hray")h+=lineRows(d)+chk2("lp","Price label on the scale",!!d.lp);
 else if(k=="vl"||k=="cross")h+=lineRows(d);
 else if(k=="chan")h+=lineRows(d)+chk2("md","Middle line",dfl(d,"md"))+`<h4>Fill</h4>`+bgRows(d,"Background",k=="reg"?.3:.2)+`<h4>Ends</h4>`+chk2("el","Extend to the left",dfl(d,"el"))+chk2("er","Extend to the right",dfl(d,"er"));
 else if(k=="rect")h+=dsCop("Border","c",d.c,"lo",lca(d),"bd",d.bd!==false)+dsSel("w","Border width",WOP(d.w),d.w)+dsSel("s","Border style",LSTY,d.s)+bgRows(d,"Background",.2)+`<h4>Ends</h4>`+chk2("el","Extend to the left",!!d.el)+chk2("er","Extend to the right",!!d.er);
 else if(k=="fib"){h+=dsCop("Trend line","c",d.c,null,0,"fl",d.fl!==false)+dsSel("fw","Trend line width",WOP(d.fw||2),d.fw||2)+dsSel("fs","Trend line style",LSTY,d.fs==null?1:d.fs)+
   `<h4>Level lines</h4>`+row("Opacity",`<span class="cc">${dsRng("lo",lca(d))}</span>`)+dsSel("lw","Width",WOP(d.lw||2),d.lw||2)+dsSel("ls","Style",LSTY,d.ls||0)+
   `<h4>Fill</h4>`+row("Background between the levels",`<span class="cc"><input type="checkbox" data-df="fb" ${d.fb!==false?"checked":""}>${dsRng("fa",typeof d.fa=="number"?d.fa:.2)}</span>`)+
   `<h4>Labels</h4>`+chk2("fvl","Show the level numbers",d.fvl!==false)+chk2("fpr","Show the prices",d.fpr!==false)+dsSel("fbp","Put them on the",[[0,"Left"],[1,"Right"]],d.fbp?1:0)+chk2("rv","Count the levels the other way round",!!d.rv)+
   `<h4>Ends</h4>`+chk2("el","Extend to the left",!!d.el)+chk2("erx","Extend to the right",!!(d.er||d.ext))+fvRows(d)}
 else if(k=="reg"){h+=dsSel("w","Line width",WOP(d.w),d.w)+dsCop("Base line","rcb",HEXC.test(d.rcb||"")?d.rcb:"#f23645","lo",lca(d),"rbs",d.rbs!==false)+dsCop("Upper line","rcu",HEXC.test(d.rcu||"")?d.rcu:d.c,null,0,"rus",d.rus!==false)+dsCop("Lower line","rcl",HEXC.test(d.rcl||"")?d.rcl:d.c,null,0,"rls",d.rls!==false)+
   dsNum("dvu","Upper distance (σ)",d.dvu==null?2:d.dvu,.1,10,.1)+dsNum("dvl","Lower distance (σ)",d.dvl==null?2:d.dvl,.1,10,.1)+dsCol("c","Text colour",d.c)+bgRows(d,"Background",k=="reg"?.3:.2)+chk2("lb","Show the upper distance",d.lb===true)+chk2("rr","Show Pearson's R",d.rr!==false)+`<h4>Ends</h4>`+chk2("el","Extend to the left",!!d.el)+chk2("er","Extend to the right",!!d.er)}
 else if(k=="pos"){h+=dsCol("pc1","Profit colour",HEXC.test(d.pc1||"")?d.pc1:AP.up)+dsCol("pc2","Loss colour",HEXC.test(d.pc2||"")?d.pc2:AP.dn)+dsCol("lc","Entry line colour",HEXC.test(d.lc||"")?d.lc:"#787b86")+row("Opacity of the colours",`<span class="cc">${dsRng("fa",typeof d.fa=="number"?d.fa:.2)}</span>`)+
   `<h4>Position size</h4>`+dsNum("acc","Account size ($)",d.acc==null?1000:d.acc,0,1e9,10)+dsNum("rk","Risk (% of the account)",d.rk==null?1:d.rk,0,100,.1)+`<h4>Show</h4>`+chk2("ash","Always show the numbers",!!d.ash)+chk2("pcm","Short numbers",!!d.pcm)+chk2("lp","Price labels on the scale",d.lp!==false)}
 else if(k=="text"||(T&&T.text&&!T.emo)){const ne=T&&T.noed;h+=row("Text",`<textarea data-df="x" maxlength="1000" rows="3" style="width:230px;resize:vertical" placeholder="Add text">${esc(d.x||"")}</textarea>`)+(k=="text"?"":dsCol("c",ne?"Colour":"Main colour",d.c))+(k=="pnote"?dsSel("w","Line width",WOP(d.w),d.w)+dsSel("s","Line style",LSTY,d.s):"")+
   (k=="text"?dsCol("c","Text colour",txCol(d)):dsCol("tc","Text colour",HEXC.test(d.tc||"")?d.tc:ne?d.c:txCol(d)))+dsSel("ts","Text size",SZOP(txS(d)),txS(d))+chk2("tb","Bold",d.tb===true)+chk2("ti","Italic",!!d.ti)+
   (ne?"":dsCop("Background","fc",fcol(d),"fa",txFa(d),"fb",txBg(d))+dsCop("Border","bc",HEXC.test(d.bc||"")?d.bc:d.c,null,0,"bd",txBd(d))+chk2("tw","Wrap long lines",!!d.tw)+`<p class="note">You can also pull the square on the right edge of the text to set its width.</p>`)}
 else if(k=="vpfr"||k=="vpa")h+=dsCol("c","Line colour",d.c)+dsNum("rows","Rows (price levels)",d.rows||24,8,60,1);
  else if(k=="plabel")h+=dsCol("c","Colour",d.c)+dsCol("tc","Text colour",HEXC.test(d.tc||"")?d.tc:"#ffffff");
 else if(k=="emoji")h+=row("Emoji",`<select data-df="x">${EMOJIS.map(e=>`<option ${e==d.x?"selected":""}>${e}</option>`).join("")}</select>`)+row("Size (px)",`<input type="number" data-df="ft" min="10" max="64" value="${d.ft||26}">`);
 else if(k=="brush")h+=dsCop("Colour","c",d.c,"lo",typeof d.lo=="number"?d.lo:d.hi?.2:1)+dsSel("w","Width",WOP(d.w),d.w)+(d.hi?"":dsSel("s","Style",LSTY,d.s))+(d.hi?`<p class="note">This is the highlighter: a wide see-through brush.</p>`:"");
 else{ // every other tool: line, optional background, optional labels
  h+=lineRows(d);
  if(T&&T.fill&&k!="plabel"&&!T.nobg)h+=bgRows(d,"Background",FAD[k]||.2);
  if(LBK.includes(k)&&k!="reg")h+=chk2("lb","Show the labels",d.lb!==false);
  if(T&&T.ext&&k!="fib")h+=chk2("ext","Draw the lines on to the right edge",!!d.ext);
  if(T&&T.lv){const pr=k=="fibx"||k=="fibch",pf=["pitch","schiff","mschiff","pitchfan"].includes(k);if(!T.fill&&!T.nobg)h+=row("Background between the levels",`<span class="cc"><input type="checkbox" data-df="fb" ${d.fb!==false?"checked":""}>${dsRng("fa",typeof d.fa=="number"?d.fa:.2)}</span>`);if(!pf)h+=`<h4>Labels</h4>`+chk2("fvl","Show the level numbers",d.fvl!==false)+(pr?chk2("fpr","Show the prices",d.fpr!==false):"");if(k!="gbox"&&k!="fibfan"&&!pf)h+=chk2("fl","Show the helper line",d.fl!==false);if(k=="fibfan")h+=chk2("st","Show the grid",d.st!==false);h+=fvRows(d)}}
 return h||`<p class="note">This drawing has no style settings.</p>`}
function dsTextTab(d){return row("Text",`<input type="text" data-df="lt" maxlength="80" value="${esc(d.lt||"")}" style="width:210px" placeholder="Write on the drawing">`)+
 dsCol("tc","Text colour",HEXC.test(d.tc||"")?d.tc:d.c)+dsSel("ts","Size",SZOP(d.ts||14),d.ts||14)+chk2("tb","Bold",d.tb===true)+chk2("ti","Italic",!!d.ti)+
 dsSel("th","Left / right",[[0,"Left"],[1,"Centre"],[2,"Right"]],d.th==null?1:d.th)+dsSel("tv","Up / down",LBOX[d.k]?[[0,"Top"],[1,"Middle"],[2,"Bottom"]]:[[0,"Above"],[1,"On the line"],[2,"Below"]],lbTv(d))+
 `<p class="note">On a line the text follows the line. On a box it goes inside the box.</p>`}
function dsBody(d,t){
 if(t=="st")return dsStyle(d);
 if(t=="tx")return dsTextTab(d);
 if(t=="co"){const P=dsPts(d);if(!P.length)return`<p class="note">A free-hand brush stroke has no coordinates.</p>`;
  let h=`<p class="note" style="margin-top:4px">Times are shown in your computer's time zone.</p>`;
  for(const p of P){h+=`<h4>${esc(p[0])}</h4>`;if(p[4]!="t")h+=row("Price",`<input type="number" data-dp="${p[3]}" value="${+p[2].toPrecision(10)}" step="any">`);if(p[4]!="p")h+=row("Date and time",`<input type="datetime-local" data-dt="${p[3]}" value="${dtl(p[1])}">`)}
  if(d.k=="pos")h+=`<h4>Stop</h4>`+row("Price",`<input type="number" data-dsp="1" value="${+d.sp.toPrecision(10)}" step="any">`);
  return h}
 if(t=="vi"){const all=!d.tfs;
  return`<h4>Where to show it</h4>`+row("Show on every timeframe",`<input type="checkbox" data-tfall="1" ${all?"checked":""}>`)+`<div class="tfs">${TFS.map(f=>`<label class="chip ${all||d.tfs.includes(f)?"on":""}" style="cursor:pointer"><input type="checkbox" data-tf1="${f}" ${all||d.tfs.includes(f)?"checked":""} style="display:none">${TFN[f]}</label>`).join("")}</div>`+
   `<h4>State</h4>`+row("Hide this drawing",`<input type="checkbox" data-df="hid" ${d.hid?"checked":""}>`)+row("Lock it (cannot be moved)",`<input type="checkbox" data-df="lk" ${d.lk?"checked":""}>`)}
 return""}
function dsOpen(id,tab){const d=DR.find(id);if(!d)return;DSID=id;if(tab)DSTAB=tab;if(DSTAB=="tx"&&!labelable(d))DSTAB="st";
 const tabs=[["st","Style"]].concat(labelable(d)?[["tx","Text"]]:[],[["co","Coordinates"],["vi","Visibility"]]),has=DR.tplHas(id);
 mdlShow(`<div class="mh"><b>${esc(DR.nameOf(d))}</b><button class="chip" data-mx="1">Close</button></div><div class="mb"><div class="mt">${tabs.map(t=>`<button data-dst="${t[0]}" class="${t[0]==DSTAB?"on":""}">${t[1]}</button>`).join("")}</div><div class="mc">${dsBody(d,DSTAB)}</div></div><div class="mf"><span><select data-tpl="1" title="Keep this look for the next drawings of this tool"><option value="">Template</option><option value="save">Save this look as the usual one</option>${has?`<option value="use">Use my usual look here</option><option value="clear">Forget my usual look</option>`:""}<option value="reset">Back to the original look</option></select> <button class="chip" data-dsa="clone">Clone</button> <button class="chip" data-dsa="front" title="Draw it on top of the others">To front</button> <button class="chip" data-dsa="back" title="Draw it below the others">To back</button> <button class="chip del" data-dsa="del">Delete</button></span><button class="chip on" data-mx="1">Done</button></div>`,"ds")}
function dsClick(e){const b=e.target.closest("button");if(!b||!DSID)return;const d=b.dataset;
 if(d.mx){mdlClose();return}
 if(d.dst){DSTAB=d.dst;dsOpen(DSID);return}
 if(d.fvdel!=null){const o=DR.find(DSID),L=fibAll(o),n=+d.fvdel;if(L.length<2){toast("Keep at least one level.");return}L.splice(n,1);DR.field(DSID,"fv",L);dsOpen(DSID);return}
 if(d.fvadd){const o=DR.find(DSID),L=fibAll(o);if(L.length>=24){toast("You can have up to 24 levels.");return}const mx=Math.max(...L.map(q=>q[0]));L.push([+(mx+.5).toFixed(3),1,"#8b97b8"]);L.sort((a,b)=>a[0]-b[0]);DR.field(DSID,"fv",L);dsOpen(DSID);return}
 if(d.fvreset){DR.props(DSID,{fv:null,lvOn:null});dsOpen(DSID);return}
 if(d.dsa){const a=d.dsa;if(a=="del"){DR.del(DSID);mdlClose()}else if(a=="clone"){const c=DR.clone(DSID);if(c)dsOpen(c.id);else toast("You can keep up to 300 drawings for one coin.")}else{DR.order(DSID,a);toast(a=="front"?"Moved to the front.":"Moved to the back.")}}}
function dsInput(e){const i=e.target,id=DSID;if(!id||!DR.find(id))return;const quiet=e.type=="input";
 if(i.dataset.tpl!=null){if(quiet||!i.value)return;const a=i.value;
  if(a=="save"){DR.tplSave(id);toast("Saved. The next drawings of this tool will look like this.")}else if(a=="use"){DR.tplUse(id);toast("Your usual look is on this drawing.")}
  else if(a=="clear"){DR.tplClear(id);toast("Your usual look for this tool is forgotten.")}else if(a=="reset"){DR.resetStyle(id);toast("Back to the original look.")}
  dsOpen(id);return}
 if(i.dataset.df!=null){const k=i.dataset.df,ty=i.dataset.ty;let v;
  if(i.type=="checkbox")v=i.checked;else if(i.type=="range")v=+i.value/100;else if(ty=="b")v=i.value=="1";else if(ty=="n"||i.type=="number")v=i.value===""?NaN:+i.value;else v=i.value;
  if(typeof v=="number"&&!isFinite(v))return;if(quiet&&i.tagName=="SELECT")return;
  if(i.type=="range"&&i.nextElementSibling&&i.nextElementSibling.className=="pc")i.nextElementSibling.textContent=Math.round(v*100)+"%";
  if(i.type=="color"&&!HEXC.test(v))return;
  if(k=="erx")DR.props(id,{er:v,ext:v},quiet);else if(k=="tw")DR.props(id,{tw:v?200:null},quiet);else DR.field(id,k,v,quiet)}
 else if(i.dataset.fv){const d=DR.find(id),L=fibAll(d),n=+i.dataset.i,k=i.dataset.fv;if(!L[n])return;
  if(k=="on")L[n][1]=i.checked?1:0;else if(k=="c"){if(!HEXC.test(i.value))return;L[n][2]=i.value}else{if(quiet||i.value===""||!isFinite(+i.value))return;L[n][0]=+i.value;L.sort((a,b)=>a[0]-b[0])}
  DR.field(id,"fv",L,quiet);if(k=="v")dsOpen(id)}
 else if(i.dataset.lv){const d=DR.find(id),cur=Array.isArray(d.lvOn)?d.lvOn.slice():FIBD.slice(),v=+i.dataset.lv,j=cur.indexOf(v);if(i.checked&&j<0)cur.push(v);else if(!i.checked&&j>=0)cur.splice(j,1);DR.field(id,"lvOn",cur)}
 else if(i.dataset.dp!=null){if(quiet)return;const d=DR.find(id),n=+i.dataset.dp,p=+i.value;if(p>0&&isFinite(p)){const pt=dsPts(d).find(x=>x[3]==n);DR.setPoint(id,n,pt[1],p)}}
 else if(i.dataset.dt!=null){if(quiet)return;const d=DR.find(id),n=+i.dataset.dt,t=new Date(i.value).getTime();if(t>0){const pt=dsPts(d).find(x=>x[3]==n);DR.setPoint(id,n,t,pt[2])}}
 else if(i.dataset.dsp){if(quiet)return;const p=+i.value;if(p>0)DR.field(id,"sp",p)}
 else if(i.dataset.tfall!=null){if(quiet)return;DR.field(id,"tfs",i.checked?null:[sel.tf]);dsOpen(id)}
 else if(i.dataset.tf1){if(quiet)return;const d=DR.find(id);let a=d.tfs?d.tfs.slice():TFS.slice();const f=i.dataset.tf1;if(i.checked){if(!a.includes(f))a.push(f)}else a=a.filter(x=>x!=f);if(!a.length){toast("A drawing must show on at least one timeframe.");a=[f]}DR.field(id,"tfs",a.length==TFS.length?null:a);dsOpen(id)}}

// ================= right-click menu of a drawing =================
let DCM=null;
function dcmOpen(x,y,d){DCM=d.id;const T=AL.MODES[d.k];
 const a=[["d_set","Settings…"],["d_clone","Clone","Ctrl+drag"],["d_copy","Copy","Ctrl+C"],["d_lock",(d.lk?"Unlock":"Lock")],["d_hide","Hide"],"-",["d_front","Bring to front"],["d_back","Send to back"]];
 if(T&&!d.tmp)a.push("-",["d_alert","Alert on this drawing…"]);
 a.push("-",["d_del","Remove","Del"]);
 delete cm.dataset.rm;cm.innerHTML=a.map(r=>r=="-"?"<hr>":`<button data-cm="${r[0]}"><span>${esc(r[1])}</span>${r[2]?`<kbd>${r[2]}</kbd>`:""}</button>`).join("");
 closePops();cm.classList.add("on");
 cm.style.left=Math.max(4,Math.min(x,box.clientWidth-cm.offsetWidth-4))+"px";cm.style.top=Math.max(4,Math.min(y,box.clientHeight-cm.offsetHeight-4))+"px"}
function dcmDo(a){const id=DCM;if(!id||!DR.find(id))return;
 if(a=="d_set")dsOpen(id,"st");else if(a=="d_clone"){if(!DR.clone(id))toast("You can keep up to 300 drawings for one coin.")}
 else if(a=="d_lock"){const d=DR.find(id);DR.field(id,"lk",!d.lk)}else if(a=="d_copy"){DR.select(id);DR.copySel()}else if(a=="d_hide")DR.field(id,"hid",true);
 else if(a=="d_front")DR.order(id,"front");else if(a=="d_back")DR.order(id,"back");else if(a=="d_del")DR.del(id);
 else if(a=="d_alert"){DR.select(id);alOpen({did:id})}}

// ================= settings window of one indicator (gear in the list on the chart) =================
let INID=null,INTAB="in";
const AGNOTE={
 aspv:"The spot volume of all these exchanges added up. The colour is the colour of the price candle.",
 ascvd:"Spot CVD: what market buyers bought minus what market sellers sold, added up from the first candle on the chart. The history is Binance only, because only Binance gives it. The other exchanges are counted live from the moment you open the chart.",
 afcvd:"Futures CVD: what market buyers bought minus what market sellers sold, added up from the first candle on the chart. The history is Binance, plus the last part from Gate and Bitget. The other exchanges are counted live from the moment you open the chart. A coin that is not listed on an exchange simply adds nothing.",
 aoi:"All open futures positions on these exchanges added up. About the last 30 days, in steps of 5 minutes or more."};
const agDot=d=>AGG.LS[AGG.KIND[d.t]].map(e=>`<button class="chip agx ${(d.x||[]).includes(e)?"":"on"}" data-agx="${e}"><i data-ags="${e}"></i>${esc(AGG.NM[e])}</button>`).join("");
function agSync(){if(!MDL||MDL.k!="in"||!INID)return;const d=IND.list().find(x=>x.id==INID);if(!d){mdlClose();return}if(!d||!IND.T[d.t].agg)return;$("mbx").querySelectorAll("[data-ags]").forEach(i=>{const s=(d.x||[]).includes(i.dataset.ags)?"no":AGG.state(d,i.dataset.ags);i.className=s;i.parentNode.title=s=="on"?"Numbers are coming in":s=="off"?"Cannot be reached from your connection":s=="no"?"Switched off":s=="none"?"This coin is not listed there":"No trade seen yet"});
 const o=AGG.info(d),b=$("mbx").querySelector("#aginf"),C=esc(o.C||"This coin"),l=(t,a)=>a.length?`<div><b>${t}</b> ${a.map(esc).join(", ")}</div>`:"";if(!b)return;
 const n=o.on.length+o.none.length+o.off.length+o.wait.length,h=`<div><b>${o.on.length} of ${n} exchanges give numbers for ${C}.</b></div>`+l("Coming in:",o.on)+l(C+" is not listed on:",o.none)+l("No trade seen yet:",o.wait)+l("Cannot be reached from your connection:",o.off)+(o.since?`<div>The exchanges without history are counted since ${ttag(o.since,"1m")}.</div>`:"");if(b._h!==h){b._h=h;b.innerHTML=h}}
setInterval(agSync,1000);
// the liquidation heatmap: its exchanges with what they hold now, and how strong the colours are
const $m=v=>v>=1e9?"$"+(v/1e9).toFixed(2)+"B":v>=1e6?"$"+(v/1e6).toFixed(1)+"M":"$"+(v/1e3).toFixed(0)+"K";
function lqBody(d){const i=LIQ.info(),L=i&&i.L||[],x=d.x||[],s=L.filter(e=>!x.includes(e[0])).reduce((a,b)=>a+b[1],0);
 const m=d.m||3,days=i&&i.cols?i.cols*i.st/864e5:0;
 return row("Model",`<span class="agu">${[3,1,2].map(k=>`<button class="chip ${m==k?"on":""}" data-lqm="${k}">${LIQ.NAME[k]}</button>`).join(" ")}</span>`)+`<p class="note">${m==3?"Real: every coin's own margin rules, positions opened up to a day before the map count too, and lines get weaker when positions are closed.":m==1?"Model 1: thin lines. 100x is 1% away from the entry, 50x 2%, 25x 4%. High leverage counts the most.":"Model 2: wide zones. New positions are spread over every leverage."}</p>`+row("Interval",`<select data-lqi="1"><option value="">Same as chart</option>${LIQ.IV.map(t=>`<option value="${t}" ${d.iv==t?"selected":""}>${TFN[t]}</option>`).join("")}</select>`)+(days?`<p class="note">One step is ${i.st>=864e5?"1 day":i.st>=36e5?i.st/36e5+"h":i.st/6e4+"m"}. The map shows the last ${days>=2?Math.round(days)+" days":Math.round(days*24)+" hours"}. Every interval has a map of its own, so the lines change with it.</p>`:"")+ckr("Amounts under the cursor",'data-lqh="1"',!d.nh,"Point at a line of the heatmap to see how much could be liquidated there")+inX(d,ISET.X("liq",IND.T.liq).filter(x=>x.in))+(L.length?`<h4>Exchanges</h4><div class="agl">${L.map(([e,v])=>`<button class="chip agx ${x.includes(e)?"":"on"}" data-agx="${e}"><i class="${x.includes(e)?"":"on"}"></i>${esc(OX.NM[e])} <small class="mut">${$m(v)}</small></button>`).join("")}</div><p class="note">${esc(i.C)}: ${L.filter(e=>!x.includes(e[0])).length} exchanges added up, ${$m(s)} of open positions now. Click an exchange to take it out or in.</p>`:`<p class="note">${esc(i&&i.msg||"Loading…")}</p>`)+`<p class="note">The brighter a line, the more futures positions could be liquidated at that price. Above the price: shorts, below it: longs. Where price has been, they are gone.</p><p class="note">This is an estimate: exchanges do not publish the liquidation prices of traders. It is the same calculation as on the Liquidations page. Exchanges publish open interest for about a month, only Bybit goes further back: on 4h and bigger, the older part of the others is taken to have moved like Bybit. OKX, HTX, Kraken and Bitfinex are read every few hours; for the time since then we assume they moved like Binance. Price does not have to go to a bright line.</p>`}
let lqK="";setInterval(()=>{if(!MDL||MDL.k!="in"||!INID)return;const d=IND.list().find(x=>x.id==INID);if(!d||d.t!="liq")return;const i=LIQ.info(),k=i?i.msg+i.st+i.L.map(e=>e[0]).join():"";if(k!=lqK){lqK=k;inOpen(INID)}},900);
const OFN={fp:"Left: sold by takers (hit the bid). Right: bought by takers (hit the ask). A bright cell is an imbalance: the buys of a row against the sells of the row below it, or the other way round. The zones to the right are stacked imbalances the price has not come back to. Spot is counted second by second. Futures: the volume of every minute is real, its place inside the minute follows spot; the candles of the last two days with an open zone and new trades are counted trade by trade. Zoom in until the numbers appear.",bub:"The seconds (futures: minutes) with the most volume on the screen. Green: more was bought, red: more was sold. The number is in dollars.",svp:"Days, weeks and months start at 00:00 UTC. nPOC: the busiest price of an earlier period that the price has not touched since.",tpo:"Every half hour puts one letter on each price it touched (a week: every two hours). The bar at the left side is the range of the first hour (a week: of the first 6 hours).",bst:"",cvd:"Bought minus sold by takers, added up from the first candle that is loaded."};
// ---------- the settings window of an indicator: Inputs, Style and Visibility. What each indicator has is in chart-iset.js
let INX="",INS=null;   // the line whose width and style are open, and how the indicator was when the window was opened (for Cancel)
const inNum=(k,v,q)=>`<input type="number" ${k} value="${v}" min="${q[0]}" max="${q[1]}" step="${q[2]?+Math.pow(10,-q[2]).toFixed(q[2]):1}">`;
const ckr=(n,at,on,t)=>`<label class="row ck"${t?` title="${t}"`:""}><input type="checkbox" ${at} ${on?"checked":""}><span>${n}</span></label>`;
const dual=(at,a,b,x,y)=>`<span class="dual" style="--a:${(x-a)/(b-a)*100}%;--b:${(y-a)/(b-a)*100}%"><input type="range" ${at} data-w="0" min="${a}" max="${b}" value="${x}" aria-label="From"><input type="range" ${at} data-w="1" min="${a}" max="${b}" value="${y}" aria-label="To"></span>`;
const inTm=v=>String(Math.floor(v)).padStart(2,"0")+":"+String(Math.round(v%1*60)).padStart(2,"0");
// the rows of the extra inputs. A row that only counts together with another choice is shown when that choice is made
function inX(d,a){const E=k=>IND.E(d,k);return a.map(x=>{if(x.h)return`<h4>${x.h}</h4>`;if(x.f&&!x.f(E))return"";const v=E(x.k),k=`data-xe="${x.k}"`;
  if(x.b)return ckr(x.n,k,v);
  if(x.o)return row(x.n,`<select ${k}>${x.o.map((o,j)=>`<option value="${j}" ${j==v?"selected":""}>${o}</option>`).join("")}</select>`);
  if(x.tm){const L=[];for(let i=0;i<=24;i+=.5)L.push(i);if(!L.includes(v))L.push(v);return row(x.n,`<select ${k}>${L.map(o=>`<option value="${o}" ${o==v?"selected":""}>${inTm(o)}</option>`).join("")}</select>`)}
  return row(x.n,inNum(k,v,x.q))}).join("")}
function inInputs(d,T){const xs=ISET.X(d.t,T).filter(x=>x.k!="wc");
 const p=d.p.map((v,i)=>{const q=(T.q||[])[i]||[1,500,0],sl=(T.sl||{})[i];return row(T.pn[i],sl?`<select data-ip="${i}">${sl.map((x,j)=>`<option value="${j}" ${j==v?"selected":""}>${x}</option>`).join("")}</select>`:inNum(`data-ip="${i}"`,v,q))}).join("");
 const src=IND.hasSrc(d.t)?row("Source",`<select data-isrc="1">${IND.SRC.map(x=>`<option value="${x[0]}" ${(d.s||IND.dsrc(d.t))==x[0]?"selected":""}>${x[1]}</option>`).join("")}</select>`):"";
 const tf=IND.hasTf(d.t)?`<h4>Calculation</h4>`+row("Timeframe",`<select data-itf="1"><option value="">Chart</option>${TFS.filter(f=>sel.src=="idx"||EX.tfOk(sel.src,f)||f==d.itf).map(f=>`<option value="${f}" ${d.itf==f?"selected":""}>${TFN[f]}</option>`).join("")}</select>`)+ckr("Wait for timeframe closes",'data-xe="wc"',IND.E(d,"wc"),"On: the line moves only when a candle of this timeframe has closed, so it never changes afterwards. Off: the candle that is forming counts too, so the newest part moves with the price.")+(d.itf&&!IND.htUse(d)?`<p class="note">The chart is not on a smaller timeframe than ${TFN[d.itf]} now, so the candles of the chart are used.</p>`:""):"";
 const agg=T.agg?row("Currency",`<span class="agu"><button class="chip ${d.u=="usd"?"":"on"}" data-agu="coin">Coins</button> <button class="chip ${d.u=="usd"?"on":""}" data-agu="usd">US dollars</button></span>`)+`<h4>Exchanges</h4><div class="agl">${agDot(d)}</div><div id="aginf"></div><p class="note">Click an exchange to switch it off or on. A green dot means its numbers are coming in.</p>`:"";
 if(T.agg)setTimeout(agSync,0);const i=xs.findIndex(x=>x.h&&x.h[0]=="S"),A=i<0?xs:xs.slice(0,i),B=i<0?[]:xs.slice(i);
 return (agg?inX(d,A).replace(/^/,"")+agg:p+src+inX(d,A))+inX(d,B)+tf+(T.agg?`<p class="note">${AGNOTE[d.t]}</p>`:"")+(OFN[d.t]?`<p class="note">${OFN[d.t]}</p>`:"")||`<p class="note">${esc(T.n)} is counted straight from the candles, so there is no number to set. Its colours and lines are under Style.</p>`}
// a small picture of a line: how wide it is, dashed or not, and what it is drawn as
const LKD=["Line","Step line","Area","Columns","Circles","Step line with diamonds","Histogram","Cross"],LKO=[0,1,5,6,7,2,3,4];
function lnPic(w,s,t){const W=Math.min(5,w),da=s==1?`stroke-dasharray="${3+W} ${2+W}"`:s==2?`stroke-dasharray="${Math.max(1,W)} ${2+W}"`:"",L=x=>`<svg viewBox="0 0 38 18" fill="none" stroke="currentColor" stroke-width="${W}" ${da}>${x}</svg>`;
 return t==1?L('<path d="M2 14h9V9h9v3h8V4h8"/>'):t==2?L('<path d="M2 13l9-5 9 3 8-7 8 2"/><path d="M2 13l9-5 9 3 8-7 8 2v12H2z" fill="currentColor" fill-opacity=".25" stroke="none"/>'):t==3?`<svg viewBox="0 0 38 18" fill="currentColor"><path d="M3 17V9h4v8zM10 17V5h4v12zM17 17V8h4v9zM24 17V2h4v15zM31 17V6h4v11z"/></svg>`:t==5?L('<path d="M2 14h9V9h9v3h8V4h8"/><path d="M11 6l3 3-3 3-3-3zM28 1l3 3-3 3-3-3z" fill="currentColor" stroke="none"/>'):t==6?`<svg viewBox="0 0 38 18" stroke="currentColor" stroke-width="1.500"><path d="M5 17V9M12 17V5M19 17V8M26 17V2M33 17V6"/></svg>`:t==7?`<svg viewBox="0 0 38 18" stroke="currentColor" stroke-width="1.500">${[[5,12],[14,7],[23,11],[32,5]].map(p=>`<path d="M${p[0]-3} ${p[1]}h6M${p[0]} ${p[1]-3}v6"/>`).join("")}</svg>`:t==4?`<svg viewBox="0 0 38 18" fill="currentColor">${[[4,13],[11,8],[19,11],[27,5],[34,7]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${Math.min(3.4,Math.max(1.2,w))}"/>`).join("")}</svg>`:L('<path d="M2 9h34"/>')}
function inStyle(d,T){const P=ISET.PL(d.t,T),E=k=>IND.E(d,k),G_=[["",p=>p.y=="line"],["",p=>p.k=="h"],["",p=>p.y=="col"||p.y=="opa"],["",p=>p.y=="lvl"],["",p=>p.y=="fill"],["",p=>p.y=="tog"&&p.k!="h"]];
 let h="";if(d.t=="liq")h+=inX(d,ISET.X("liq",T).filter(x=>!x.in&&x.k!="lo"&&x.k!="hi"))+row("Intensity, %",`<span class="du"><b>${IND.E(d,"lo")}</b>${dual("data-inl=1",0,100,IND.E(d,"lo"),IND.E(d,"hi"))}<b>${IND.E(d,"hi")}</b></span>`)+row("Opacity",`<span class="cc"><input type="range" min="15" max="100" step="5" data-lqs="1" value="${d.p[0]}"></span>`);
 const one=p=>{const s=IND.S(d,p.k),o=Math.round(s.o*100),q=`data-sk="${p.k}"`,sw=p.y=="line"||p.y=="fill"||p.y=="lvl"||p.tg,nm=sw?`<label class="n"><input type="checkbox" ${q} data-q="v" ${s.v?"checked":""}><span>${p.n}</span></label>`:`<div class="n"><span>${p.n}</span></div>`;
  if(p.y=="tog")return ckr(p.n,q+' data-q="v"',s.v);
  const own=p.ci!=null&&p.y!="fill"&&P.find(x=>x.ci===p.ci&&x.y!="fill")===p,ln=p.y=="line"||p.y=="lvl",rg=c=>`<input type="range" ${q} data-q="o" min="0" max="100" value="${o}" class="${c}" title="How strong the colour is">`,
   col=p.y=="opa"?"":`<input type="color" ${q} data-q="c" ${own?`data-ic="${p.ci}"`:""} value="${s.c}" title="Colour of: ${p.n}">`;
  let x=`<div class="isr ${s.v?"":"off"}">${nm}${p.y=="lvl"&&!p.fx?`<input type="number" ${q} data-q="x" value="${s.x}" step="any" title="Value of the level">`:""}<span class="cc">${col}${ln?rg("hid"):rg("")+`<b class="pc">${o}%</b>`}</span>${ln?`<button type="button" class="lnb ${INX==p.k?"on":""}" data-lnx="${p.k}" title="Width and style of the line" aria-label="Width and style: ${p.n}">${lnPic(s.w,s.s,s.t)}</button>`:""}${p.y=="col"&&p.w?`<select ${q} data-q="w" title="Size">${opts([1,1.5,2.2,3,4,5,6],s.w,"").map(w=>`<option value="${w[0]}" ${w[0]==s.w?"selected":""}>${w[0]}</option>`).join("")}</select>`:""}</div>`;
  if(ln&&INX==p.k){const B=(k,v,on,pic,t)=>`<button type="button" class="lnb ${on?"on":""}" data-lset="${k}:${v}" title="${t}" aria-label="${t}">${pic}</button>`,ws=[1,1.5,2,3,4];if(!ws.includes(s.w)){ws.push(s.w);ws.sort((a,b)=>a-b)}
   x+=`<div class="lnx" data-for="${p.k}"><span>Width</span><div>${ws.map(w=>B("w",w,w==s.w,lnPic(w,0,0),w+" px")).join("")}</div><span>Style</span><div>${LSTY.map(z=>B("s",z[0],z[0]==s.s,lnPic(1.6,z[0],0),z[1])).join("")}</div>${p.y=="line"&&p.i!=null&&!["pivp","pdhl"].includes(d.t)||p.k=="sm"||p.k=="li"?`<span>Plot</span><div>${LKO.map(j=>B("t",j,j==s.t,lnPic(1.6,0,j),LKD[j])).join("")}</div><span>Price line</span><div>${`<input type="checkbox" ${q} data-q="pl" ${s.pl?"checked":""} title="A dotted line at the newest value">`}</div>`:""}<span>Opacity</span><div class="cc">${rg("")}<b class="pc">${o}%</b></div></div>`}
  return x};
 for(const[n,f]of G_){const a=P.filter(p=>p.k&&f(p)&&(!p.f||p.f(E)));if(a.length)h+=(a[0].y=="lvl"?a.slice().reverse():a).map(one).join("")}
 // what is written on the price scale and at the top left
 const none=["afib","aext","apf","atl","vol","zz","frac","sess","vpvr","liq","fp","bub","svp","tpo","bst"].includes(d.t),O=(k,n,on)=>ckr(n,`data-so="${k}"`,on);
 let z="",y="";if(!none&&!T.agg)z+=row("Precision",`<select data-so="pr"><option value="">Default</option>${[0,1,2,3,4,5,6,7,8].map(n=>`<option value="${n}" ${d.pr===n?"selected":""}>${n}</option>`).join("")}</select>`);if(!none&&!T.agg&&!["volma","afib","aext","apf","atl","cdp"].includes(d.t))z+=O("lb","Labels on price scale",d.lb);if(!none)z+=O("nv","Values in status line",!d.nv);if(d.p.length||d.s||d.itf)y+=O("ni","Inputs in status line",!d.ni);
 return h+(z?`<h4>Output values</h4>`+z:"")+(y?`<h4>Input values</h4>`+y:"")}
const UNN={s:"Seconds",m:"Minutes",h:"Hours",d:"Days",w:"Weeks",M:"Months"};
function inVis(d){const v=IND.tvOf(d);return Object.keys(UNN).map(u=>{const mx=IND.TVU[u],on=!!v[u],[a,b]=v[u]||[1,mx],N=(w,x)=>`<input type="number" data-tvn="${u}" data-w="${w}" min="1" max="${mx}" value="${x}" aria-label="${UNN[u]} ${w?"to":"from"}">`;return`<div class="tvr ${on?"":"off"}"><label><input type="checkbox" data-tvc="${u}" ${on?"checked":""}><span>${UNN[u]}</span></label>${N(0,a)}${dual(`data-tvs="${u}"`,1,mx,a,b)}${N(1,b)}</div>`}).join("")+(IND.vis(d)||!d.on?"":`<p class="note">It is not shown on ${TFN[sel.tf]||sel.tf}, the timeframe the chart is on now.</p>`)}
function tvSet(d,u,w,x,quiet){const v=JSON.parse(JSON.stringify(IND.tvOf(d))),mx=IND.TVU[u];if(x==null){if(w)v[u]=v[u]||[1,mx];else delete v[u];if(!Object.keys(v).length){toast("An indicator must show on at least one timeframe. Use Hide to switch it off.");inOpen(d.id);return}}else{const q=v[u]||(v[u]=[1,mx]);x=Math.max(1,Math.min(mx,Math.round(x)||1));q[w]=x;if(q[0]>q[1])q[1-w]=x}IND.setO(d.id,"tv",v);if(!quiet)inOpen(d.id)}
function inBody(d,t){const T=IND.T[d.t];if(t=="vi")return inVis(d);if(T.pine)return t=="st"?SCE.style(d):SCE.inputs(d);if(t=="st")return inStyle(d,T);return T.liq?lqBody(d):inInputs(d,T)}
function inOpen(id,tab){const d=IND.list().find(x=>x.id==id);if(!d)return;const again=MDL&&MDL.k=="in"&&INID==id&&INS,old=again&&$("mbx").querySelector(".mc"),y=old&&(!tab||tab==INTAB)?old.scrollTop:0;if(!again){INS=IND.snap(d);INX=""}INID=id;if(tab)INTAB=tab;
 const T=IND.T[d.t],tabs=[["in","Inputs"],["st","Style"],["vi","Visibility"]];if(!tabs.some(t=>t[0]==INTAB))INTAB="in";
 const html=`<div class="mh"><b>${esc(T.pine?IND.label(d):T.n)}</b><button class="mxx" data-mx="1" title="Close" aria-label="Close">${XII}</button></div><div class="mb"><div class="mt">${tabs.map(t=>`<button data-int="${t[0]}" class="${t[0]==INTAB?"on":""}">${t[1]}</button>`).join("")}</div><div class="mc">${inBody(d,INTAB)}</div></div><div class="mf"><span>${T.pine?"":`<button class="chip" data-inx="def">Defaults ▾</button>`}<button class="chip ic" data-inx="tog" title="${d.on?"Hide":"Show"}" aria-label="${d.on?"Hide":"Show"}">${d.on?EYEI:EYEX}</button>${IND.alLines(d).length?`<button class="chip ic" data-inx="al" title="Alert" aria-label="Alert"><svg viewBox="0 0 24 24"><path d="M12 4a6 6 0 0 0-6 6v4l-2 3h16l-2-3v-4a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0"/></svg></button>`:""}<button class="chip ic del" data-inx="del" title="Remove" aria-label="Remove"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg></button></span><span><button class="chip" data-inx="can">Cancel</button> <button class="chip on" data-mx="1">OK</button></span></div>`;
 if(again){const t=document.createElement("div");t.innerHTML=html;const N=$("mbx");for(const c of[".mh",".mt",".mc",".mf"]){const a=N.querySelector(c),b=t.querySelector(c);if(a&&b&&a.innerHTML!=b.innerHTML)a.innerHTML=b.innerHTML}N.querySelector(".mc").scrollTop=y;return}
 mdlShow(html,"in")}
function inDefs(b){const d=IND.list().find(x=>x.id==INID);if(!d)return;CPK.list(b,[["r","Reset settings"],["s","Save as default"]].concat(IND.hasDef(d.t)?[["f","Forget my default"]]:[]),"",k=>{const n=IND.T[d.t].n;
  if(k=="r"){IND.reset(INID);toast(n+" has its first settings again.")}else if(k=="s"){IND.setDef(INID,1);toast("Saved. "+n+" will look like this every time you add it.")}else{IND.setDef(INID,0);toast("Your default for "+n+" is forgotten.")}inOpen(INID)})}
function inClick(e){const b=e.target.closest("button");if(!b||!INID)return;const d=b.dataset;if(d.lqm){IND.setL(INID,"m",+d.lqm);inOpen(INID);return}if(d.pnx){SCE.inClick(INID,d.pnx);return}
 if(d.mx){mdlClose();return}
 if(d.int){INTAB=d.int;INX="";inOpen(INID);$("mbx").querySelector(".mc").scrollTop=0;return}
 if(d.lnx){INX=INX==d.lnx?"":d.lnx;inOpen(INID);return}
 if(d.lset){const[k,v]=d.lset.split(":");IND.setSt(INID,b.closest("[data-for]").dataset.for,{[k]:+v});inOpen(INID);return}
 if(d.agx){const m=IND.setX(INID,d.agx);if(m)toast(m);inOpen(INID);return}if(d.agu){IND.setU(INID,d.agu);inOpen(INID);return}
 if(d.inx=="al"){const i=INID;mdlClose();alOpen({ind:i});return}if(d.inx=="def")inDefs(b);else if(d.inx=="can"){const x=IND.list().find(x=>x.id==INID);if(x&&JSON.stringify(IND.snap(x))!=JSON.stringify(INS))IND.put(INID,INS);mdlClose()}
 else if(d.inx=="del"){IND.remove(INID);mdlClose()}else if(d.inx=="tog"){const m=IND.toggle(INID);if(m)toast(m);else inOpen(INID)}}
function inInput(e){const i=e.target,id=INID,d=id&&IND.list().find(x=>x.id==id);if(!d)return;const D=i.dataset,ch=e.type=="change",ttl=()=>{const h=$("mbx").querySelector(".mh b");if(h&&IND.T[d.t].pine)h.textContent=IND.label(d)};if(D.pin!=null){if(ch||i.type=="color")SCE.inSet(id,i);return}if(D.pps!=null){if(ch||i.type=="color")SCE.stSet(id,i,e);return}if(D.lqh){if(ch)IND.setL(id,"nh",i.checked?0:1);return}if(D.lqi){if(ch){IND.setL(id,"iv",i.value);inOpen(id)}return}if(D.lqs){IND.setP(id,0,+i.value);return}if(D.isrc||D.itf){if(ch){IND.setS(id,D.isrc?"s":"itf",i.value);inOpen(id)}return}
 if(D.xe){if(!ch||i.value==="")return;IND.setE(id,D.xe,i.type=="checkbox"?+i.checked:+i.value);inOpen(id);return}
 if(D.sk){const q=D.q,k=D.sk;if(q=="v"||q=="pl"){if(!ch)return;IND.setSt(id,k,{[q]:+i.checked});inOpen(id);return}
  if(q=="o"){IND.setSt(id,k,{o:+i.value});$("mbx").querySelectorAll(`input[type=range][data-sk="${k}"]`).forEach(x=>{x.value=i.value;const b=x.nextElementSibling;if(b&&b.classList.contains("pc"))b.textContent=i.value+"%"});return}
  if(q=="c"){if(!HEXC.test(i.value))return;IND.setSt(id,k,{c:i.value});$("mbx").querySelectorAll("input[type=color][data-sk]").forEach(x=>{if(x!==i)x.value=IND.S(d,x.dataset.sk).c});return}
  if(!ch||i.value===""||!isFinite(+i.value))return;IND.setSt(id,k,{[q]:+i.value});if(q=="x")i.value=IND.S(d,k).x;return}
 if(D.so){if(!ch)return;const k=D.so;IND.setO(id,k,k=="pr"?i.value===""?null:+i.value:k=="lb"?i.checked:!i.checked);ttl();return}
 if(D.tvc){if(ch)tvSet(d,D.tvc,i.checked?1:0);return}if(D.tvn){if(ch&&i.value!=="")tvSet(d,D.tvn,+D.w,+i.value);return}
 if(D.tvs||D.inl){const P=i.parentNode,[A,B]=P.querySelectorAll("input"),mn=+i.min,mx=+i.max;if(+A.value>+B.value){if(i===A)B.value=A.value;else A.value=B.value}const pc=x=>(x.value-mn)/(mx-mn)*100+"%";P.style.setProperty("--a",pc(A));P.style.setProperty("--b",pc(B));
  if(D.inl){const b=P.parentNode.querySelectorAll("b");b[0].textContent=A.value;b[1].textContent=B.value;if(ch){IND.setE(id,"lo",+A.value);IND.setE(id,"hi",Math.max(5,+B.value));inOpen(id)}return}
  const N=P.parentNode.querySelectorAll("input[type=number]");N[0].value=A.value;N[1].value=B.value;if(ch){const v=JSON.parse(JSON.stringify(IND.tvOf(d)));v[D.tvs]=[+A.value,+B.value];IND.setO(id,"tv",v);inOpen(id)}return}
 if(D.ip!=null){if(!ch||i.value==="")return;const n=+D.ip;IND.setP(id,n,i.value);i.value=d.p[n];ttl();inOpen(id)}}


// ================= start =================
function moreInit(){
 wlsInit();
 CP=ST("c.cmp",[]);CP=(Array.isArray(CP)?CP:[]).filter(x=>x&&SRCOK(x.src)&&x.src!="idx"&&okSym(x.sym)).slice(0,3);
 $("tools").addEventListener("click",e=>{const a=e.target.closest(".tga");if(a){e.stopPropagation();flyOpen(a.dataset.fly,a.parentNode)}});
 $("fly").addEventListener("click",e=>{const st=e.target.closest("[data-fav]");if(st){e.stopPropagation();e.preventDefault();fvStarClick(st);return}
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.ft){const k=b.dataset.ft;closePops();if(DR.st().tool!==k)DR.tool(k);toolHint()}
  else if(b.dataset.emo){DR.emoji(b.dataset.emo);closePops();if(DR.st().tool!=="emoji")DR.tool("emoji");toolHint()}});
 $("fvl").addEventListener("click",e=>{const b=e.target.closest("[data-fvt]");if(b){closePops();DR.tool(b.dataset.fvt)}});
 $("rpb").addEventListener("pointerdown",rpDragStart);$("rpb").addEventListener("touchstart",e=>{if(!e.target.closest("button,select,input,label,.rpl"))e.preventDefault()},{passive:false});   // phone: otherwise the browser takes the drag for a scroll and swallows the next tap on a button
 $("rpb").addEventListener("dblclick",e=>{if(e.target.closest("button,select,input,label,.rpl"))return;RPP=null;SV("c.rpp",null);rpPlace()});
 try{new ResizeObserver(()=>{fvPlace();rpPlace()}).observe($("cw"))}catch(e){}
 $("fvg").addEventListener("pointerdown",fvDragStart);$("fvg").addEventListener("touchstart",e=>e.preventDefault(),{passive:false});$("fvg").addEventListener("dblclick",()=>{if(ZEN){FVZ=null;SV("c.fvpz",null)}else{FVP=null;SV("c.fvp",null)}fvPlace()});
 addEventListener("resize",fvPlace);$("zenb").addEventListener("click",()=>zenSet(!ZEN));$("zx").addEventListener("click",()=>zenSet(false));fvBuild();
 $("mdl").addEventListener("pointerdown",e=>{if(e.target===$("mdl"))mdlClose()});
 // the settings of an indicator: the chart stays clear behind the window, and the window can be moved by its top
 $("mbx").addEventListener("pointerdown",e=>{if(!MDL||MDL.k!="in"||e.button||!e.target.closest(".mh")||e.target.closest("button"))return;const b=$("mbx"),h=e.target.closest(".mh"),m=/translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(b.style.transform)||[0,0,0],r=b.getBoundingClientRect(),x0=e.clientX,y0=e.clientY,mv=q=>{const dx=Math.max(80-r.right,Math.min(innerWidth-80-r.left,q.clientX-x0)),dy=Math.max(4-r.top,Math.min(innerHeight-50-r.top,q.clientY-y0));b.style.transform=`translate(${+m[1]+dx}px,${+m[2]+dy}px)`},up=()=>{h.removeEventListener("pointermove",mv);h.removeEventListener("pointerup",up);h.removeEventListener("pointercancel",up)};try{h.setPointerCapture(e.pointerId)}catch(q){}h.addEventListener("pointermove",mv);h.addEventListener("pointerup",up);h.addEventListener("pointercancel",up)});
 $("mbx").addEventListener("click",e=>{if(!MDL)return;if(MDL.k=="st")stClick(e);else if(MDL.k=="in")inClick(e);else dsClick(e)});
 $("mbx").addEventListener("change",e=>{if(!MDL)return;if(MDL.k=="st")stInput(e);else if(MDL.k=="in")inInput(e);else dsInput(e)});
 $("mbx").addEventListener("input",e=>{if(!MDL)return;const t=e.target;if(MDL.k=="st"){if(t.type=="color"||t.type=="number")stInput(e)}else if(MDL.k=="in"){if(t.type=="color"||t.type=="range")inInput(e)}else if(t.type=="color"||t.type=="range")dsInput(e)});
 $("mbx").addEventListener("keydown",e=>{if(e.key=="Escape"){e.stopPropagation();mdlClose()}else if(e.target.tagName=="INPUT")e.stopPropagation()});
 $("rp").addEventListener("click",panelClick);WDT.init();
 $("rr").addEventListener("click",e=>{const b=e.target.closest("[data-rr]");if(!b)return;e.stopPropagation();const k=b.dataset.rr;if(k=="al"){$("alb").click();return}closePops();if(RPS.open&&RPS.tab==k){rpToggle();return}RPS.tab=k;RPS.open=true;SV("c.rps",RPS);rpShow()});
 $("rp").addEventListener("keydown",e=>{if(undoKey(e))return;e.stopPropagation();if(e.target.id=="wla"){if(e.key=="Enter")wlAddSec();else if(e.key=="Escape")wlSecBox(false)}else if(e.key=="Escape"){wlMenu(false);wlLists(false)}});
 $("cmp").addEventListener("click",cmpClick);$("cmp").addEventListener("keydown",e=>{e.stopPropagation();if(e.key=="Enter"&&e.target.id=="cmi")$("cma").click()});
 $("rpb").addEventListener("click",REP.click);$("rpb").addEventListener("change",REP.change);$("rpb").addEventListener("keydown",e=>{if(e.target.tagName=="INPUT")e.stopPropagation()});REP.init();
 $("rg").style.display=UI.rg?"":"none";rpShow();
 setInterval(()=>{if(RPS.open&&!document.hidden&&VIS){if(RPS.tab=="wl"){wlLiveSync();wlFetch();for(const k of["spot","fut"]){const w=WLV.ws[k];if(w&&w.readyState===1&&Date.now()-(WLV.lt[k]||0)>25000){try{w.close()}catch(e){}}}}else if(RPS.tab=="dt")dtFetch()}},6000);
 document.addEventListener("visibilitychange",()=>{wlLiveSync();if(!document.hidden&&RPS.open&&RPS.tab=="wl")wlFetch()});addEventListener("online",()=>{wlLiveSync();if(RPS.open&&RPS.tab=="wl")wlFetch()});
 setInterval(cmpPoll,7000)}
// ================= price alerts: a bell tag on the price scale, no drawing =================
function alTags(c){
 G.alt=[];if(!K.length||MS.rpOn)return;
 const TL=AL.S().items.filter(it=>it.k=="px"&&it.on&&it.src==sel.src&&it.sym==sel.sym).flatMap(it=>(it.m=="in"||it.m=="out"?["pv","pv2"]:["pv"]).map(w=>{const D=G.ald,g=D&&D.go&&D.id==it.id&&D.w==w;return[it,g?D.y:gy(it[w]),w,g?py(D.y):it[w]]})).filter(t=>t[1]>9&&t[1]<G.pp-9),FY=lblFree(TL.map(t=>t[1]));
 for(let i=0;i<TL.length;i++){const it=TL[i][0],y0=TL[i][1],y=FY[i],pvv=TL[i][3];
  c.save();
  if(UI.alLine){c.strokeStyle="#ffb21e";c.lineWidth=1;c.setLineDash([4,4]);c.beginPath();c.moveTo(0,Math.round(y0)+.5);c.lineTo(G.pw,Math.round(y0)+.5);c.stroke();c.setLineDash([])}
  c.fillStyle="#ffb21e";c.fillRect(G.pw+1,y-9,G.padR-2,18);
  const bx=G.pw+12;c.fillStyle="#0a0f1e";c.beginPath();c.arc(bx,y-1,4,Math.PI,0);c.lineTo(bx+4.6,y+3);c.lineTo(bx-4.6,y+3);c.closePath();c.fill();c.fillRect(bx-1,y+3.6,2,1.8);
  c.textAlign="left";let fz=11;const tt=pf(pvv);do c.font="700 "+fz+"px system-ui";while(c.measureText(tt).width>G.padR-26&&(fz-=.5)>=8);c.fillText(tt,G.pw+22,y+4);   // a long price gets smaller letters, never cut off
  const cx=G.pw-12;c.fillStyle=TH.tagBg;c.beginPath();c.arc(cx,y,8,0,6.283);c.fill();c.strokeStyle=TH.tagTx;c.lineWidth=1.4;c.beginPath();c.moveTo(cx-3,y-3);c.lineTo(cx+3,y+3);c.moveTo(cx+3,y-3);c.lineTo(cx-3,y+3);c.stroke();
  c.restore();G.alt.push({id:it.id,y,cx,w:TL[i][2]})}}
function alHit(x,y,touch){if(PANE)return null;const r=touch?13:9;for(const t of G.alt||[]){if(Math.hypot(x-t.cx,y-t.y)<=r)return{id:t.id,rm:true};if(x>=G.pw&&Math.abs(y-t.y)<=9)return{id:t.id,rm:false,w:t.w,y:t.y}}return null}

// ================= colour palette and drop-down lists, like TradingView =================
const CPK=(()=>{
 const mix=(h,t,a)=>{const n=parseInt(h.slice(1),16),m=parseInt(t.slice(1),16),f=i=>Math.round(((n>>i)&255)*(1-a)+((m>>i)&255)*a).toString(16).padStart(2,"0");return"#"+f(16)+f(8)+f(0)};
 const GR=["#ffffff","#d1d4dc","#b2b5be","#9598a1","#787b86","#5d606b","#434651","#2a2e39","#131722","#000000"];
 const BASE=["#f23645","#ff9800","#ffeb3b","#4caf50","#089981","#00bcd4","#2962ff","#673ab7","#9c27b0","#e91e63"];
 const PALC=GR.slice();[[.82,"#ffffff"],[.62,"#ffffff"],[.4,"#ffffff"],[0],[.3,"#000000"],[.55,"#000000"]].forEach(r=>BASE.forEach(c=>PALC.push(r[1]?mix(c,r[1],r[0]):c)));
 let EL=null,S=null;const OPF={pc1:"fa",pc2:"fa",rcu:"lo",rcl:"lo"};   // colours of the settings window whose opacity slider stands in another row
 const REC=()=>{try{return JSON.parse(localStorage.getItem("c.rc")||"[]").filter(x=>HEXC.test(x)).slice(0,10)}catch(e){return[]}};
 const remember=c=>{try{const a=[c.toLowerCase()].concat(REC().filter(x=>x.toLowerCase()!=c.toLowerCase())).slice(0,10);localStorage.setItem("c.rc",JSON.stringify(a))}catch(e){}};
 const fire=(i,t,quiet)=>{if(!i||!document.contains(i)){close();return false}i.dispatchEvent(new Event("input",{bubbles:true}));if(!quiet)i.dispatchEvent(new Event("change",{bubbles:true}));return true};
 function el(){if(EL)return EL;EL=document.createElement("div");EL.id="cpk";document.body.appendChild(EL);
  EL.addEventListener("click",e=>{
   const b=e.target.closest("[data-c],[data-more],[data-k]");if(!b||!S)return;
   if(b.dataset.more){const n=EL.querySelector("#cpn");n.value=HEXC.test(S.inp.value)?S.inp.value:"#2962ff";n.click();return}
   if(b.dataset.k!=null){const f=S.pick;close();if(f)f(b.dataset.k);return}
   if(b.dataset.c){S.inp.value=b.dataset.c;if(fire(S.inp,"c")){remember(b.dataset.c);mark()}}});
  EL.addEventListener("input",e=>{const t=e.target;if(!S)return;
   if(t.id=="cpn"){S.inp.value=t.value;fire(S.inp,"n",true);mark()}
   else if(t.id=="cpo"&&S.opa){S.opa.value=t.value;EL.querySelector(".op b").textContent=t.value+"%";fire(S.opa,"o",true)}});
  EL.addEventListener("change",e=>{const t=e.target;if(!S)return;
   if(t.id=="cpn"){S.inp.value=t.value;if(fire(S.inp,"n")){remember(t.value);mark()}}
   else if(t.id=="cpo"&&S.opa){S.opa.value=t.value;fire(S.opa,"o")}});
  return EL}
 function mark(){if(!S||!S.inp||!EL)return;const v=(S.inp.value||"").toLowerCase();EL.querySelectorAll("[data-c]").forEach(b=>b.classList.toggle("on",b.dataset.c.toLowerCase()==v))}
 function place(a){const e=el(),r=a.getBoundingClientRect(),w=e.offsetWidth,h=e.offsetHeight,W=innerWidth,H=innerHeight;
  let x=Math.max(6,Math.min(r.left,W-w-6)),y=r.bottom+6;if(y+h>H-6)y=Math.max(6,r.top-h-6);
  e.style.left=x+"px";e.style.top=y+"px"}
 function show(a){const e=el();e.classList.add("on");place(a)}
 function close(){if(EL)EL.classList.remove("on");S=null}
 function open(inp,anchor,opa){
  if(S&&S.inp===inp&&EL.classList.contains("on")){close();return}
  const o=opa||(inp.closest&&inp.closest(".cc")&&inp.closest(".cc").querySelector("input[type=range]"))||(inp.dataset&&OPF[inp.dataset.df]&&inp.closest(".mc")&&inp.closest(".mc").querySelector(`input[type=range][data-df="${OPF[inp.dataset.df]}"]`))||null;
  S={inp,opa:o,anchor:anchor||inp};const e=el(),cur=(inp.value||"").toLowerCase(),rec=REC();
  e.className="";e.innerHTML=`<div class="cg">${PALC.map(c=>`<b data-c="${c}" class="${c==cur?"on":""}" style="background:${c}" title="${c}"></b>`).join("")}</div><hr><div class="cr">${rec.map(c=>`<b data-c="${c}" style="background:${c}" title="${c}"></b>`).join("")}<button type="button" class="cp" data-more="1" title="Pick your own colour" aria-label="Pick your own colour">+</button><input type="color" id="cpn" data-nat="1" tabindex="-1" aria-hidden="true"></div>`+
   (o?`<hr><div class="op"><span>Opacity</span><input type="range" id="cpo" min="${o.min||0}" max="100" value="${o.value}"><b>${o.value}%</b></div>`:"");
  mark();show(S.anchor)}
 function list(anchor,items,cur,pick){
  if(S&&S.anchor===anchor&&EL.classList.contains("on")){close();return}
  S={inp:null,opa:null,anchor,pick};const e=el();
  e.className="dl";e.innerHTML=items.map(x=>`<button type="button" data-k="${x[0]}" class="${String(x[0])==String(cur)?"on":""}">${x[1]}</button>`).join("");show(anchor)}
 // every colour box of the page opens the palette instead of the browser's own colour window
 document.addEventListener("click",e=>{const t=e.target;if(t&&t.tagName=="INPUT"&&t.type=="color"&&!t.dataset.nat){e.preventDefault();e.stopPropagation();open(t)}},true);
 document.addEventListener("pointerdown",e=>{if(!S||!EL||!EL.classList.contains("on"))return;const t=e.target;if(EL.contains(t)||(S.anchor&&S.anchor.contains&&S.anchor.contains(t)))return;close()},true);
 document.addEventListener("keydown",e=>{if(e.key=="Escape"&&S&&EL&&EL.classList.contains("on")){close();e.preventDefault();e.stopPropagation()}},true);
 addEventListener("resize",close);
 return{open,list,close,pal:PALC,isOpen:()=>!!(EL&&EL.classList.contains("on"))}})();
Object.assign(window,{WLX:{w:()=>WL,s:()=>WLS,go:wlGo,mk:wlNew,put:a=>{WL=wlClean(a);saveWL();rpWl()}},RPS,wlOpenOf,rpShow,wlStep,CPK,inOpen,wlVis,wlState:WLV,wlPrices:WP,wlDayOpens:DO,wlFetch,mdlShow,alTags,alHit,SHORT,fvBar,uiApply,zenSet,zenIs:()=>ZEN,tgBuild,tgSync,tgClick,mdlClose,stOpen,dsOpen,dcmOpen,dcmDo,cmpRender,cmpSet,cmpReload,cmpMore,cmpText,rpPlace,rpMoved:()=>!!RPP,rpToggle,rpClose,moreSync,moreInit,wlHas,wlToggle,wlAddCur,rpFav,wlB,wlS});
})();
