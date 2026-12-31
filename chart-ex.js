// ================= Exchanges: where the candles come from, the coin lists, and the TradingView-style search window =================
// A "source" is a short key: "spot" and "fut" are Binance (as before), "okx:spot", "okx:fut", "bybit:spot" ... are the other exchanges, "idx" is the market charts Tracelyt works out itself.
// "fut" always means a perpetual contract. A coin keeps its plain name (BTCUSDT) and is shown as BTCUSDT.P on a perpetual.
(function(){
"use strict";
const EXN={binance:"Binance",okx:"OKX",bybit:"Bybit",coinbase:"Coinbase",bitget:"Bitget",gate:"Gate",fx:"Forex"},EXO=Object.keys(EXN);
const SUP={binance:["spot","fut"],okx:["spot","fut"],bybit:["spot","fut"],coinbase:["spot"],bitget:["spot","fut"],gate:["spot","fut"],fx:["spot"]};
const mk=(ex,ty)=>ex=="binance"?ty:ex+":"+ty,SRCS=[];for(const ex of EXO)for(const ty of SUP[ex])SRCS.push(mk(ex,ty));
const exOf=s=>s=="idx"?"idx":s.indexOf(":")<0?"binance":s.split(":")[0],tyOf=s=>s=="idx"?"idx":/fut$/.test(s)?"fut":"spot",isFut=s=>tyOf(s)=="fut",ok=s=>s=="idx"||SRCS.includes(s);   // (SRCOK in chart-core.js is the same list, known before this file loads)
const srcName=s=>s=="idx"?"Tracelyt market charts":EXN[exOf(s)]+(isFut(s)?" Perpetual":" Spot");
const lbl=(s,y)=>s=="idx"?(IDX.has(y)?IDX.name(y):y):y+(isFut(s)?".P":"");
// quote currencies kept in the lists, and splitting BTCUSDT into BTC and USDT
const QS=["FDUSD","USDT","USDC","USDE","TUSD","BUSD","USD","EUR","GBP","TRY","BRL","DAI","BTC","ETH","BNB"],QR={};QS.forEach((q,i)=>QR[q]=i);
function split(sym){for(const q of QS)if(sym.length>q.length+(q=="USDT"||q=="USDC"?0:1)&&sym.endsWith(q))return[sym.slice(0,-q.length),q];return[sym,""]}
const NB={},TK={};   // NB[src][sym]=[base,quote] where the exchange told us; TK[src][sym]={p,c,h,l,v} the 24 hour numbers from the list
const bq=(src,sym)=>(NB[src]&&NB[src][sym])||split(sym);
async function jf(urls){urls=[].concat(urls);let err=null;
 for(const u of urls){try{const r=await fetch(u);if(!r.ok){err=new Error("HTTP "+r.status);err.st=r.status;if(r.status==400||r.status==404)break;continue}return await r.json()}catch(e){err=e}}
 throw err||new Error("no answer")}
const apiErr=m=>{const e=new Error(String(m||"refused by the exchange"));e.st=400;e.api=1;return e};
async function tb(v,fn){let err=null;for(const b of[].concat(v)){try{return await fn(b)}catch(e){err=e;if(!(e.api||e.st==400))throw e}}throw err}   // try a few names of the same candle size
function tEnd(t,tf){if(tf=="1M"){const d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)-1}return t+(TFMS[tf]||6e4)-1}
const pos=x=>x>0&&isFinite(x);
function fin(a,tf,limit){const now=Date.now(),seen=new Set(),o=[];   // sort, drop duplicates and broken rows, add the close time and the "still forming" flag
 for(const k of a){if(!(k.t>0)||seen.has(k.t)||!(pos(k.o)&&pos(k.h)&&pos(k.l)&&pos(k.c)))continue;seen.add(k.t);k.bv=k.bv>0?k.bv:0;k.v=k.v>0?k.v:k.bv*k.c;k.ct=tEnd(k.t,tf);k.x=k.ct<now;o.push(k)}
 o.sort((x,y)=>x.t-y.t);return limit&&o.length>limit?o.slice(-limit):o}
const tfSec=tf=>Math.round((TFMS[tf]||6e4)/1e3);
// ---------- the adapters ----------
const AD={};
const ALL={};TFS.forEach(t=>ALL[t]=t);
for(const ty of["spot","fut"])AD[ty]={tfm:ty=="spot"?ALL:Object.assign({},ALL,{"1s":undefined}),k:(sym,tf,l,e)=>getKB(ty,sym,tf,l,e),list:async()=>{await loadList(ty);return[]}};   // Binance: the page's own code
const BYH=["https://api.bybit.com/v5","https://api.bytick.com/v5"];
for(const ty of["spot","fut"]){const cat=ty=="spot"?"spot":"linear";
 AD["bybit:"+ty]={tfm:{"1m":"1","3m":"3","5m":"5","15m":"15","30m":"30","1h":"60","2h":"120","4h":"240","6h":"360","12h":"720","1d":"D","1w":"W","1M":"M"},poll:3000,
  async k(sym,tf,limit,end){const j=await jf(BYH.map(h=>h+"/market/kline?category="+cat+"&symbol="+sym+"&interval="+this.tfm[tf]+"&limit="+Math.min(limit,1000)+(end?"&end="+end:"")));
   if(j.retCode!==0)throw apiErr(j.retMsg);return fin((j.result&&j.result.list||[]).map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],bv:+x[5],v:+x[6]})),tf,limit)},
  async list(){const j=await jf(BYH.map(h=>h+"/market/tickers?category="+cat));if(j.retCode!==0)throw apiErr(j.retMsg);
   return(j.result&&j.result.list||[]).filter(x=>/^[A-Z0-9]+$/.test(x.symbol)).map(x=>({s:x.symbol,p:+x.lastPrice,c:+x.price24hPcnt*100,h:+x.highPrice24h,l:+x.lowPrice24h,v:+x.turnover24h}))}}}
const OKH="https://www.okx.com/api/v5";
for(const ty of["spot","fut"]){const sw=ty=="fut"?"-SWAP":"",id=(src,sym)=>{const[b,q]=bq(src,sym);return b+"-"+q+sw},src="okx:"+ty;
 AD[src]={tfm:{"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1H","2h":"2H","4h":"4H","6h":["6Hutc","6H"],"12h":["12Hutc","12H"],"1d":["1Dutc","1D"],"3d":["3Dutc","3D"],"1w":["1Wutc","1W"],"1M":["1Mutc","1M"]},poll:3000,
  async k(sym,tf,limit,end){const inst=id(src,sym);
   return tb(this.tfm[tf],async bar=>{let out=[],after=end?end+1:0,hist=false;
    for(let i=0;i<16&&out.length<limit;i++){const j=await jf(OKH+"/market/"+(hist?"history-candles":"candles")+"?instId="+inst+"&bar="+bar+"&limit="+(hist?100:300)+(after?"&after="+after:""));
     if(j.code!=="0")throw apiErr(j.msg);const r=j.data||[];
     if(!r.length){if(!hist){hist=true;continue}break}
     out=out.concat(r.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],bv:+x[5],v:+x[7]})));after=+r[r.length-1][0]}
    return fin(out,tf,limit)})},
  async list(){const j=await jf(OKH+"/market/tickers?instType="+(ty=="fut"?"SWAP":"SPOT"));if(j.code!=="0")throw apiErr(j.msg);const o=[];
   for(const x of j.data||[]){const p=String(x.instId).split("-");if(ty=="fut"){if(p.length!=3||p[2]!="SWAP"||!(p[1]=="USDT"||p[1]=="USDC"))continue}else if(p.length!=2)continue;
    o.push({s:p[0]+p[1],b:p[0],q:p[1],p:+x.last,c:(+x.last-+x.open24h)/+x.open24h*100,h:+x.high24h,l:+x.low24h,v:ty=="spot"?+x.volCcy24h:undefined})}return o}}}
const BGH="https://api.bitget.com/api/v2";
const BGS={"1m":"1min","3m":"3min","5m":"5min","15m":"15min","30m":"30min","1h":"1h","4h":"4h","6h":["6Hutc","6h"],"12h":["12Hutc","12h"],"1d":["1Dutc","1day"],"3d":["3Dutc","3day"],"1w":["1Wutc","1week"],"1M":["1Mutc","1M"]};
const BGF={"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1H","4h":"4H","6h":["6Hutc","6H"],"12h":["12Hutc","12H"],"1d":["1Dutc","1D"],"3d":["3Dutc","3D"],"1w":["1Wutc","1W"],"1M":["1Mutc","1M"]};
AD["bitget:spot"]={tfm:BGS,poll:3000,
 async k(sym,tf,limit,end){return tb(this.tfm[tf],async g=>{const j=await jf(BGH+"/spot/market/candles?symbol="+sym+"&granularity="+g+"&limit="+Math.min(limit,1000)+(end?"&endTime="+end:""));if(j.code!=="00000")throw apiErr(j.msg);
  return fin((j.data||[]).map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],bv:+x[5],v:+x[6]})),tf,limit)})},
 async list(){const j=await jf(BGH+"/spot/market/tickers");if(j.code!=="00000")throw apiErr(j.msg);return(j.data||[]).filter(x=>/^[A-Z0-9]+$/.test(x.symbol)).map(x=>({s:x.symbol,p:+x.lastPr,h:+x.high24h,l:+x.low24h,v:+x.quoteVolume}))}};
