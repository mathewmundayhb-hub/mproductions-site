/* Pure browser-local mastering DSP. Tone and dynamics are rendered by Web Audio. */
((root) => {
 'use strict';
 const db = x => x > 0 ? 20 * Math.log10(x) : -Infinity;
 const fromDb = x => Math.pow(10, x / 20);
 const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
 const profiles = {
  balanced: {low:.55, high:.9, cut:0, threshold:-19, ratio:1.8, attack:.019, release:.19},
  warm: {low:1.6, high:-1.15, cut:-.6, threshold:-20, ratio:2, attack:.018, release:.22},
  punch: {low:1.25, high:1.35, cut:-.95, threshold:-24, ratio:2.8, attack:.026, release:.145}
 };
 function kCoefficients(sr){
  let k=Math.tan(Math.PI*1681.974450955533/sr), q=.7071752369554196, a=1+k/q+k*k;
  const vh=Math.pow(10,3.999843853973347/20), vb=Math.pow(vh,.4996667741545416);
  const shelf=[(vh+vb*k/q+k*k)/a,2*(k*k-vh)/a,(vh-vb*k/q+k*k)/a,2*(k*k-1)/a,(1-k/q+k*k)/a];
  k=Math.tan(Math.PI*38.13547087602444/sr);q=.5003270373238773;a=1+k/q+k*k;
  return [shelf,[1,-2,1,2*(k*k-1)/a,(1-k/q+k*k)/a]];
 }
 function analyze(buf){
  const sr=buf.sampleRate, n=buf.length;
  const hop=Math.max(1,Math.round(sr*.1));
  const slab=new Float64Array(Math.ceil(n/hop));
  const [a,b]=kCoefficients(sr);
  let peak=0;
  for(let c=0;c<buf.numberOfChannels;c++){
   const x=buf.getChannelData(c);
   let s1=0,s2=0,t1=0,t2=0;
   for(let k=0;k<slab.length;k++){
    const end=Math.min((k+1)*hop,n);
    let energy=0;
    for(let i=k*hop;i<end;i++){
     const v=Number.isFinite(x[i])?x[i]:0;
     const abs=Math.abs(v);if(abs>peak)peak=abs;
     const y=a[0]*v+s1;s1=a[1]*v-a[3]*y+s2;s2=a[2]*v-a[4]*y;
     const z=b[0]*y+t1;t1=b[1]*y-b[3]*z+t2;t2=b[2]*y-b[4]*z;
     energy+=z*z;
    }
    slab[k]+=energy;
   }
  }
  const absGate=Math.pow(10,(-70+.691)/10);
  const kept=[];
  if(n<4*hop){
   const e=slab.reduce((u,v)=>u+v,0)/Math.max(1,n);
   if(e>=absGate)kept.push(e);
  }else{
   for(let k=0;k*hop+4*hop<=n;k++){
    const e=(slab[k]+slab[k+1]+slab[k+2]+slab[k+3])/(4*hop);
    if(e>=absGate)kept.push(e);
   }
  }
  const avg=arr=>arr.reduce((x,y)=>x+y,0)/Math.max(1,arr.length);
  const relative=avg(kept)*.1;
  const p=avg(kept.filter(e=>e>=relative));
  return { lufs:p>0?-.691+10*Math.log10(p):-Infinity, peak:db(peak) };
 }
 // Shared gain for all channels; 5 ms sliding look-ahead plus 75 ms release.
 function applyCeiling(buf,gain,ceiling=fromDb(-1)){
  const n=buf.length;
  const channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i));
  const ahead=Math.max(1,Math.round(buf.sampleRate*.005)), size=ahead+3;
  const ids=new Int32Array(size), vals=new Float32Array(size);
  let head=0, tail=0, added=-1, envelope=1, minGain=1;
  const release=1-Math.exp(-1/(buf.sampleRate*.075));
  for(let i=0;i<n;i++){
   while(head<tail && ids[head%size]<i)head++;
   const until=Math.min(n-1,i+ahead);
   while(added<until){
    added++;
    let max=0;
    for(const ch of channels) max=Math.max(max,Math.abs(ch[added])*gain||0);
    while(tail>head && vals[(tail-1)%size]<=max)tail--;
    ids[tail%size]=added;vals[tail%size]=max;tail++;
   }
   const peak=vals[head%size];
   const desired=peak>ceiling?ceiling/peak:1;
   envelope=desired<envelope?desired:envelope+release*(desired-envelope);
   minGain=Math.min(minGain,envelope);
   for(const ch of channels){
    const v=ch[i]*gain*envelope;
    ch[i]=Number.isFinite(v)?clamp(v,-ceiling,ceiling):0;
   }
  }
  return db(minGain);
 }
 function compress(buf,p){
  const ch=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i)),sr=buf.sampleRate;
  const attack=1-Math.exp(-1/(sr*p.attack)),release=1-Math.exp(-1/(sr*p.release));
  let mean=0,gain=1;
  const knee=10;
  for(let i=0;i<buf.length;i++){
   let peak=0;
   for(const x of ch)peak=Math.max(peak,Math.abs(x[i])||0);
   const sq=peak*peak;
   mean+=(sq>mean?attack:release)*(sq-mean);
   const over=10*Math.log10(Math.max(1e-14,mean))-p.threshold;
   const shaped=over<=-knee/2?0:over>=knee/2?over:(over+knee/2)**2/(2*knee);
   const aim=fromDb(-shaped*(1-1/p.ratio));
   gain+=(aim<gain?attack:release)*(aim-gain);
   for(const x of ch)x[i]*=gain;
  }
 }
 async function master(raw,preset,target,controls={}){
  const Offline=root.OfflineAudioContext||root.webkitOfflineAudioContext;
  if(!Offline)throw new Error('Offline audio processing is not available in this browser.');
  const sr=raw.sampleRate, p=profiles[preset]||profiles.balanced;
  const adj=k=>clamp(Number(controls[k])||0,-6,6);
  const ctx=new Offline(raw.numberOfChannels,raw.length,sr);
  const src=ctx.createBufferSource();src.buffer=raw;
  const eq=(type,hz,gain=0,quality=.707)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.gain.value=gain;f.Q.value=quality;return f;};
  const nodes=[src,eq('highpass',24),eq('lowshelf',105,p.low+adj('low')),eq('peaking',290,p.cut,.8),eq('peaking',1100,adj('mid'),.8),eq('highshelf',5600,p.high+adj('high'))];
  nodes.push(ctx.destination);
  nodes.slice(0,-1).forEach((node,i)=>node.connect(nodes[i+1]));src.start(0);
  const rendered=await ctx.startRendering();
  const glue=clamp(controls.glue===undefined?.35:Number(controls.glue)/100||0,0,1);
  if(glue>0)compress(rendered,{...p, threshold:p.threshold+8-14*glue,ratio:1+(p.ratio-1)*(.25+1.5*glue)});
  stereoWidth(rendered,clamp(controls.width===undefined?1:Number(controls.width)/100||0,0,1.6));
  const before=analyze(rendered);
  if(!Number.isFinite(before.lufs))throw new Error('There is not enough audible signal to master.');
  const desired=Number(target);
  const shift=clamp(desired-before.lufs,-30,20);
  const reduction=applyCeiling(rendered,fromDb(shift));
  return {buffer:rendered,metrics:analyze(rendered),reduction,target:desired};
 }
 function stereoWidth(buf,width){
  if(buf.numberOfChannels!==2||width===1)return;
  const l=buf.getChannelData(0),r=buf.getChannelData(1);
  for(let i=0;i<buf.length;i++){
   const mid=(l[i]+r[i])*.5,side=(l[i]-r[i])*.5*width;
   l[i]=mid+side;r[i]=mid-side;
  }
 }
 function wavePeaks(buf,bins){
  const out=new Float32Array(bins);
  const n=buf.length, channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i));
  for(let j=0;j<bins;j++){
   let peak=0;
   const start=Math.floor(j*n/bins),end=Math.min(n,Math.ceil((j+1)*n/bins));
   const step=Math.max(1,Math.floor((end-start)/390));
   for(let i=start;i<end;i+=step)for(const ch of channels)peak=Math.max(peak,Math.abs(ch[i]));
   out[j]=peak;
  }
  return out;
 }
 function pcmWave(buf, depth=24, gain=1){
  const c=buf.numberOfChannels,n=buf.length,sr=buf.sampleRate,bps=depth===16?2:3,bytes=n*c*bps;
  const header=new DataView(new ArrayBuffer(44));
  const ascii=(off,s)=>{for(let i=0;i<s.length;i++)header.setUint8(off+i,s.charCodeAt(i));};
  ascii(0,'RIFF');header.setUint32(4,36+bytes,true);ascii(8,'WAVE');ascii(12,'fmt ');
  header.setUint32(16,16,true);header.setUint16(20,1,true);header.setUint16(22,c,true);
  header.setUint32(24,sr,true);header.setUint32(28,sr*c*bps,true);header.setUint16(32,c*bps,true);header.setUint16(34,depth,true);
  ascii(36,'data');header.setUint32(40,bytes,true);
  const parts=[header.buffer], channels=Array.from({length:c},(_,i)=>buf.getChannelData(i));
  for(let off=0;off<n;off+=65536){
   const end=Math.min(off+65536,n),chunk=new Uint8Array((end-off)*c*bps);let j=0;
   for(let i=off;i<end;i++)for(let ch=0;ch<c;ch++){
    const v=Number.isFinite(channels[ch][i])?channels[ch][i]*gain:0;
    const x=Math.round((bps===2?32767:8388607)*clamp(v,-1,1));
    chunk[j++]=x&255;chunk[j++]=(x>>8)&255;if(bps===3)chunk[j++]=(x>>16)&255;
   }
   parts.push(chunk);
  }
  return new Blob(parts,{type:'audio/wav'});
 }
 const wav24=buf=>pcmWave(buf);
 root.MasteringDSP={analyze,fromDb,applyCeiling,master,stereoWidth,wavePeaks,wav24,pcmWave,profiles};
 if(typeof module!=='undefined')module.exports=root.MasteringDSP;
})(typeof window!=='undefined'?window:globalThis);
