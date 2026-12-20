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
 :host{display:block;font:16px/1.4 Arial,Helvetica,sans-serif; color:#f9f3fb; color-scheme:dark}
 :host([home]){height:0}
 *{box-sizing:border-box}
 .bar{position:relative;z-index:8980;height:62px;background:#110d17;border-bottom:1px solid #32293d}
 :host([home]) .bar{position:fixed;left:0;top:0;height:auto;border:0;background:transparent}
 .trigger,.close{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:7px 12px;border:1px solid #695676;border-radius:9px;background:#1d1527;color:#f9f3fb;font:700 14px/1.15 Arial,Helvetica,sans-serif;cursor:pointer}
 .trigger{margin:8px 0 8px max(12px,env(safe-area-inset-left));box-shadow:0 4px 16px #0005}
 .bar svg{width:18px;height:18px;flex:0 0 auto}
 button:hover,a:hover{border-color:#c899e6;color:#fff}
 button:focus-visible,a:focus-visible{outline:2px solid #f3cfff;outline-offset:2px}
 dialog{padding:0;border:0;border-inline-end:1px solid #49375a;color:#f9f3fb;background:linear-gradient(150deg,#251832,#120e19 55%,#0c0911);position:fixed;inset:0 auto 0 0;margin:0;width:min(355px,calc(100vw - 28px));max-width:none;height:100vh;height:100dvh;max-height:none;overflow:auto;overscroll-behavior:contain;box-shadow:18px 0 58px #0007;z-index:9999}
 dialog:not([open]){display:none}
 dialog[open]{animation:studio-menu-in .19s ease-out}
 dialog::backdrop{background:#060409a8}
 @keyframes studio-menu-in{from{transform:translateX(-100%)}to{transform:translateX(0)}}
 .inner{min-height:100%;padding:max(17px,env(safe-area-inset-top)) 17px max(18px,env(safe-area-inset-bottom))}
 header{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:17px}
 header p{margin:0 0 2px;color:#d9acd9;font-size:12px;font-weight:800;letter-spacing:.09em}
 h2,h3{margin:0}h2{font-size:23px;letter-spacing:-.04em}h3{font-size:12px;letter-spacing:.11em;text-transform:uppercase;color:#cfb6da}
 .close{width:42px;padding:5px;font-size:22px}
 .links section{padding:8px 0 12px;border-top:1px solid #3d3049}
 ul{padding:0;margin:4px 0 0;list-style:none}
 li a{display:flex;align-items:center;min-height:42px;padding:7px 9px;border:1px solid transparent;border-radius:7px;color:#f8eefb;text-decoration:none;font:600 15px/1.25 Arial,Helvetica,sans-serif}
 li a:hover{background:#2b1d37}
 li a[aria-current]{background:#34233f;color:#f2cbfc;border-color:#624b70}
 @media (max-width:380px){:host([home]) .trigger{gap:5px;padding-inline:8px}.trigger svg{width:16px}}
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
