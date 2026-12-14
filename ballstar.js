/* Ball Star — challenge XP pour les sports de raquette et de combat (MesAppsEPS Élève).
   Une ligne par match dans la feuille « ballstar » du classeur de l'élève (base locale « EPSEleves » partagée avec le portail).
   Toute la progression (XP, niveau, défis, avatars) est recalculée à partir des matchs : réimporter une sauvegarde restaure tout. */
(function(){
const APP_ID='ballstar';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const N=v=>{const n=Number(v);return isFinite(n)?n:0};
const fileSafe=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w-]+/g,'_').replace(/^_+|_+$/g,'');
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const {AVATARS,NIVEAUX,avatarSVG,badgeSVG,logoSVG,syncAvatars}=window.BSART;

/* ───────── Règles et réglages (lecture seule côté élève) ─────────
   Les réglages ne se modifient que dans l'interface prof (BallStar_Prof). L'élève peut seulement importer
   le fichier de réglages produit par son professeur : un fichier modifié à la main est refusé (code de contrôle). */
const R_=window.BSRULES,{ACTS,DEFIS,calcXP,isWin,isOk,nbObs}=R_;
const CFG_KEY='BALLSTAR_CONFIG',CFG_SHEET=R_.CFG_SHEET;
function loadCfg(){try{const o=JSON.parse(ls.get(CFG_KEY)||'null');if(o&&o.cfg&&o.code&&o.code===R_.signe(o.cfg))return R_.clean(o.cfg)}catch(e){}return R_.clean(R_.DEF)}
let CFG=loadCfg();
const saveCfg=()=>ls.set(CFG_KEY,JSON.stringify({cfg:CFG,code:R_.signe(CFG)}));
const levelOf=xp=>R_.levelOf(CFG,xp);
function state(rows){syncAvatars(CFG);const p=R_.progression(CFG,rows);p.unlocked=new Set(AVATARS.filter(a=>a.defi?p.defis.find(d=>d.id===a.defi).done:a.legende!=null?p.etoiles>=CFG.legendes[a.legende]:a.niveau<=p.lvl).map(a=>a.id));return p}

/* ───────── Données élève ───────── */
let ME=null,ROWS=[],ST=state([]);
async function reload(){ME=window.ELEVE?await ELEVE.courant():null;
 ROWS=ME?((await ELEVE.donnees())[APP_ID]||[]):[];ST=state(ROWS);renderAll()}
const avKey=()=>'BALLSTAR_AVATAR_'+(ME?ME.id:'anon');
const starsOf=a=>a.defi?(ST.defis.find(d=>d.id===a.defi)||{}).etoiles||0:0;
const STARS=n=>'<span class="on">'+'★'.repeat(n)+'</span><span class="off">'+'★'.repeat(3-n)+'</span>';
function activeAvatar(){let id=ls.get(avKey());if(!id||!ST.unlocked.has(id))id='pixel';return AVATARS.find(a=>a.id===id)}

/* ───────── Interface : navigation ───────── */
const VIEWS=['vArene','vMatch','vDefis','vAvatars','vBilan','vLive'];
function go(v){VIEWS.forEach(x=>$('#'+x).hidden=x!==v);$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.go===v));
 if(v==='vMatch'){renderMatchForm();setMode()}window.scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});

function toast(msg,ko){const t=document.createElement('div');t.className='toast'+(ko?' ko':'');t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),3200)}
function modal(html,btns){return new Promise(res=>{const m=$('#modal');m.innerHTML=`<div class="modal"><div class="mbox">${html}<div class="row">${btns.map((b,i)=>`<button class="btn ${b.cls||''}" data-i="${i}">${b.t}</button>`).join('')}</div></div></div>`;
 m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{m.innerHTML='';res(btns[+b.dataset.i].v)})})}
function confetti(box){const c=document.createElement('div');c.className='confetti';const cols=['#ffe14a','#ff3df2','#8f5bff','#3dffa0','#fff'];
 for(let i=0;i<40;i++){const s=document.createElement('span');s.style.left=Math.random()*100+'%';s.style.background=cols[i%cols.length];s.style.animationDelay=(Math.random()*.6)+'s';c.appendChild(s)}box.appendChild(c)}

/* ───────── Arène ───────── */
function xpInfo(){const s=CFG.seuils,l=ST.lvl;if(l>=NIVEAUX.length-1)return{pct:100,txt:`${ST.xp} XP`,next:'Niveau maximum atteint : tu es une Star ⭐'};
 const a=N(s[l]),b=N(s[l+1]);return{pct:Math.max(2,Math.min(100,(ST.xp-a)/(b-a)*100)),txt:`${ST.xp} / ${b} XP`,next:`Encore ${b-ST.xp} XP pour passer ${NIVEAUX[l+1].nom}`}}
function obsItem(r,del){const act=ACTS.find(a=>a.n===r['Activité'])||{e:'🎮'};
 return `<div class="m obs"><span class="e" aria-hidden="true">👀</span><div class="t"><b>Observateur · ${esc(r['Joueur A'])} vs ${esc(r['Joueur B'])}</b><small>${esc(fmtDate(r.Date))} · ${act.e} ${esc(r['Activité']||'')} · ${N(r['Bonus A validés'])+N(r['Bonus B validés'])} bonus notés${r['Modifié']?' · ✏️ corrigé':''}</small></div>
 <div class="x"><span class="sc">${N(r['Score A'])} – ${N(r['Score B'])}</span><span class="xp">+${N(r['XP gagnée'])} XP</span><span class="acts"><button class="qr" data-reo="${esc(rk(r))}" title="Rouvrir le match en direct pour corriger">🔴 Rouvrir</button><button class="qr" data-qr="${esc(r['ID match'])}">📱 QR code</button>${del?`<button class="del" data-del="${esc(r.Date)}|${esc(r.Heure||'')}|" title="Supprimer">🗑️</button>`:''}</span></div></div>`}
const rk=r=>`${r.Type||''}|${r.Date}|${r.Heure||''}`;
function matchItem(r,del){if(R_.isObsRow(r))return obsItem(r,del);const win=isWin(r),act=ACTS.find(a=>a.n===r['Activité'])||{e:'🎮'};
 return `<div class="m ${win?'win':r['Résultat']==='Défaite'?'loss':''}"><span class="e" aria-hidden="true">${act.e}</span>
 <div class="t"><b>vs ${esc(r.Adversaire||'?')}</b><small>${esc(fmtDate(r.Date))} · ${esc(r['Résultat'])}${r.Observable?` · 🎯 ${nbObs(r)} × ${esc(r.Observable)}`:''}${r.Observateur?` · 👀 observé par ${esc(r.Observateur)}`:''}${r['Modifié']?' · ✏️ corrigé':''}</small></div>
 <div class="x"><span class="sc">${N(r['Mon score'])} – ${N(r['Score adversaire'])}</span><span class="xp">+${N(r['XP gagnée'])} XP</span><span class="acts"><button class="qr" data-edit="${esc(rk(r))}" title="Corriger ce match">✏️ Modifier</button>${del?`<button class="del" data-del="${esc(r.Date)}|${esc(r.Heure||'')}|${esc(r.Adversaire||'')}" title="Supprimer">🗑️</button>`:''}</span></div></div>`}
const fmtDate=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(d||''));return m?`${m[3]}/${m[2]}/${m[1]}`:String(d||'')};
function renderArene(){const a=activeAvatar(),x=xpInfo();
 $('#hero').innerHTML=`<div class="pic" data-go="vAvatars" title="Changer d'avatar">${avatarSVG(a,{k:'h',stars:starsOf(a)})}</div>
 <div class="info"><div class="nm">${esc(a.nom)}</div><div class="tt">${ME?esc(ME.prenom)+' · ':''}${esc(a.titre)}</div>
  <div class="lvl">${badgeSVG(ST.lvl,34)} ${NIVEAUX[ST.lvl].nom}</div>
  <div class="xpbar"><i id="xpFill"></i><b>${x.txt}</b></div><div class="xpnext">${x.next}</div></div>
 <div class="stats" style="grid-column:1/-1"><div class="stat"><b>${ST.n}</b><span>Matchs</span></div><div class="stat"><b>${ST.w}</b><span>Victoires</span></div><div class="stat"><b>${ST.l}</b><span>Défaites</span></div><div class="stat"><b>${ST.obs}</b><span>Bonus</span></div></div>`;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const f=$('#xpFill');if(f)f.style.width=x.pct+'%'}));
 const nd=ST.defis.filter(d=>d.etoiles<3).sort((p,q)=>q.v/q.cible-p.v/p.cible)[0];
 $('#nextDefi').innerHTML=nd?defiItem(nd):`<div class="empty">🏆 Tous les défis sont à 3 étoiles. Respect !</div>`;
 const last=ST.T.slice(-3).reverse();
 $('#lastMatchs').innerHTML=last.length?last.map(r=>matchItem(r)).join(''):`<div class="empty">Aucun match pour l'instant.<br>Touche <b>⚔️ Nouveau match</b> après ta première rencontre pour gagner tes premiers XP.</div>`;
 if(!ME)$('#lastMatchs').insertAdjacentHTML('afterbegin',`<div class="empty" style="margin-bottom:8px;border-color:var(--y)">👤 Identifie-toi pour enregistrer tes matchs et gagner de l'XP.<br><button class="btn" style="margin-top:8px" id="bIdent">S'identifier</button></div>`)}
