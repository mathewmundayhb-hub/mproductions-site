(() => {
 'use strict';
 if (!document.body || document.querySelector('mproductions-site-menu')) return;
 const groups = [
  ['Studio',[['Home','/'],['Mixing, mastering & production','/#services'],['Build My Brief','/#build-my-brief'],['Featured work','/#featured-work'],['Custom packages','/#custom-packages']]],
  ['Tools & samples',[['Mastering Desk','/mastering-desk.html'],['Sample library','/samples.html'],['Drum samples','/drum-samples.html'],['Nova Kit','/nova-kit.html']]],
  ['Clients',[['Membership','/membership.html'],['Client account','/account.html'],['Booking & payment','/#after-booking'],['Send your stems','/#send-stems'],['Referral rewards','/#referral-rewards'],['Terms & cancellation','/terms.html']]]
 ];
 const homepage = location.pathname === '/' || location.pathname === '/index.html';
 const host = document.createElement('mproductions-site-menu');
 const root = host.attachShadow({mode:'open'});
 root.innerHTML = `
 <style>
 :host{display:block;font:16px/1.45 Georgia,"Times New Roman",serif;color:#f6f2f7;color-scheme:dark}
 :host([home]){height:0}
 *{box-sizing:border-box}
 .bar{position:relative;z-index:8980;height:62px;background:linear-gradient(180deg,#0d0b10,#050506);border-bottom:1px solid #39323d}
 :host([home]) .bar{position:fixed;left:0;top:0;height:auto;border:0;background:transparent}
 .trigger,.close{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:7px 12px;border:1px solid #776d7b;background:linear-gradient(180deg,#1d1920,#0c0a0e);color:#f6f2f7;font:700 12px/1.15 Arial,Helvetica,sans-serif;letter-spacing:.11em;text-transform:uppercase;cursor:pointer;box-shadow:inset 0 1px 0 #ffffff0b}
 .trigger{margin:10px 0 8px max(12px,env(safe-area-inset-left));box-shadow:0 12px 26px #000a,inset 0 1px 0 #ffffff0b}
 .bar svg{width:17px;height:17px;flex:0 0 auto;color:#d2c6d4}
 button:hover{border-color:#b5a9b9;color:#fff}
 button:focus-visible,a:focus-visible{outline:2px solid #ded0e2;outline-offset:2px}
 dialog{padding:0;border:0;border-inline-end:1px solid #514553;color:#f6f2f7;position:fixed;inset:0 auto 0 0;margin:0;width:min(372px,calc(100vw - 28px));max-width:none;height:100vh;height:100dvh;max-height:none;overflow:auto;overscroll-behavior:contain;box-shadow:18px 0 75px #000c;z-index:9999;background:#070609}
 dialog:not([open]){display:none}
 dialog[open]{animation:studio-menu-in .22s ease-out}
 dialog::backdrop{background:#000b}
 @keyframes studio-menu-in{from{transform:translateX(-100%)}to{transform:translateX(0)}}
 .inner{min-height:100%;padding:max(22px,env(safe-area-inset-top)) 19px max(18px,env(safe-area-inset-bottom));background:
  radial-gradient(circle at 13% 19%,#faeeff5c 0 .7px,transparent 1.15px) 0 0/72px 91px,
  radial-gradient(circle at 72% 77%,#e4cde35c 0 .55px,transparent 1.05px) 7px 9px/91px 73px,
  radial-gradient(ellipse at 95% 13%,#4a304341,transparent 38%),
  radial-gradient(ellipse at 14% 53%,#22202f51,transparent 51%),
  linear-gradient(157deg,#19131c 0%,#0c0a10 32%,#060507 81%);}
 header{display:flex;justify-content:space-between;align-items:flex-start;gap:9px;margin-bottom:19px;padding-bottom:14px;border-bottom:1px solid #5d4c60}
 header p{margin:0 0 9px;color:#b7adb9;font:700 11px/1.2 Arial,Helvetica,sans-serif;letter-spacing:.24em}
 h2,h3{margin:0}h2{font-family:Georgia,"Times New Roman",serif;font-size:clamp(22px,6vw,29px);font-weight:500;letter-spacing:.026em;line-height:1.05;text-transform:uppercase}
 h3{font:700 11px/1.25 Arial,Helvetica,sans-serif;letter-spacing:.23em;text-transform:uppercase;color:#b7a8ba}
 .close{width:42px;padding:3px;flex:none;font:400 22px/1 Arial,Helvetica,sans-serif}
 .links section{padding:7px 0 12px}
 .links section+section{border-top:1px solid #39323d;padding-top:13px}
 ul{padding:0;margin:5px 0 0;list-style:none}
 li a{display:flex;align-items:center;min-height:43px;padding:7px 9px;border:1px solid transparent;color:#f6f2f7;text-decoration:none;font:400 16px/1.25 Georgia,"Times New Roman",serif}
 li a:hover{background:linear-gradient(90deg,#302333a8,#170f1a3d);border-color:#4e4051}
 li a[aria-current]{background:linear-gradient(90deg,#312536b8,#160f1a62);color:#fff;border-color:#68566d;border-inline-start-color:#bb9ebf;box-shadow:inset 1px 0 #bb9ebf}
 @media (max-width:380px){:host([home]) .trigger{gap:5px;padding-inline:8px}.trigger svg{width:15px}.inner{padding-inline:15px}}
 @media(prefers-reduced-motion:reduce){dialog[open]{animation:none}}
 </style>
 <div class="bar"><button class="trigger" type="button" aria-haspopup="dialog" aria-controls="studio-menu-dialog" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3 6h18M3 12h18M3 18h18"/></svg><span>Menu</span></button></div>
 <dialog id="studio-menu-dialog" aria-labelledby="studio-menu-title"><div class="inner">
 <header><div><p>MPRODUCTIONS</p><h2 id="studio-menu-title">Explore the studio</h2></div><button type="button" class="close" aria-label="Close site menu" autofocus>×</button></header>
 <nav class="links" aria-label="Main navigation"></nav>
 </div></dialog>`;
 if(homepage)host.setAttribute('home','');
 const nav=root.querySelector('nav'),dialog=root.querySelector('dialog'),trigger=root.querySelector('.trigger'),close=root.querySelector('.close');
 const normal = path => path === '/index.html' ? '/' : path;
 for(const [name,items] of groups){
  const section=document.createElement('section'),head=document.createElement('h3'),list=document.createElement('ul');
  head.textContent=name;
  for(const [label,href] of items){
   const row=document.createElement('li'),a=document.createElement('a'),url=new URL(href,location.origin);
   a.href=href;a.textContent=label;
   if(normal(url.pathname)===normal(location.pathname)&&url.hash===location.hash)a.setAttribute('aria-current',url.hash?'location':'page');
   a.addEventListener('click',()=>hide(false));row.append(a);list.append(row);
  }
  section.append(head,list);nav.append(section);
 }
 let previousOverflow='', isOpen=false, returnFocus=true;
 function restore(){
  if(!isOpen)return;
  isOpen=false;
  document.documentElement.style.overflow=previousOverflow;
  trigger.setAttribute('aria-expanded','false');
  if(returnFocus)trigger.focus({preventScroll:true});
 }
 function hide(restoreFocus=true){
  returnFocus=restoreFocus;
  if(typeof dialog.close==='function')dialog.close();
  else{dialog.removeAttribute('open');restore();}
 }
 trigger.addEventListener('click',()=>{
  if(isOpen)return;
  returnFocus=true;previousOverflow=document.documentElement.style.overflow;
  if(typeof dialog.showModal==='function')dialog.showModal();
  else dialog.setAttribute('open','');
  isOpen=true;document.documentElement.style.overflow='hidden';
  trigger.setAttribute('aria-expanded','true');close.focus();
 });
 close.addEventListener('click',()=>hide());
 dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX>dialog.getBoundingClientRect().right)hide();});
 dialog.addEventListener('close',restore);
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'&&typeof dialog.showModal!=='function')hide();});
 window.addEventListener('hashchange',()=>{
  for(const a of nav.querySelectorAll('a')){
   const u=new URL(a.href);
   if(normal(u.pathname)===normal(location.pathname)&&u.hash===location.hash)a.setAttribute('aria-current',u.hash?'location':'page');
   else a.removeAttribute('aria-current');
  }
 });
 document.body.prepend(host);
})();