AD["bitget:fut"]={tfm:BGF,poll:3000,
 async k(sym,tf,limit,end){return tb(this.tfm[tf],async g=>{const j=await jf(BGH+"/mix/market/candles?symbol="+sym+"&productType=usdt-futures&granularity="+g+"&limit="+Math.min(limit,1000)+(end?"&endTime="+end:""));if(j.code!=="00000")throw apiErr(j.msg);
  return fin((j.data||[]).map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],bv:+x[5],v:+x[6]})),tf,limit)})},
 async list(){const j=await jf(BGH+"/mix/market/tickers?productType=USDT-FUTURES");if(j.code!=="00000")throw apiErr(j.msg);return(j.data||[]).filter(x=>/^[A-Z0-9]+USDT$/.test(x.symbol)).map(x=>({s:x.symbol,p:+x.lastPr,h:+x.high24h,l:+x.low24h}))}};
const GTH="https://api.gateio.ws/api/v4",GTT={"1m":"1m","5m":"5m","15m":"15m","30m":"30m","1h":"1h","4h":"4h","8h":"8h","1d":"1d","1w":"7d","1M":"30d"};
AD["gate:spot"]={tfm:GTT,poll:3000,
 async k(sym,tf,limit,end){const[b,q]=bq("gate:spot",sym),j=await jf(GTH+"/spot/candlesticks?currency_pair="+b+"_"+q+"&interval="+this.tfm[tf]+"&limit="+Math.min(limit,1000)+(end?"&to="+Math.floor(end/1e3):""));if(!Array.isArray(j))throw apiErr(j&&j.message);
  return fin(j.map(x=>({t:+x[0]*1e3,v:+x[1],c:+x[2],h:+x[3],l:+x[4],o:+x[5],bv:+x[6]})),tf,limit)},
 async list(){const j=await jf(GTH+"/spot/tickers");if(!Array.isArray(j))throw apiErr(j&&j.message);const o=[];
  for(const x of j){const p=String(x.currency_pair).split("_");if(p.length!=2)continue;o.push({s:p[0]+p[1],b:p[0],q:p[1],p:+x.last,c:+x.change_percentage,h:+x.high_24h,l:+x.low_24h,v:+x.quote_volume})}return o}};
AD["gate:fut"]={tfm:GTT,poll:3000,
 async k(sym,tf,limit,end){const[b,q]=bq("gate:fut",sym),j=await jf(GTH+"/futures/usdt/candlesticks?contract="+b+"_"+q+"&interval="+this.tfm[tf]+"&limit="+Math.min(limit,1000)+(end?"&to="+Math.floor(end/1e3):""));if(!Array.isArray(j))throw apiErr(j&&j.message);
  return fin(j.map(x=>({t:+x.t*1e3,o:+x.o,h:+x.h,l:+x.l,c:+x.c,bv:+x.v,v:+x.sum})),tf,limit)},
 async list(){const j=await jf(GTH+"/futures/usdt/tickers");if(!Array.isArray(j))throw apiErr(j&&j.message);const o=[];
  for(const x of j){const p=String(x.contract).split("_");if(p.length!=2||p[1]!="USDT")continue;o.push({s:p[0]+p[1],b:p[0],q:p[1],p:+x.last,c:+x.change_percentage,h:+x.high_24h,l:+x.low_24h,v:+x.volume_24h_quote})}return o}};
const CBH="https://api.exchange.coinbase.com";
AD["coinbase:spot"]={tfm:{"1m":60,"5m":300,"15m":900,"1h":3600,"6h":21600,"1d":86400},poll:3000,
 async k(sym,tf,limit,end){const[b,q]=bq("coinbase:spot",sym),g=this.tfm[tf];let out=[],e=Math.floor((end?end+1:Date.now())/1e3)+g;
  for(let i=0;i<5&&out.length<limit;i++){const s=e-300*g,j=await jf(CBH+"/products/"+b+"-"+q+"/candles?granularity="+g+"&start="+new Date(s*1e3).toISOString()+"&end="+new Date(e*1e3).toISOString());
   if(!Array.isArray(j))throw apiErr(j&&j.message);if(!j.length)break;out=out.concat(j.map(x=>({t:+x[0]*1e3,l:+x[1],h:+x[2],o:+x[3],c:+x[4],bv:+x[5]})));e=s}
  return fin(out,tf,limit)},
 async list(){const j=await jf(CBH+"/products");if(!Array.isArray(j))throw apiErr(j&&j.message);
  return j.filter(x=>x.status=="online"&&!x.trading_disabled&&!x.cancel_only&&/^[A-Z0-9]+$/.test(x.base_currency+x.quote_currency)).map(x=>({s:x.base_currency+x.quote_currency,b:x.base_currency,q:x.quote_currency}))}};
// ---------- gold and silver in US dollars, on forex hours ----------
// The contracts of the exchanges (XAUUSDT.P) are priced in USDT and trade at the weekend, so they are some dollars away from forex gold.
// Here the index price behind the contract (Binance builds it from the quotes of several data providers) is turned into dollars with the USDT price of Coinbase,
// and the hours in which the forex market is closed are left out. Days start at 17:00 New York, like on forex charts. No volume: nobody can count it for forex.
const FXS={XAUUSD:"Gold",XAGUSD:"Silver"},FXH="https://fapi.binance.com/fapi/v1",HR=36e5,DY=864e5;
const nyO=t=>{const y=new Date(t).getUTCFullYear(),a=Date.UTC(y,2,1),b=Date.UTC(y,10,1),s=a+((7-new Date(a).getUTCDay())%7+7)*DY+7*HR,e=b+((7-new Date(b).getUTCDay())%7)*DY+6*HR;return t>=s&&t<e?4*HR:5*HR};   // New York: hours behind UTC
const easter=y=>{const a=y%19,b=y/100|0,c=y%100,d=b>>2,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;return Date.UTC(y,(n/31|0)-1,n%31+1)};
function fxShut(t){const n=t-nyO(t),d=new Date(n),w=d.getUTCDay(),h=d.getUTCHours()+d.getUTCMinutes()/60,md=(d.getUTCMonth()+1)*100+d.getUTCDate();
 if(w==6||w==5&&h>=17||w==0&&h<18||h>=17&&h<18)return true;
 if(md==1224&&h>=13.75||md==1225&&h<18||md==1231&&h>=17||md==101&&h<18)return true;   // Christmas and New Year
 const g=easter(d.getUTCFullYear())-2*DY,q=Math.floor(n/DY)*DY;return q==g||q==g-DY&&h>=17}   // Good Friday
const fxDay=t=>{const n=t-nyO(t);return Math.floor((n+7*HR)/DY)*DY};   // the trading day (17:00 to 17:00 New York), as a date
function fxBar(t,tf){const d=fxDay(t);if(tf=="1d")return d;if(tf=="1w")return d-(new Date(d).getUTCDay()+6)%7*DY;if(tf=="1M"){const x=new Date(d);return Date.UTC(x.getUTCFullYear(),x.getUTCMonth(),1)}
 const s=d-7*HR+nyO(t),m=TFMS[tf];return s+Math.floor((t-s)/m)*m}
const RT={},RTP={};let fxR=+ST("c.fxr",0)||.9992;   // the USDT price in dollars: RT[size][start in seconds]=close
async function fxRates(g,a,b){const S=300*g,jobs=[],M=RT[g]||(RT[g]=new Map());
 for(let c=Math.floor(a/1e3/S);c<=Math.floor(b/1e3/S);c++){const key=g+"|"+c,old=(c+1)*S*1e3<Date.now()-6e4;
  if(RTP[key]&&(old||Date.now()-RTP[key].at<45e3)){jobs.push(RTP[key].p);continue}
  const p=jf(CBH+"/products/USDT-USD/candles?granularity="+g+"&start="+new Date(c*S*1e3).toISOString()+"&end="+new Date(((c+1)*S-g)*1e3).toISOString()).then(j=>{if(Array.isArray(j))for(const x of j)if(x[4]>.9&&x[4]<1.1)M.set(+x[0],+x[4])}).catch(()=>{delete RTP[key]});
  RTP[key]={at:Date.now(),p};jobs.push(p)}
 await Promise.all(jobs);
 if(g==300&&M.size){const t=Math.max(...M.keys());if(t*1e3>Date.now()-36e5){fxR=M.get(t);SV("c.fxr",fxR)}}}
