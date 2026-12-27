
(function(){
  const mode=document.getElementById('mode'), display=document.getElementById('mode-status'), background=document.getElementById('background-style');
  const theme=document.getElementById('theme'), custom=document.getElementById('custom-accent'), toggle=document.getElementById('appearance-toggle'), panel=document.getElementById('appearance-panel'), system=matchMedia('(prefers-color-scheme: dark)');
  const presets={green:'#5df49f',amber:'#ffc257',red:'#ff6575',blue:'#63b5ff',violet:'#bc9aff'};
  const defaultPrefs={theme:'dark',accent:'green',custom:'#5df49f',effects:'auto',background:'both'};
  let prefs={...defaultPrefs};
  try{const saved=JSON.parse(localStorage.getItem('lonewolf-appearance-v2')||'{}');if(['dark','light','system'].includes(saved.theme))prefs.theme=saved.theme;if(Object.prototype.hasOwnProperty.call(presets,saved.accent)||saved.accent==='custom')prefs.accent=saved.accent;if(/^#[0-9a-f]{6}$/i.test(saved.custom))prefs.custom=saved.custom;if(['auto','motion','lite'].includes(saved.effects))prefs.effects=saved.effects;if(['both','matrix','wave','none'].includes(saved.background))prefs.background=saved.background;}catch{}
  function save(){try{localStorage.setItem('lonewolf-appearance-v2',JSON.stringify(prefs))}catch{}}
  function rgb(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16))}
  function hex(a){return '#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
  function luminance(a){return a.reduce((n,x,i)=>{const v=x/255;return n+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))},0)}
  function contrast(a,b){let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
  function readable(a,light){const background=rgb(light?'#e3ebf3':'#172437'), target=light?0:255;for(let n=0;n<=100;n++){const c=a.map(v=>Math.round(v+(target-v)*n/100));if(contrast(c,background)>=4.5)return c}return [target,target,target]}
  function applyTheme(){
    let actual=prefs.theme==='system'?(system.matches?'dark':'light'):prefs.theme, chosen=prefs.accent==='custom'?prefs.custom:presets[prefs.accent];
    let color=readable(rgb(chosen),actual==='light'), value=hex(color), ink=contrast(color,[0,0,0])>contrast(color,[255,255,255])?'#000000':'#ffffff';
    document.documentElement.dataset.theme=actual;
    const root=document.documentElement.style;root.setProperty('--accent',value);root.setProperty('--accent-ink',ink);root.setProperty('--accent-soft',value+'24');root.setProperty('--accent-border',value+'85');
    theme.value=prefs.theme;custom.value=prefs.custom;mode.value=prefs.effects;background.value=prefs.background;document.documentElement.dataset.background=prefs.background;document.dispatchEvent(new Event('lonewolf-appearance'));
    document.querySelectorAll('.swatch').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.accent===prefs.accent)));
    document.querySelector('.custom-color').dataset.selected=String(prefs.accent==='custom');
    const name=prefs.accent[0].toUpperCase()+prefs.accent.slice(1);document.getElementById('accent-status').textContent=name+' · '+chosen.toUpperCase()+(value.toLowerCase()!==chosen.toLowerCase()?' · adjusted for contrast':'');
  }
  toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))});
  theme.addEventListener('change',()=>{prefs.theme=theme.value;applyTheme();save()});
  document.querySelectorAll('.swatch').forEach(el=>el.addEventListener('click',()=>{prefs.accent=el.dataset.accent;applyTheme();save()}));
  custom.addEventListener('input',()=>{prefs.accent='custom';prefs.custom=custom.value;applyTheme();save()});
  custom.addEventListener('change',()=>{prefs.accent='custom';prefs.custom=custom.value;applyTheme();save()});
  document.getElementById('reset-theme').addEventListener('click',()=>{prefs={...defaultPrefs};document.documentElement.removeAttribute('data-performance-limited');applyTheme();apply();save()});
  system.addEventListener?.('change',applyTheme);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&!document.getElementById('command-dialog')?.open){panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus()}});

  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), desktop=matchMedia('(min-width: 900px) and (pointer: fine)');
  const connection=navigator.connection;
  const capable=()=>desktop.matches && (navigator.hardwareConcurrency||0)>=4 && (navigator.deviceMemory===undefined||navigator.deviceMemory>=4) && !(connection&&(connection.saveData||/^(slow-2g|2g|3g)$/.test(connection.effectiveType)));
  function apply(){
    const limited=document.documentElement.dataset.performanceLimited==='true';
    const animate=!reduced.matches && !limited && !connection?.saveData && (mode.value==='motion'||(mode.value==='auto'&&capable()));
    document.documentElement.classList.toggle('motion',animate);
    if(display)display.textContent='Rendering: '+(animate?'Motion':'Lite')+(reduced.matches?' (reduced motion)':limited?' (performance fallback)':'');
    if(!display){const status=document.getElementById('background-status');if(status)status.textContent=animate?'Effects enabled on home':'Optimized static view'}
    document.dispatchEvent(new Event('lonewolf-effects'));
  }
  function network(){const online=navigator.onLine;document.documentElement.classList.toggle('net-off',!online);const n=document.getElementById('network-status');if(n)n.textContent=online?'Network connected':'Offline';}
  function pause(){document.documentElement.classList.toggle('paused',document.hidden||!visible)}
  let visible=true;
  if('IntersectionObserver' in window&&document.querySelector('.terminal')){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;pause()},{threshold:0.1}).observe(document.querySelector('.terminal'))}
  mode.addEventListener('change',()=>{prefs.effects=mode.value;document.documentElement.removeAttribute('data-performance-limited');apply();save()});
  background.addEventListener('change',()=>{prefs.background=background.value;document.documentElement.dataset.background=prefs.background;document.dispatchEvent(new Event('lonewolf-appearance'));save()});
  document.addEventListener('lonewolf-performance-fallback',apply);[reduced,desktop].forEach(q=>q.addEventListener?.('change',apply));connection?.addEventListener?.('change',apply);document.addEventListener('visibilitychange',pause);window.addEventListener('online',network);window.addEventListener('offline',network);applyTheme();apply();network();pause();
})();