function defiItem(d){const a=AVATARS.find(x=>x.defi===d.id),max=d.etoiles>=3;
 return `<div class="defi ${d.done?'done':''}"><div class="pic">${avatarSVG(a,{locked:!d.done,k:'d',stars:d.etoiles})}</div><div><b>${esc(d.nom)} <span class="stars" aria-label="${d.etoiles} étoile(s) sur 3">${STARS(d.etoiles)}</span></b>
 <small>${max?'Défi terminé : 3 étoiles !':`${d.etoiles?'Étoile suivante':'1re étoile (avatar '+esc(a.nom)+')'} : ${esc(d.texte)}`}</small>
 <div class="pbar"><i style="width:${Math.min(100,Math.round(d.v/d.cible*100))}%"></i></div>
 <small class="pal">${d.paliers.map((n,i)=>`<span class="${d.etoiles>i?'on':''}">${'★'.repeat(i+1)} ${n}</span>`).join('')}<span class="cur">${Math.min(d.v,d.cible)} / ${d.cible}</span></small></div></div>`}

/* ───────── Match ───────── */
const F={act:null,nObs:0,obsSel:'',mode:'post',ob:['',''],fmt:'score',dur:Math.min(5400,Math.max(10,parseInt(ls.get('BS_FMT_DUR'))||300)),cible:Math.min(99,Math.max(0,parseInt(ls.get('BS_FMT_CIBLE'))||0))};
/* ───────── Match au temps : minuteur (compte à rebours) à durée programmable ─────────
   v2.9 : plus de chronomètre ; durée libre (min + s, 10 s à 90 min) ; au score : score à atteindre (vide = libre).
   État {mode:'down', dur:secondes, acc:ms déjà écoulées, since:horodatage de départ ou null}. Il survit à un rechargement.
   (mode 'up' reste lu pour un direct commencé avec une version précédente.) */
const durTxt=d=>{const m=Math.floor(d/60),x=d%60;return(m?m+' min':'')+(x?(m?' ':'')+x+' s':'')||'0 s'};
const dureeMin=d=>Math.round(d/60*100)/100;
const chrEcoule=c=>c.acc+(c.since?Date.now()-c.since:0);
const mmss=ms=>{const t=Math.max(0,Math.round(ms/1000));return`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`};
const chrAff=c=>c.mode==='down'?mmss(c.dur*1000-chrEcoule(c)):mmss(chrEcoule(c));
let audioCtx=null;function bip(n){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();for(let i=0;i<n;i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+i*.35;
 o.type='square';o.frequency.value=i%2?660:880;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.3)}}catch(e){}
 try{navigator.vibrate&&navigator.vibrate([300,120,300,120,500])}catch(e){}}
/* Affiche un chrono dans `el` ; save() mémorise l'état ; fin() est appelé quand le minuteur arrive à zéro. */
function chronoUI(el,c,save,fin){if(el._tk)clearInterval(el._tk);let tk=null;
 const draw=()=>{const done=c.mode==='down'&&chrEcoule(c)>=c.dur*1000,run=!!c.since;
  el.innerHTML=`<div class="chrono ${done?'fini':''} ${run?'run':''}"><div class="chl">${c.mode==='down'?'⏳ Minuteur · '+mmss(c.dur*1000):'⏱️ Chronomètre'}</div><div class="cht" aria-live="off">${done?'00:00':chrAff(c)}</div>
   ${done?'<div class="chf">⏰ Temps écoulé !</div>':''}<div class="row chb"><button type="button" class="btn ${run?'g':''}" data-ch="go" ${done?'disabled':''}>${done?'⏰ Terminé':run?'⏸ Pause':chrEcoule(c)?'▶️ Reprendre':'▶️ Démarrer'}</button><button type="button" class="btn g" data-ch="raz">↺ Remettre à zéro</button></div></div>`;
  el.querySelector('[data-ch=go]').onclick=()=>{if(done)return;bip(0);if(c.since){c.acc=chrEcoule(c);c.since=null}else c.since=Date.now();save();draw();keepAwake(!!c.since||!!LIVE)};
  el.querySelector('[data-ch=raz]').onclick=()=>{c.acc=0;c.since=null;c.sonne=false;save();draw()}};
 const tick=()=>{if(!el.isConnected||el.hidden){clearInterval(tk);tk=null;return}
  if(c.since&&c.mode==='down'&&chrEcoule(c)>=c.dur*1000){c.acc=c.dur*1000;c.since=null;save();draw();if(!c.sonne){c.sonne=true;save();bip(6);fin&&fin()}return}
  const t=el.querySelector('.cht');if(t&&c.since)t.textContent=chrAff(c)};
 draw();tk=el._tk=setInterval(tick,250);return{draw}}
function renderFmt(){$$('#mFmt button').forEach(b=>b.classList.toggle('on',b.dataset.f===F.fmt));$('#fmtTemps').hidden=F.fmt!=='temps';$('#fmtScore').hidden=F.fmt!=='score';
 const mi=$('#mDurMin'),se=$('#mDurSec'),ci=$('#mCible'),ae=document.activeElement;
 if(ae!==mi)mi.value=Math.floor(F.dur/60);if(ae!==se)se.value=String(F.dur%60).padStart(2,'0');if(ae!==ci)ci.value=F.cible||'';
 $('#chrNote').textContent=`Le minuteur sonne au bout de ${durTxt(F.dur)}${F.mode==='live'?' : tu pourras alors terminer le match.':'.'}`;
 $('#cibleNote').textContent=F.cible?`Le match se termine dès qu'un joueur atteint ${F.cible} point${F.cible>1?'s':''}${F.mode==='live'?' : on te proposera alors de le terminer.':'.'}`:'Laisse vide pour un match sans score à atteindre.';
 const pc=$('#postChrono');pc.hidden=!(F.mode==='post'&&F.fmt==='temps');
 if(!pc.hidden){if(!F.c||(F.c.dur!==F.dur&&!chrEcoule(F.c)))F.c={mode:'down',dur:F.dur,acc:0,since:null};
  chronoUI(pc,F.c,()=>{},()=>toast('⏰ Temps écoulé : entre le score du match.'))}}
function setDur(d){F.dur=Math.min(5400,Math.max(10,Math.round(d)||10));ls.set('BS_FMT_DUR',String(F.dur));if(F.c&&!chrEcoule(F.c))F.c=null;renderFmt()}
function setCible(c){c=Math.round(c)||0;F.cible=c<=0?0:Math.min(99,c);ls.set('BS_FMT_CIBLE',String(F.cible));renderFmt()}
$('#mFmt').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;F.fmt=b.dataset.f;renderFmt()};
$('#fmtTemps').onclick=e=>{const b=e.target.closest('[data-dd]');if(b)setDur(F.dur+ +b.dataset.dd)};
$('#fmtScore').onclick=e=>{const b=e.target.closest('[data-dc]');if(b)setCible((F.cible||(+b.dataset.dc>0?0:1))+ +b.dataset.dc)};
const lireDur=()=>setDur((parseInt($('#mDurMin').value)||0)*60+(parseInt($('#mDurSec').value)||0));
$('#mDurMin').onchange=lireDur;$('#mDurSec').onchange=lireDur;
$('#mCible').onchange=()=>setCible(parseInt($('#mCible').value)||0);
const fmtChamps=c=>F.fmt==='temps'&&c?{Format:'Au temps',Chrono:'Minuteur','Durée prévue (min)':dureeMin(c.dur),'Temps joué':mmss(chrEcoule(c))}:{Format:'Au score',...(F.cible?{'Score à atteindre':F.cible}:{})};
function lastAct(){const r=ST.R[ST.R.length-1];return r&&ACTS.some(a=>a.n===r['Activité'])?r['Activité']:ACTS[0].n}
function renderMatchForm(){if(!F.act)F.act=lastAct();
 $('#mAct').innerHTML=ACTS.map(a=>`<button type="button" class="chip ${a.n===F.act?'on':''}" data-act="${esc(a.n)}"><span class="e">${a.e}</span>${esc(a.n)}</button>`).join('');
 const advs=[...new Set([...ST.R.map(r=>r.Adversaire),...ST.O.flatMap(r=>[r['Joueur A'],r['Joueur B']])].filter(Boolean))];$('#advList').innerHTML=advs.map(a=>`<option value="${esc(a)}">`).join('');
 const c=CFG.acts[F.act];
 if(c.impose){$('#mObsZone').innerHTML=`<div class="lock">🔒 ${esc(c.impose)}<small>Bonus BallStar fixé par ton professeur</small></div>`}
 else{const opts=c.obs.map(o=>`<option ${o===F.obsSel?'selected':''}>${esc(o)}</option>`).join('');
  const autre=F.obsSel&&!c.obs.includes(F.obsSel);
  $('#mObsZone').innerHTML=`<select id="mObs" aria-label="Choisir mon bonus BallStar"><option value="">— Choisis ton bonus BallStar —</option>${opts}<option value="__autre" ${autre?'selected':''}>✏️ Autre : je l'écris moi-même</option></select>
  <input type="text" id="mObsAutre" maxlength="80" placeholder="Écris ton bonus BallStar" ${autre?'':'hidden'} value="${autre?esc(F.obsSel):''}">`;
  $('#mObs').onchange=()=>{const v=$('#mObs').value;$('#mObsAutre').hidden=v!=='__autre';F.obsSel=v==='__autre'?$('#mObsAutre').value.trim():v;if(v==='__autre')$('#mObsAutre').focus();preview()};
  $('#mObsAutre').oninput=()=>{F.obsSel=$('#mObsAutre').value.trim();preview()}}
 [0,1].forEach(renderPick);
 $('#nObs').value=F.nObs;$('#nObsMax').textContent=`XP comptée jusqu'à ${CFG.xp.maxObs} bonus par match (${CFG.xp.bonus} XP chacun).`;
 preview()}