function fxRate(g,t){const M=RT[g];let x=Math.floor(t/1e3/g)*g;if(M)for(let i=0;i<48;i++,x-=g)if(M.has(x))return M.get(x);return fxR}
// Gold before the contract of Binance (11 December 2025): the price of PAXG, a token backed by one ounce of gold, on Binance Spot since 28 August 2020.
// Checked against the index hour by hour for a year (mostly within 0.6%) and against the monthly gold price of the World Bank since 2020 (within 1.4%).
// Its thin moments make long wicks that gold never had, so a wick ends 0.8% from the body. In the last 20 days it is led to the index, so there is no jump.
const XG0=Date.UTC(2025,11,10,22),XGA=Date.UTC(2020,7,28,12),XGH=["https://api.binance.com/api/v3","https://data-api.binance.vision/api/v3"];
const xgk=async(iv,n,a,b)=>{const q="/klines?symbol=PAXGUSDT&interval="+iv+"&limit="+n+(a?"&startTime="+a:"")+"&endTime="+b;let j;try{j=await jf(XGH[0]+q)}catch(e){j=await jf(XGH[1]+q)}if(!Array.isArray(j))throw apiErr(j&&j.msg);
 return j.map(x=>{const t=+x[0],f=1-.00395*Math.max(0,1-(XG0-t)/(20*DY)),o=x[1]*f,c=x[4]*f;return[t,o,Math.min(x[2]*f,Math.max(o,c)*1.008),Math.max(x[3]*f,Math.min(o,c)*.992),c]})};
let XGD=null;   // the days before XG0, built once and kept in the browser
function xgDays(){return XGD||(XGD=(async()=>{try{const j=JSON.parse(localStorage["c.xgd"]||"0");if(j&&j.v==1&&j.d.length>1200)return j.d}catch(e){}
 const S=[];for(let t=Date.UTC(2020,7,28);t<XG0;t+=72e8)S.push(t);const A=(await Promise.all(S.map(t=>xgk("2h",1000,t,Math.min(XG0,t+72e8)-1)))).flat().sort((a,b)=>a[0]-b[0]),D=[];
 for(const x of A){if(x[0]<XGA)continue;const t=fxShut(x[0])?x[0]+HR:x[0];if(fxShut(t))continue;const d=fxDay(t)+DY/2,l=D[D.length-1];if(l&&l[0]==d){l[2]=Math.max(l[2],x[2]);l[3]=Math.min(l[3],x[3]);l[4]=x[4]}else D.push([d,...x.slice(1)])}
 for(const k of D)for(let i=1;i<5;i++)k[i]=Math.round(k[i]*100)/100;try{localStorage["c.xgd"]=JSON.stringify({v:1,d:D})}catch(e){}return D})().catch(e=>{XGD=null;throw e}))}
const FXTF={"2h":1,"4h":1,"6h":1,"8h":1,"12h":1,"1d":1,"1w":1,"1M":1};
AD["fx:spot"]={tfm:{"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1h","2h":"1h","4h":"1h","6h":"1h","8h":"1h","12h":"1h","1d":"1h","1w":"1h","1M":"1h"},poll:2000,
 async k(sym,tf,limit,end){if(!FXS[sym])throw apiErr("unknown symbol");const iv=this.tfm[tf],ms=TFMS[iv],agg=!!FXTF[tf],g=agg?21600:ms>=9e5?3600:300;
  const rd=fxRd(sym);let e=end||Date.now();for(let i=0;i<900&&fxShut(e);i++)e-=9e5;if(e<(end||Date.now()))while(!fxShut(e+6e4))e+=6e4;   // closed now: go back to the last open moment, not through a whole weekend of empty minutes
  if(!end||e<end)e+=ms;const out=[],need=agg?limit*TFMS[tf]/HR:limit;let to=e,more=true;const au=sym=="XAUUSD",dy=TFMS[tf]>=DY;let old=null;
  for(let i=0;i<(dy?40:9)&&out.length<need&&!(au&&to<XG0);i++){const n=Math.min(1500,Math.max(limit<9?(agg?Math.min(1500,Math.ceil(need*1.6)+4):limit+2):1500,3)),a=await jf(FXH+"/indexPriceKlines?pair="+sym+"T&interval="+iv+"&limit="+n+"&endTime="+to);
   if(!Array.isArray(a))throw apiErr(a&&a.msg);if(!a.length){more=false;break}for(let j=a.length-1;j>=0;j--)if(!fxShut(+a[j][0])&&!(au&&+a[j][0]<XG0))out.push(a[j]);to=+a[0][0]-1;if(au&&+a[0][0]<=XG0){to=XG0-1;break}if(a.length<n){more=false;break}if(limit<9)break}
  if(au&&to<XG0&&(limit>8||!out.length)){more=false;
   if(dy)old=(await xgDays().catch(e=>{if(!out.length)throw e;return[]})).filter(x=>x[0]<=to);
   else{to=Math.min(to,XG0-1);for(let i=0;i<14&&out.length<need;i++){let a;try{a=await xgk(iv,1000,0,to)}catch(e){if(!out.length)throw e;more=true;break}if(!a.length)break;more=true;for(let j=a.length-1;j>=0;j--)if(!fxShut(a[j][0])&&a[j][0]>=XGA)out.push(a[j]);to=a[0][0]-1;if(a.length<1000||to<XGA){more=false;break}}}}
  if(!out.length&&!(old&&old.length))return[];out.reverse();if(old){const L=old.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4],bv:0,v:0}));old=L}
  if(out.length)await fxRates(g,+out[0][0],+out[out.length-1][0]);
  const L=out.map(x=>{const t=+x[0],r=fxRate(g,t);return{t,o:rd(x[1]*r),h:rd(x[2]*r),l:rd(x[3]*r),c:rd(x[4]*r),bv:0,v:0}});
  const last=L[L.length-1];if(last&&!fxShut(Date.now())&&Date.now()-last.t<ms&&g!=300){await fxRates(300,Date.now()-6e5,Date.now());const q=fxR/fxRate(g,last.t);last.c=rd(last.c*q);last.h=Math.max(last.h,last.c);last.l=Math.min(last.l,last.c)}   // the newest candle gets the newest dollar price
  if(!agg)return fin(L,tf,limit);
  const o=[];let b=null;for(const k of old?old.concat(L):L){const t=fxBar(k.t,tf);if(!b||b.t!=t){b={t,o:k.o,h:k.h,l:k.l,c:k.c,bv:0,v:0};o.push(b)}else{b.h=Math.max(b.h,k.h);b.l=Math.min(b.l,k.l);b.c=k.c}}
  if(more&&o.length>1)o.shift();   // the oldest one may have missed its first hours
  return fin(o,tf,limit)},
 async list(){return Promise.all(Object.keys(FXS).map(async s=>{const r={s,b:s.slice(0,3),q:"USD"};try{const a=await this.k(s,"1d",2),k=a[a.length-1];r.p=k.c;r.h=k.h;r.l=k.l;if(a.length>1)r.c=(k.c/a[a.length-2].c-1)*100}catch(e){}return r}))}};
const fxRd=s=>{const m=s=="XAUUSD"?100:1e3;return v=>Math.round(v*m)/m};   // gold in cents, silver in tenths of a cent
const fxOpen=()=>!fxShut(Date.now());
// ---------- timeframes of one source ----------
const has=(src,tf)=>!!(AD[src]&&AD[src].tfm[tf]),custom=tf=>!TFB.includes(tf);
const baseOf=(src,tf)=>src=="fx:spot"&&tfMs(tf)>=DY?"":tfBase(tf,x=>has(src,x));
const tfOk=(src,tf)=>src=="idx"?TFB.includes(tf)&&tf!="1s":custom(tf)?!!(AD[src]&&baseOf(src,tf)):has(src,tf);
// candles of your own size: added up from smaller ones
const startOf=(src,tf)=>{const ms=tfMs(tf);return src=="fx:spot"?t=>fxBar(t,tf):t=>Math.floor(t/ms)*ms};
function addUp(a,src,tf){const at=startOf(src,tf),ms=tfMs(tf),o=[],now=Date.now();let b=null;for(const k of a){const t=at(k.t);if(!b||b.t!==t){b={t,o:k.o,h:k.h,l:k.l,c:k.c,v:k.v||0,bv:k.bv||0,ct:t+ms-1,x:false,f:k.t};if(k.tb!=null){b.tb=k.tb;b.n=k.n||0}o.push(b)}else{if(k.h>b.h)b.h=k.h;if(k.l<b.l)b.l=k.l;b.c=k.c;b.v+=k.v||0;b.bv+=k.bv||0;if(b.tb!=null){b.tb+=k.tb||0;b.n+=k.n||0}}}for(const k of o)k.x=k.ct<now;return o}
async function kOwn(src,sym,tf,limit,end){const b=baseOf(src,tf);if(!b){const e=new Error(srcName(src)+" has no "+(TFN[tf]||tf)+" candles");e.tf=1;throw e}
 const bm=TFMS[b],r=tfMs(tf)/bm,need=limit*r+r,pg=Math.max(1,Math.min(b=="1s"?10:5,Math.ceil(need/1000))),n=pg>1?1000:Math.min(1000,Math.ceil(need)),M=new Map(),put=a=>{for(const k of a)M.set(k.t,k)};
 if(pg>1&&exOf(src)=="binance"){const e0=end||Date.now();(await Promise.all(Array.from({length:pg},(_,i)=>k(src,sym,b,n,i||end?e0-i*n*bm:undefined)))).forEach(put)}
 else{let e=end;for(let i=0;i<pg;i++){const a=await k(src,sym,b,n,e);if(!a.length)break;put(a);if(i&&a[0].t>=e)break;e=a[0].t-1}}
 const o=addUp([...M.values()].sort((x,y)=>x.t-y.t),src,tf);if(o.length&&o[0].f!==o[0].t)o.shift();   // the oldest one may have missed its first minutes
 for(const x of o)delete x.f;return o.length>limit&&limit<9?o.slice(-limit):o}
