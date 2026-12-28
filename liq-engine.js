// Liquidation heatmap engine: an ESTIMATE of where futures positions would be liquidated, from public data only (candles and open interest of each exchange).
// Every step (5, 15, 30 or 60 minutes): 1) price closes the positions whose liquidation price it reached, 2) when open interest fell by more than that, the rest was closed by hand: every zone gets smaller,
// 3) the rise of open interest is new positions, opened at the price of that step, as much long as short (each contract has both sides), split over the leverages, and put at their liquidation price.
// Nobody publishes who uses which leverage, so every split is an assumption. Three models:
// 1) liquidation at exactly 1/leverage, few leverages, high leverage counts most; 2) the same, but spread over every leverage (CURVE), which gives wide zones;
// 3) "Real": 1/leverage minus the maintenance margin of the coin (Bybit publishes it), every leverage counts the same, positions opened up to a day before the range count too, and zones shrink when open interest falls.
const LQ=(()=>{
 const LEV=[10,25,50,100],W1=[.06,.12,.30,.52];
 // model 2: how much of the new positions is liquidated at which distance (% from the entry; share per 1%)
 const CURVE=[[.4,0],[.8,.77],[1.2,.28],[2,.12],[3,.11],[4,.14],[5,.08],[6,.05],[8,.018],[11.2,.002]];
 // the highest step is the coin's own maximum when that is below 100x
 const lev=(i,max)=>i==3&&max>50?Math.min(100,max):LEV[i];
 // distance of the liquidation price from the entry, as a share of the entry (isolated margin). m: {max, mmr, model}
 const dist=(i,m)=>{const l=lev(i,m.max);return m.model!=3?1/l:Math.max(.3/l,1/l-m.mmr)};
 // the list of [group of leverage, distance, share]; the shares add up to 1
 function parts(m){const o=[];if(m.model==2){for(let d=.45;d<11.2;d+=.1){let k=1;while(CURVE[k][0]<d)k++;const a=CURVE[k-1],b=CURVE[k],l=100/d;if(m.max<100&&l>m.max*1.02)continue;o.push([l>=75?3:l>=35?2:l>=15?1:0,d/100,a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0])])}}
  else for(let i=0;i<4;i++)if(i==3?m.max>50:LEV[i]<=m.max+.01)o.push([i,dist(i,m),m.model==1?W1[i]:1]);
  const s=o.reduce((a,b)=>a+b[2],0)||1;for(const x of o)x[2]/=s;return o}
 // One step. z: {raw: the open positions (one list of rows for each leverage), g: their common factor, oi: the open interest before}. x: {o,h,l,c,oi,pc: the close before}. hit(leverage, row, amount): what the price closed
 function step(z,x,G,P,m,hit){const raw=z.raw,R=G.R,st=(G.hi-G.lo)/R,L=LEV.length,row=p=>(G.hi-p)/st;
  const add=(j,d0,p,usd)=>{const r=row(p),sg=Math.max(.8,Math.min(.05*d0,.0007)*p/st),m=Math.ceil(sg*2.6),r0=Math.round(r-.5);let s=0;for(let d=-m;d<=m;d++)s+=Math.exp(-d*d/(2*sg*sg));const a=raw[j],u=usd/z.g/s;for(let d=-m;d<=m;d++){const q=r0+d;if(q>=0&&q<R)a[q]+=u*Math.exp(-d*d/(2*sg*sg))}};
  const a=Math.max(0,Math.floor(row(Math.max(x.h,x.pc)))),b=Math.min(R-1,Math.floor(row(Math.min(x.l,x.pc))));let swept=0;
  for(let j=0;j<L;j++){const w=raw[j];for(let q=a;q<=b;q++)if(w[q]){const v=w[q]*z.g;swept+=v;if(hit)hit(j,q,v);w[q]=0}}
  const o=x.oi,p=(x.h+x.l+x.c)/3;let fresh=0;
  if(o>0){if(z.oi>0){const d=(o-z.oi)*p,full=z.oi*p;if(d>0)fresh=d;else if(m.model==3){const left=-d-swept/2;if(left>0)z.g*=Math.max(.05,1-left/full)}}z.oi=o}
  if(z.g<1e-6){for(const w of raw)for(let q=0;q<R;q++)w[q]*=z.g;z.g=1}
  if(fresh>0)for(const[j,f,w]of P){const u=fresh*w;add(j,f,p*(1-f),u);add(j,f,p*(1+f),u)}}   // new positions cannot lie inside the range that the price has just been through
 // the newest step worked out again while it is still forming. ck: the state before that step, from run(). Gives a list of rows for each leverage
 function last(ck,x,G,m){m={max:125,mmr:.005,model:2,...m};const z={raw:ck.raw.map(r=>r.slice()),g:ck.g,oi:ck.oi};step(z,{pc:ck.pc>0?ck.pc:x.o,...x},G,parts(m),m);return z.raw.map(r=>Float32Array.from(r,v=>v*z.g))}
 // D: n steps; o,h,l,c prices, oi open interest in coins (NaN: not known). G: lo, hi, R rows (row 0 is the highest price), first: the first step that is shown
 function run(D,G,m){m={max:125,mmr:.005,model:2,...m};const P=parts(m);const n=D.c.length,R=G.R,st=(G.hi-G.lo)/R,cols=n-G.first,L=LEV.length,heat=[],up=[],dn=[],raw=[];
  for(let j=0;j<L;j++){heat.push(new Float32Array(cols*R));up.push(new Float32Array(cols));dn.push(new Float32Array(cols));raw.push(new Float64Array(R))}
  const z={raw,g:1,oi:NaN},row=p=>(G.hi-p)/st;let ck=null;
  for(let i=m.model!=3?Math.max(0,G.first-1):0;i<n;i++){const c=D.c[i],k=i-G.first,pc=i&&D.c[i-1]>0?D.c[i-1]:D.o[i];
   if(i==n-1)ck={raw:raw.map(r=>r.slice()),g:z.g,oi:z.oi,pc};
   if(!(c>0)){if(k>0)for(let j=0;j<L;j++)heat[j].copyWithin(k*R,(k-1)*R,k*R);continue}
   const mid=row(pc);step(z,{o:D.o[i],h:D.h[i],l:D.l[i],c,oi:D.oi[i],pc},G,P,m,k>=0?(j,q,v)=>{(q+.5<mid?up:dn)[j][k]+=v}:null);
   if(k>=0)for(let j=0;j<L;j++){const w=raw[j],h=heat[j],s=k*R;for(let q=0;q<R;q++)h[s+q]=w[q]*z.g}}
  return{heat,up,dn,cols,ck}}
 function grid(ds,first,R){let lo=1/0,hi=0;for(const D of ds)for(let i=0;i<D.c.length;i++)if(D.c[i]>0){if(i>=first){if(D.l[i]<lo)lo=D.l[i];if(D.h[i]>hi)hi=D.h[i]}}return{lo:lo*.885,hi:hi*1.115,R,first}}
 // the strongest separate zones above and below the price in one column. m: the summed heat of that column
 function zones(m,G,p,n){const st=(G.hi-G.lo)/G.R,bw=Math.max(2,Math.round(p*.0007/st)),out={up:[],dn:[]},cs=new Float64Array(G.R+1);for(let q=0;q<G.R;q++)cs[q+1]=cs[q]+m[q];
  const s=q=>cs[Math.min(G.R,q+bw+1)]-cs[Math.max(0,q-bw)];
  for(const k of["up","dn"]){const L=[];for(let q=1;q<G.R-1;q++){const pr=G.hi-(q+.5)*st;if(k=="up"?pr<=p*1.002:pr>=p*.998)continue;const v=s(q);if(v>0&&v>=s(q-1)&&v>s(q+1))L.push({q,p:pr,v,up:k=="up"})}
   L.sort((a,b)=>b.v-a.v);const gap=Math.max(3*bw,Math.round(p*.008/st));for(const z of L)if(out[k].length<n&&out[k].every(w=>Math.abs(w.q-z.q)>gap))out[k].push(z)}
  return out}
 return{LEV,CURVE,lev,dist,parts,run,last,grid,zones}})();
if(typeof module!="undefined")module.exports=LQ;
