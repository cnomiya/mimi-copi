/* chords/index.html から抽出したコード推定の処理 */
window.CC=(()=>{
const NOTES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const Q={M:{iv:[0,4,7],w:[1,1,1],suf:''},m:{iv:[0,3,7],w:[1,1,1],suf:'m'},'7':{iv:[0,4,7,10],w:[1,.9,.9,.7],suf:'7'},m7:{iv:[0,3,7,10],w:[1,.9,.9,.7],suf:'m7'},M7:{iv:[0,4,7,11],w:[1,.9,.9,.7],suf:'M7'}};
const QK=['M','m','7','m7','M7'];
const STATES=[];
for(let r=0;r<12;r++)for(const q of QK){const t=new Float64Array(12);Q[q].iv.forEach((iv,i)=>t[(r+iv)%12]=Q[q].w[i]);const n=Math.hypot(...t);for(let i=0;i<12;i++)t[i]/=n;STATES.push({r,q,t})}
const NS=STATES.length; // index NS = no chord
const SEV_PEN=0.035;

/* ---------- FFT ---------- */
function makeFFT(N){const lv=Math.log2(N),rev=new Uint32Array(N);for(let i=0;i<N;i++){let x=i,y=0;for(let j=0;j<lv;j++){y=(y<<1)|(x&1);x>>=1}rev[i]=y}
 const cos=new Float64Array(N/2),sin=new Float64Array(N/2);for(let i=0;i<N/2;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N)}
 return(re,im)=>{for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let size=2;size<=N;size*=2){const h=size/2,st=N/size;for(let i=0;i<N;i+=size)for(let j=0,k=0;j<h;j++,k+=st){const a=i+j,b=a+h,tr=re[b]*cos[k]+im[b]*sin[k],ti=-re[b]*sin[k]+im[b]*cos[k];re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}}}

/* map FFT bins to pitch classes */
function binMap(N,sr,tune){const pc=new Int8Array(N/2).fill(-1),w=new Float32Array(N/2),bass=new Uint8Array(N/2);
 for(let k=1;k<N/2;k++){const f=k*sr/N;if(f<52||f>2100)continue;const m=69+12*Math.log2(f/440)-tune,r=Math.round(m),fr=m-r;
  pc[k]=((r%12)+12)%12;w[k]=Math.cos(Math.PI*fr)**2*(f>1000?0.6:1);bass[k]=f<200?1:0}
 return{pc,w,bass}}
function chromaFromMag(mag,map,out,bout){out.fill(0);bout.fill(0);for(let k=0;k<mag.length;k++){const p=map.pc[k];if(p<0)continue;const v=Math.sqrt(mag[k])*map.w[k];out[p]+=v;if(map.bass[k])bout[p]+=v}}

function scoreFrame(c,b,sc){const n=Math.hypot(...c);if(n<1e-9){sc.fill(0);sc[NS]=1;return}
 const bm=Math.max(...b)||1;
 for(let s=0;s<NS;s++){const st=STATES[s];let d=0;for(let i=0;i<12;i++)d+=c[i]*st.t[i];d/=n;d+=0.12*b[st.r]/bm;if(st.q.length>1||st.q==='7')d-=SEV_PEN;sc[s]=d}sc[NS]=0}

/* ---------- file analysis ---------- */
const SR=22050,N=8192,HOP=2048;
async function analyzeBuffer(buf,progress){
 const len=Math.ceil(buf.duration*SR);const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const oc=new Off(1,len,SR);const src=oc.createBufferSource();src.buffer=buf;src.connect(oc.destination);src.start();
 const ren=await new Promise((res,rej)=>{const p=oc.startRendering();if(p&&p.then)p.then(res,rej);else oc.oncomplete=e=>res(e.renderedBuffer)});
 const x=ren.getChannelData(0);const fft=makeFFT(N),win=new Float64Array(N);for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/N);
 const T=Math.max(1,Math.floor((x.length-N)/HOP)+1);const re=new Float64Array(N),im=new Float64Array(N),mag=new Float64Array(N/2);
 const spec=k=>{for(let i=0;i<N;i++){re[i]=(x[k*HOP+i]||0)*win[i];im[i]=0}fft(re,im);for(let i=0;i<N/2;i++)mag[i]=re[i]*re[i]+im[i]*im[i]};
 // tuning estimate from sampled frames
 let sx=0,sy=0;for(let t=0;t<T;t+=Math.max(1,Math.floor(T/120))){spec(t);for(let k=20;k<N/2-1;k++){const f=k*SR/N;if(f<100||f>1500)continue;if(mag[k]>mag[k-1]&&mag[k]>=mag[k+1]){const a=Math.sqrt(mag[k]);const m=69+12*Math.log2(f/440);const fr=m-Math.round(m);sx+=a*Math.cos(2*Math.PI*fr);sy+=a*Math.sin(2*Math.PI*fr)}}}
 const tune=Math.atan2(sy,sx)/(2*Math.PI);const map=binMap(N,SR,tune);
 const C=[],B=[],E=new Float64Array(T);
 for(let t=0;t<T;t++){spec(t);const c=new Float64Array(12),b=new Float64Array(12);chromaFromMag(mag,map,c,b);C.push(c);B.push(b);E[t]=c.reduce((a,v)=>a+v,0);
  if(t%150===0){progress(t/T);await new Promise(r=>setTimeout(r,0))}}
 const sortedE=[...E].sort((a,b)=>a-b),thr=sortedE[Math.floor(T*.5)]*0.08;
 // smooth chroma over ~0.5s
 const W=2,S=[],SB=[];for(let t=0;t<T;t++){const c=new Float64Array(12),b=new Float64Array(12);for(let u=Math.max(0,t-W);u<=Math.min(T-1,t+W);u++)for(let i=0;i<12;i++){c[i]+=C[u][i];b[i]+=B[u][i]}if(E[t]<thr)c.fill(0);S.push(c);SB.push(b)}
 // Viterbi with uniform switch penalty
 const P=1.6,M=NS+1;let prev=new Float64Array(M),cur=new Float64Array(M);const bp=new Uint8Array(T*M),sc=new Float64Array(M);
 for(let t=0;t<T;t++){scoreFrame(S[t],SB[t],sc);let bi=0;for(let s=1;s<M;s++)if(prev[s]>prev[bi])bi=s;const bv=prev[bi]-P;
  for(let s=0;s<M;s++){if(t===0||prev[s]>=bv){cur[s]=(t?prev[s]:0)+sc[s];bp[t*M+s]=s}else{cur[s]=bv+sc[s];bp[t*M+s]=bi}}[prev,cur]=[cur,prev]}
 let s=0;for(let i=1;i<M;i++)if(prev[i]>prev[s])s=i;const path=new Uint8Array(T);for(let t=T-1;t>=0;t--){path[t]=s;s=bp[t*M+s]}
 const fr=HOP/SR,off=N/2/SR;let segs=[];for(let t=0;t<T;t++){const st=path[t];const last=segs[segs.length-1];if(last&&last.s===st)last.end=(t+1)*fr+off;else segs.push({s:st,start:t?t*fr+off:0,end:(t+1)*fr+off})}
 segs=cleanSegs(segs,0.45);
 const tot=new Float64Array(12);C.forEach(c=>c.forEach((v,i)=>tot[i]+=v));
 return{segs:segs.map(g=>g.s===NS?{start:g.start,end:g.end,r:-1,q:'N'}:{start:g.start,end:g.end,r:STATES[g.s].r,q:STATES[g.s].q}),chroma:tot,duration:buf.duration}}