// the live candle: every message of the smaller candle is put into the one that is forming
function joiner(src,sym,tf,emit){const b=baseOf(src,tf),bm=TFMS[b],ms=tfMs(tf),at=startOf(src,tf);let M=null,P=new Map(),cur=0,busy=0,last=0,no=0;
 const go=()=>{const a=[...M.values()].sort((x,y)=>x.t-y.t);if(!a.length)return;const k=addUp(a,src,tf).pop(),z=a[a.length-1];delete k.f;k.x=!!z.x&&z.t+bm>=k.t+ms;emit(k)};
 const seed=()=>{if(busy||Date.now()<no)return;busy=1;const c=cur;k(src,sym,b,Math.min(1000,Math.ceil(ms/bm)+2)).then(a=>{if(c!==cur)return;const o=M||P;M=new Map();for(const x of a)if(at(x.t)===cur)M.set(x.t,x);for(const[t,x]of o)M.set(t,x);go()}).catch(()=>{no=Date.now()+4000}).finally(()=>{busy=0})};
 return e=>{const s=at(e.t);if(s<cur)return;if(s>cur){const first=!cur;cur=s;M=!first&&e.t===s?new Map():null;P=new Map();last=0}
  if(M&&last&&e.t>last+bm){M.set(e.t,e);last=e.t;seed();return}   // something was missed: ask for it
  last=Math.max(last,e.t);if(!M){P.set(e.t,e);seed();return}M.set(e.t,e);go()}}
function nearTf(src,tf){if(tfOk(src,tf))return tf;const t=TFMS[tf]||6e4;let best=null,d=1/0;
 for(const x of TFS)if(tfOk(src,x)){const e=Math.abs(Math.log(TFMS[x]/t));if(e<d){d=e;best=x}}return best||"15m"}
function k(src,sym,tf,limit,end){const a=AD[src];if(!a)return Promise.reject(new Error("unknown market "+src));if(custom(tf))return kOwn(src,sym,tf,limit,end);
 if(!a.tfm[tf]){const e=new Error(srcName(src)+" has no "+TFN[tf]+" candles");e.tf=1;return Promise.reject(e)}const w=ixWant(src,sym);if(w===false)return a.k(sym,tf,limit,end);if(w===true)return kIx(src,sym,tf,limit,end);return w.then(v=>v?kIx(src,sym,tf,limit,end):a.k(sym,tf,limit,end))}
// ---------- stocks that few people trade as a contract ----------
// With only a few trades a minute most candles of the contract are empty. Every exchange also publishes the index price of the share: the price on the real market, every second, no matter how many people trade the contract.
// Such a chart takes its open, high, low and close from the index price. The volume stays that of the contract, so nothing is made up.
// Which one a chart uses is measured once a week for each contract (5 % or more empty one minute candles: index price) and can be changed with the button beside "live".
const XM=ST("c.trx",{}),XQ={},XR={},XWK=7*864e5,xk=(s,y)=>s+"|"+y;
const ixNow=(src,sym)=>{const x=XM[xk(src,sym)];return!!(x&&x.v&&TRF.SR.includes(src)&&TRF.of(src,sym))};
const ixKnown=(src,sym)=>{const x=XM[xk(src,sym)];return!!x&&(!!x.u||Date.now()-x.at<XWK)};
function ixSet(src,sym,v,u){XM[xk(src,sym)]={v:v?1:0,at:Date.now(),...(u?{u:1}:{})};const K=Object.keys(XM);if(K.length>300)for(const q of K.filter(q=>!XM[q].u).sort((a,b)=>XM[a].at-XM[b].at).slice(0,100))delete XM[q];SV("c.trx",XM)}
const thin=a=>a.length>99&&a.filter(k=>k.h==k.l).length/a.length>=.05;
function ixWant(src,sym){if(!TRF.SR.includes(src))return false;if(ixKnown(src,sym))return ixNow(src,sym);
 if(!TRF.of(src,sym)&&(TRF.loaded(src)||!TRF.NM[TRF.key(TRF.base(sym))]))return false;
 // not known yet: wait a moment at most. If the answer comes later (the list of an exchange can take seconds), the chart opens with the trades and changes over by itself (EX.onIx)
 const q=xk(src,sym);const P=XQ[q]||(XQ[q]=(async()=>{try{if(!TRF.of(src,sym))await TRF.load(src);if(!TRF.loaded(src)&&!XR[q]){XR[q]=1;setTimeout(()=>{delete XQ[q];const w=ixWant(src,sym);if(w&&w.then)w.then(v=>{v&&EX.onIx&&EX.onIx(src,sym)})},62e3)}if(!TRF.of(src,sym))return false;const a=await AD[src].k(sym,"1m",1000);if(a.length<100)return false;ixSet(src,sym,thin(a));return ixNow(src,sym)}catch(e){return false}finally{setTimeout(()=>{delete XQ[q]},3000)}})());
 let late=0;P.then(v=>{if(v&&late&&EX.onIx)EX.onIx(src,sym)});return Promise.race([P,new Promise(r=>setTimeout(()=>{late=1;r(false)},1200))])}
const ixRow=r=>({t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4]});
const IXK={
 fut:async(sym,g,l,e)=>(await jf("https://fapi.binance.com/fapi/v1/indexPriceKlines?pair="+sym+"&interval="+g+"&limit="+l+(e?"&endTime="+e:""))).map(ixRow),
 "bybit:fut":async(sym,g,l,e)=>{const j=await jf(BYH.map(h=>h+"/market/index-price-kline?category=linear&symbol="+sym+"&interval="+g+"&limit="+l+(e?"&end="+e:"")));if(j.retCode!==0)throw apiErr(j.retMsg);return(j.result.list||[]).map(ixRow)},
 "bitget:fut":async(sym,g,l,e)=>{const P=TFMS[g[g.length-1]=="m"||/[HDW]$/.test(g)?g.replace("H","h").replace("D","d").replace("W","w"):g]||0;
  const one=async(n,end)=>{const j=await jf(BGH+"/mix/market/history-index-candles?symbol="+sym+"&productType=usdt-futures&granularity="+g+"&limit="+n+(end?"&endTime="+end:""));if(j.code!=="00000")throw apiErr(j.msg);return(j.data||[]).map(ixRow)};
  if(!P||l<=200)return one(Math.max(3,Math.min(200,l)),e);
  const z=Math.floor((e||Date.now())/P)*P+P,A=await Promise.all(Array.from({length:Math.ceil(l/200)},(_,i)=>one(200,i?z-i*200*P:e)));   // 200 at most per call: the parts are asked for together
  const M=new Map();for(const a of A)for(const k of a)M.set(k.t,k);return[...M.values()].sort((x,y)=>x.t-y.t)},
 "gate:fut":async(sym,g,l,e)=>{const j=await jf(GTH+"/futures/usdt/candlesticks?contract=index_"+TRF.base(sym)+"_USDT&interval="+g+"&limit="+l+(e?"&to="+Math.floor(e/1e3):""));if(!Array.isArray(j))throw apiErr(j&&j.message);return j.map(x=>ixRow([x.t*1e3,x.o,x.h,x.l,x.c]))}};
