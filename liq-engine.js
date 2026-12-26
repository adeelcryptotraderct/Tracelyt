// Liquidation heatmap engine: an ESTIMATE of where futures positions would be liquidated, from public data only (candles, volume and open interest of each exchange).
// Every step (5, 15 or 60 minutes): 1) price closes the positions whose liquidation price it reached, 2) when open interest fell by more than that, the rest was closed by hand: every zone gets smaller,
// 3) new positions (the rise of open interest, plus a small part of the volume that changed hands) are opened at the price of that step, as much long as short (each contract has both sides),
// split over the leverages by a fixed guess, and put at their liquidation price. Nobody publishes who uses which leverage, so the split W is an assumption, not data.
const LQ=(()=>{
 const LEV=[10,25,50,100],W=[.35,.30,.20,.15],MM=[.01,.008,.005,.004],TURN=.02;
 // distance of the liquidation price from the entry, as a share of the entry (isolated margin)
 const dist=i=>1/LEV[i]-MM[i];
 function weights(max){const w=W.map((v,i)=>LEV[i]<=max+.01?v:0),s=w.reduce((a,b)=>a+b,0)||1;return w.map(v=>v/s)}
 const K=[];
 // D: n steps; o,h,l,c prices, v volume in USDT, oi open interest in coins (NaN: not known). G: lo, hi, R rows (row 0 is the highest price), first: the first step that is shown
 function run(D,G,max){const n=D.c.length,R=G.R,st=(G.hi-G.lo)/R,cols=n-G.first,w=weights(max||125),L=LEV.length,heat=[],up=[],dn=[],raw=[],sc=1;
  for(let j=0;j<L;j++){heat.push(new Float32Array(cols*R));up.push(new Float32Array(cols));dn.push(new Float32Array(cols));raw.push(new Float64Array(R))}
  let g=1,oi=NaN;const row=p=>(G.hi-p)/st;
  const add=(j,p,usd)=>{const r=row(p),sg=Math.max(.8,Math.min(.05*dist(j),.0007)*p/st),m=Math.ceil(sg*2.6),r0=Math.round(r-.5);let s=0;for(let d=-m;d<=m;d++)s+=Math.exp(-d*d/(2*sg*sg));const a=raw[j],u=usd/g/s;for(let d=-m;d<=m;d++){const q=r0+d;if(q>=0&&q<R)a[q]+=u*Math.exp(-d*d/(2*sg*sg))}};
  for(let i=0;i<n;i++){const c=D.c[i],k=i-G.first;if(!(c>0)){if(k>0)for(let j=0;j<L;j++)heat[j].copyWithin(k*R,(k-1)*R,k*R);continue}
   const pc=i&&D.c[i-1]>0?D.c[i-1]:D.o[i],mid=row(pc),a=Math.max(0,Math.floor(row(Math.max(D.h[i],pc)))),b=Math.min(R-1,Math.floor(row(Math.min(D.l[i],pc))));let swept=0;
   for(let j=0;j<L;j++){const z=raw[j];for(let q=a;q<=b;q++)if(z[q]){const v=z[q]*g;swept+=v;if(k>=0)(q+.5<mid?up:dn)[j][k]+=v;z[q]=0}}
   const o=D.oi[i],p=(D.h[i]+D.l[i]+c)/3,vol=D.v[i]||0;let fresh=0;
   if(o>0){if(oi>0){const d=(o-oi)*p,full=oi*p;if(d>0)fresh=d;else{const left=-d-swept/2;if(left>0)g*=Math.max(.05,1-left/full)}
      const t=Math.min(vol*TURN,full*.05);if(t>0){g*=1-t/full;fresh+=t}}oi=o}   // turnover: some old positions are closed and as many new ones opened
   if(g<1e-6){for(const z of raw)for(let q=0;q<R;q++)z[q]*=g;g=1}
   if(fresh>0)for(let j=0;j<L;j++)if(w[j]){const f=dist(j),u=fresh*w[j];add(j,p*(1-f),u);add(j,p*(1+f),u)}
   // new positions of this step cannot lie inside the range that the price has just been through
   if(k>=0)for(let j=0;j<L;j++){const z=raw[j],h=heat[j],s=k*R;for(let q=0;q<R;q++)h[s+q]=z[q]*g}}
  return{heat,up,dn,cols}}
 function grid(ds,first,R){let lo=1/0,hi=0;for(const D of ds)for(let i=0;i<D.c.length;i++)if(D.c[i]>0){if(i>=first){if(D.l[i]<lo)lo=D.l[i];if(D.h[i]>hi)hi=D.h[i]}}return{lo:lo*.885,hi:hi*1.115,R,first}}
 // the strongest separate zones above and below the price in one column. m: the summed heat of that column
 function zones(m,G,p,n){const st=(G.hi-G.lo)/G.R,bw=Math.max(2,Math.round(p*.0022/st)),out={up:[],dn:[]},cs=new Float64Array(G.R+1);for(let q=0;q<G.R;q++)cs[q+1]=cs[q]+m[q];
  const s=q=>cs[Math.min(G.R,q+bw+1)]-cs[Math.max(0,q-bw)];
  for(const k of["up","dn"]){const L=[];for(let q=1;q<G.R-1;q++){const pr=G.hi-(q+.5)*st;if(k=="up"?pr<=p*1.002:pr>=p*.998)continue;const v=s(q);if(v>0&&v>=s(q-1)&&v>s(q+1))L.push({q,p:pr,v,up:k=="up"})}
   L.sort((a,b)=>b.v-a.v);const gap=Math.max(3*bw,Math.round(p*.008/st));for(const z of L)if(out[k].length<n&&out[k].every(w=>Math.abs(w.q-z.q)>gap))out[k].push(z)}
  return out}
 return{LEV,W,MM,dist,weights,run,grid,zones}})();
if(typeof module!="undefined")module.exports=LQ;