function renderPick(i){const c=CFG.acts[F.act],z=$('#o'+i+'Zone');
 if(c.impose){z.innerHTML=`<div class="lock">🔒 ${esc(c.impose)}<small>Bonus BallStar fixé par le professeur</small></div>`;return}
 const sel=F.ob[i],autre=sel&&!c.obs.includes(sel);
 z.innerHTML=`<select id="ob${i}" aria-label="Bonus BallStar du joueur ${i+1}"><option value="">— Choisis son bonus BallStar —</option>${c.obs.map(o=>`<option ${o===sel?'selected':''}>${esc(o)}</option>`).join('')}<option value="__autre" ${autre?'selected':''}>✏️ Autre : je l'écris</option></select>
 <input type="text" id="ob${i}Autre" maxlength="80" placeholder="Écris son bonus BallStar" ${autre?'':'hidden'} value="${autre?esc(sel):''}">`;
 $('#ob'+i).onchange=()=>{const v=$('#ob'+i).value;$('#ob'+i+'Autre').hidden=v!=='__autre';F.ob[i]=v==='__autre'?$('#ob'+i+'Autre').value.trim():v};
 $('#ob'+i+'Autre').oninput=()=>{F.ob[i]=$('#ob'+i+'Autre').value.trim()}}
function curObsP(i){const c=CFG.acts[F.act];return c.impose?{txt:c.impose,src:'Prof'}:{txt:F.ob[i],src:c.obs.includes(F.ob[i])?'Liste':'Observateur'}}
function curObs(){const c=CFG.acts[F.act];return c.impose?{txt:c.impose,src:'Prof'}:{txt:F.obsSel,src:c.obs.includes(F.obsSel)?'Liste':'Élève'}}
function scores(){return{me:Math.max(0,Math.round(N($('#sMe').value))),adv:Math.max(0,Math.round(N($('#sAdv').value)))}}
function preview(){const s=scores(),x=calcXP(CFG,s.me,s.adv,F.nObs);
 $('#advLb').textContent=$('#mAdv').value.trim()||'Adversaire';
 $('#mPrev').innerHTML=`<div>🎮 Match joué<span>+${x.match} XP</span></div><div class="${x.victoire?'':'off'}">🏆 Victoire<span>+${x.victoire} XP</span></div>
 <div class="${x.ecart?'':'off'}">📏 Écart au score (${x.diff} pt${x.diff>1?'s':''})<span>+${x.ecart} XP</span></div><div class="${x.bonus?'':'off'}">🎯 Bonus BallStar validés (${x.compte}${x.nObs>x.compte?` comptés sur ${x.nObs}`:''} × ${CFG.xp.bonus} XP)<span>+${x.bonus} XP</span></div>
 <div class="tot">Total<span>+${x.total} XP</span></div>`}
$('#mAct').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;F.act=b.dataset.act;F.obsSel='';F.ob=['',''];renderMatchForm()});
$$('[data-s]').forEach(b=>b.onclick=()=>{const i=b.dataset.s==='me'?$('#sMe'):$('#sAdv');i.value=Math.max(0,N(i.value)+N(b.dataset.d));preview()});
['#sMe','#sAdv','#mAdv'].forEach(s=>$(s).addEventListener('input',preview));
$$('[data-o]').forEach(b=>b.onclick=()=>{F.nObs=Math.max(0,Math.min(99,F.nObs+N(b.dataset.o)));$('#nObs').value=F.nObs;preview()});
$('#nObs').addEventListener('input',()=>{F.nObs=Math.max(0,Math.min(99,Math.round(N($('#nObs').value))));preview()});
$('#mMode').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;F.mode=b.dataset.m;setMode()};
function setMode(){$$('#mMode button').forEach(b=>b.classList.toggle('on',b.dataset.m===F.mode));
 renderFmt();$('#postZone').hidden=F.mode!=='post';$('#liveZone').hidden=F.mode!=='live';$('#postSetup').hidden=F.mode!=='post';$('#liveSetup').hidden=F.mode!=='live';$('#mErr').textContent='';
 const st=$$('#vMatch .step');if(st[1])st[1].innerHTML=`<i>2</i> ${F.mode==='live'?'Pendant le match':'Après le match'}`;if(st[0])st[0].innerHTML=`<i>1</i> ${F.mode==='live'?'Le match que tu observes':'Avant le match'}`}

/* Enregistre un match (saisi après coup ou en direct) puis lance les animations. */
const errM=t=>{$('#mErr').textContent=t;toast(t,true);return null};
async function needMe(){if(!ME&&window.ELEVE){ELEVE.changer();await ELEVE.demander();await reload()}return !!ME}
async function saveMatch(m){const x=calcXP(CFG,m.me,m.ad,m.nObs),before=ST,st=stamp();
 const xpCum=before.xp+x.total,lvlAfter=levelOf(xpCum);
 const row={Date:m.date||st.date,Heure:m.heure||st.heure,
  'Activité':m.act,Adversaire:m.adv,'Mon score':m.me,'Score adversaire':m.ad,'Résultat':x.win?'Victoire':x.nul?'Égalité':'Défaite','Écart':x.diff,
  Observable:m.obs,'Origine observable':m.src,'Observables validés':m.nObs,'Observable réussi':m.nObs>0?'Oui':'Non',Saisie:m.saisie,
  'XP match':x.match,'XP victoire':x.victoire,'XP écart':x.ecart,'XP bonus':x.bonus,'XP gagnée':x.total,'XP cumulée':xpCum,Niveau:NIVEAUX[lvlAfter].nom,'Réglages':R_.codeCourt(CFG),...(m.extra||{})};
 try{const ok=await ELEVE.enregistrer(APP_ID,row);if(!ok)return errM("Identifie-toi pour enregistrer ton match.")}catch(e){return errM("Enregistrement impossible : "+(e.message||e))}
 await reload();return{before,x}}
function checkPrep(){const adv=$('#mAdv').value.trim(),o=curObs();
 if(!adv)return errM("Indique le nom de ton adversaire.");if(!o.txt)return errM('Choisis ton bonus BallStar (étape 1).');return{adv,o}}

$('#mSave').onclick=async()=>{$('#mErr').textContent='';const pr=checkPrep();if(!pr)return;const s=scores();
 if(s.me===0&&s.adv===0)return errM('Entre le score du match.');
 if(!await needMe())return errM("Identifie-toi pour enregistrer ton match.");
 const r=await saveMatch({act:F.act,adv:pr.adv,me:s.me,ad:s.adv,nObs:F.nObs,obs:pr.o.txt,src:pr.o.src,saisie:'Après le match',extra:fmtChamps(F.c)});if(!r)return;F.c=null;
 $('#sMe').value=0;$('#sAdv').value=0;$('#mAdv').value='';F.nObs=0;
 go('vArene');celebrate(r.before,ST,r.x.total)};

/* ───────── Mode direct : l'élève OBSERVE un match entre deux autres joueurs ─────────
   L'observateur ne joue pas : le match ne compte pas dans ses propres matchs.
   Il gagne de l'XP d'observateur (ligne « Observation » de son historique), et les deux joueurs
   récupèrent leur match avec le QR code affiché à la fin (ou le prof l'attribue en important le fichier de l'observateur). */
const LIVE_KEY=()=>'BALLSTAR_LIVE_'+(ME?ME.id:'anon');
let LIVE=null,wake=null;
const saveLive=()=>ls.set(LIVE_KEY(),LIVE?JSON.stringify(LIVE):'');
function fly(txt,sub,cls){$$('.xpfly').forEach(e=>e.remove());const f=document.createElement('div');f.className='xpfly'+(cls?' '+cls:'');f.innerHTML=`${esc(txt)}${sub?`<small>${esc(sub)}</small>`:''}`;document.body.appendChild(f);setTimeout(()=>f.remove(),1600)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function keepAwake(on){try{if(on&&'wakeLock' in navigator&&!wake)wake=await navigator.wakeLock.request('screen');if(!on&&wake){await wake.release();wake=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&LIVE){wake=null;keepAwake(true)}});
const meName=()=>ME?`${ME.prenom} ${String(ME.nom).toUpperCase()}`:'';
const isMe=n=>ME&&[R_.norm(ME.prenom+ME.nom),R_.norm(ME.nom+ME.prenom)].includes(R_.norm(n));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return{date:`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`,heure:`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`}};
$('#lStart').onclick=async()=>{$('#mErr').textContent='';
 const n=[0,1].map(i=>$('#p'+i).value.trim()),o=[0,1].map(i=>curObsP(i));
 if(!n[0]||!n[1])return errM('Indique le nom des deux joueurs.');
 if(R_.norm(n[0])===R_.norm(n[1]))return errM('Les deux joueurs doivent être différents.');
 if(!await needMe())return errM("Identifie-toi (l'observateur) avant de lancer le direct.");
 if(n.some(isMe))return errM("L'observateur ne peut pas être l'un des joueurs : observe un match entre deux camarades.");
 if(o.some(x=>!x.txt))return errM('Choisis le bonus BallStar de chaque joueur.');
 LIVE={id:newId(),act:F.act,p:n.map((nm,i)=>({n:nm,obs:o[i].txt,src:o[i].src,s:0,b:0})),hist:[],t:Date.now(),fmt:F.fmt,c:F.fmt==='temps'?{mode:'down',dur:F.dur,acc:0,since:null}:null,cible:F.fmt==='score'?F.cible:0};saveLive();openLive(true)};
function openLive(first){document.body.classList.add('live');go('vLive');renderLive();keepAwake(true);
 const lc=$('#liveChrono');lc.hidden=!(LIVE&&LIVE.c);if(LIVE&&LIVE.c)chronoUI(lc,LIVE.c,saveLive,async()=>{if(!LIVE)return;const v=await modal('<h2>⏰ Temps écoulé !</h2><p>Le minuteur est arrivé à zéro. Termine le match pour enregistrer le score.</p>',[{t:'🏁 Fin du match',v:1},{t:'Continuer',v:0,cls:'g'}]);if(v)$('#lEnd').click()});
 if(first)setTimeout(()=>fly(`+${CFG.xp.obsMatch} XP`,'Match observé'),350)}