const dpOf=a=>{let d=0;for(const k of a.slice(-60))for(const v of[k.o,k.c]){const s=String(v),i=s.indexOf(".");if(i>=0)d=Math.max(d,Math.min(8,s.length-i-1))}return d},XD={};
async function kIx(src,sym,tf,limit,end){const a=AD[src],T=a.k(sym,tf,limit,end),X=IXK[src](sym,[].concat(a.tfm[tf])[0],Math.min(limit,1000),end),Y=X.catch(async()=>{await new Promise(r=>setTimeout(r,500));return IXK[src](sym,[].concat(a.tfm[tf])[0],Math.min(limit,1000),end)}).catch(()=>null),now=end?null:src=="bitget:fut"?ixPrice(src,sym).catch(()=>0):null,t=await T,x=await Y;if(!x||!x.length)return t;
 const q=xk(src,sym),dp=Math.max(Math.min(8,dpOf(t)+2),XD[q]||0,4);XD[q]=dp;const r=v=>+v.toFixed(dp),M=new Map(x.map(k=>[k.t,k])),z=!!(t[0]&&t[0].tb!=null),o=[];
 for(const k of t){const i=M.get(k.t);M.delete(k.t);o.push(i&&pos(i.o)&&pos(i.h)&&pos(i.l)&&pos(i.c)?Object.assign({},k,{o:r(i.o),h:r(i.h),l:r(i.l),c:r(i.c)}):k)}
 for(const i of M.values())if(pos(i.o)&&pos(i.h)&&pos(i.l)&&pos(i.c)){const ct=tEnd(i.t,tf);o.push({t:i.t,o:r(i.o),h:r(i.h),l:r(i.l),c:r(i.c),v:0,bv:0,...(z?{tb:0,n:0}:{}),ct,x:ct<Date.now()})}   // no trade at all in that time
 o.sort((p,q)=>p.t-q.t);
 // Bitget does not give the index candle that is still forming: it starts at the last close and holds the index price of now ("part": its high and low are not known in full)
 if(now&&x.length>1){const p=await now,z0=x[x.length-1].t;let c=r(x[x.length-1].c);if(p>0)for(let i=0;i<o.length;i++)if(o[i].t>z0){const e=i==o.length-1?p:c;o[i]=Object.assign({},o[i],{o:c,h:Math.max(c,e),l:Math.min(c,e),c:e,part:1});c=e}}
 return o.length>limit?o.slice(-limit):o}
// the index price of now
async function ixPrice(src,sym){let p=0;if(src=="fut")p=+(await jf("https://fapi.binance.com/fapi/v1/premiumIndex?symbol="+sym)).indexPrice;
 else if(src=="bybit:fut")p=+(await jf(BYH.map(h=>h+"/market/tickers?category=linear&symbol="+sym))).result.list[0].indexPrice;
 else if(src=="bitget:fut")p=+(await jf(BGH+"/mix/market/symbol-price?productType=usdt-futures&symbol="+sym)).data[0].indexPrice;
 else if(src=="gate:fut")p=+(await jf(GTH+"/futures/usdt/tickers?contract="+TRF.base(sym)+"_USDT"))[0].index_price;
 return p>0?+p.toFixed(XD[xk(src,sym)]||4):0}
const poll=src=>(AD[src]&&AD[src].poll)||3000;
async function price(src,sym){try{const a=await k(src,sym,"1m",1);return a.length?a[a.length-1].c:0}catch(e){return 0}}
// ---------- live streams (WebSocket) ----------
// An exchange pushes the new price (and mostly the whole forming candle) the moment it happens. live() opens one connection for one coin and one candle size and gives the events to the chart.
// The chart keeps asking by REST (polling) until the first valid message arrives and again as soon as the stream drops, so a blocked or broken stream can never leave it frozen.
const WSP={};
function cd(tf,t,o,h,l,c,bv,v){o=+o;h=+h;l=+l;c=+c;if(!(t>0&&pos(o)&&pos(h)&&pos(l)&&pos(c)))return null;const ct=tEnd(t,tf);bv=bv>0?+bv:0;v=v>0?+v:bv*c;return{t,o,h,l,c,v,bv,ct,x:ct<Date.now()}}   // same candle shape as the REST adapters
const cl=a=>a.filter(Boolean).map(c=>({k:c}));
for(const ty of["spot","fut"]){const src="bybit:"+ty,cat=ty=="spot"?"spot":"linear";
 WSP[src]={u:["wss://stream.bybit.com/v5/public/"+cat,"wss://stream.bytick.com/v5/public/"+cat],ms:20000,ping:()=>'{"op":"ping"}',
  hello:(s,sym,tf)=>[{op:"subscribe",args:["kline."+AD[s].tfm[tf]+"."+sym,"tickers."+sym]}],
  parse(d,sym,tf){const j=JSON.parse(d),t=j.topic;if(!t)return[];
   if(t.indexOf("kline.")==0)return cl((j.data||[]).map(x=>{const c=cd(tf,+x.start,x.open,x.high,x.low,x.close,x.volume,x.turnover);if(c)c.x=!!x.confirm;return c}));
   if(t.indexOf("tickers.")==0&&j.data&&+j.data.lastPrice>0)return[{p:+j.data.lastPrice,ts:+j.ts||Date.now()}];return[]}}}
for(const ty of["spot","fut"]){const src="okx:"+ty;
 WSP[src]={u:["wss://ws.okx.com/ws/v5/business"],ms:20000,ping:()=>"ping",
  hello:(s,sym,tf)=>{const[b,q]=bq(s,sym);return[{op:"subscribe",args:[{channel:"candle"+[].concat(AD[s].tfm[tf])[0],instId:b+"-"+q+(ty=="fut"?"-SWAP":"")}]}]},
  parse(d,sym,tf){if(d=="pong")return[];const j=JSON.parse(d);if(!j.data||!j.arg||!/^candle/.test(j.arg.channel))return[];
   return cl(j.data.map(x=>{const c=cd(tf,+x[0],x[1],x[2],x[3],x[4],x[5],x[7]);if(c)c.x=x[8]=="1";return c}))}}}
const BGW={"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1H","4h":"4H","6h":"6Hutc","12h":"12Hutc","1d":"1Dutc","3d":"3Dutc","1w":"1Wutc","1M":"1Mutc"};
for(const ty of["spot","fut"]){const src="bitget:"+ty;
 WSP[src]={u:["wss://ws.bitget.com/v2/ws/public"],ms:25000,ping:()=>"ping",
  hello:(s,sym,tf)=>BGW[tf]?[{op:"subscribe",args:[{instType:ty=="spot"?"SPOT":"USDT-FUTURES",channel:"candle"+BGW[tf],instId:sym}]}]:null,
  parse(d,sym,tf){if(d=="pong")return[];const j=JSON.parse(d);if(!j.data||!j.arg||!/^candle/.test(j.arg.channel))return[];return cl(j.data.map(x=>cd(tf,+x[0],x[1],x[2],x[3],x[4],x[5],x[6])))}}}
for(const ty of["spot","fut"]){const src="gate:"+ty,f=ty=="spot"?"spot":"futures";
 WSP[src]={u:[ty=="spot"?"wss://api.gateio.ws/ws/v4/":"wss://fx-ws.gateio.ws/v4/ws/usdt"],ms:15000,ping:()=>JSON.stringify({time:Math.floor(Date.now()/1e3),channel:f+".ping"}),
  hello:(s,sym,tf)=>{const[b,q]=bq(s,sym);return[{time:Math.floor(Date.now()/1e3),channel:f+".candlesticks",event:"subscribe",payload:[AD[s].tfm[tf],b+"_"+q]}]},
  parse(d,sym,tf){const j=JSON.parse(d);if(j.event!="update"||j.channel!=f+".candlesticks")return[];
   return cl([].concat(j.result||[]).map(x=>ty=="spot"?cd(tf,+x.t*1e3,x.o,x.h,x.l,x.c,x.a,x.v):cd(tf,+x.t*1e3,x.o,x.h,x.l,x.c,x.v,x.a)))}}}
WSP["coinbase:spot"]={u:["wss://ws-feed.exchange.coinbase.com"],px:1,   // Coinbase has no candle stream: only the price comes live, the candle volume still comes from the slower REST check
 hello:(s,sym)=>{const[b,q]=bq(s,sym);return[{type:"subscribe",product_ids:[b+"-"+q],channels:["ticker","heartbeat"]}]},
 parse(d){const j=JSON.parse(d);if(j.type!="ticker"||!(+j.price>0))return[];return[{p:+j.price,ts:Date.parse(j.time)||Date.now()}]}};
// the index price comes every second in the mark price stream of Binance
WSP["fx:spot"]={u:["wss://fstream.binance.com/market/stream"],px:1,
 hello:(s,sym)=>fxOpen()&&FXS[sym]?[{method:"SUBSCRIBE",params:[sym.toLowerCase()+"t@markPrice@1s"],id:1}]:null,
 parse(d){const j=JSON.parse(d),x=j.data;if(!x||!(+x.i>0)||!fxOpen())return[];if(Date.now()-(RTP.at||0)>45e3){RTP.at=Date.now();fxRates(300,Date.now()-6e5,Date.now()).catch(()=>{})}return[{p:fxRd(String(x.s).slice(0,6))(+x.i*fxR),ts:+x.E||Date.now()}]}};
