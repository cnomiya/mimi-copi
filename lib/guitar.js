/* mimi-copi 共通: コード定義・押さえ方の生成・ダイアグラム・試聴 */
window.GT=(()=>{
const NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const OPEN=[64,59,55,50,45,40]; // index 0 = 1st string (high E)
const QS=[
 ['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['M7',[0,4,7,11]],['m7',[0,3,7,10]],['mM7',[0,3,7,11]],
 ['6',[0,4,7,9]],['m6',[0,3,7,9]],['sus4',[0,5,7]],['sus2',[0,2,7]],['7sus4',[0,5,7,10]],
 ['dim',[0,3,6]],['dim7',[0,3,6,9]],['m7(♭5)',[0,3,6,10]],['aug',[0,4,8]],['7(♯5)',[0,4,8,10]],
 ['add9',[0,4,7,2]],['madd9',[0,3,7,2]],['9',[0,4,7,10,2]],['M9',[0,4,7,11,2]],['m9',[0,3,7,10,2]],
 ['6(9)',[0,4,7,9,2]],['7(♭9)',[0,4,7,10,1]],['7(♯9)',[0,4,7,10,3]],['7(13)',[0,4,7,10,9]],['m7(11)',[0,3,7,10,5]],['5',[0,7]]];
function ivName(iv,set){if(iv===0)return'R';if(iv===1)return'♭9';if(iv===2)return'9';if(iv===3)return set.includes(4)?'♯9':'m3';if(iv===4)return'3';
 if(iv===5)return set.includes(3)||set.includes(4)?'11':'4';if(iv===6)return'♭5';if(iv===7)return'5';if(iv===8)return'♯5';
 if(iv===9)return set.includes(10)?'13':(set.includes(6)&&set.includes(3)?'♭♭7':'6');if(iv===10)return'♭7';return'7'}
const VC={};function vcache(r,iv,b){const k=r+':'+iv.join(',')+':'+b;return VC[k]||(VC[k]=voicings(r,iv,b))}
function voicings(root,iv,bassPc,max=3,gap=3){if(bassPc==null)bassPc=root;const pcs=iv.map(i=>(root+i)%12);const opt=iv.length>=4?[(root+7)%12]:[];const need=pcs.filter(p=>!opt.includes(p));const found=[];
 for(let b=0;b<=10;b++){const cand=[];for(let s=0;s<6;s++){const c=b<=3?[-1,0]:[-1];for(let f=Math.max(1,b);f<=b+3;f++)c.push(f);cand.push([...new Set(c)])}
  const cur=new Array(6);(function rec(s){if(s<0){eval1(cur,b);return}for(const f of cand[s]){cur[s]=f;rec(s-1)}})(5)}
 function eval1(f,b){const snd=[];for(let s=5;s>=0;s--)if(f[s]>=0)snd.push(s);if(snd.length<Math.min(4,pcs.length+1)&&!(iv.length===2&&snd.length>=2))return;
  const low=snd[0];if((OPEN[low]+f[low])%12!==bassPc)return;
  for(let k=0;k<snd.length-1;k++)if(snd[k]-snd[k+1]!==1)return; // no muted string inside
  const got=new Set(snd.map(s=>(OPEN[s]+f[s])%12));if(!need.every(p=>got.has(p)))return;if([...got].some(p=>!pcs.includes(p)))return;
  const fr=snd.map(s=>f[s]).filter(x=>x>0);const lo=fr.length?Math.min(...fr):0,hi=fr.length?Math.max(...fr):0;if(hi-lo>3)return;
  const barre=fr.length>4&&fr.filter(x=>x===lo).length>1;if(barre){let bs=-1;for(let s=5;s>=0;s--)if(f[s]===lo){bs=s;break}for(let s=bs-1;s>=0;s--)if(f[s]===0)return}const fingers=barre?1+fr.filter(x=>x!==lo).length:fr.length;if(fingers>4)return;
  const opens=snd.filter(s=>f[s]===0).length;const cost=(hi>4&&opens?1.5:0)+lo*0.15+(hi-lo)*0.4+(6-snd.length)*0.6+(barre?0.3:0)+(pcs.length-got.size)*0.8;
  found.push({f:f.slice(),lo:fr.length?lo:0,cost})}
 found.sort((a,b)=>a.cost-b.cost);const pick=[];for(const v of found){if(pick.some(p=>Math.abs(p.lo-v.lo)<gap||p.f.join()===v.f.join()))continue;pick.push(v);if(pick.length===max)break}
 return pick.sort((a,b)=>a.lo-b.lo)}
function diagram(v){const f=v.f,fr=f.filter(x=>x>0),hi=fr.length?Math.max(...fr):0,lo=fr.length?Math.min(...fr):1;const start=hi<=4?1:lo;
 const W=130,H=150,x0=20,y0=26,sx=(W-36)/5,sy=24;let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
 s+=start===1?`<rect x="${x0}" y="${y0-4}" width="${sx*5}" height="5" fill="currentColor"/>`:`<text x="${x0-5}" y="${y0+sy*.65}" font-size="12" text-anchor="end" fill="currentColor">${start}</text>`;
 for(let i=0;i<=4;i++)s+=`<line x1="${x0}" x2="${x0+sx*5}" y1="${y0+i*sy}" y2="${y0+i*sy}" stroke="currentColor" opacity=".55"/>`;
 for(let i=0;i<6;i++)s+=`<line x1="${x0+i*sx}" x2="${x0+i*sx}" y1="${y0}" y2="${y0+4*sy}" stroke="currentColor" stroke-width="1.3"/>`;
 const barre=fr.length>4&&fr.filter(x=>x===lo).length>1&&lo>0;if(barre){const ss=[];for(let s6=5;s6>=0;s6--)if(f[s6]===lo)ss.push(5-s6);s+=`<rect x="${x0+ss[0]*sx-7}" y="${y0+(lo-start)*sy+sy/2-7}" width="${(ss[ss.length-1]-ss[0])*sx+14}" height="14" rx="7" fill="var(--red)"/>`}
 for(let s6=5;s6>=0;s6--){const x=x0+(5-s6)*sx,v6=f[s6];if(v6<0)s+=`<text x="${x}" y="${y0-9}" font-size="13" text-anchor="middle" fill="currentColor">×</text>`;else if(v6===0)s+=`<circle cx="${x}" cy="${y0-13}" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>`;else s+=`<circle cx="${x}" cy="${y0+(v6-start)*sy+sy/2}" r="7.5" fill="var(--red)"/>`}
 return s+'</svg>'}

/* ---------- sound ---------- */
let ac=null;
function strum(frets){try{if(!ac){const AC=window.AudioContext||window.webkitAudioContext;ac=new AC()}ac.resume();
 const now=ac.currentTime+0.03;let k=0;for(let s=5;s>=0;s--){const f=frets[s];if(typeof f!=='number'||f<0)continue;pluck(440*2**((OPEN[s]+f-69)/12),now+k*0.035);k++}
 return k}catch(e){console.error(e);return 0}}
function pluck(freq,t){const sr=ac.sampleRate,len=Math.floor(sr*2.2),buf=ac.createBuffer(1,len,sr),d=buf.getChannelData(0);
 const n=Math.max(2,Math.round(sr/freq));const line=new Float32Array(n);for(let i=0;i<n;i++)line[i]=Math.random()*2-1;
 let p=0;for(let i=0;i<len;i++){const nx=(p+1)%n;const v=line[p];d[i]=v;line[p]=0.996*0.5*(v+line[nx]);p=nx}
 const src=ac.createBufferSource();src.buffer=buf;const g=ac.createGain();g.gain.value=0.22;src.connect(g);g.connect(ac.destination);src.start(t)}
return{NN,OPEN,QS,ivName,vcache,voicings,diagram,strum};})();
