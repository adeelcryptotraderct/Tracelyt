// Market Flow: which coins and stocks are moving with real buying or selling behind them, and where a trade on them would be wrong.
// Candles are 5 minutes: [time, open, high, low, close, volume in USDT, volume bought by takers in USDT]. Every number at candle i uses candles 0..i only.
const MF=(()=>{
const H=12,DAY=288,FEE=.1;   // candles in an hour and in a day; both sides of a trade cost about 0.1%
const cl=(x,a,b)=>x<a?a:x>b?b:x;
function prep(k){const n=k.length,V=new Float64Array(n+1),B=new Float64Array(n+1),PV=new Float64Array(n+1),TR=new Float64Array(n+1);
 for(let i=0;i<n;i++){const x=k[i],p=i?k[i-1][4]:x[1];V[i+1]=V[i]+x[5];B[i+1]=B[i]+x[6];PV[i+1]=PV[i]+x[5]*(x[2]+x[3]+x[4])/3;TR[i+1]=TR[i]+Math.max(x[2]-x[3],Math.abs(x[2]-p),Math.abs(x[3]-p))}
 // turning points: the highest high (lowest low) of six candles on both sides. Known six candles later
 const hi=[],lo=[];for(let i=6;i<n-6;i++){let a=1,b=1;for(let j=i-6;j<=i+6;j++){if(k[j][2]>k[i][2])a=0;if(k[j][3]<k[i][3])b=0}if(a)hi.push(i);if(b)lo.push(i)}
 return{k,V,B,PV,TR,hi,lo}}
// what happened up to candle i. d0: the candle where the day (or the chosen window) starts
function stat(P,i,d0){const{k,V,B,PV,TR}=P;if(i<DAY*.6||!k[i])return null;const c=k[i][4],s=(A,a,b)=>A[b+1]-A[Math.max(0,a)];
 const v1=s(V,i-H+1,i),base=s(V,i-H-DAY+1,i-H)/Math.min(DAY,i-H+1)*H,bv=s(B,i-H+1,i),v15=s(V,i-2,i),b15=s(B,i-2,i),a0=Math.max(0,d0);
 const vd=s(V,a0,i),wv=vd>0?s(PV,a0,i)/vd:c;
 return{c,chg:(c/k[a0][1]-1)*100,c1:(c/k[i-H][4]-1)*100,x:base>0?v1/base:0,v1,cv:v1>0?(2*bv-v1)/v1*100:0,cv15:v15>0?(2*b15-v15)/v15*100:0,vw:wv,atr:s(TR,i-41,i)/42}}
// the zone the move started from: the last candle against the move before price broke the highs (lows) of the hour before it, if no candle closed through it since
function zone(P,i,s){const{k}=P;let far=s>0?Infinity:-Infinity;
 for(let j=i-2;j>i-120&&j>H;j--){far=s>0?Math.min(far,k[j+1][4]):Math.max(far,k[j+1][4]);const x=k[j];if((x[4]-x[1])*s>=0)continue;const edge=s>0?x[3]:x[2];if((far-edge)*s<=0)continue;
  let lv=s>0?-Infinity:Infinity;for(let q=j-H;q<=j;q++)lv=s>0?Math.max(lv,k[q][2]):Math.min(lv,k[q][3]);
  for(let q=j+1;q<=Math.min(i,j+6);q++)if((k[q][4]-lv)*s>0)return{j,a:Math.min(x[1],edge),b:Math.max(x[1],edge)}}
 return null}
// entry now, stop behind the zone, target at the first turning point that pays at least 1.5 times the risk
function plan(P,i,s,st){const z=zone(P,i,s);if(!z)return null;const e=st.c,stop=s>0?z.a-.25*st.atr:z.b+.25*st.atr,r=(e-stop)*s;if(!(r>0))return null;const rp=r/e*100;
 const L=(s>0?P.hi:P.lo).filter(j=>j<=i-6).map(j=>s>0?P.k[j][2]:P.k[j][3]).filter(p=>(p-e)*s>r*.15).sort((a,b)=>(a-b)*s),lv=[];for(const p of L)if(!lv.length||Math.abs(p-lv[lv.length-1])>st.atr*.8)lv.push(p);
 const near=lv.length?(lv[0]-e)*s/r:9;let t=lv.find(p=>(p-e)*s/r>=1.5),sky=0;if(t==null||(t-e)*s/r>5){t=e+s*r*2;sky=1}
 return{z,e,stop,t,sky,r1:lv[0],r2:lv[1],near,rp,rr:(t-e)*s/r}}
const RULE={x:1.5,cv:10,rmin:.35,rmax:5,room:1};
// step 0 every one, 1 volume and direction, 2 real buying (selling), 3 a plan with enough room
function judge(P,i,d0,oi){const st=stat(P,i,d0);if(!st)return null;const s=st.c1>=0&&st.c>=st.vw?1:st.c1<0&&st.c<st.vw?-1:st.c1+st.cv/20>=0?1:-1;let step=0,why=[];
 const dir=st.c1*s>0&&(st.c-st.vw)*s>0;if(!dir)why.push("dir");if(st.x<RULE.x)why.push("vol");if(dir&&st.x>=RULE.x)step=1;
 const flow=st.cv*s>=RULE.cv&&st.cv15*s>0;if(!flow)why.push("cvd");if(step==1&&flow)step=2;
 let p=null;if(step==2){p=plan(P,i,s,st);if(p&&p.rp>=RULE.rmin&&p.rp<=RULE.rmax&&p.near>=RULE.room)step=3;else why.push(p?p.near<RULE.room?"room":"risk":"zone")}
 const ap=st.atr/st.c*100,sc=30*cl(Math.log2(Math.max(st.x,.25))/2.5,0,1)+30*cl(st.cv*s/30,0,1)+20*cl(Math.abs(st.c1)/(ap*5||1),0,1)*(st.c1*s>0?1:0)+(oi==null?0:10*cl(oi/4,-.5,1))+(p?20*cl((p.rr-.5)/2.5,0,1):0);
 return{s,st,step,why,p,sc:cl(Math.round(sc),0,99)}}
// how a pick ended. If one candle touches both the stop and the target it counts as a loss
function end(k,i,s,p,max=144){for(let j=i+1;j<k.length;j++){const x=k[j];if(s>0?x[3]<=p.stop:x[2]>=p.stop)return{o:-1,j,r:-1-FEE/p.rp};if(s>0?x[2]>=p.t:x[3]<=p.t)return{o:1,j,r:p.rr-FEE/p.rp};if(j-i>=max)return{o:2,j,r:(x[4]-p.e)*s/(p.e*p.rp/100)-FEE/p.rp}}
 const c=k[k.length-1][4];return{o:0,j:k.length-1,r:(c-p.e)*s/(p.e*p.rp/100)-FEE/p.rp}}
// the picks the same rules would have made earlier: at every closed candle the best N of each side, one trade at a time for each name
function past(L,from,to,N=3,d0f){const busy={},out=[];
 for(let i=from;i<to;i++){const a=[];for(const q of L){const o=q.off||0,ii=i-o;if(ii<DAY*.6||ii>=q.P.k.length||busy[q.id]>i)continue;const g=judge(q.P,ii,d0f?d0f(q,ii):ii-DAY+1);if(g&&g.step==3)a.push([q,ii,g])}
  for(const s of[1,-1])a.filter(x=>x[2].s==s).sort((x,y)=>y[2].sc-x[2].sc).slice(0,N).forEach(([q,ii,g])=>{const e=end(q.P.k,ii,s,g.p);busy[q.id]=(e.o?e.j:1e9)+(q.off||0)+H;out.push({id:q.id,i:ii,t:q.P.k[ii][0]+3e5,s,sc:g.sc,p:g.p,x:g.st.x,cv:g.st.cv,e})})}
 return out}
const sum=o=>{const d=o.filter(x=>x.e.o),w=d.filter(x=>x.e.r>0);return{n:o.length,done:d.length,win:w.length,open:o.length-d.length,r:d.reduce((a,x)=>a+x.e.r,0),pct:d.length?w.length/d.length*100:0}};
return{prep,stat,zone,plan,judge,end,past,sum,RULE,H,DAY,FEE}})();
if(typeof module!="undefined")module.exports=MF;