// live(src,sym,tf,{k:candle=>..,p:(price,time)=>..,up:(isLive,priceOnly)=>..}) returns a stop function, or null when this market has no stream
function live(src,sym,tf,cb){if(custom(tf)){const b=baseOf(src,tf);return b?live1(src,sym,b,{k:joiner(src,sym,tf,cb.k),p:cb.p,up:cb.up}):null}return live1(src,sym,tf,cb)}
function live1(src,sym,tf,cb){const sp=WSP[src];if(!sp||typeof WebSocket=="undefined")return null;let hs=null;try{hs=sp.hello(src,sym,tf)}catch(e){}if(!hs)return null;
 let dead=0,w=null,rt=0,pt=0,wd=0,nd=0,tries=0,ui=0,dud=0,got=0,lpT=0,lpE=null,lpM=0;
 const clr=()=>{clearInterval(pt);clearTimeout(wd);clearTimeout(nd)};
 const px=e=>{const n=Date.now();if(n-lpT>=120){lpT=n;cb.p(e.p,e.ts)}else{lpE=e;if(!lpM)lpM=setTimeout(()=>{lpM=0;if(!dead&&lpE){lpT=Date.now();const x=lpE;lpE=null;cb.p(x.p,x.ts)}},120-(n-lpT))}};   // at most about 8 price updates a second
 const arm=()=>{clearTimeout(wd);wd=setTimeout(fail,45000)};   // nothing at all (not even the answer to our ping) for 45 s: the connection is dead
 function fail(){const s=w;if(!s||dead)return;s.onopen=s.onmessage=s.onclose=s.onerror=null;try{s.close()}catch(e){}w=null;clr();if(got){got=0;cb.up(false)}else if(++dud>=3){dead=1;return}
  ui++;rt=setTimeout(open,Math.min(30000,3000*(++tries)))}
 function open(){if(dead)return;let s;try{s=new WebSocket(sp.u[ui%sp.u.length])}catch(e){w=null;if(++dud>=3){dead=1;return}ui++;rt=setTimeout(open,Math.min(30000,3000*(++tries)));return}
  w=s;if(sp.bin)s.binaryType="arraybuffer";
  s.onopen=()=>{try{for(const m of hs)s.send(typeof m=="string"?m:JSON.stringify(m))}catch(e){}
   if(sp.ping)pt=setInterval(()=>{try{s.send(sp.ping())}catch(e){}},sp.ms||20000);
   nd=setTimeout(()=>{if(!got)fail()},15000);arm()};   // connected but no valid data within 15 s: give up on this connection (the chart keeps asking by REST)
  s.onmessage=m=>{if(w!==s)return;arm();let ev;try{ev=sp.parse(m.data,sym,tf)}catch(e){return}
   for(const e of ev){if(dead)return;if(!got){got=1;dud=0;tries=0;clearTimeout(nd);cb.up(true,!!sp.px)}if(e.k)cb.k(e.k);else px(e)}};
  s.onclose=()=>{if(w===s)fail()};s.onerror=()=>{if(w===s)fail()}}
 open();
 return()=>{dead=1;clearTimeout(rt);clearTimeout(lpM);clr();if(w){w.onopen=w.onmessage=w.onclose=w.onerror=null;try{w.close()}catch(e){}w=null}}}
// ---------- coin lists ----------
const XC=ST("c.xl",{}),LP={},LD={},TKT={};
function take(src,v){NB[src]={};LIST[src]=v.split(",").filter(Boolean).map(e=>{const p=e.split("-");NB[src][p[0]+p[1]]=[p[0],p[1]];return p[0]+p[1]})}
function fill(src,rows,keepList){const nb={},tk={},seen=new Set(),syms=[],cs=[];
 for(const r of rows){let b=r.b,q=r.q;if(!b||!q){const p=split(r.s);b=p[0];q=p[1]}
  if(!q||!QR.hasOwnProperty(q)||!b||!okSym(b+q)||seen.has(b+q))continue;seen.add(b+q);const s=b+q;nb[s]=[b,q];syms.push(s);cs.push(b+"-"+q);
  tk[s]={p:r.p,c:r.c,h:r.h,l:r.l,v:r.v}}
 TK[src]=tk;if(keepList){NB[src]=nb;syms.sort();LIST[src]=syms;XC[src]={at:Date.now(),v:cs.sort().join(",")};SV("c.xl",XC)}}
async function list(src,force){
 if(!force&&LD[src]&&LIST[src]&&LIST[src].length)return LIST[src];
 if(LP[src])return LP[src];
 LP[src]=(async()=>{try{
   if(exOf(src)=="binance"){await loadList(src);LD[src]=1;return LIST[src]}
   const c=XC[src];if(!force&&c&&c.v&&Date.now()-c.at<216e5){take(src,c.v);LD[src]=1;return LIST[src]}
   try{fill(src,await AD[src].list(),true);LD[src]=1;TKT[src]=Date.now();return LIST[src]}
   catch(e){if(c&&c.v){take(src,c.v);LD[src]=1;return LIST[src]}throw e}}
  finally{delete LP[src]}})();return LP[src]}
async function ticks(src){if(exOf(src)=="binance"||Date.now()-(TKT[src]||0)<15000)return;TKT[src]=Date.now();try{fill(src,await AD[src].list(),false)}catch(e){}}
const tick=(src,sym)=>TK[src]&&TK[src][sym]||null;
// ---------- the search window ----------
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return"hsl("+h+" 50% 36%)"};
const kind=()=>$("mdl").classList.contains("on")?$("mbx").dataset.k:"";
let SDS=null;const alive=()=>!!SDS&&kind()=="sd";
function sdHtml(){return`<div class="sdw"><div class="sdh"><svg viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5"/><path d="M12.5 12.5L17 17"/></svg><input id="sdq" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Search: BTC, Apple, gold, oil, TOTAL ..." aria-label="Search a coin, a stock, a commodity or a market chart"><button class="chip" id="sdc" type="button">Clear</button><button class="chip ic" id="sdx" type="button" title="Close" aria-label="Close">✕</button></div>
 <div class="sdf"><div class="seg" id="sdt"><button type="button" data-sdt="all" class="on">All</button><button type="button" data-sdt="spot">Spot</button><button type="button" data-sdt="fut" title="Perpetual contracts, like BTCUSDT.P">Perpetual</button><button type="button" data-sdt="idx" title="TOTAL, TOTAL2, BTC.D ...">Indices</button><button type="button" data-sdt="stk" title="Shares and ETFs: Apple, Tesla, S&amp;P 500 ...">Stocks</button><button type="button" data-sdt="com" title="Gold, silver, oil, gas ...">Commodities</button><button type="button" data-sdt="fx" title="Euro, pound, yen ...">Forex</button></div>
 <select id="sde" aria-label="Exchange"><option value="all">All exchanges</option>${EXO.map(x=>`<option value="${x}">${EXN[x]}</option>`).join("")}<option value="idx">Tracelyt (market charts)</option></select></div>
 <div class="sdg" id="sdg" style="display:none">${[["","All"],["us","US stocks"],["etf","ETFs and indices"],["asia","Asia"],["pre","Before the IPO"]].map(x=>`<button type="button" class="chip${x[0]?"":" on"}" data-sdg="${x[0]}">${x[1]}</button>`).join("")}</div>
 <div class="sdl" id="sdl" role="listbox"></div><div class="sdn" id="sdn"></div></div>`}
// the tabs Stocks, Commodities and Forex: only contracts of which the exchange itself says so
const tfTab=t=>t=="stk"||t=="com"||t=="fx";
function tfFind(S){const raw=S.q.toUpperCase().trim().replace(/\.P$/,""),q=raw.replace(/[^A-Z0-9]/g,""),m=[],seen=new Set();
 if(S.ty=="com"&&(S.ex=="all"||S.ex=="fx"))for(const s in FXS)if(!q||s.includes(q)||FXS[s].toUpperCase().startsWith(raw))m.push({src:"fx:spot",sym:s,b:s.slice(0,3),q:"USD",sc:0,ra:s=="XAUUSD"?-2:-1,xr:-1});
 TRF.SR.forEach((src,xi)=>{if(S.ex!="all"&&S.ex!=exOf(src))return;for(const s of LIST[src]||[]){const g=TRF.of(src,s);if(!g||TRF.tab(g)!=S.ty||S.gp&&g!=S.gp)continue;const[b,qq]=bq(src,s);let sc=0;
  if(q){sc=b==q||s==q?0:s.startsWith(q)?2:s.includes(q)?3:9;sc=Math.min(sc,TRF.fit(src,s,raw));if(sc==9)continue}
  m.push({src,sym:s,b,q:qq,sc,ra:TRF.rank(s),xr:xi})}});
 m.sort((a,b)=>a.sc-b.sc||a.ra-b.ra||(TRF.key(a.b)<TRF.key(b.b)?-1:TRF.key(a.b)>TRF.key(b.b)?1:0)||a.xr-b.xr||(QR[a.q]||0)-(QR[b.q]||0));
 return q?m:m.filter(r=>{if(r.xr<0)return true;const k=TRF.name(r.src,r.sym)||TRF.key(r.b);if(seen.has(k))return false;seen.add(k);return true})}   // nothing typed: every name once, from the first exchange that has it