const cnt=b=>Math.min(b,CFG.xp.maxObs);
const obsXPlive=L=>CFG.xp.obsMatch+CFG.xp.obsBonus*(cnt(L.p[0].b)+cnt(L.p[1].b));
const pXP=(L,i)=>calcXP(CFG,L.p[i].s,L.p[1-i].s,L.p[i].b);
function renderLive(bump){if(!LIVE)return;const L=LIVE,a=activeAvatar();
 $('#lQuit').textContent=L.reo?'✖ Annuler les corrections':'✖ Abandonner le direct';$('#vLive .onair').textContent=L.reo?'✏️ CORRECTION':'● EN DIRECT';
 const act=ACTS.find(z=>z.n===L.act)||{e:'🎮'};$('#lAct').textContent=`${act.e} ${L.act}`;
 $('#lAva').innerHTML=avatarSVG(a,{k:'lv',stars:starsOf(a)});$('#lName').textContent=`${ME?ME.prenom:''} observe`;
 $('#lObsRule').textContent=`+${CFG.xp.obsMatch} XP le match · +${CFG.xp.obsBonus} XP par bonus noté`;
 const x=$('#lXP');x.textContent='+'+obsXPlive(L);if(bump){x.classList.remove('bump');void x.offsetWidth;x.classList.add('bump')}
 [0,1].forEach(i=>{const P=L.p[i];$('#lN'+i).textContent=P.n;$('#lS'+i).textContent=P.s;$('#lO'+i).textContent=P.obs;
  $('#lX'+i).textContent='+'+(CFG.xp.joue+cnt(P.b)*CFG.xp.bonus);
  $('#lC'+i).textContent=`${P.b} réussi${P.b>1?'s':''} · ${cnt(P.b)}/${CFG.xp.maxObs} en XP`;
  $$('#vLive .lp')[i].classList.toggle('lead',P.s>L.p[1-i].s)});
 const [A,B]=L.p,lead=A.s===B.s?null:(A.s>B.s?A:B);
 $('#lHint').textContent=(lead?`${lead.n} mène : la victoire lui rapporterait +${CFG.xp.victoire} XP`:`Égalité ${A.s} – ${B.s}`)+(L.cible?` · 🎯 en ${L.cible} point${L.cible>1?'s':''}`:'')}
function act(t){if(!LIVE)return;const i=+t[1];LIVE.hist.push(t);
 if(t[0]==='s'){LIVE.p[i].s++;pop('#lS'+i);if(LIVE.cible&&LIVE.p[i].s>=LIVE.cible&&!LIVE.cibleVue)setTimeout(cibleAtteinte,400,i)}
 else{LIVE.p[i].b++;const P=LIVE.p[i];
  if(P.b<=CFG.xp.maxObs)fly(`+${CFG.xp.bonus} XP`,`${P.n} · +${CFG.xp.obsBonus} pour toi`);else fly('Bonus !',`${P.n} : déjà ${CFG.xp.maxObs} comptés en XP`,'small')}
 saveLive();renderLive(t[0]==='b')}
async function cibleAtteinte(i){if(!LIVE||LIVE.cibleVue)return;LIVE.cibleVue=true;saveLive();bip(3);
 const v=await modal(`<h2>🏆 Score atteint !</h2><p>${esc(LIVE.p[i].n)} a atteint ${LIVE.cible} point${LIVE.cible>1?'s':''}. Termine le match pour l'enregistrer.</p>`,[{t:'🏁 Fin du match',v:1},{t:'Continuer',v:0,cls:'g'}]);if(v)$('#lEnd').click()}
function pop(sel){const e=$(sel);e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}
$$('#vLive [data-pt]').forEach(b=>b.onclick=()=>act('s'+b.dataset.pt));
$$('#vLive [data-bonus]').forEach(b=>b.onclick=()=>act('b'+b.dataset.bonus));
$$('#vLive [data-minus]').forEach(b=>b.onclick=()=>{if(!LIVE)return;const i=+b.dataset.minus;if(LIVE.p[i].s>0){LIVE.p[i].s--;if(LIVE.cibleVue&&Math.max(LIVE.p[0].s,LIVE.p[1].s)<LIVE.cible)LIVE.cibleVue=false;const k=LIVE.hist.lastIndexOf('s'+i);if(k>=0)LIVE.hist.splice(k,1)}saveLive();renderLive()});
$('#lUndo').onclick=()=>{if(!LIVE||!LIVE.hist.length)return toast('Rien à annuler.');const t=LIVE.hist.pop(),i=+t[1];
 if(t[0]==='s')LIVE.p[i].s--;else LIVE.p[i].b--;saveLive();renderLive(t[0]==='b');toast(t[0]==='b'?`Dernier bonus de ${LIVE.p[i].n} annulé`:`Dernier point de ${LIVE.p[i].n} annulé`)};
function closeLive(){LIVE=null;saveLive();keepAwake(false);document.body.classList.remove('live')}
$('#lQuit').onclick=async()=>{const reo=LIVE&&LIVE.reo;const v=await modal(reo?'<h2>Annuler les corrections ?</h2><p>Le match garde le score et les bonus enregistrés avant.</p>':'<h2>Abandonner le direct ?</h2><p>Le match observé ne sera pas enregistré : personne ne gagne d\'XP.</p>',[{t:reo?'Annuler les corrections':'Abandonner',v:1,cls:'r'},{t:reo?'Continuer à corriger':'Continuer le match',v:0,cls:'g'}]);
 if(v){closeLive();if(reo){go('vBilan')}else{go('vMatch');setMode()}}};
$('#lEnd').onclick=async()=>{const L=LIVE;if(!L)return;const [A,B]=L.p;if(!A.s&&!B.s)return toast('Le score est encore 0 – 0.',true);
 if(L.c&&L.c.since){L.c.acc=chrEcoule(L.c);L.c.since=null;saveLive()}
 const v=await modal(`<h2>🏁 Fin du match ?</h2>${L.c?`<p class="mut" style="margin:0">⏱️ Temps joué : ${mmss(chrEcoule(L.c))}</p>`:''}<p style="font-family:var(--fd);font-size:1.8rem;margin:6px 0">${A.s} – ${B.s}</p><p>${esc(A.n)} contre ${esc(B.n)}<br>Bonus BallStar : ${A.b} pour ${esc(A.n)}, ${B.b} pour ${esc(B.n)}</p>`,[{t:'Valider le match',v:1},{t:'Continuer',v:0,cls:'g'}]);
 if(!v)return;
 const w=A.s===B.s?null:(A.s>B.s?0:1);
 if(w!=null){const x=pXP(L,w);fly(`+${x.victoire+x.ecart} XP`,`Victoire de ${L.p[w].n}`);$('#lX'+w).textContent='+'+x.total;await wait(1400)}
 const old=L.reo?ROWS.find(x=>rk(x)===L.reo):null;
 const st=old?{date:old.Date,heure:old.Heure}:stamp(),before=ST,oxp=obsXPlive(L),xpCum=before.xp-(old?N(old['XP gagnée']):0)+oxp;
 const row={Type:'Observation',Date:st.date,Heure:st.heure,'ID match':L.id,'Activité':L.act,
  'Joueur A':A.n,'Joueur B':B.n,'Score A':A.s,'Score B':B.s,'Bonus A':A.obs,'Bonus B':B.obs,'Bonus A validés':A.b,'Bonus B validés':B.b,
  Saisie:'Observateur',...(L.c?{Format:'Au temps',Chrono:L.c.mode==='down'?'Minuteur':'Chronomètre',...(L.c.mode==='down'?{'Durée prévue (min)':dureeMin(L.c.dur)}:{}),'Temps joué':mmss(chrEcoule(L.c))}:(old&&old.Format?{}:{Format:'Au score',...(L.cible?{'Score à atteindre':L.cible}:{})})),'XP gagnée':oxp,'XP cumulée':xpCum,Niveau:NIVEAUX[levelOf(xpCum)].nom,'Réglages':R_.codeCourt(CFG)};
 if(old)row['Modifié']=horodate();
 try{if(old)await remplacerLigne(old,row);else{const ok=await ELEVE.enregistrer(APP_ID,row);if(!ok)throw new Error('élève non identifié')}}catch(e){toast("Le match n'a pas pu être enregistré. Le direct reste ouvert.",true);return}
 const gain=oxp-(old?N(old['XP gagnée']):0);
 closeLive();await reload();go('vArene');if(gain||!old){fly(`${gain>=0?'+':''}${gain} XP`,old?'Correction':'Observateur');await wait(1300)}else toast('Match corrigé ✔');
 await showQR(row,!!old);if(gain>0)celebrate(before,ST,gain,true)};
function resumeLive(){if(LIVE||!ME)return;try{const o=JSON.parse(ls.get(LIVE_KEY())||'null');if(o&&o.p){LIVE=o;openLive(false);toast('Direct en cours repris')}}catch(e){}}

/* ───────── QR code du match observé ───────── */
function codeOf(row){return R_.encodeMatch({id:row['ID match'],d:row.Date,h:String(row.Heure||'').slice(0,5),a:row['Activité'],o:meName(),oc:ME?ME.classe||'':'',
 p:[[row['Joueur A'],N(row['Score A']),row['Bonus A']||'',N(row['Bonus A validés'])],[row['Joueur B'],N(row['Score B']),row['Bonus B']||'',N(row['Bonus B validés'])]]},CFG)}