(()=>{
 const cards=[...document.querySelectorAll('#project-grid .project-card')], filters=[...document.querySelectorAll('.project-filter')], count=document.getElementById('project-count');
 function setFilter(value){
   let shown=0;
   cards.forEach(card=>{const show=value==='all'||(value==='featured'&&card.dataset.featured==='true')||card.dataset.category===value;card.hidden=!show;if(show)shown++});
   filters.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===value)));
   if(count)count.textContent=shown+' of '+cards.length+' projects';
 }
 filters.forEach(btn=>btn.addEventListener('click',()=>setFilter(btn.dataset.filter)));
 if(count)setFilter('all');
 // Preserve old links from the previous single-page release.
 const oldPageRoutes={'#projects':'projects.html','#skills':'skills.html','#journey':'about.html','#reports':'blog.html','#contact':'contact.html'};
 const homePage=document.body.classList.contains('home-page');
 function followHash(){
   let hash=location.hash;
   if(homePage&&(oldPageRoutes[hash]||hash.startsWith('#project-'))){
     location.replace(oldPageRoutes[hash]||'projects.html'+hash);return;
   }
   if(hash.startsWith('#project-')){
     const target=document.getElementById(hash.slice(1));
     if(target?.classList.contains('project-card')){setFilter('all');target.querySelector('details').open=true;target.scrollIntoView({block:'start'});}
   }
 }
 window.addEventListener('hashchange',followHash);followHash();
 const dialog=document.getElementById('command-dialog'), open=document.getElementById('command-open'), close=document.getElementById('command-close'), field=document.getElementById('command-input'), results=document.getElementById('command-results'), resultCount=document.getElementById('command-count');
 const items=[
 {label:'Home',desc:'Introduction / homepage',kind:'Page',href:'index.html',keywords:'portfolio lonewolf nafees'},
 {label:'Signal terrain',desc:'Our digital landscape and future assistant space',kind:'Page',href:'index.html#terrain',keywords:'wave dots matrix visual assistant guide'},
 {label:'Projects',desc:'Browse selected work and filter all eight projects',kind:'Page',href:'projects.html',keywords:'portfolio project case study work'},
 {label:'Skills',desc:'Tools, technologies and practical security',kind:'Page',href:'skills.html',keywords:'soc security python linux digital forensics autopsy wireshark network skills'},
 {label:'Career timeline',desc:'Education, qualifications and experience',kind:'Page',href:'about.html#journey',keywords:'about degree job education employment'},
 {label:'Field reports',desc:'Security articles and learning notes',kind:'Page',href:'blog.html',keywords:'blog articles writing passwords passphrase security password hacker'},
 {label:'Contact',desc:'Internships, collaboration and contact options',kind:'Page',href:'contact.html',keywords:'email job recruiter'},
 {label:'Download CV',desc:'Open the current public CV',kind:'File',href:'Assests/Nafees_Nazar_CV.pdf',keywords:'resume pdf curriculum vitae'},
 {label:'Full profile',desc:'Detailed biography and professional experience',kind:'Page',href:'about.html',keywords:'about education experience'},
 {label:'Contact email',desc:'Open the contact page and prepare an email',kind:'Page',href:'contact.html',keywords:'contact email recruiter'},
 {label:'Password security article',desc:'Read the published field report',kind:'Page',href:'episode-1.html',keywords:'password passphrase cyber security article blog'},
 {label:'Appearance',desc:'Change accent, light/dark mode or effects',kind:'Action',action:'appearance',keywords:'theme color settings motion lite personal'},
 ...[{"label": "BlissCore", "desc": "Sales, customer credit and backup workflows for a retail business, built with Python and Flask.", "kind": "Project", "href": "projects.html#project-blisscore", "keywords": " Python  Flask  Excel  development programming software", "project": true}, {"label": "Wireshark Analysis", "desc": "Packet inspection, protocol analysis and investigation of suspicious network activity in lab captures.", "kind": "Project", "href": "projects.html#project-wireshark", "keywords": " Wireshark  PCAP  TCP/IP  security digital forensics investigation defense blue team", "project": true}, {"label": "BASE ALPHA", "desc": "Independent control center with a local Worker backend, persistent settings and owner-access prototype.", "kind": "Project", "href": "projects.html#project-base-alpha", "keywords": " Cloudflare  D1  Access control  development programming software", "project": true}, {"label": "Digital Forensic Investigation", "desc": "Disk imaging, integrity checks, file-system examination and evidence reporting.", "kind": "Project", "href": "projects.html#project-forensics", "keywords": " Autopsy  SHA-256  RAW / E01  security digital forensics investigation defense blue team", "project": true}, {"label": "Hack The Box", "desc": "Hands-on security exercises and structured service analysis in authorized Hack The Box labs.", "kind": "Project", "href": "projects.html#project-htb", "keywords": " HTB  Nmap  Kali  linux ctf lab challenges", "project": true}, {"label": "OverTheWire Bandit", "desc": "Command-line problem solving, permissions, encoding and access boundaries.", "kind": "Project", "href": "projects.html#project-bandit", "keywords": " Linux CLI  SSH  Bash  linux ctf lab challenges", "project": true}, {"label": "Project ZARA", "desc": "Personal Python-based assistant concept for local automation and daily tasks.", "kind": "Project", "href": "projects.html#project-zara", "keywords": " Python  Automation  Local AI  development programming software", "project": true}, {"label": "Kali Operator Station", "desc": "Configured a dual-boot Linux security workstation and study environment.", "kind": "Project", "href": "projects.html#project-kali", "keywords": " Kali Linux  ZSH  Conky  linux ctf lab challenges", "project": true}]
 ];
 let current=[];
 function search(){
   const terms=field.value.toLowerCase().replace(/^\//,'').trim().split(/\s+/).filter(Boolean);
   current=items.filter(x=>terms.every(t=>(x.label+' '+x.desc+' '+x.kind+' '+x.keywords).toLowerCase().includes(t)));
   results.replaceChildren();
   current.forEach((item,index)=>{let btn=document.createElement('button');btn.type='button';btn.className='command-result';let main=document.createElement('span');let title=document.createElement('strong');title.textContent=item.label;let desc=document.createElement('small');desc.textContent=item.desc;main.append(title,desc);let kind=document.createElement('span');kind.className='kind';kind.textContent=item.kind;btn.append(main,kind);btn.addEventListener('click',()=>navigate(item));results.append(btn)});
   if(!current.length){const empty=document.createElement('div');empty.className='command-empty';empty.textContent='No matches. Try another keyword.';results.append(empty)}
   resultCount.textContent=current.length+' result'+(current.length===1?'':'s');
 }
 function show(){if(dialog.open)return;dialog.showModal();field.value='';search();field.focus()}
 function navigate(item){
   dialog.close();
   if(item.action==='appearance'){const toggle=document.getElementById('appearance-toggle');if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();toggle.focus();return}
   const destination=new URL(item.href,location.href);
   const here=new URL(location.href);
   if(destination.pathname!==here.pathname){location.href=destination.href;return}
   if(destination.hash){
     const target=document.getElementById(destination.hash.slice(1));
     if(target){
       if(item.project){setFilter('all');target.querySelector('details').open=true}
       location.hash=destination.hash;
       target.setAttribute('tabindex','-1');target.scrollIntoView({block:'start'});target.focus({preventScroll:true});return;
     }
   }
   location.href=destination.href;
 }
 open.addEventListener('click',show);document.getElementById('terrain-search')?.addEventListener('click',show);close.addEventListener('click',()=>dialog.close());field.addEventListener('input',search);
 
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(dialog.open)dialog.close();else show()}});
 dialog.addEventListener('keydown',e=>{
   let buttons=[...results.querySelectorAll('button')],i=buttons.indexOf(document.activeElement);
   if(e.key==='ArrowDown'){e.preventDefault();if(buttons.length)buttons[(i+1)%buttons.length].focus()}
   else if(e.key==='ArrowUp'){e.preventDefault();if(i<=0)field.focus();else buttons[i-1].focus()}
   else if(e.key==='Enter'&&document.activeElement===field&&current.length){e.preventDefault();navigate(current[0])}
 });
})();