function sdFind(S){if(tfTab(S.ty))return tfFind(S);
 let raw=S.q.toUpperCase().replace(/\s+/g,""),perp=false;if(/\.P$/.test(raw)){perp=true;raw=raw.slice(0,-2)}
 const q=raw.replace(/[^A-Z0-9]/g,""),ty=perp?"fut":S.ty,out=[],exf=S.ex;
 const wantIdx=(ty=="all"||ty=="idx")&&(exf=="all"||exf=="idx");
 if(!q){   // nothing typed: the coins you used last, then the popular ones
  const seen=new Set(),add=(src,sym)=>{const key=src+"|"+sym;if(seen.has(key)||!ok(src))return;if(src!="idx"&&((ty=="spot"&&isFut(src))||(ty=="fut"&&!isFut(src))||ty=="idx"||(exf!="all"&&exf!=exOf(src))))return;
   if(src=="idx"&&!wantIdx)return;seen.add(key);const p=src=="idx"?[sym,""]:bq(src,sym);out.push({src,sym,b:p[0],q:p[1]})};
  for(const r of REC)add(r.src,r.sym);
  if(wantIdx)for(const s of IDX.syms.slice(0,ty=="idx"||exf=="idx"?IDX.syms.length:4))add("idx",s);   // the Indices tab (or the Tracelyt exchange) lists every market chart; "All" shows the first few
  for(const s of BASIC)add(ty=="fut"?"fut":"spot",s);return out}
 const m=[];
 if(wantIdx)for(const s of IDX.syms){const n=IDX.name(s).replace(/[^A-Z0-9]/g,""),d=IDX.desc(s).toUpperCase();let sc=n==q||s==q?0:n.startsWith(q)||s.startsWith(q)?2:n.includes(q)||s.includes(q)||d.includes(raw)?3:9;if(sc<9)m.push({src:"idx",sym:s,b:IDX.name(s),q:"",sc,ty:0,qr:0,xr:-1,l:s.length})}
 if(ty!="idx")for(let xi=0;xi<EXO.length;xi++){const ex=EXO[xi];if(exf!="all"&&exf!=ex)continue;
  for(const t of SUP[ex]){if(ty!="all"&&ty!=t)continue;const src=mk(ex,t),L=LIST[src];if(!L)continue;
   for(let i=0;i<L.length;i++){const s=L[i];let sc=9;if(s==q)sc=0;else if(s.indexOf(q)==0)sc=2;else if(s.indexOf(q)>0)sc=3;if(ex=="fx"&&FXS[s]&&q.length>1&&(FXS[s].toUpperCase().indexOf(q)==0||s.indexOf(q)==0))sc=0;
    const bqp=NB[src]&&NB[src][s]||split(s);if(sc>1&&bqp[0]==q)sc=1;if(t=="fut"){const g=TRF.of(src,s);if(g){if(sc==1)sc=.5;else if(sc>.5)sc=Math.min(sc,TRF.fit(src,s,S.q.replace(/\.P$/i,"")))}}if(sc==9)continue;
    m.push({src,sym:s,b:bqp[0],q:bqp[1],sc,ty:t=="fut"?1:0,qr:QR[bqp[1]]==null?20:QR[bqp[1]],xr:xi,l:s.length,ra:t=="fut"&&TRF.of(src,s)?TRF.rank(s):999})}}}
 m.sort((a,b)=>a.sc-b.sc||a.ty-b.ty||a.qr-b.qr||(a.ra||0)-(b.ra||0)||a.xr-b.xr||a.l-b.l);return m}
function sdRow(r,i,hi){const idx=r.src=="idx",fut=!idx&&isFut(r.src),name=idx?IDX.name(r.sym):r.sym+(fut?".P":""),sub=idx?IDX.desc(r.sym):FXS[r.sym]&&exOf(r.src)=="fx"?FXS[r.sym]+" in US dollars · forex hours"+(r.sym=="XAUUSD"?" · before Dec 2025 from the gold token PAXG":""):TRF.desc(r.src,r.sym)||((r.b&&r.q)?r.b+" / "+r.q:r.sym)+" · "+(fut?"perpetual":"spot")+" crypto";
 return`<button type="button" class="sdr${i==hi?" hi":""}" data-sdi="${i}" role="option"><i class="ci" style="background:${hue(r.b||name)}">${esc(String(r.b||name).slice(0,2))}</i><span class="sm"><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="ex">${idx?"Tracelyt":esc(EXN[exOf(r.src)])}</span>${(wlHas(r.src,r.sym)?`<span class="sdp on" data-sda="${i}" role="button" title="In your list. Press to remove it" aria-label="Remove from your list">✓</span>`:`<span class="sdp" data-sda="${i}" role="button" title="Add to your list of favourites" aria-label="Add to your list">+</span>`)}</button>`}
function sdDraw(keepScroll){const S=SDS,l=$("sdl");if(!l)return;const top=keepScroll?l.scrollTop:0,n=Math.min(S.res.length,S.n);
 l.innerHTML=n?S.res.slice(0,n).map((r,i)=>sdRow(r,i,S.hi)).join(""):`<div class="sdz">${S.ld||S.tl&&tfTab(S.ty)?"Loading the lists ...":"No symbol found. Check the name, or pick another exchange."}</div>`;l.scrollTop=top;
 const io=S.ty=="idx"||S.ex=="idx",miss=S.fail.length&&!io?" Could not load: "+S.fail.map(srcName).join(", ")+".":"";   // market charts do not need the exchange lists, so no exchange news there
 if(tfTab(S.ty)){const c=S.res.length;$("sdn").textContent=(S.tl?"Loading the lists ... ":c+(S.q.trim()?" found. ":" to choose from. "))+(S.ty=="fx"?"Few people trade these contracts yet, so candles can have gaps. ":"")+"These are perpetual contracts of the exchanges that follow the price of the "+(S.ty=="stk"?"share or fund. They are not the share itself, and trade at night and at the weekend too, when the price can be different.":S.ty=="com"?"commodity. At the weekend the price can be different from the real market.":"currency. At the weekend the price can be different from the real market.");return}
 $("sdn").textContent=(S.q.trim()?S.res.length+" found.":io?"All "+S.res.length+" market charts. Tracelyt works them out from the whole market.":S.add?"Press a coin to add it to your list. Type to search.":"Recent and popular. Type to search.")+(S.ld&&!io?" Loading lists ("+(SRCS.length-S.ld)+" of "+SRCS.length+") ...":"")+miss}
function sdRun(reset){const S=SDS;if(!S)return;S.res=sdFind(S);S.hi=reset?0:Math.min(S.hi,Math.max(0,S.res.length-1));if(reset)S.n=120;sdDraw(!reset)}
function sdLoad(){const S=SDS;let done=0,tm=0;S.ld=SRCS.length;
 const upd=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(SDS===S&&alive())sdRun(false)},150)};
 S.tl=TRF.SR.length;for(const s of TRF.SR)TRF.load(s).finally(()=>{S.tl--;upd()});
 for(const src of SRCS)list(src).then(()=>{},()=>{S.fail.push(src)}).then(()=>{done++;S.ld=SRCS.length-done;upd()})}
// add: opened with the + of the list. A coin that is pressed goes to the list, the window stays open for the next one and the chart does not change
function sdAdd(src,sym){if(wlHas(src,sym))toast(nm(sym)+" is already in your list.");else if(wlToggle(src,sym)=="in")toast(nm(sym)+" added to your list.");if($("sdl"))sdDraw(true)}
function sdOpen(first,add){
 SDS=null;if(typeof closePops=="function")closePops();
 SDS={add:add===true,q:first||"",ty:"all",ex:"all",hi:0,n:120,res:[],ld:0,fail:[]};
 mdlShow(sdHtml(),"sd");$("mbx").classList.add("sd");const q=$("sdq");q.value=SDS.q;if(SDS.add){q.placeholder="Add to your list: BTCUSDT, ETHUSDT.P, TOTAL ...";$("sdx").textContent="Done";$("sdx").classList.remove("ic")}q.focus();try{q.setSelectionRange(q.value.length,q.value.length)}catch(e){}
 sdRun(true);sdLoad()}