/* Marge blanche de 4 modules (norme QR) : indispensable pour les lecteurs anciens. */
function qrSVG(text){qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const q=qrcode(0,'M');q.addData(text,'Byte');q.make();return q.createSvgTag({cellSize:8,margin:4,scalable:true})}
function showQR(row,corrige){const code=codeOf(row);
 const P=[['A','B'],['B','A']].map(([a,b])=>({n:row['Joueur '+a],x:calcXP(CFG,row['Score '+a],row['Score '+b],row['Bonus '+a+' validés'])}));
 return modal(`<h2>📱 QR code du match</h2>${corrige||row['Modifié']?'<p class="tag wa" style="margin:2px 0 6px">✏️ Match corrigé : les joueurs qui avaient déjà scanné peuvent le rescanner pour mettre leur match à jour.</p>':''}<p style="margin:2px 0">${esc(row['Joueur A'])} ${N(row['Score A'])} – ${N(row['Score B'])} ${esc(row['Joueur B'])}</p>
 <div class="qrbox">${qrSVG(code)}</div>
 <p class="mut">Chaque joueur ouvre Ball Star : <b>Arène → 📷 Scanner un match observé</b>. Le match s'ajoute à son historique.</p><p class="mut" style="font-size:.78rem">💡 Lecture difficile ? Monte la luminosité de ton écran au maximum et éloigne un peu les téléphones.</p>
 <div class="qrsum">${P.map(p=>`<div>${esc(p.n)}<b>+${p.x.total} XP</b></div>`).join('')}</div>
 <p class="mut" style="font-size:.75rem">Tu pourras réafficher ce code depuis ton Bilan. Ton prof peut aussi attribuer le match aux joueurs en important ton fichier.</p>`,[{t:'Fermer',v:1}])}

/* ───────── Scanner un match observé (côté joueur) ───────── */
let scanStream=null,scanTimer=null;
function stopScan(){if(scanTimer)clearInterval(scanTimer);scanTimer=null;if(scanStream)scanStream.getTracks().forEach(t=>t.stop());scanStream=null}
function codeFrom(text){const t=String(text||'').trim();if(t.startsWith('B2~'))return t;const m=/[#&?]m=([\w-]+)/.exec(t);return m?m[1]:t}
$('#aScan').onclick=async()=>{if(!await needMe())return toast("Identifie-toi d'abord pour récupérer ton match.",true);
 const done=modal(`<div class="scan"><h2>📷 Scanner un match</h2><video id="scanV" playsinline muted></video><p class="mut" id="scanMsg">Vise le QR code affiché sur le téléphone de l'observateur.</p>
  <button class="btn g" id="scanPhoto" type="button">🖼️ Utiliser une photo du QR code</button></div>`,[{t:'Fermer',v:0,cls:'g'}]);
 $('#scanPhoto').onclick=()=>$('#qrPhoto').click();
 try{scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});const v=$('#scanV');v.srcObject=scanStream;await v.play();
  const det='BarcodeDetector' in window?new BarcodeDetector({formats:['qr_code']}):null,cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
  scanTimer=setInterval(async()=>{if(!v.videoWidth)return;let txt=null;
   try{if(det){const r=await det.detect(v);if(r[0])txt=r[0].rawValue}else{const k=Math.min(1,800/Math.max(v.videoWidth,v.videoHeight));cv.width=v.videoWidth*k;cv.height=v.videoHeight*k;cx.drawImage(v,0,0,cv.width,cv.height);const d=cx.getImageData(0,0,cv.width,cv.height);const r=jsQR(d.data,d.width,d.height,{inversionAttempts:'attemptBoth'});if(r)txt=r.data}}catch(e){}
   if(txt){stopScan();$('#modal').innerHTML='';importMatch(codeFrom(txt))}},250)}
 catch(e){const m=$('#scanMsg');if(m)m.textContent="La caméra n'est pas accessible. Autorise-la dans le navigateur, ou prends le QR code en photo et choisis « Utiliser une photo »."}
 await done;stopScan()};
$('#qrPhoto').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;stopScan();$('#modal').innerHTML='';
 try{const img=await createImageBitmap(f);let r=null;
  for(const max of [1200,800,1800,500]){const cv=document.createElement('canvas'),k=Math.min(1,max/Math.max(img.width,img.height));cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);
   const cx=cv.getContext('2d');cx.drawImage(img,0,0,cv.width,cv.height);const d=cx.getImageData(0,0,cv.width,cv.height);r=jsQR(d.data,d.width,d.height,{inversionAttempts:'attemptBoth'});if(r)break}
  if(!r)throw new Error('aucun QR code trouvé sur la photo');importMatch(codeFrom(r.data))}catch(x){toast('Photo illisible : '+(x.message||x),true)}};
async function importMatch(code){if(/^EPS-BS1/.test(String(code||'').trim()))return reglagesRecus(code);let m;try{m=R_.decodeMatch(code,CFG)}catch(x){return toast('QR code refusé : '+x.message,true)}
 if(!await needMe())return toast("Identifie-toi pour récupérer ton match.",true);
 const ex=ROWS.find(r=>r['ID match']===m.id&&!R_.isObsRow(r));
 if(ex){const P=m.p.find(p=>R_.norm(p[0])!==R_.norm(ex.Adversaire))||m.p[0],O=m.p.find(p=>p!==P)||m.p[1];
  if(N(ex['Mon score'])===P[1]&&N(ex['Score adversaire'])===O[1]&&nbObs(ex)===P[3])return toast('Ce match est déjà dans ton historique.',true);
  const v=await modal(`<h2>✏️ Match corrigé</h2><p>L'observateur a corrigé ce match.</p><p style="font-family:var(--fd);font-size:1.3rem">Avant : ${N(ex['Mon score'])} – ${N(ex['Score adversaire'])} · 🎯${nbObs(ex)}<br>Maintenant : ${P[1]} – ${O[1]} · 🎯${P[3]}</p>`,[{t:'Mettre à jour',v:1},{t:'Annuler',v:0,cls:'g'}]);if(!v)return;
  const x=calcXP(CFG,P[1],O[1],P[3]),before=ST;
  await remplacerLigne(ex,{...ex,'Mon score':P[1],'Score adversaire':O[1],'Résultat':x.win?'Victoire':x.nul?'Égalité':'Défaite','Écart':x.diff,'Observables validés':P[3],'Observable réussi':P[3]>0?'Oui':'Non',
   'XP match':x.match,'XP victoire':x.victoire,'XP écart':x.ecart,'XP bonus':x.bonus,'XP gagnée':x.total,'Modifié':horodate()});
  const d=x.total-N(ex['XP gagnée']);toast('Match mis à jour ✔');if(d)fly(`${d>0?'+':''}${d} XP`,'Correction');if(d>0)celebrate(before,ST,d,true);return}
 if(isMe(m.o))return toast("Tu étais l'observateur de ce match : il est déjà dans ton historique.",true);
 const cand=[0,1].filter(i=>isMe(m.p[i][0])||R_.norm(m.p[i][0])===R_.norm(ME.prenom));
 const v=await modal(`<h2>📥 Match observé</h2><p style="font-family:var(--fd);font-size:1.4rem;margin:6px 0">${esc(m.p[0][0])} ${m.p[0][1]} – ${m.p[1][1]} ${esc(m.p[1][0])}</p>
  <p class="mut">${esc(m.a)} · ${esc(fmtDate(m.d))} · observé par ${esc(m.o)}</p><p><b>Quel joueur es-tu ?</b></p>`,
  [...[0,1].map(i=>({t:esc(m.p[i][0])+(cand.length===1&&cand[0]===i?' ✔':''),v:'p'+i,cls:cand.length===1&&cand[0]!==i?'g':''})),{t:'Annuler',v:'',cls:'g'}]);
 if(!v)return;const i=+v[1],P=m.p[i],O=m.p[1-i];
 if(!isMe(P[0])&&!(R_.norm(P[0])===R_.norm(ME.prenom))){const ok=await modal(`<h2>C'est bien toi ?</h2><p>L'observateur a noté « ${esc(P[0])} », mais tu es identifié comme ${esc(meName())}.</p>`,[{t:"Oui, c'est moi",v:1},{t:'Annuler',v:0,cls:'g'}]);if(!ok)return}
 const r=await saveMatch({act:m.a,adv:O[0],me:P[1],ad:O[1],nObs:P[3],obs:P[2],src:'Observateur',saisie:'Direct (observé)',date:m.d,heure:(m.h||'00:00')+':00',extra:{'ID match':m.id,Observateur:m.o}});
 if(!r)return;go('vArene');celebrate(r.before,ST,r.x.total)}

async function celebrate(before,after,gain,quiet){if(!quiet){fly(`+${gain} XP`);await wait(1300)}else await wait(300);
 if(after.lvl>before.lvl){const a=AVATARS.find(v=>v.niveau===after.lvl);
  await showUnlock(`${badgeSVG(after.lvl,70)}<h2>Niveau ${NIVEAUX[after.lvl].nom} !</h2>`,a,`Tu débloques l'avatar <b>${esc(a.nom)}</b>, ${esc(a.titre.toLowerCase())}.`)}
 for(const d of after.defis){const b=before.defis.find(x=>x.id===d.id);if(d.etoiles<=b.etoiles)continue;const a=AVATARS.find(v=>v.defi===d.id);
  await showUnlock(`<h2>${esc(d.nom)}</h2><p class="stars big">${STARS(d.etoiles)}</p><p style="margin:0;font-weight:800">${esc(d.textes[d.etoiles-1])}</p>`,a,
   b.etoiles===0?`Nouvel avatar : <b>${esc(a.nom)}</b>`:`<b>${esc(a.nom)}</b> gagne sa ${d.etoiles===2?'2e':'3e'} étoile !`,d.etoiles)}
 for(const a of AVATARS.filter(v=>v.legende!=null&&after.unlocked.has(v.id)&&!before.unlocked.has(v.id)))
  await showUnlock(`<h2>Avatar légendaire !</h2><p style="margin:0;font-weight:800">${CFG.legendes[a.legende]} étoiles de défis gagnées</p>`,a,`<b>${esc(a.nom)}</b> rejoint ta collection.`)}
