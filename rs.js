// research: many entry ideas over 180 days of 15 minute candles
const Q=15*6e4,D1=96,COST=.14;   // both sides: fees 0.10%, slippage 0.04%
const st={phase:"start",n:0,all:0,ev:0,err:[],w:0};let DATA=[],EV=null,FR={};
const sleep=t=>new Promise(r=>setTimeout(r,t));
let spent=[];async function get(u,w){for(let a=0;a<6;a++){for(;;){const t=Date.now();spent=spent.filter(x=>t-x[0]<6e4);if(spent.reduce((s,x)=>s+x[1],0)+w<=(globalThis.__fast?1e9:1150))break;await sleep(400)}spent.push([Date.now(),w]);try{const r=await fetch(u);if(r.status==429||r.status==418){st.err.push(r.status);await sleep(65e3);continue}if(!r.ok)throw r.status;return await r.json()}catch(e){st.err.push(String(e).slice(0,40));await sleep(3000)}}return null}
const API="https://fapi.binance.com";
async function load(nC,nS,days){st.phase="list";const[e,t]=await Promise.all([get(API+"/fapi/v1/exchangeInfo",1),get(API+"/fapi/v1/ticker/24hr",40)]),q=new Map(t.map(x=>[x.symbol,x]));const flat=x=>{const p=+x.lastPrice;return p>.9&&p<1.4&&x.highPrice/x.lowPrice<1.01};
 const A=e.symbols.filter(x=>x.status=="TRADING"&&/PERPETUAL$/.test(x.contractType)&&x.quoteAsset=="USDT"&&q.has(x.symbol)&&!flat(q.get(x.symbol))).sort((a,b)=>q.get(b.symbol).quoteVolume-q.get(a.symbol).quoteVolume),tf=x=>x.contractType=="TRADIFI_PERPETUAL";
 const S=[...A.filter(x=>!tf(x)).slice(0,nC).map(x=>[x.symbol,0]),...A.filter(tf).slice(0,nS).map(x=>[x.symbol,1])];if(!S.some(x=>x[0]=="BTCUSDT"))S.unshift(["BTCUSDT",0]);
 const end=Math.floor(Date.now()/Q)*Q,N=days*D1,t0=end-N*Q;st.t0=t0;st.N=N;st.all=S.length;st.phase="candles";
 const one=async([s,f])=>{const o={s,f,O:new Float64Array(N),H:new Float64Array(N),L:new Float64Array(N),C:new Float64Array(N),V:new Float64Array(N),B:new Float64Array(N),a:N};let en=end-1;while(en>t0){const j=await get(API+"/fapi/v1/klines?interval=15m&limit=1500&endTime="+en+"&symbol="+s,10);if(!j||!j.length)break;for(const x of j){const i=Math.round((x[0]-t0)/Q);if(i<0||i>=N)continue;o.O[i]=+x[1];o.H[i]=+x[2];o.L[i]=+x[3];o.C[i]=+x[4];o.V[i]=+x[7];o.B[i]=+x[10];if(i<o.a)o.a=i}if(j.length<1500)break;en=j[0][0]-1}
  // fill holes so that every index has a price
  for(let i=o.a+1;i<N;i++)if(!o.C[i]){o.O[i]=o.H[i]=o.L[i]=o.C[i]=o.C[i-1]}
  if(N-o.a>25*D1)DATA.push(o);st.n++};
 const q2=S.slice();await Promise.all(Array(5).fill(0).map(async()=>{while(q2.length)await one(q2.shift())}));
 st.phase="funding";let fn=0;for(const o of DATA){const j=await get(API+"/fapi/v1/fundingRate?limit=1000&startTime="+t0+"&symbol="+o.s,6);const a=new Float32Array(N).fill(NaN);if(j)for(const x of j){const i=Math.floor((x.fundingTime-t0)/Q);if(i>=0&&i<N)a[i]=+x.fundingRate*100}let l=NaN;for(let i=0;i<N;i++){if(a[i]==a[i])l=a[i];a[i]=l}o.F=a;st.fn=++fn}
 st.phase="loaded"}