function sdPick(i){const S=SDS,r=S&&S.res[i];if(!r)return;if(S.add){sdAdd(r.src,r.sym);return}mdlClose();SDS=null;pickSym(r.src,r.sym)}
function sdEnter(){const S=SDS;if(!S)return;if(S.res[S.hi]){sdPick(S.hi);return}
 let raw=S.q.toUpperCase().replace(/\s+/g,""),fut=false;if(/\.P$/.test(raw)){fut=true;raw=raw.slice(0,-2)}const s=raw.replace(/[^A-Z0-9]/g,"");
 if(!s||!okSym(s)){toast("Type a coin name, for example BTCUSDT.");return}
 const cur=exOf(sel.src)=="idx"?"binance":exOf(sel.src),src=mk(cur,fut?"fut":"spot");   // the lists may not have loaded: try the name as it is on the exchange you are on
 if(!ok(src)){toast(EXN[cur]+" has no perpetual contracts here.");return}
 const sy=QS.some(q=>s.endsWith(q))?s:s+"USDT";if(S.add){sdAdd(src,sy);return}mdlClose();SDS=null;pickSym(src,sy)}
function sdEvents(){const mb=$("mbx");
 mb.addEventListener("input",e=>{if(!alive()||e.target.id!="sdq")return;SDS.q=e.target.value;sdRun(true)});
 mb.addEventListener("change",e=>{if(!alive()||e.target.id!="sde")return;SDS.ex=e.target.value;sdRun(true)});
 mb.addEventListener("click",e=>{if(!alive())return;const pl=e.target.closest("[data-sda]");if(pl){e.preventDefault();e.stopPropagation();const r=SDS.res[+pl.dataset.sda];if(r){const m=wlToggle(r.src,r.sym);if(m)toast(m=="in"?nm(r.sym)+" added to your list.":nm(r.sym)+" removed from your list.");sdDraw(true)}return}
  const b=e.target.closest("button");if(!b)return;
  if(b.id=="sdx"){mdlClose();SDS=null}else if(b.id=="sdc"){SDS.q="";$("sdq").value="";$("sdq").focus();sdRun(true)}
  else if(b.dataset.sdg!==undefined){SDS.gp=b.dataset.sdg;mb.querySelectorAll("[data-sdg]").forEach(x=>x.classList.toggle("on",x===b));sdRun(true)}
  else if(b.dataset.sdt){SDS.ty=b.dataset.sdt;$("sdg").style.display=SDS.ty=="stk"?"":"none";mb.querySelectorAll("[data-sdt]").forEach(x=>x.classList.toggle("on",x===b));sdRun(true)}
  else if(b.dataset.sdi!==undefined)sdPick(+b.dataset.sdi)});
 mb.addEventListener("keydown",e=>{if(!alive()||e.target.id!="sdq")return;const S=SDS;
  if(e.key=="ArrowDown"||e.key=="ArrowUp"){e.preventDefault();if(!S.res.length)return;S.hi=(S.hi+(e.key=="ArrowDown"?1:-1)+S.res.length)%S.res.length;
   if(S.hi>=S.n){S.n=Math.min(S.res.length,S.hi+60);sdDraw(true)}else{const l=$("sdl");l.querySelectorAll(".sdr.hi").forEach(x=>x.classList.remove("hi"));const r=l.querySelector('[data-sdi="'+S.hi+'"]');if(r){r.classList.add("hi");r.scrollIntoView({block:"nearest"})}}}
  else if(e.key=="Enter"){e.preventDefault();sdEnter()}});
 mb.addEventListener("scroll",e=>{if(!alive()||e.target.id!="sdl")return;const l=e.target,S=SDS;if(S.n<S.res.length&&l.scrollTop+l.clientHeight>l.scrollHeight-160){S.n=Math.min(S.res.length,S.n+120);sdDraw(true)}},true)}
// ---------- the interval box: type a number and press Enter ----------
const MIN2TF={1:"1m",3:"3m",5:"5m",15:"15m",30:"30m",60:"1h",120:"2h",240:"4h",360:"6h",480:"8h",720:"12h",1440:"1d",4320:"3d",10080:"1w",43200:"1M"};
const TFLONG={"1m":"1 minute","3m":"3 minutes","5m":"5 minutes","15m":"15 minutes","30m":"30 minutes","1h":"1 hour","2h":"2 hours","4h":"4 hours","6h":"6 hours","8h":"8 hours","12h":"12 hours","1d":"1 day","3d":"3 days","1w":"1 week","1M":"1 month"};
function tfParse(s){const m=/^\s*(\d{1,4})\s*([a-zA-Z]?)\s*$/.exec(s||"");if(!m)return null;const n=+m[1],u=m[2];if(!n)return null;let min;if(u=="s"||u=="S")return n%60?tfFrom(n/60)||null:tfParse(String(n/60));
 if(!u||u=="m")min=n;else if(u=="h"||u=="H")min=n*60;else if(u=="d"||u=="D")min=n*1440;else if(u=="w"||u=="W")min=n*10080;else if(u=="M")min=n*43200;else return null;return MIN2TF[min]||tfFrom(min)||null}
const tfLong=t=>TFLONG[t]||(t=>{const m=/^(\d+)(.)$/.exec(t)||[0,t,""];return m[1]+" "+({s:m[1]=="1"?"second":"seconds",m:"minutes",h:"hours",d:"days"})[m[2]]})(t);
let TDO=false;const tdAlive=()=>TDO&&kind()=="td";
function tdPreview(){const v=$("tdq").value,t=tfParse(v),p=$("tdp");
 if(!v.trim()){p.className="tdp";p.textContent="Type a number.";return}
 if(!t){p.className="tdp bad";const m=/^\s*(\d{1,4})\s*m?\s*$/.exec(v),q=m&&+m[1]>1&&+m[1]<1440?+m[1]:0;let a=q,b=q;while(a>1&&1440%a)a--;while(b&&b<1440&&1440%b)b++;p.textContent=q?q+" minutes do not fit evenly into a day. Try "+a+" or "+b+".":"Not a time frame. Try 5, 45, 90, 3h, 2D or 1W.";return}
 if(!tfOk(sel.src,t)){p.className="tdp bad";p.textContent=tfLong(t)+": "+srcName(sel.src)+" does not have this candle size."+(secTf(t)?" Seconds are there on Binance Spot.":"");return}
 p.className="tdp good";p.textContent=tfLong(t)+(t==sel.tf?" (you are on it)":"")+(custom(t)?". Made from "+TFN[baseOf(sel.src,t)]+" candles":"")+". Press Enter."}
function tdGo(){const t=tfParse($("tdq").value);if(!t||!tfOk(sel.src,t)){tdPreview();return}tfAdd(t);mdlClose();TDO=false;if(t!=sel.tf){pend=null;sel.tf=t;saveSel();load()}else ui()}
function tdOpen(first){TDO=false;if(typeof closePops=="function")closePops();
 mdlShow(`<div class="tdw"><div class="tdh">Change interval</div><input id="tdq" type="text" maxlength="6" autocomplete="off" spellcheck="false" aria-label="Interval"><div class="tdp" id="tdp"></div><div class="tdn">A number is minutes: 5 = 5 minutes, 60 = 1 hour. Add s, h, D, W or M (month): 5s, 4h, 1D, 1W, 1M. Seconds work on Binance Spot. Your own sizes work too: 10, 45, 90, 3h, 2D.</div><button class="chip on" id="tdk" type="button" style="margin-top:10px">Show it</button></div>`,"td");
 $("mbx").classList.add("sm");TDO=true;const q=$("tdq");q.value=first||"";q.focus();tdPreview()}
function tdEvents(){const mb=$("mbx");
 mb.addEventListener("input",e=>{if(tdAlive()&&e.target.id=="tdq")tdPreview()});
 mb.addEventListener("keydown",e=>{if(!tdAlive()||e.target.id!="tdq")return;if(e.key=="Enter"){e.preventDefault();tdGo()}});
 mb.addEventListener("click",e=>{if(tdAlive()&&e.target.id=="tdk")tdGo()})}
// ---------- typing anywhere on the chart ----------
function typed(ch){if(!/^[A-Za-z0-9]$/.test(ch))return false;if(document.querySelector(".mdl.on"))return false;if(document.getElementById("cc"))return false;
 /\d/.test(ch)?tdOpen(ch):sdOpen(ch.toUpperCase());return true}
document.addEventListener("keydown",e=>{if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||!e.key||e.key.length!=1)return;
 const t=e.target;if(t&&(t.tagName=="INPUT"||t.tagName=="TEXTAREA"||t.tagName=="SELECT"||t.isContentEditable))return;
 if(typed(e.key))e.preventDefault()});
sdEvents();tdEvents();
window.EX={ixNow,ixSet,ixPrice,SRCS,EXN,EXO,SUP,ok,exOf,tyOf,isFut,srcName,lbl,split,bq,k,tfOk,nearTf,baseOf,joiner,poll,live,price,list,ticks,tick,openSearch:sdOpen,openTf:tdOpen,typed,tfParse,mk,AD,fxOpen,fxShut,fxNow:()=>fxR};
})();