async function showUnlock(head,a,txt,stars){const p=modal(`${head}<div class="bigava"><div class="rays"></div>${avatarSVG(a,{k:'u',stars:stars||0})}</div><p>${txt}</p>`,[{t:'Le choisir',v:'pick'},{t:'Plus tard',v:'',cls:'g'}]);
 confetti($('#modal .mbox'));if(await p==='pick'){ls.set(avKey(),a.id);renderAll()}}

/* ───────── Défis & niveaux ───────── */
function renderDefis(){const s=CFG.seuils;
 $('#lvlList').innerHTML=NIVEAUX.map((n,i)=>{const a=AVATARS.find(v=>v.niveau===i),done=ST.lvl>=i;
  return `<div class="defi ${done?'done':''}"><div class="pic">${avatarSVG(a,{locked:!done,k:'l'})}</div><div><div class="lvl">${badgeSVG(i,28)} ${n.nom}</div><small>${i===0?'Niveau de départ':`À partir de ${N(s[i])} XP`} · avatar ${esc(a.nom)}</small>
  ${i>0?`<div class="pbar"><i style="width:${Math.min(100,Math.round(ST.xp/N(s[i])*100))}%"></i></div>`:''}</div></div>`}).join('');
 $('#defiList').innerHTML=ST.defis.map(defiItem).join('')}

/* ───────── Avatars ───────── */
function renderAvatars(){const act=activeAvatar().id;$('#avCount').textContent=`${ST.unlocked.size} / ${AVATARS.length}`;
 $('#avGrid').innerHTML=AVATARS.map(a=>{const ok=ST.unlocked.has(a.id),how=a.defi?(ST.defis.find(d=>d.id===a.defi)||{}).textes[0]:a.legende!=null?`Légendaire : ${CFG.legendes[a.legende]} étoiles de défis (tu en as ${ST.etoiles})`:(a.niveau===0?'Avatar de départ':'Niveau '+NIVEAUX[a.niveau].nom);
  return `<div class="acard ${ok?'':'lk'} ${a.id===act?'on':''}" ${ok?`data-av="${a.id}" role="button" tabindex="0"`:''}>${avatarSVG(a,{locked:!ok,k:'g',stars:starsOf(a)})}${ok?'':'<span class="lkic" aria-hidden="true">🔒</span>'}<b>${ok?esc(a.nom):'???'}${ok&&a.defi?` <span class="stars">${STARS(starsOf(a))}</span>`:''}</b><small>${ok?esc(a.titre):esc(how)}</small></div>`}).join('')}
$('#avGrid').addEventListener('click',e=>{const c=e.target.closest('[data-av]');if(!c)return;ls.set(avKey(),c.dataset.av);renderAll();toast(`${AVATARS.find(a=>a.id===c.dataset.av).nom} est ton avatar actif`)});
$('#avGrid').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const c=e.target.closest('[data-av]');if(c){e.preventDefault();c.click()}}});

/* ───────── Bilan ───────── */
function renderBilan(){const R=ST.R,pc=(a,b)=>b?Math.round(a/b*100)+'%':'–';
 $('#bStats').innerHTML=`<div class="stat"><b>${ST.xp}</b><span>XP totale</span></div><div class="stat"><b>${ST.n}</b><span>Matchs</span></div><div class="stat"><b>${pc(ST.w,ST.n)}</b><span>Victoires</span></div><div class="stat"><b>${ST.obs}</b><span>Bonus</span></div>`;
const ob=$('#bObsv');if(ob)ob.innerHTML=ST.O.length?`👀 ${ST.O.length} match${ST.O.length>1?'s':''} observé${ST.O.length>1?'s':''} · +${ST.xpObs} XP d'observateur`:'';
 const byAct=ACTS.map(a=>{const L=R.filter(r=>r['Activité']===a.n);return{a,n:L.length,w:L.filter(isWin).length,l:L.filter(r=>r['Résultat']==='Défaite').length,xp:L.reduce((s,r)=>s+N(r['XP gagnée']),0)}}).filter(x=>x.n);
 $('#bAct').innerHTML=byAct.length?`<table><thead><tr><th>Activité</th><th style="text-align:right">Matchs</th><th style="text-align:right">V</th><th style="text-align:right">D</th><th style="text-align:right">XP</th></tr></thead><tbody>${byAct.map(x=>`<tr><td>${x.a.e} ${esc(x.a.n)}</td><td class="n">${x.n}</td><td class="n">${x.w}</td><td class="n">${x.l}</td><td class="n">${x.xp}</td></tr>`).join('')}</tbody></table>`:`<div class="empty">Pas encore de match.</div>`;
 const obs={};R.forEach(r=>{const k=r.Observable||'—';(obs[k]=obs[k]||{n:0,ok:0}).n++;obs[k].ok+=nbObs(r)});
 const ok=Object.entries(obs).sort((a,b)=>b[1].n-a[1].n);
 $('#bObs').innerHTML=ok.length?`<table><thead><tr><th>Bonus BallStar</th><th style="text-align:right">Matchs</th><th style="text-align:right">Validés</th><th style="text-align:right">Moyenne</th></tr></thead><tbody>${ok.map(([k,v])=>`<tr><td>${esc(k)}</td><td class="n">${v.n}</td><td class="n">${v.ok}</td><td class="n"><span class="pct">${(v.ok/v.n).toFixed(1).replace('.',',')}</span></td></tr>`).join('')}</tbody></table>`:`<div class="empty">Pas encore de bonus BallStar.</div>`;
 $('#bHist').innerHTML=ST.T.length?[...ST.T].reverse().map(r=>matchItem(r,true)).join(''):`<div class="empty">Ton historique apparaîtra ici.</div>`}
/* Boutons des matchs (Arène et Bilan) : QR code, rouvrir un match observé, modifier un match joué */
async function actionsMatch(e){const q=e.target.closest('[data-qr]');if(q){const r=ROWS.find(x=>x['ID match']===q.dataset.qr&&R_.isObsRow(x));if(r)showQR(r);return true}
 const o=e.target.closest('[data-reo]');if(o){const r=ROWS.find(x=>rk(x)===o.dataset.reo);if(r)rouvrirObservation(r);return true}
 const m=e.target.closest('[data-edit]');if(m){const r=ROWS.find(x=>rk(x)===m.dataset.edit);if(r)modifierMatch(r);return true}return false}
$('#lastMatchs').addEventListener('click',actionsMatch);
$('#bHist').addEventListener('click',async e=>{if(await actionsMatch(e))return;
 const b=e.target.closest('[data-del]');if(!b||!ME)return;
 const [d,h,a]=b.dataset.del.split('|');
 const v=await modal(`<h2>Supprimer ce match ?</h2><p>Match du ${esc(fmtDate(d))}${a?' contre '+esc(a):' (observateur)'}. L'XP de ce match sera retirée.</p>`,[{t:'Supprimer',v:1,cls:'r'},{t:'Annuler',v:0,cls:'g'}]);if(!v)return;
 const i=ROWS.findIndex(r=>String(r.Date)===d&&String(r.Heure||'')===h&&String(r.Adversaire||'')===a);if(i<0)return;
 const rest=ROWS.filter((_,j)=>j!==i);
 if(rest.length)await EPS.setExt(APP_ID,ME.id,{lignes:rest});else await ELEVE.effacerApp(APP_ID);
 await reload();toast('Match supprimé')});

const horodate=()=>{const t=stamp();return t.date+' '+t.heure};
async function remplacerLigne(old,neu){const i=ROWS.indexOf(old);if(i<0)throw new Error('match introuvable');const L=ROWS.slice();L[i]=neu;await EPS.setExt(APP_ID,ME.id,{lignes:L});await reload()}
/* Corriger un match joué (saisi après coup ou reçu par QR) : score, bonus, adversaire. L'XP est recalculée. */
async function modifierMatch(r){if(!ME)return;const val={adv:r.Adversaire||'',me:N(r['Mon score']),ad:N(r['Score adversaire']),n:nbObs(r)};
 const p=modal(`<h2>✏️ Modifier le match</h2><p class="mut" style="margin:0 0 8px">${esc(fmtDate(r.Date))} · ${esc(r['Activité']||'')}${r.Observateur?` · observé par ${esc(r.Observateur)}`:''}</p>
  <div style="text-align:left"><label class="f" for="eAdv">Adversaire</label><input type="text" id="eAdv" maxlength="60" value="${esc(val.adv)}">
  <div class="grid3" style="grid-template-columns:1fr 1fr 1fr;gap:8px"><label class="f">Mon score<input type="number" id="eMe" min="0" max="999" inputmode="numeric" value="${val.me}"></label><label class="f">Adversaire<input type="number" id="eAd" min="0" max="999" inputmode="numeric" value="${val.ad}"></label><label class="f">Bonus validés<input type="number" id="eN" min="0" max="99" inputmode="numeric" value="${val.n}"></label></div>
  <p class="prev" id="ePrev" style="margin-top:10px"></p></div>`,[{t:'💾 Enregistrer',v:'ok'},{t:'Annuler',v:'',cls:'g'}]);
 const prev=()=>{val.adv=$('#eAdv').value.trim();val.me=Math.max(0,Math.round(N($('#eMe').value)));val.ad=Math.max(0,Math.round(N($('#eAd').value)));val.n=Math.max(0,Math.min(99,Math.round(N($('#eN').value))));
  const x=calcXP(CFG,val.me,val.ad,val.n),d=x.total-N(r['XP gagnée']);$('#ePrev').innerHTML=`<div>XP du match<span>+${x.total} XP${d?` (${d>0?'+':''}${d})`:''}</span></div>`};
 ['#eAdv','#eMe','#eAd','#eN'].forEach(k=>$(k).addEventListener('input',prev));prev();
 if(await p!=='ok')return;if(!val.adv)return toast("Indique le nom de l'adversaire.",true);if(!val.me&&!val.ad)return toast('Le score ne peut pas être 0 – 0.',true);
 const x=calcXP(CFG,val.me,val.ad,val.n),before=ST,neu={...r,Adversaire:val.adv,'Mon score':val.me,'Score adversaire':val.ad,'Résultat':x.win?'Victoire':x.nul?'Égalité':'Défaite','Écart':x.diff,
  'Observables validés':val.n,'Observable réussi':val.n>0?'Oui':'Non','XP match':x.match,'XP victoire':x.victoire,'XP écart':x.ecart,'XP bonus':x.bonus,'XP gagnée':x.total,'Modifié':horodate()};
 try{await remplacerLigne(r,neu)}catch(e){return toast('Modification impossible : '+(e.message||e),true)}
 const d=x.total-N(r['XP gagnée']);toast('Match corrigé ✔');if(d)fly(`${d>0?'+':''}${d} XP`,'Correction');if(d>0)celebrate(before,ST,d,true)}