function cleanSegs(segs,minD){let changed=true;while(changed){changed=false;for(let i=0;i<segs.length;i++){const g=segs[i];if(g.end-g.start<minD&&segs.length>1){const p=segs[i-1],n=segs[i+1];const tgt=!p?n:!n?p:(p.end-p.start>=n.end-n.start?p:n);if(tgt===p)p.end=g.end;else n.start=g.start;segs.splice(i,1);changed=true;break}}
  for(let i=1;i<segs.length;i++)if(segs[i].s===segs[i-1].s){segs[i-1].end=segs[i].end;segs.splice(i,1);changed=true;break}}return segs}

/* ---------- key ---------- */
const KMAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],KMIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function corr(a,b){const ma=a.reduce((x,y)=>x+y)/12,mb=b.reduce((x,y)=>x+y)/12;let n=0,da=0,db=0;for(let i=0;i<12;i++){n+=(a[i]-ma)*(b[i]-mb);da+=(a[i]-ma)**2;db+=(b[i]-mb)**2}return n/Math.sqrt(da*db||1)}
function estimateKey(ch){let best={v:-9};for(let k=0;k<12;k++)for(const [prof,minor] of [[KMAJ,false],[KMIN,true]]){const rot=Array.from({length:12},(_,i)=>prof[(i-k+12)%12]);const v=corr(ch,rot);if(v>best.v)best={v,k,minor}}return best}
function chordChroma(segs){const c=new Float64Array(12);segs.forEach(g=>{if(g.r<0)return;Q[g.q].iv.forEach(iv=>c[(g.r+iv)%12]+=g.end-g.start)});return c}
return{NOTES,Q,STATES,NS,binMap,chromaFromMag,scoreFrame,analyzeBuffer,estimateKey,chordChroma};})();