const SIG=["break 24h","break 3d","break 7d","fade 1h spike","fade 4h run","pullback in trend","early volume","volume+CVD move","funding extreme","rank 7d daily","rank 24h daily"],EXN=["stop2 tgt1.5","stop2 tgt3","stop4 tgt1","stop4 tgt2","trail 4","stop4 hold 24h"];
// feature columns of an event
const FC=["t","sig","side","tf","x1","cvd1","cvd24","r24","tr7","btc24","btcT","fund","dvol","coin","hour"],W=FC.length+EXN.length*2;
function roll(A,n,f){const N=A.length,o=new Float64Array(N).fill(NaN),q=[];let h=0;for(let i=0;i<N;i++){while(q.length>h&&f(A[i],A[q[q.length-1]]))q.pop();q.push(i);if(q[h]<=i-n)h++;if(h>500){q.splice(0,h);h=0}o[i]=A[q[h]]}return o}
function ema(A,n,a){const o=new Float64Array(A.length),k=2/(n+1);let e=A[a];for(let i=a;i<A.length;i++){e+=(A[i]-e)*k;o[i]=e}return o}
function pre(o){const N=o.C.length,PV=new Float64Array(N+1),PB=new Float64Array(N+1),TR=new Float64Array(N);for(let i=0;i<N;i++){PV[i+1]=PV[i]+o.V[i];PB[i+1]=PB[i]+o.B[i];TR[i]=i>o.a?Math.max(o.H[i]-o.L[i],Math.abs(o.H[i]-o.C[i-1]),Math.abs(o.L[i]-o.C[i-1])):o.H[i]-o.L[i]}o.PV=PV;o.PB=PB;const m=ema(TR,192,o.a);o.A=m.map(x=>x*2);   // about the usual move of one hour
 o.e7=ema(o.C,672,o.a);o.e1=ema(o.C,96,o.a);o.hi=[96,288,672].map(n=>roll(o.H,n,(a,b)=>a>=b));o.lo=[96,288,672].map(n=>roll(o.L,n,(a,b)=>a<=b))}
// enter at the open of the next candle. If one candle touches stop and target, the stop counts
function outs(o,i,s,out,k){const N=o.C.length,e=o.O[i+1],A=o.A[i],mx=Math.min(N-1,i+192);const ex=[[2,1.5],[2,3],[4,1],[4,2],[4,0],[4,-1]];
 for(let q=0;q<6;q++){const[m,t]=ex[q],R=m*A,cost=COST/100*e/R;let st=e-s*R,tg=t>0?e+s*R*t:0,best=e,r=NaN,j=i+1;for(;j<=mx;j++){if(s>0?o.L[j]<=st:o.H[j]>=st){const f=s>0?Math.min(st,j>i+1?o.O[j]:st):Math.max(st,j>i+1?o.O[j]:st);r=(f-e)*s/R;break}if(t>0&&(s>0?o.H[j]>=tg:o.L[j]<=tg)){r=t;break}if(t==0){best=s>0?Math.max(best,o.H[j]):Math.min(best,o.L[j]);const n=best-s*R;st=s>0?Math.max(st,n):Math.min(st,n)}if(t==-1&&j>=i+96){r=(o.C[j]-e)*s/R;break}}
  if(r!=r){if(mx<i+192)r=NaN;else r=(o.C[mx]-e)*s/R}out[k+q]=r-cost}}