/* Rouvrir un match observé : l'écran du direct revient avec le score et les bonus enregistrés, pour corriger puis reproposer le QR code. */
function rouvrirObservation(r){if(!ME)return;if(LIVE)return toast('Un direct est déjà en cours.',true);
 LIVE={id:r['ID match'],act:r['Activité'],p:[['A','B'],['B','A']].map(([a])=>({n:r['Joueur '+a],obs:r['Bonus '+a]||'',src:'Observateur',s:N(r['Score '+a]),b:N(r['Bonus '+a+' validés'])})),hist:[],t:Date.now(),reo:rk(r)};
 saveLive();openLive(false);toast('Match rouvert : corrige le score ou les bonus, puis « Fin du match ».')}
/* ───────── Sauvegarde de la progression (.json) : matchs, matchs observés, règles du prof, avatar choisi ───────── */
const SAUV='BallStar-progression';
async function enregistrerFichier(blob,name){try{if(navigator.standalone&&navigator.canShare){const f=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return}}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
async function exporter(){if(!ME){toast("Identifie-toi d'abord.",true);return false}
 if(!ROWS.length){toast("Aucun match à sauvegarder pour l'instant.",true);return false}
 try{const o={format:SAUV,v:1,date:new Date().toISOString(),app:typeof APP_VERSION!=='undefined'?APP_VERSION:'',eleve:{nom:ME.nom,prenom:ME.prenom,classe:ME.classe||''},
   lignes:ROWS,reglages:{cfg:CFG,code:R_.signe(CFG)},avatar:ls.get(avKey())||'pixel'};
  const name=[fileSafe(ME.nom).toUpperCase(),fileSafe(ME.prenom),fileSafe(ME.classe)].filter(Boolean).join('_')+'_BallStar_'+stamp().date+'.json';
  await enregistrerFichier(new Blob([JSON.stringify(o)],{type:'application/json'}),name);try{ls.set('BALLSTAR_DERNIERE_SAUVEGARDE',String(Date.now()))}catch(e){}
  toast('💾 Progression sauvegardée : '+name);return true}catch(e){toast('Sauvegarde impossible : '+(e.message||e),true);return false}}
$('#bExport').onclick=exporter;

/* ───────── Restaurer une sauvegarde : progression Ball Star (.json), sauvegarde complète du portail (.json) ou fichier .xlsx ─────────
   Seuls les matchs Ball Star sont repris ; ils s'ajoutent à l'historique sans doublon (la version corrigée la plus récente l'emporte). */
const COLS_ID=['nom','prenom','nele','classe'];
async function lireSauvegarde(f){
 const debut=new Uint8Array(await f.slice(0,2).arrayBuffer());const zip=debut[0]===0x50&&debut[1]===0x4B; /* .xlsx = archive ZIP « PK » */
 if(!zip){let o;try{o=JSON.parse(await f.text())}catch(e){throw new Error("ce fichier n'est ni une sauvegarde Ball Star (.json) ni un fichier .xlsx")}
  if(o&&o.format===SAUV&&Array.isArray(o.lignes))return{nom:(o.eleve||{}).nom||'',prenom:(o.eleve||{}).prenom||'',classe:(o.eleve||{}).classe||'',rows:o.lignes,autres:0,reglages:o.reglages,avatar:o.avatar,date:o.date};
  const L=o&&o.format==='EPSEleves-sauvegarde-complete'&&Array.isArray(o.eleves)?o.eleves:null;if(!L)throw new Error("ce fichier .json n'est pas une sauvegarde Ball Star");
  const cur=(()=>{try{return(o.stockage||{}).EPS_ELEVE_COURANT}catch(e){return null}})();
  const E=L.filter(e=>((e.ext||{})[APP_ID]||{}).lignes&&e.ext[APP_ID].lignes.length);if(!E.length)throw new Error('cette sauvegarde ne contient aucun match Ball Star');
  const e=E.find(x=>x.id===cur)||E[0];return{nom:e.nom,prenom:e.prenom,classe:e.classe||'',rows:e.ext[APP_ID].lignes,autres:E.length-1}}
 const sh=(await BSX.read(await f.arrayBuffer())).find(x=>R_.norm(x.name)===R_.norm(APP_ID));if(!sh||!sh.rows.length)throw new Error("ce fichier ne contient pas de feuille « ballstar »");
 const h=Array.from(sh.rows[0]||[],v=>v==null?'':String(v)),ix=k=>h.findIndex(c=>R_.norm(c)===k);const iN=ix('nom'),iP=ix('prenom'),iC=ix('classe');
 const par={};for(const r of sh.rows.slice(1)){if(!r)continue;const o={};h.forEach((c,i)=>{if(!c||COLS_ID.includes(R_.norm(c)))return;const v=r[i];if(v!==undefined&&v!==null&&v!=='')o[c]=typeof v==='string'?v.trim():v});
  if(!o.Date)continue;const k=[iN>=0?r[iN]:'',iP>=0?r[iP]:'',iC>=0?r[iC]:''].map(v=>String(v??'').trim()).join('|');(par[k]=par[k]||[]).push(o)}
 const K=Object.keys(par);if(!K.length)throw new Error('aucun match dans ce fichier');
 const k=K.find(x=>{const [n,p]=x.split('|');return ME&&isMe(p+n)})||K[0],[nom,prenom,classe]=k.split('|');return{nom,prenom,classe,rows:par[k],autres:K.length-1}}
$('#bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let s;
 try{s=await lireSauvegarde(f)}catch(x){return toast('Sauvegarde non reconnue : '+(x.message||x),true)}
 const qui=`${s.prenom} ${String(s.nom||'').toUpperCase()}`.trim()+(s.classe?' · '+s.classe:'');
 if(!ME){if(!s.nom||!s.prenom)return toast("Identifie-toi d'abord.",true);await ELEVE.definir({nom:s.nom,prenom:s.prenom,classe:s.classe});await reload()}
 else if(s.nom&&s.prenom&&!isMe(s.prenom+s.nom)){const v=await modal(`<h2>⚠️ Autre élève ?</h2><p>Cette sauvegarde est au nom de <b>${esc(qui)}</b>, mais tu es identifié comme <b>${esc(meName())}</b>.</p>`,
   [{t:'Importer dans ma fiche',v:'moi'},{t:`Passer sur ${esc(s.prenom)}`,v:'lui',cls:'g'},{t:'Annuler',v:'',cls:'g'}]);
  if(!v)return;if(v==='lui'){await ELEVE.definir({nom:s.nom,prenom:s.prenom,classe:s.classe});await reload()}}
 const m=new Map(ROWS.map(r=>[BSQR.cle(r),r]));let n=0,maj=0;
 for(const r of s.rows){const k=BSQR.cle(r),o=m.get(k);if(!o){m.set(k,r);n++}else if(String(r['Modifié']||'')>String(o['Modifié']||'')){m.set(k,r);maj++}}
 let regl=false;if(s.reglages&&s.reglages.cfg&&s.reglages.code===R_.signe(s.reglages.cfg)&&R_.isDefault(CFG)&&!R_.isDefault(s.reglages.cfg)){CFG=R_.clean(s.reglages.cfg);saveCfg();regl=true}
 if(s.avatar&&AVATARS.some(a=>a.id===s.avatar))ls.set(avKey(),s.avatar);
 if(!n&&!maj){if(regl){ST=state(ROWS);renderAll()}return modal(`<h2>📂 Sauvegarde</h2><p>Tous les matchs de cette sauvegarde sont déjà dans ton historique.${regl?' Les règles de ton professeur ont été reprises.':''}</p>`,[{t:'OK',v:1}])}
 const before=ST,L=[...m.values()].sort((a,b)=>(String(a.Date)+String(a.Heure||'')).localeCompare(String(b.Date)+String(b.Heure||'')));
 try{await EPS.setExt(APP_ID,ME.id,{lignes:L});await reload()}catch(x){return toast('Import impossible : '+(x.message||x),true)}
 await modal(`<h2>✅ Sauvegarde importée</h2><p>${n} match${n>1?'s':''} ajouté${n>1?'s':''}${maj?`, ${maj} mis à jour`:''} dans ton historique.${regl?' Les règles de ton professeur ont été reprises.':''}</p>${s.date?`<p class="mut">Sauvegarde du ${esc(new Date(s.date).toLocaleString('fr-FR'))}</p>`:''}${s.autres?`<p class="mut">Le fichier contenait d'autres élèves : seuls les matchs de ${esc(qui)} ont été repris.</p>`:''}`,[{t:'OK',v:1}]);
 go('vArene');const d=ST.xp-before.xp;if(d>0)celebrate(before,ST,d)};

/* ───────── Bilan de séance → QR code pour le professeur (comme les autres applis) ─────────
   Matchs et matchs observés d'une date ; plusieurs QR peu denses si la séance est chargée. L'XP est recalculée chez le prof. */
function qrSVGbilan(t){qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const q=qrcode(0,'L');q.addData(t,'Byte');q.make();return q.createSvgTag({cellSize:8,margin:4,scalable:true})}
$('#bQR').onclick=async()=>{if(!await needMe())return toast("Identifie-toi d'abord.",true);const D=BSQR.dates(ROWS);if(!D.length)return toast("Aucun match à envoyer pour l'instant.",true);
 let date=D[0],anim=null;const m=$('#modal');
 /* Bilan complet en un seul texte : s'il est long, une suite de petits QR défile automatiquement (le prof les recompose tout seul) */
 const draw=()=>{anim&&anim.stop();const parts=BSQR.encoderBilan(ME,date,ROWS,CFG,{tout:1}),t=parts[0],n=ROWS.filter(r=>String(r.Date)===date).length,code=QRT.pack(t);
  m.innerHTML=`<div class="modal"><div class="mbox qrbil"><h2>📱 Mon bilan</h2><p style="margin:2px 0">${esc(meName())}${ME.classe?' · '+esc(ME.classe):''}</p>
   <label class="f" for="bqD" style="text-align:left">Séance</label><select id="bqD">${D.map(d=>`<option value="${d}" ${d===date?'selected':''}>${esc(fmtDate(d))}${d===D[0]?' (la plus récente)':''}</option>`).join('')}</select>
   <p class="mut" style="margin:8px 0 0">${n} ligne${n>1?'s':''} (matchs joués et observés) · montre ce QR à ton professeur.</p>
   <div class="qrbox"></div>
   <details style="text-align:left;margin-top:8px"><summary>Code texte (si le professeur n'a pas de caméra)</summary><div class="qrcode-txt">${esc(code)}</div><button class="btn g" data-b="copy" style="margin-top:6px">Copier le code</button></details>
   <div class="row" style="margin-top:12px"><button class="btn g" data-b="close">Fermer</button></div></div></div>`;
  anim=QRT.mount(m.querySelector('.qrbox'),t,{taille:230,ms:1000});
  $('#bqD').onchange=e=>{date=e.target.value;draw()};
  m.querySelectorAll('[data-b]').forEach(b=>b.onclick=async()=>{const k=b.dataset.b;if(k==='close'){anim&&anim.stop();m.innerHTML=''}
   if(k==='copy'){try{await navigator.clipboard.writeText(code);b.textContent='✅ Copié'}catch(x){b.textContent='Copie impossible : sélectionne le code'}}})};
 draw()};

$('#bClear').onclick=async()=>{if(!ME)return toast("Aucune donnée : tu n'es pas identifié.",true);
 const v=await modal(`<h2>⚠️ Effacer Ball Star ?</h2><p>As-tu pensé à <b>sauvegarder ta progression</b> ? Effacer supprime définitivement tes matchs, ton XP et tes avatars Ball Star sur cet appareil.</p>`,
  [{t:'💾 Sauvegarder d\'abord',v:'exp'},{t:'Effacer',v:'del',cls:'r'},{t:'Annuler',v:'',cls:'g'}]);
 if(v==='exp'){await exporter();return}
 if(v==='del'){await ELEVE.effacerApp(APP_ID);ls.set(avKey(),'pixel');await reload();toast('Données Ball Star effacées')}};

/* ───────── Règles du jeu (lecture seule) & import des réglages du prof ───────── */
function reglesHTML(){const c=CFG,src=R_.isDefault(c)?'Réglages par défaut':'Réglages de ton professeur · code '+R_.codeCourt(c);
 return `<div class="regles"><h2>📜 Règles du jeu</h2><p class="mut">🔒 ${esc(src)}. Seul ton professeur peut les changer : ce sont les mêmes pour toute la classe.</p>
 <h3>Gagner de l'XP à chaque match</h3><div class="prev"><div>🎮 Match joué<span>+${c.xp.joue} XP</span></div><div>🏆 Victoire<span>+${c.xp.victoire} XP</span></div>
 ${c.ecart.map(e=>`<div>📏 Victoire avec ${e[0]} points d'écart ou plus<span>+${e[1]} XP</span></div>`).join('')}
 <div>🎯 Chaque bonus BallStar validé (${c.xp.maxObs} maximum par match)<span>+${c.xp.bonus} XP</span></div></div>
 <p class="mut" style="margin:6px 0 0">Pour l'écart, seul le palier le plus haut atteint compte.</p>
 <h3>Observer un match en direct</h3><div class="prev"><div>👀 Match observé (tu ne joues pas)<span>+${c.xp.obsMatch} XP</span></div><div>🎯 Chaque bonus noté pour un joueur (${c.xp.maxObs} max par joueur)<span>+${c.xp.obsBonus} XP</span></div></div>
 <p class="mut" style="margin:6px 0 0">Les joueurs récupèrent leur match en scannant le QR code de fin de match.</p>
 <h3>Niveaux</h3><div class="prev">${NIVEAUX.map((n,i)=>`<div><span class="lvl" style="font-size:1rem">${badgeSVG(i,22)} ${n.nom}</span><span>${i?c.seuils[i]+' XP':'départ'}</span></div>`).join('')}</div>
 <p class="mut" style="margin:6px 0 0">Chaque niveau débloque un avatar.</p>
 <h3>Défis spéciaux</h3><div class="prev">${ST.defis.map(d=>`<div style="display:block"><b>${esc(d.nom)}</b><br>${d.textes.map((t,i)=>`<small class="rl">${'★'.repeat(i+1)} ${esc(t)}</small>`).join('')}</div>`).join('')}</div>
 <p class="mut" style="margin:6px 0 0">La 1re étoile débloque l'avatar du défi, les suivantes ajoutent des étoiles dessus.</p>
 <h3>Avatars légendaires</h3><div class="prev">${AVATARS.filter(a=>a.legende!=null).map(a=>`<div><span>✨ ${esc(a.nom)}</span><span>${c.legendes[a.legende]} étoiles de défis</span></div>`).join('')}</div>
 <p class="mut" style="margin:6px 0 0">Tu as ${ST.etoiles} étoile${ST.etoiles>1?'s':''} sur ${ST.defis.length*3}.</p></div>`}
$('#aRegles').onclick=()=>modal(reglesHTML(),[{t:'OK',v:1}]);
/* Réglages du prof : par QR code (comme les autres applis) ou par le fichier .xlsx */
$('#aImp').onclick=async()=>{const v=await modal(`<h2>📥 Règles du professeur</h2><p>Ton professeur t'affiche un <b>QR code</b> (ou te donne un fichier .xlsx).</p>`,[{t:'📷 Scanner le QR du prof',v:'qr'},{t:'📄 Fichier .xlsx',v:'f',cls:'g'},{t:'Annuler',v:'',cls:'g'}]);
 if(v==='f')$('#cfgFile').click();if(v==='qr')QRT.scan('Scanner le QR « réglages » du professeur',reglagesRecus)};
function reglagesRecus(txt){if(/^B2~|#m=/.test(String(txt).trim()))return importMatch(codeFrom(txt));
 try{CFG=BSQR.decoderReglages(txt);saveCfg();ST=state(ROWS);renderAll();
  modal(`<h2>✅ Règles reçues</h2><p>Les réglages de ton professeur sont enregistrés (code ${esc(R_.codeCourt(CFG))}).</p>`,[{t:'Voir les règles',v:'r'},{t:'OK',v:'',cls:'g'}]).then(v=>{if(v)$('#aRegles').click()})}
 catch(x){toast('QR refusé : '+(x.message||x),true)}}
$('#cfgFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const sh=(await BSX.read(await f.arrayBuffer())).find(s=>R_.norm(s.name)===R_.norm(CFG_SHEET));if(!sh)throw new Error('ce n\'est pas un fichier de réglages Ball Star');
  const r=R_.depuisLignes(sh.rows);
  if(!r.valide){await modal(`<h2>⚠️ Réglages non reconnus</h2><p>Ce fichier n'a pas pu être vérifié (version ${esc(typeof APP_VERSION!=='undefined'?APP_VERSION:'')}).</p>
   <div class="prev" style="text-align:left"><div style="display:block">1. <b>Ferme complètement Ball Star et rouvre-la</b> avec du réseau pour récupérer la dernière version, puis réimporte le fichier.</div>
   <div style="display:block">2. Si ça ne marche toujours pas, demande à ton professeur le fichier d'origine : un fichier ouvert puis réenregistré dans un tableur (Excel, LibreOffice) peut être refusé.</div></div>`,[{t:'OK',v:1}]);return}
  CFG=r.cfg;saveCfg();ST=state(ROWS);renderAll();toast('Réglages du professeur importés ✔')}
 catch(x){toast('Fichier refusé : '+(x.message||x),true)}};

/* ───────── Rendu global & démarrage ───────── */
function renderAll(){renderArene();renderDefis();renderAvatars();renderBilan();if(!$('#vMatch').hidden)renderMatchForm()}
document.addEventListener('click',async e=>{if(e.target.id==='bIdent'&&window.ELEVE){ELEVE.changer();await ELEVE.demander();reload()}});
document.addEventListener('eleve-change',()=>reload());
(async()=>{try{if(window.ELEVE){ELEVE.bandeau($('#who'));await reload();if(!ME)await ELEVE.demander();await reload();resumeLive();const h=/[#&]m=([\w-]+)/.exec(location.hash);if(h){history.replaceState(null,'',location.pathname+location.search);importMatch(h[1])}}else renderAll()}catch(e){console.error(e);renderAll()}})();
if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.BALLSTAR_NO_SW)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
