(() => {
 'use strict';
 const d=window.MasteringDSP, q=id=>document.getElementById(id);
 const els=Object.fromEntries(['file','drop','file-name','file-meta','target','render','original','master','player','player-help','matched','wave','scope-empty','lu-a','lu-b','peak-b','format','export','status'].map(id=>[id,q(id)]));
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const state={raw:null,wet:null,original:null,master:null,name:'track',mode:'original',busy:false,flat:null,shaped:null,originalURL:null,masterURL:null,matchedURL:null,matchMode:null,switchId:0};
 let frame=0;
 const fmt=s=>{const x=Math.max(0,Math.floor(s||0));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0');};
 const lu=x=>Number.isFinite(x)?x.toFixed(1)+' LUFS':'—';
 const pk=x=>Number.isFinite(x)?x.toFixed(1)+' dBFS':'—';
 const say=(text,bad=false)=>{els.status.textContent=text;els.status.classList.toggle('bad',bad);};
 const waitPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
 const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
 function at(){return !state.raw?0:clamp(els.player.currentTime||0,0,state.raw.duration);}
 function controls(){
  const raw=!!state.raw, wet=!!state.wet, busy=state.busy;
  els.file.disabled=busy;els.target.disabled=busy;
  document.querySelectorAll('input[name=tone],.eq input,.dial-row input').forEach(x=>{x.disabled=busy;});
  els.render.disabled=!raw||busy||!Number.isFinite(state.original?.lufs);
  els.original.disabled=!raw||busy;els.master.disabled=!wet||busy;
  els.matched.disabled=!wet||busy;els.export.disabled=!wet||busy;
  els.original.setAttribute('aria-pressed',String(state.mode==='original'));
  els.master.setAttribute('aria-pressed',String(state.mode==='master'));
  els.player.hidden=!raw;
  els['player-help'].textContent=raw?(state.mode==='master'?'Playing source: Master. Tap Play to listen.':'Playing source: Original. Tap Play to listen.'):'Choose your own mix to enable playback.';
  els['lu-a'].textContent=lu(state.original?.lufs);
  els['lu-b'].textContent=lu(state.master?.lufs);
  els['peak-b'].textContent=pk(state.master?.peak);
  els['scope-empty'].hidden=raw;
  els.format.textContent=raw?'24-bit PCM WAV · '+(state.raw.sampleRate/1000).toLocaleString('en-GB')+' kHz · '+(state.raw.numberOfChannels===1?'Mono':'Stereo'):'24-bit PCM WAV';
 }
 function draw(){
  const node=els.wave, rect=node.getBoundingClientRect(), scale=Math.min(2,devicePixelRatio||1);
  const w=Math.max(1,Math.round(rect.width*scale)), h=Math.max(1,Math.round(rect.height*scale));
  if(node.width!==w||node.height!==h){node.width=w;node.height=h;}
  const g=node.getContext('2d');g.clearRect(0,0,w,h);g.strokeStyle='#241d30';g.lineWidth=scale;
  for(let x=0;x<w;x+=Math.max(12,w/12)){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
  g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
  const all=state.mode==='master'&&state.shaped?state.shaped:state.flat;
  if(!all)return;
  g.strokeStyle=state.mode==='master'?'#d9ed9e':'#c89df4';g.lineWidth=Math.max(1,scale);
  g.beginPath();
  for(let i=0;i<all.length;i++){
   const x=(i+.5)*w/all.length;
   const y=Math.min(1,all[i])*h*.46;
   g.moveTo(x,h/2-y);g.lineTo(x,h/2+y);
  }
  g.stroke();
  const pos=at()/state.raw.duration;
  g.fillStyle='#ffffff18';g.fillRect(0,0,pos*w,h);
  g.fillStyle='#eee5f6';g.fillRect(pos*w-1,0,2,h);
 }
 function tick(){
  draw();
  if(!els.player.paused&&state.raw)frame=requestAnimationFrame(tick);
 }
 function stop(reset=false){
  els.player.pause();
  if(reset&&els.player.readyState)try{els.player.currentTime=0;}catch{}
  cancelAnimationFrame(frame);tick();
 }
 function revoke(key){if(state[key]){URL.revokeObjectURL(state[key]);state[key]=null;}}
 function clearMasterURLs(){revoke('masterURL');revoke('matchedURL');state.matchMode=null;}
 function activePreview(){
  if(els.matched.checked&&state.matchedURL&&state.mode===state.matchMode)return state.matchedURL;
  return state.mode==='master'?state.masterURL:state.originalURL;
 }
 function setPlayer(resume=false,atTime=0){
  const src=activePreview();
  if(!src)return;
  const el=els.player;
  if(el.getAttribute('src')===src)return;
  const ticket=++state.switchId;el.pause();
  el.addEventListener('loadedmetadata',()=>{
   if(ticket!==state.switchId)return;
   if(atTime>0&&Number.isFinite(el.duration))try{el.currentTime=Math.min(atTime,Math.max(0,el.duration-.02));}catch{}
   draw();
  },{once:true});
  el.src=src;el.load();
  if(resume){
   const play=el.play();
   if(play)play.catch(()=>{if(ticket===state.switchId)say('Press Play on the audio player to resume.');});
  }
 }
 function setMode(mode){
  if(state.busy||mode==='master'&&!state.wet)return;
  const was=!els.player.paused, where=at();
  state.mode=mode;setPlayer(was,where);controls();draw();
 }
 function decoder(bytes){
  const v=new DataView(bytes);
  let rate=48000;
  if(v.byteLength>=28&&v.getUint32(0)===0x52494646&&v.getUint32(8)===0x57415645){
   for(let i=12;i+12<=v.byteLength;){
    const len=v.getUint32(i+4,true);
    if(v.getUint32(i)===0x666d7420&&len>=16&&i+16<=v.byteLength){
     const r=v.getUint32(i+12,true);
     if([32000,44100,48000,88200,96000].includes(r))rate=r;
     break;
    }
    if(!len||i+8+len>v.byteLength)break;
    i+=8+len+(len%2);
   }
  }
  return new Offline(1,1,rate);
 }
 function acceptBuffer(b,name,file){
  if(!b.length||b.duration<.08)throw Error('Choose a file at least a fraction of a second long.');
  if(b.numberOfChannels>2)throw Error('Export a mono or stereo mix and try again.');
  if(b.duration>360.01||b.length*b.numberOfChannels>36_000_000)throw Error('This version accepts tracks up to 6 minutes; very high sample rates may need a shorter file.');
  stop(true);revoke('originalURL');clearMasterURLs();
  state.originalURL=URL.createObjectURL(file);
  state.raw=b;state.wet=null;state.master=null;state.mode='original';state.shaped=null;
  state.name=name;state.original=d.analyze(b);state.flat=d.wavePeaks(b,410);
  els['file-name'].textContent=name;
  els['file-meta'].textContent=fmt(b.duration)+' · '+(b.numberOfChannels===1?'Mono':'Stereo')+' · '+(b.sampleRate/1000).toLocaleString('en-GB')+' kHz';
  setPlayer();controls();tick();
 }
 async function importFile(f){
  if(!f||state.busy)return;
  if(f.size>100*1024*1024){say('Choose an audio file under 100 MB. Nothing was uploaded.',true);return;}
  stop(true);state.busy=true;controls();say('Reading the file on this device…');
  try{
   const bytes=await f.arrayBuffer();
   let b;
   try{b=await decoder(bytes).decodeAudioData(bytes);}catch{throw Error('This browser could not read that file. Try a WAV, or a supported MP3 or M4A.');}
   acceptBuffer(b,f.name,f);
   if(!Number.isFinite(state.original.lufs))say('This track is silent or below the loudness meter’s range.',true);
   else if(state.original.lufs < -32)say('This mix is very quiet. Try Master track, then play it with loudness matching off.');
   else say('Mix ready. Tap Play to listen, or select Master track.');
  }catch(e){say(e.message||'Could not open the file.',true);}
  finally{state.busy=false;controls();els.file.value='';}
 }
 function invalidate(){
  if(!state.wet)return;
  stop();const pos=at();state.wet=null;state.master=null;state.shaped=null;state.mode='original';setPlayer(false,pos);clearMasterURLs();
  controls();tick();say('Settings changed. Select Master track to hear the new result.');
 }
 async function render(){
  if(state.busy||!state.raw||!Offline||!Number.isFinite(state.original.lufs))return;
  stop(true);state.busy=true;controls();say('Mastering on this device…');
  try{
   await waitPaint();
   const tone=document.querySelector('input[name=tone]:checked').value;
   const goal=els.target.value==='match'?state.original.lufs:Number(els.target.value);
   const opts=Object.fromEntries(['low','mid','high','glue','width'].map(key=>[key,Number(q(key).value)]));
   const out=await d.master(state.raw,tone,goal,opts);
   clearMasterURLs();
   state.wet=out.buffer;state.master=out.metrics;state.shaped=d.wavePeaks(out.buffer,410);
   state.masterURL=URL.createObjectURL(d.pcmWave(out.buffer,16));
   const delta=out.metrics.lufs-state.original.lufs;
   if(Number.isFinite(delta)&&Math.abs(delta)>.1){
    state.matchMode=delta>0?'master':'original';
    state.matchedURL=URL.createObjectURL(d.pcmWave(delta>0?out.buffer:state.raw,16,d.fromDb(-Math.abs(delta))));
   }
   state.mode='master';setPlayer(false);
   if(out.reduction<-5||Math.abs(out.metrics.lufs-goal)>1.4)say('Master ready. The limiter held back some peaks. Try a lower loudness target if the result feels squeezed.');
   else say('Master ready. Compare at matched loudness or download the WAV.');
  }catch(e){say(e.message||'Mastering failed on this device.',true);}
  finally{state.busy=false;controls();tick();}
 }
 async function download(){
  if(state.busy||!state.wet)return;
  state.busy=true;controls();say('Preparing the 24-bit WAV…');
  try{
   await waitPaint();
   const wav=d.wav24(state.wet);
   const href=URL.createObjectURL(wav);
   const a=document.createElement('a');
   a.href=href;
   a.download=(state.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_. -]/gu,'_').slice(0,100)||'Track')+' - Master.wav';
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(href),60000);
   say('24-bit WAV prepared. Check your downloads or Files app.');
  }catch{say('The WAV could not be exported on this device.',true);}
  finally{state.busy=false;controls();}
 }
 els.file.addEventListener('change',()=>importFile(els.file.files[0]));
 ['dragenter','dragover'].forEach(type=>els.drop.addEventListener(type,e=>{e.preventDefault();if(!state.busy)els.drop.classList.add('drag');}));
 ['dragleave','drop'].forEach(type=>els.drop.addEventListener(type,e=>{e.preventDefault();els.drop.classList.remove('drag');if(type==='drop')importFile(e.dataTransfer.files[0]);}));
 els.render.addEventListener('click',render);
 els.export.addEventListener('click',download);
 els.original.addEventListener('click',()=>setMode('original'));
 els.master.addEventListener('click',()=>setMode('master'));
 function useMediaOutput(){
  // On browsers with AudioSession support, route this user-started player as media.
  try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback';}catch{}
 }
 els.player.addEventListener('pointerdown',useMediaOutput);
 els.player.addEventListener('keydown',useMediaOutput);
 els.player.addEventListener('play',useMediaOutput);
 els.player.addEventListener('playing',()=>{cancelAnimationFrame(frame);tick();});
 els.player.addEventListener('pause',()=>{cancelAnimationFrame(frame);draw();});
 els.player.addEventListener('seeked',draw);
 els.player.addEventListener('error',()=>{
  if(state.raw)say('This browser could not play that audio. Try a PCM WAV in Safari or Chrome.',true);
 });
 els.matched.addEventListener('change',()=>setPlayer(!els.player.paused,at()));
 document.querySelectorAll('input[name=tone],#target').forEach(el=>el.addEventListener('change',invalidate));
 for(const key of ['low','mid','high','glue','width']){
  const control=q(key),display=q(key+'-value'), face=q(key+'-dial');
  const update=()=>{
   const val=Number(control.value);
   display.textContent=face?val+'%':(val>0?'+':'')+val+' dB';
   control.setAttribute('aria-valuetext',display.textContent);
   if(face)face.style.setProperty('--turn',(-135+270*(val-Number(control.min))/(Number(control.max)-Number(control.min)))+'deg');
  };
  update();control.addEventListener('input',update);control.addEventListener('change',invalidate);
 }
 if(window.ResizeObserver)new ResizeObserver(draw).observe(els.wave.parentElement);
 else window.addEventListener('resize',draw);
 if(!Offline){els.file.disabled=true;say('This browser does not offer the audio features needed here. Try a recent Safari or Chrome.',true);}
 else controls();
 tick();
})();
