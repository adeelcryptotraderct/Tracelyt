// Market Flow. Candles are 15 minutes: [time, open, high, low, close, volume in USDT, volume bought by takers in USDT].
// The rule for coins was chosen on 90 days, checked on the next 45 and then tried once on 45 unseen days (Dec 2026). Every number at candle i uses candles 0..i only.
const MF=(()=>{
const H=4,DAY=96,FEE=.14,HOLD=192;   // candles in an hour and a day; fees and slippage of both sides in %; a trade lasts two days at most
const RULE={v:1e7,x:1.5,cv:10,mv:1,top:.9,stop:4,rr:2,fresh:8};
function prep(k){const n=k.length,V=new Float64Array(n+1),B=new Float64Array(n+1),A=new Float64Array(n),q=2/193;let e=0;
 for(let i=0;i<n;i++){const x=k[i],p=i?k[i-1][4]:x[1],t=Math.max(x[2]-x[3],Math.abs(x[2]-p),Math.abs(x[3]-p));V[i+1]=V[i]+x[5];B[i+1]=B[i]+x[6];e=i?e+(t-e)*q:t;A[i]=e*2}return{k,V,B,A}}
function stat(P,i){const{k,V,B,A}=P;if(i<DAY+H+1||!k[i])return null;const c=k[i][4],v1=V[i+1]-V[i+1-H],b1=B[i+1]-B[i+1-H],base=(V[i+1-H]-V[i+1-H-DAY])/DAY*H;
 return{c,A:A[i],c1:(c/k[i-H][4]-1)*100,m:(c-k[i-H][4])/A[i],x:base>0?v1/base:0,cv:v1>0?(2*b1-v1)/v1*100:0,day:V[i+1]-V[i+1-DAY]}}
// 1 or -1 when something starts at this candle: a new high or low of 24 hours, or a move with volume and CVD behind it
function start(P,i){const{k}=P,s=stat(P,i);if(!s||!(s.day>=RULE.v)||!(k[i][5]>0))return null;let hi=-1/0,lo=1/0,h2=-1/0,l2=1/0;for(let j=i-DAY;j<i;j++){if(k[j][2]>hi)hi=k[j][2];if(k[j][3]<lo)lo=k[j][3]}for(let j=i-DAY-1;j<i-1;j++){if(k[j][2]>h2)h2=k[j][2];if(k[j][3]<l2)l2=k[j][3]}
 const p=k[i-1][4],o=[];if(s.c>hi&&p<=h2)o.push([0,1]);if(s.c<lo&&p>=l2)o.push([0,-1]);if(s.x>=RULE.x&&Math.abs(s.m)>RULE.mv&&s.cv*Math.sign(s.m)>=RULE.cv)o.push([1,Math.sign(s.m)]);return o.length?o:null}
// all starts between two candles. The same start on the same side is not counted again for eight hours
function starts(P,a,b){const last={},o=[];for(let i=Math.max(a,DAY+H+2);i<=b;i++){const s=start(P,i);if(s)for(const[q,d]of s){const z=q*2+(d>0?1:0);if(i-(last[z]??-1e9)<32)continue;last[z]=i;o.push({i,q,s:d})}}return o}
const plan=(P,i,s)=>{const e=P.k[i][4],r=P.A[i]*RULE.stop;return{e,stop:e-s*r,t:e+s*r*RULE.rr,rp:r/e*100,rr:RULE.rr}};
// rk: 0 the weakest name of the last 30 days, 1 the strongest
const strong=(rk,s)=>rk!=null&&(s>0?rk:1-rk)>=RULE.top;
// i is the candle that is still open; starts are only taken from closed ones
function judge(P,i,rk){const st=stat(P,i);if(!st)return null;const F=starts(P,i-RULE.fresh-32,i-1).filter(x=>x.i>=i-RULE.fresh),why=[];let s=st.c1>=0?1:-1,step=0,p=null,at=null,f=null;
 for(const x of F.reverse()){const g=plan(P,x.i,x.s);if(end(P.k,x.i,x.s,g).o)continue;if(!f){f=x;p=g}if(strong(rk,x.s)){f=x;p=g;break}}
 if(f){s=f.s;at=f.i;step=strong(rk,s)?3:2;if(step==2)why.push(rk==null?"rank?":"rank")}
 else{if(st.day<RULE.v)why.push("thin");else if(st.x>=RULE.x)step=1;why.push(st.x<RULE.x?"vol":st.cv*s<RULE.cv?"cvd":"start")}
 const sc=(f?40:0)+Math.min(30,st.x*6)+Math.min(20,Math.abs(st.m)*5)+Math.max(0,Math.min(10,st.cv*s/3));return{s,st,step,why,p:step==3?p:null,at,q:f?f.q:null,sc,now:step==3?(st.c-p.e)*s/(p.e*p.rp/100):0}}
// how a pick ended. If one candle touches both the stop and the target it counts as a loss
function end(k,i,s,p){for(let j=i+1;j<k.length;j++){const x=k[j];if(s>0?x[3]<=p.stop:x[2]>=p.stop)return{o:-1,j,r:-1-FEE/p.rp};if(s>0?x[2]>=p.t:x[3]<=p.t)return{o:1,j,r:p.rr-FEE/p.rp};if(j-i>=HOLD)return{o:2,j,r:(x[4]-p.e)*s/(p.e*p.rp/100)-FEE/p.rp}}
 return{o:0,j:k.length-1,r:(k[k.length-1][4]-p.e)*s/(p.e*p.rp/100)-FEE/p.rp}}
// every pick of the last n candles. rk(id, time) gives the rank of that day
function*pastG(L,n,rk){const out=[];for(const c of L){yield 1;const N=c.P.k.length;for(const x of starts(c.P,N-n-32,N-2)){if(x.i<N-n)continue;const t=c.P.k[x.i][0];if(!strong(rk(c.id,t),x.s))continue;const p=plan(c.P,x.i,x.s);out.push({id:c.id,t:t+9e5,s:x.s,p,q:x.q,e:end(c.P.k,x.i,x.s,p)})}}return out.sort((a,b)=>a.t-b.t)}
const sum=o=>{const d=o.filter(x=>x.e.o),w=d.filter(x=>x.e.r>0);return{n:o.length,done:d.length,win:w.length,open:o.length-d.length,r:d.reduce((a,x)=>a+x.e.r,0),pct:d.length?w.length/d.length*100:0}};
// daily closes to ranks: m = {id: [[time, close, volume], ...]}
function ranks(m,day){const a=[];for(const id in m){const k=m[id],i=k.findIndex(x=>x[0]==day-864e5);if(i<30||k[i][2]<5e6)continue;a.push([id,k[i][1]/k[i-30][1]-1])}if(a.length<=20)return{};a.sort((x,y)=>x[1]-y[1]);const o={};a.forEach((x,i)=>o[x[0]]=[i/(a.length-1),x[1]*100]);return o}
return{prep,stat,start,starts,plan,judge,end,pastG,sum,ranks,strong,RULE,H,DAY,FEE}})();

