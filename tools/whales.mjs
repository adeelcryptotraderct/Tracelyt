// Once a day: which Hyperliquid accounts hold large positions that are not far from being liquidated?
// Writes whales.json, a plain list of public account addresses. The Liquidation Heatmap asks Hyperliquid for their positions itself.
import {writeFileSync} from "node:fs";
const API="https://api.hyperliquid.xyz/info",wait=ms=>new Promise(r=>setTimeout(r,ms));
const info=async b=>{for(let i=0;;i++){try{const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});if(r.ok)return await r.json();if(i>=4)throw Error("status "+r.status)}catch(e){if(i>=4)throw e}await wait(3000*(i+1))}};
const lb=await fetch("https://stats-data.hyperliquid.xyz/Mainnet/leaderboard");if(!lb.ok)throw Error("leaderboard "+lb.status);
const rows=(await lb.json()).leaderboardRows,week=x=>{const w=(x.windowPerformances||[]).find(q=>q[0]=="week");return w?+w[1].vlm:0};
const L=rows.filter(x=>+x.accountValue>2e4&&week(x)>1e5).sort((a,b)=>week(b)-week(a)).slice(0,3000).map(x=>x.ethAddress);
const mids=await info({type:"allMids"}),S=[];let i=0,bad=0;const t0=Date.now();
// at most about 8 a second: the limit is 10
const work=async()=>{while(i<L.length){const k=i++,d=t0+k*125-Date.now();if(d>0)await wait(d);try{let v=0;for(const p of(await info({type:"clearinghouseState",user:L[k]})).assetPositions||[]){const q=p.position,m=+mids[q.coin],l=+q.liquidationPx,u=+q.positionValue;if(m>0&&l>0&&u>=2e4&&Math.abs(l/m-1)<.25)v+=u}if(v)S.push([L[k],v])}catch(e){bad++}}};
await Promise.all([1,2,3,4,5,6].map(work));
const out=S.sort((a,b)=>b[1]-a[1]).slice(0,320).map(x=>x[0]);
console.log("accounts",rows.length,"checked",L.length,"failed",bad,"kept",out.length,"seconds",Math.round((Date.now()-t0)/1000));
if(out.length<60)throw Error("too few: the old list stays");
writeFileSync("whales.json",JSON.stringify(out));