async function events(){st.phase="ideas";for(const o of DATA)pre(o);const btc=DATA.find(o=>o.s=="BTCUSDT"),N=st.N;let cap=1<<18,E=new Float32Array(cap*W),n=0;const T=st.t0;
 const add=(o,ci,i,sig,s)=>{if(n==cap){cap*=2;const b=new Float32Array(cap*W);b.set(E);E=b}const k=n*W,v1=o.PV[i+1]-o.PV[i-3],b1=o.PB[i+1]-o.PB[i-3],vd=o.PV[i+1]-o.PV[i-95],bd=o.PB[i+1]-o.PB[i-95],base=(o.PV[i-3]-o.PV[i-99])/24;
  E[k]=i;E[k+1]=sig;E[k+2]=s;E[k+3]=o.f;E[k+4]=base>0?v1/base:0;E[k+5]=v1>0?(2*b1-v1)/v1*100*s:0;E[k+6]=vd>0?(2*bd-vd)/vd*100*s:0;E[k+7]=(o.C[i]/o.C[i-96]-1)*100*s;E[k+8]=(o.C[i]>o.e7[i]?1:-1)*s;E[k+9]=(btc.C[i]/btc.C[i-96]-1)*100*s;E[k+10]=(btc.C[i]>btc.e7[i]?1:-1)*s;E[k+11]=(o.F?o.F[i]:NaN)*s;E[k+12]=vd/1e6;E[k+13]=ci;E[k+14]=new Date(T+i*Q).getUTCHours();outs(o,i,s,E,k+15);outs(o,i,-s,E,k+21);n++};
 for(let ci=0;ci<DATA.length;ci++){const o=DATA[ci],last={},ok=(q,s,i,cd)=>{const k=q*2+(s>0?1:0);if(i-(last[k]??-1e9)<cd)return false;last[k]=i;return true};
  for(let i=Math.max(o.a+700,700);i<N-1;i++){if(!(o.V[i]>0))continue;const vd=o.PV[i+1]-o.PV[i-95];if(vd<1e7)continue;const c=o.C[i],p=o.C[i-1],A=o.A[i],r1=(c-o.C[i-4])/A,r4=(c-o.C[i-16])/A;
   for(let q=0;q<3;q++){if(c>o.hi[q][i-1]&&p<=o.hi[q][i-2]&&ok(q,1,i,32))add(o,ci,i,q,1);if(c<o.lo[q][i-1]&&p>=o.lo[q][i-2]&&ok(q,-1,i,32))add(o,ci,i,q,-1)}
   if(Math.abs(r1)>4){const s=-Math.sign(r1);if(ok(3,s,i,16))add(o,ci,i,3,s)}
   if(Math.abs(r4)>7){const s=-Math.sign(r4);if(ok(4,s,i,32))add(o,ci,i,4,s)}
   const up=c>o.e7[i]&&o.e1[i]>o.e7[i],dn=c<o.e7[i]&&o.e1[i]<o.e7[i];if(up&&r4<-2.5&&ok(5,1,i,32))add(o,ci,i,5,1);if(dn&&r4>2.5&&ok(5,-1,i,32))add(o,ci,i,5,-1);
   const v1=o.PV[i+1]-o.PV[i-3],b1=o.PB[i+1]-o.PB[i-3],base=(o.PV[i-3]-o.PV[i-99])/24,x=base>0?v1/base:0,cv=v1>0?(2*b1-v1)/v1*100:0;
   if(x>=2.5&&Math.abs(r1)<.8&&Math.abs(cv)>=8){const s=Math.sign(cv);if(ok(6,s,i,32))add(o,ci,i,6,s)}
   if(x>=1.5&&Math.abs(r1)>1&&cv*Math.sign(r1)>=10){const s=Math.sign(r1);if(ok(7,s,i,32))add(o,ci,i,7,s)}
   if(i%32==0&&o.F&&Math.abs(o.F[i])>=.04){const s=-Math.sign(o.F[i]);if(ok(8,s,i,64))add(o,ci,i,8,s)}}
  st.ev=n;st.done=ci+1;if(ci%5==0)await sleep(0)}
 // once a day: the strongest and the weakest names
 for(let i=Math.ceil(700/96)*96;i<N-1;i+=96)for(const f of[0,1])for(const[q,b]of[[9,672],[10,96]]){const a=[];DATA.forEach((o,ci)=>{if(o.f==f&&i-o.a>700&&o.PV[i+1]-o.PV[i-95]>=1e7)a.push([o,ci,o.C[i]/o.C[i-b]-1])});if(a.length<20)continue;a.sort((x,y)=>y[2]-x[2]);const m=Math.max(3,Math.floor(a.length*.1));a.slice(0,m).forEach(x=>add(x[0],x[1],i,q,1));a.slice(-m).forEach(x=>add(x[0],x[1],i,q,-1))}
 EV={E,n};st.ev=n;st.phase="ready"}