const st={phase:"start",n:0,all:0,err:0};let OUT=null;const sleep=t=>new Promise(r=>setTimeout(r,t));let sp=[];
async function get(u,w){for(let a=0;a<12;a++){for(;;){const t=Date.now();sp=sp.filter(x=>t-x[0]<6e4);if(sp.reduce((s,x)=>s+x[1],0)+w<=1500)break;await sleep(250)}sp.push([Date.now(),w]);try{const r=await fetch(u);if(r.status==429||r.status==418){st.err++;await sleep(65e3);continue}if(!r.ok)throw r.status;return await r.json()}catch(e){st.err++;await sleep(5000)}}return null}
const A="https://fapi.binance.com/fapi/v1/",DY=864e5,Q=9e5;
async function run(){const[e,t]=await Promise.all([get(A+"exchangeInfo",1),get(A+"ticker/24hr",40)]),q=new Map(t.map(x=>[x.symbol,x])),flat=x=>{const p=+x.lastPrice;return p>.9&&p<1.4&&x.highPrice/x.lowPrice<1.01};
 const S=e.symbols.filter(x=>x.status=="TRADING"&&x.contractType=="PERPETUAL"&&x.quoteAsset=="USDT"&&q.has(x.symbol)&&!flat(q.get(x.symbol))).map(x=>x.symbol);st.phase="daily";st.all=S.length;const m={};const pool=async(L,k,f)=>{const z=L.slice();await Promise.all(Array(k).fill(0).map(async()=>{while(z.length)await f(z.shift())}))};
 await pool(S,8,async s=>{const j=await get(A+"klines?interval=1d&limit=200&symbol="+s,2);if(j)m[s]=j.map(x=>[x[0],+x[4],+x[7]]);st.n++});
 const now=Math.floor(Date.now()/Q)*Q,d1=Math.floor(now/DY)*DY,d0=Date.UTC(2026,7,1),R={};for(let d=d0;d<=d1;d+=DY){R[d]=MF.ranks(m,d)}
 const jobs=[];for(const s of S){const E=[];for(let d=d0;d<=d1;d+=DY){const x=R[d][s];if(x&&(x[0]>=.9||x[0]<=.1))E.push(d)}if(!E.length)continue;const I=[];for(const d of E){const a=d-5*DY,b=Math.min(now,d+3*DY+Q);const l=I[I.length-1];if(l&&a<=l[1]+DY)l[1]=Math.max(l[1],b);else I.push([a,b])}for(const x of I)jobs.push([s,...x])}
 st.phase="candles";st.all=jobs.length;st.n=0;st.calls=jobs.reduce((a,j)=>a+Math.ceil((j[2]-j[1])/Q/499),0);const T=[];
 await pool(jobs,8,async([s,a,b])=>{const k=[];let z=a;while(z<b){const j=await get(A+"klines?interval=15m&limit=499&startTime="+z+"&endTime="+(b-1)+"&symbol="+s,2);if(!j||!j.length)break;for(const x of j)k.push([x[0],+x[1],+x[2],+x[3],+x[4],+x[7],+x[10]]);z=j[j.length-1][0]+Q;if(j.length<499)break}st.n++;if(k.length<300)return;if(k[k.length-1][0]+Q>now)k.pop();
  const P=MF.prep(k),n=k.length;for(const x of MF.starts(P,Math.min(n-2,100),n-2)){const t=k[x.i][0]+Q,day=Math.floor(k[x.i][0]/DY)*DY,rk=(R[day]||{})[s];if(k[x.i][0]<d0||!rk||!MF.strong(rk[0],x.s)||k[x.i][0]<a+4.9*DY&&a>d0-5*DY)continue;const en=k[x.i+1][1],r=P.A[x.i]*4,z={s,t,d:x.s,v:P.V[x.i+1]-P.V[x.i-95],R:{}};for(const rr of[.5,1,1.5,2,3]){const o=MF.end(k,x.i,x.s,{e:en,stop:en-x.s*r,t:en+x.s*r*rr,rp:r/en*100,rr});z.R[rr]=[o.o,k[o.j][0]+Q,o.r]}if(!z.R[2][0])continue;T.push(z)}});
 T.sort((a,b)=>a.t-b.t||b.v-a.v);OUT=T;st.phase="done"}
self.onmessage=async e=>{const[id,f,a]=e.data;let r;try{if(f=="go"){run().catch(x=>{st.phase="ERR "+(x&&x.stack||x)});r=1}else if(f=="status")r=st;else r=await(new Function("T","st","return (async()=>{"+a+"})()"))(OUT,st)}catch(x){r="ERR "+(x&&x.stack||x)}self.postMessage([id,r])};
