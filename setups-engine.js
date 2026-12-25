// Finds chart patterns and the candle that broke out of them. Only closed candles are used, and for a breakout on candle i only what was known before it (a swing counts from the candle that confirmed it).
// Everything is written for a breakout up. For a breakout down the prices are turned upside down and the same code runs.
// candle: [time, open, high, low, close, dollar volume]
// Swings and lines go from body to body (the higher or lower of open and close), wicks do not count for the shape. Only the price where a pattern fails is taken from the wick,
// because a stop inside the wick would already have been touched. H, L: tops and bottoms of the bodies. W: lows with the wick.
const SETUP=(()=>{
const NAME={ihs:["Inverse head & shoulders","Head & shoulders"],dbl:["Double bottom","Double top"],tpl:["Triple bottom","Triple top"],asc:["Ascending triangle","Descending triangle"],sym:["Symmetrical triangle","Symmetrical triangle"],wedge:["Falling wedge","Rising wedge"],rect:["Range breakout","Range breakdown"],cup:["Cup & handle","Inverse cup & handle"],flag:["Bull flag","Bear flag"]};
function atr(k,n){const o=[];let a=0;for(let i=0;i<k.length;i++){const p=i?k[i-1][4]:k[i][1],t=Math.max(k[i][2],p)-Math.min(k[i][3],p);a=i<n?(a*i+t)/(i+1):(a*(n-1)+t)/n;o.push(a)}return o}
// swings: a high (or low) counts once price has come back from it by m ATR. c is the candle on which that was known
function swings(H,L,A,m){const P=[];let d=0,hi=0,lo=0;for(let i=1;i<H.length;i++){const t=A[i]*m;
  if(d>=0&&H[i]>H[hi])hi=i;if(d<=0&&L[i]<L[lo])lo=i;
  if(d>=0&&H[hi]-L[i]>=t&&hi<i){P.push({i:hi,p:H[hi],h:1,c:i});d=-1;lo=i}else if(d<=0&&H[i]-L[lo]>=t&&lo<i){P.push({i:lo,p:L[lo],h:0,c:i});d=1;hi=i}}return P}
let NEAR=false;   // looking for coins that are still under the line, less than one ATR away
const brk=(c,pr,y,a)=>NEAR?c<=y+a*.1&&y-c<=a:c>y+a*.1&&pr<=y+a*.1&&c-y<a*3;
const at=(a,b,x)=>a.p+(b.p-a.p)*(x-a.i)/(b.i-a.i);
// one direction. returns [{i,t:type,ln:price of the broken line on candle i,tp,sl,L:[lines as [i,p,i,p]],from}]
function side(H,L,C,A,from,W){
 const P=swings(H,L,A,1.4),out=[];let n=0,last=-99;
 for(let i=Math.max(40,from);i<C.length;i++){while(n<P.length&&P[n].c<i)n++;if(i-last<8)continue;
  const s=find(P,n,i,H,L,C,A);if(s){s.i=i;if(s.sw!=null){let v=1e99;for(let j=Math.max(0,s.sw-2);j<i&&j<=s.sw+2;j++)v=Math.min(v,W[j]);s.sl=Math.min(s.sl,v)}if(s.lo!=null)for(let j=s.lo;j<i;j++)s.sl=Math.min(s.sl,W[j]);out.push(s);last=i}}
 return out}
function find(P,n,i,H,L,C,A){
 if(n<4)return flag(P,n,i,H,L,C,A);
 const a=A[i-1],c=C[i],q=P.slice(Math.max(0,n-7),n);if(q[q.length-1].h)q.pop();   // the last known swing is a low: price is now leaving it
 const m=q.length;let r=null;if(m<4)return flag(P,n,i,H,L,C,A);
 const crossed=y=>brk(c,C[i-1],y,a),fresh=y=>{for(let j=H2.i+1;j<i;j++)if(C[j]>y+a*.35)return false;return true},   // fresh: no candle has closed past the line before
  L3=q[m-1],H2=q[m-2],L2=q[m-3],H1=q[m-4],L1=m>4?q[m-5]:null,H0=m>5?q[m-6]:null;
 if(i-L3.i<=60&&i-L3.i<=(L3.i-(L1||H1).i)*1.2+6){
  // three lows, two highs between them
  if(L1){const nk=at(H1,H2,i),w=L3.i-L1.i,hd=at(H1,H2,L2.i)-L2.p,sh=Math.min(L1.p,L3.p);
   if(w>=14&&w<=170&&crossed(nk)&&noClose(C,H1.i+1,i-1,H1,H2,a*.35)){
    if(hd>=a*3.2&&sh-L2.p>=hd*.2&&Math.abs(L1.p-L3.p)<=hd*.3&&Math.abs(H1.p-H2.p)<=hd*.35&&bal(L1,L2,L3)&&(!H0||H0.p-L2.p>=hd*1.1))r={t:"ihs",ln:nk,tp:nk+hd,sl:L3.p,sw:L3.i,L:[[H1.i,H1.p,i,nk]],Z:[L1,H1,L2,H2,L3]};
    else{const top=Math.max(H1.p,H2.p),bt=Math.min(L1.p,L2.p,L3.p),h=top-bt;
     if(h>=a*3.2&&Math.max(L1.p,L2.p,L3.p)-bt<=h*.18&&Math.abs(H1.p-H2.p)<=h*.25&&H0&&H0.p-bt>=h*1.4&&crossed(top)&&fresh(top))r={t:"tpl",ln:top,tp:top+h,sl:bt,sw:[L1,L2,L3].sort((x,y)=>x.p-y.p)[0].i,L:[[H1.i,top,i,top]],Z:[L1,H1,L2,H2,L3]}}}
   if(r)return r}
  // cup and handle: two equal highs, a round low between them, a small dip after the second
  {const top=Math.max(H1.p,H2.p),seg=low(L,H1.i,H2.i),dp=top-seg.p,w=H2.i-H1.i;
   if(dp>=a*4&&w>=28&&w<=200&&Math.abs(H1.p-H2.p)<=dp*.15&&top-L3.p<=dp*.42&&top-L3.p>=a*1.2&&i-H2.i<=w*.55&&crossed(top)&&seg.i-H1.i>w*.25&&H2.i-seg.i>w*.25&&round(C,H1.i,H2.i,seg.p,dp)>=.3&&fresh(top))return{t:"cup",ln:top,tp:top+dp,sl:L3.p,sw:L3.i,L:[[H1.i,top,i,top]],Z:[H1,seg,H2,L3]}}
  // double bottom
  {const h=H2.p-Math.min(L2.p,L3.p),w=L3.i-L2.i;
   if(h>=a*3.2&&w>=9&&w<=130&&Math.abs(L2.p-L3.p)<=h*.16&&H1.p-L2.p>=h*1.35&&crossed(H2.p)&&fresh(H2.p))return{t:"dbl",ln:H2.p,tp:H2.p+h,sl:Math.min(L2.p,L3.p),sw:(L2.p<L3.p?L2:L3).i,L:[[H2.i,H2.p,i,H2.p]],Z:L2.i-H1.i<=w*1.2?[H1,L2,H2,L3]:[L2,H2,L3]}}
  // triangles, wedge, range: a line over two or three highs and one under two or three lows
  for(const F of [H0&&L1?[[H0,H1,H2],[L1,L2,L3]]:null,L1?[[H1,H2],[L1,L2,L3]]:null,[[H1,H2],[L2,L3]]]){if(!F)continue;const u=F[0],b=F[1],U0=u[0],U1=u[u.length-1],B0=b[0],B1=b[b.length-1];
   if(u.length==3&&Math.abs(at(U0,U1,u[1].i)-u[1].p)>a*.7||b.length==3&&Math.abs(at(B0,B1,b[1].i)-b[1].p)>a*.7)continue;
   const s=Math.min(U0.i,B0.i),w=i-s;if(w<18||w>170||U1.i-U0.i<7||B1.i-B0.i<7)continue;
   const y=at(U0,U1,i),x0=at(U0,U1,s),z0=at(B0,B1,s),z=at(B0,B1,i),h=x0-z0;if(!crossed(y)||h<a*2.5||y-z<=h*.08)continue;
   if(!noClose(C,U0.i+1,i-1,U0,U1,a*.35)||!noUnder(C,B0.i+1,i-1,B0,B1,a*.35))continue;
   const su=(y-x0)/h,sb=(z-z0)/h,fl=.18;let t=null;   // how far each line moved, as a part of the height at the start
   if(Math.abs(su)<=fl&&sb>=.3)t="asc";else if(su<-fl&&sb>fl)t="sym";else if(su<=-.35&&sb<-.05&&su<sb-.25)t="wedge";else if(Math.abs(su)<=fl&&Math.abs(sb)<=fl&&u.length+b.length>=5)t="rect";
   if(t)return{t,ln:y,tp:y+h,sl:Math.min(B1.p,z),sw:B1.i,L:[[U0.i,U0.p,i,y],[B0.i,B0.p,i,z]],Z:[]}}
 }
 return flag(P,n,i,H,L,C,A)}
function bal(x,y,z){const a=y.i-x.i,b=z.i-y.i;return a>=5&&b>=5&&a/b<3&&b/a<3}
function noClose(C,f,t,a,b,tol){for(let j=f;j<=t;j++)if(C[j]>at(a,b,j)+tol)return false;return true}
function noUnder(C,f,t,a,b,tol){for(let j=f;j<=t;j++)if(C[j]<at(a,b,j)-tol)return false;return true}
function low(L,f,t){let j=f;for(let k=f;k<=t;k++)if(L[k]<L[j])j=k;return{i:j,p:L[j],h:0}}
function round(C,f,t,lo,dp){let n=0;for(let j=f;j<=t;j++)if(C[j]<lo+dp*.4)n++;return n/(t-f+1)}
// a sharp move up, then 5 to 28 quiet candles that slope down or sideways and give back less than half
function flag(P,n,i,H,L,C,A){const a=A[i-1];let pk=i-5;for(let j=i-5;j>=Math.max(1,i-28);j--)if(H[j]>H[pk])pk=j;const m=i-pk;if(m<5)return null;
 for(let j=pk;j<i;j++)if(H[j]>H[pk])return null;
 let b=pk;for(let j=pk;j>=Math.max(0,pk-18);j--)if(L[j]<L[b])b=j;const pole=H[pk]-L[b],a0=A[b]||a;if(pk-b<2||pole<a0*6.3)return null;
 let lo=1e99,x=0,y=0,xx=0,xy=0,yl=0,xyl=0;for(let j=pk;j<i;j++){const u=j-pk;lo=Math.min(lo,L[j]);x+=u;xx+=u*u;y+=H[j];xy+=u*H[j];yl+=L[j];xyl+=u*L[j]}
 if(H[pk]-lo>pole*.5)return null;const D=m*xx-x*x,su=(m*xy-x*y)/D,sl=(m*xyl-x*yl)/D;if(su>0)return null;
 let ou=-1e99,ol=1e99;for(let j=pk;j<i;j++){ou=Math.max(ou,H[j]-su*(j-pk));ol=Math.min(ol,L[j]-sl*(j-pk))}
 const l=ou+su*m,z=ol+sl*m;if(!brk(C[i],C[i-1],l,a)||C[i]>H[pk]+pole*.3)return null;
 const w0=ou-ol,w1=l-z,t=w1<w0*.6?"penn":"flag";if(w1<=0||w0>pole*.6||t=="penn")return null;   // pennants: on real data they reached the target far less often than the others, so they are left out
 return{t,ln:l,tp:l+pole,sl:lo,lo:pk,L:[[pk,ou,i,l],[pk,ol,i,z]],Z:[{i:b,p:L[b]},{i:pk,p:H[pk]}]}}
// all breakouts of one coin; from: the first candle to look at
function scan(k,from=0){const A=atr(k,14),V=k.map(x=>x[5]),C=k.map(x=>x[4]),H=k.map(x=>Math.max(x[1],x[4])),L=k.map(x=>Math.min(x[1],x[4])),WH=k.map(x=>x[2]),WL=k.map(x=>x[3]),neg=a=>a.map(x=>-x),out=[];
 for(const up of [1,0]){const r=up?side(H,L,C,A,from,WL):side(neg(L),neg(H),neg(C),A,from,neg(WH)),f=up?1:-1;
  for(const s of r){let v=0,c=0;for(let j=Math.max(0,s.i-20);j<s.i;j++){v+=V[j];c++}
   out.push({i:s.i,time:k[s.i][0],up:!!up,type:s.t,name:NAME[s.t][up?0:1],line:s.ln*f,tp:s.tp*f,sl:s.sl*f,px:C[s.i],atr:A[s.i],vol:v>0?V[s.i]/(v/c):0,L:s.L.map(l=>[l[0],l[1]*f,l[2],l[3]*f]),Z:s.Z.map(z=>[z.i,z.p*f])})}}
 return out.sort((a,b)=>a.i-b.i)}
// the last closed candle only: patterns whose line is just ahead
function near(k){NEAR=true;try{return scan(k,k.length-1)}finally{NEAR=false}}
// what happened after a breakout: the target or the stop first, within n candles (both in one candle counts as the stop). r: result in units of the risk
function after(k,s,n){const d=s.up?1:-1,rk=(s.px-s.sl)*d;let st="open",r=0,j=s.i;for(j=s.i+1;j<k.length&&j<=s.i+n;j++){
  if(s.up?k[j][3]<=s.sl:k[j][2]>=s.sl){st="stop";r=-1;break}if(s.up?k[j][2]>=s.tp:k[j][3]<=s.tp){st="target";r=(s.tp-s.px)*d/rk;break}}
 if(st=="open"){const e=Math.min(k.length-1,s.i+n);r=(k[e][4]-s.px)*d/rk;if(s.i+n<=k.length-1)st="time";j=e}return{st,r,j}}
return{scan,near,after,NAME,atr,swings}})();
if(typeof module!="undefined")module.exports=SETUP;