// mean result and how sure it is, counted by day because coins move together
function score(idx,col,a,b){const m=new Map();let n=0,s=0,w=0;const E=EV.E;for(const k0 of idx){const k=k0*W,t=E[k];if(t<a||t>=b)continue;const r=E[k+col];if(r!=r)continue;n++;s+=r;if(r>0)w++;const d=Math.floor(t/96),q=m.get(d)||[0,0];q[0]+=r;q[1]++;m.set(d,q)}if(n<5)return{n,m:0,t:0,w:0,d:m.size};const mean=s/n;let v=0;for(const q of m.values()){const e=q[0]-mean*q[1];v+=e*e}return{n,m:mean,t:v>0?s/Math.sqrt(v):0,w:w/n*100,d:m.size}}
const FI=[["any",()=>1],["x1>=3",(E,k)=>E[k+4]>=3],["x1<1.5",(E,k)=>E[k+4]<1.5]],FCV=[["any",()=>1],["cvd>=8",(E,k)=>E[k+5]>=8],["cvd<=-8",(E,k)=>E[k+5]<=-8]],FB=[["any",()=>1],["btc with",(E,k)=>E[k+10]>0],["btc against",(E,k)=>E[k+10]<0]],FT=[["any",()=>1],["trend with",(E,k)=>E[k+8]>0],["trend against",(E,k)=>E[k+8]<0]],FS=[["both",()=>1],["long",(E,k,d)=>E[k+2]*d>0],["short",(E,k,d)=>E[k+2]*d<0]],FV=[["any",()=>1],["dvol>=50",(E,k)=>E[k+12]>=50]];
async function grid(tf,a,b,c){st.phase="grid";const E=EV.E,out=[];let tested=0;for(let q=0;q<SIG.length;q++){const base=[];for(let j=0;j<EV.n;j++){const k=j*W;if(E[k+1]==q&&E[k+3]==tf)base.push(j)}
  for(const x of FI)for(const cv of FCV){const i1=base.filter(j=>x[1](E,j*W)&&cv[1](E,j*W));if(i1.length<80)continue;for(const bb of FB)for(const tr of FT)for(const vv of FV){const i2=i1.filter(j=>bb[1](E,j*W)&&tr[1](E,j*W)&&vv[1](E,j*W));if(i2.length<80)continue;for(const d of[1,-1])for(const sd of FS){const i3=sd[0]=="both"?i2:i2.filter(j=>sd[1](E,j*W,d));for(let e=0;e<6;e++){const col=15+(d>0?0:6)+e,r=score(i3,col,a,b);if(r.n<60||r.d<20)continue;tested++;if(r.t<2)continue;const v=score(i3,col,b,c);out.push({q,d,e,f:[x[0],cv[0],bb[0],tr[0],vv[0],sd[0]],tr:r,va:v,idx:i3,col})}}}await sleep(0)}}
 return{tested,out}}
const API2={status:()=>st,load:async a=>{load(...a).catch(e=>{st.err.push("load "+e);st.phase="failed"});return 1},events:async()=>{events().catch(e=>{st.err.push("ev "+e);st.phase="failed"});return 1},run:async src=>await(new Function("st","DATA","EV","SIG","EXN","FC","W","score","grid","sleep","D1","return (async()=>{"+src+"})()"))(st,DATA,EV,SIG,EXN,FC,W,score,grid,sleep,D1)};
if(typeof self!="undefined"&&self.postMessage&&typeof module=="undefined")self.onmessage=async e=>{const[id,f,a]=e.data;let r;try{r=await API2[f](a)}catch(x){r="ERR "+(x&&x.stack||x)}self.postMessage([id,r])};
if(typeof module!="undefined")module.exports={API2,load,events,st,setFetch:f=>{globalThis.fetch=f},get DATA(){return DATA},get EV(){return EV},score,grid};
