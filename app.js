(()=>{
'use strict';
const $=id=>document.getElementById(id);
const COLORS=['#ee3c4d','#ff8b30','#f6c832','#27a96a','#2675e8'];
const NPC_TYPES=['A01','G01','A02','G02','A03','G03'];
const IDB_NAME='kmm-final-offline-v110';
const IDB_STORE='attempts';
const STATIC_CACHE='kmm-chung-ket-release-v1-1-2';
const CFG=window.KMM_CONFIG||{};
let bank=null,contestant=null,session=null,mode=null,cardOrder=[],soundOn=true,music=null,isDev=false,leaderboardReturnTo='loginScreen',serverProfile=null,currentCode='',submitInFlight=false,answerSending=false,idbDbPromise=null,idbSaveChain=Promise.resolve(),offlineReady=false,offlineLogin=false,voiceFiles=['./assets/audio/voice/voice_lv3_correct.ogg','./assets/audio/voice/voice_lv4_correct.ogg','./assets/audio/voice/voice_lv5_correct.ogg'];
let state='intro',last=0,elapsed=0,scroll=0,runT=0,phase='idle',phaseT=0,enemy=null,player={x:24,air:false,jumpY:0,startX:24,targetX:790,homeX:24},current=null,lastPersistAt=0,visibleScreen='loginScreen';
const W=960,H=540,GROUND=430,SCALE=3.25;
const ctx=$('game').getContext('2d'),actx=$('actors').getContext('2d');ctx.imageSmoothingEnabled=false;actx.imageSmoothingEnabled=false;
const spriteNames=['bg2','track','playerIdle0','playerIdle1','playerRun0','playerRun1','playerRun2','playerJump','A01a','A01b','A01dead','A02a','A02b','A02dead','A03a','A03b','A03dead','G01a','G01b','G01dead','G02a','G02b','G02dead','G03a','G03b','G03dead'];
const imgs={};for(const name of spriteNames){const im=new Image();im.src=`./assets/sprites/${name}.png`;imgs[name]=im;}
const SFX={click:'./assets/audio/sfx/ui_click.ogg',collision:'./assets/audio/sfx/npc_collision.ogg',squash:'./assets/audio/sfx/player_squash.ogg'};
const ENEMY_W=23*SCALE,ENEMY_H=31*SCALE;

function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function drawBg(){const bg=imgs.bg2,track=imgs.track;if(bg?.complete&&bg.naturalWidth){const h=GROUND,w=bg.naturalWidth*h/bg.naturalHeight,sx=(scroll*.22)%w;ctx.drawImage(bg,-sx,0,w,h);ctx.drawImage(bg,w-sx,0,w,h);}else rect(ctx,0,0,W,GROUND,'#1689d7');rect(ctx,0,GROUND,W,H-GROUND,'#123b4b');if(track?.complete&&track.naturalWidth){const h=110,w=track.naturalWidth*h/track.naturalHeight,sx=(scroll*.85)%w;ctx.drawImage(track,-sx,GROUND,w,h);ctx.drawImage(track,w-sx,GROUND,w,h);}else rect(ctx,0,GROUND,W,110,'#29634e');}
function playerWidth(){const im=imgs.playerJump||imgs.playerIdle0;return im?.naturalWidth?im.naturalWidth*SCALE:23*SCALE;}
function drawPlayer(){let key=player.air?'playerJump':['playerRun0','playerRun1','playerRun2'][Math.floor(runT*12)%3];if(state!=='playing'&&phase==='idle')key='playerIdle0';const im=imgs[key];if(!im?.complete||!im.naturalWidth)return;const h=im.naturalHeight*SCALE,w=im.naturalWidth*SCALE,y=GROUND-h-player.jumpY;actx.drawImage(im,player.x,y,w,h);}
function drawEnemy(){if(!enemy)return;const suffix=['defeatHold','fall','bounce','fade','dead'].includes(enemy.mode)?'dead':(Math.floor(runT*5)%2?'b':'a');const im=imgs[enemy.type+suffix];if(!im?.complete||!im.naturalWidth)return;const y=enemy.air?enemy.y:GROUND-ENEMY_H;actx.save();actx.globalAlpha=enemy.alpha??1;actx.drawImage(im,enemy.x,y,ENEMY_W,ENEMY_H);actx.restore();}
function renderScene(){ctx.clearRect(0,0,W,H);drawBg();actx.clearRect(0,0,W,H);drawEnemy();if(visibleScreen==='gameScreen')drawPlayer();}
function fmtTime(ms){const n=Math.max(0,Math.floor(ms/1000)),m=Math.floor(n/60),s=n%60;return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');}
function isPhoneLayout(){return document.documentElement.classList.contains('kmm-phone');}
function placeSoundButton(){
 const button=$('soundBtn'),stage=$('stage'),home=$('soundBtnHome');
 if(!button||!stage||!home)return;
 if(isPhoneLayout()){
  if(button.parentElement!==stage)stage.appendChild(button);
  button.classList.add('phone-sound-btn');
 }else{
  if(button.parentElement!==home)home.appendChild(button);
  button.classList.remove('phone-sound-btn');
 }
}
function updateVisualViewport(){
 const vv=window.visualViewport;
 const h=vv&&vv.height>0?vv.height:window.innerHeight;
 const w=vv&&vv.width>0?vv.width:window.innerWidth;
 document.documentElement.style.setProperty('--kmm-vh',`${Math.round(h*100)/100}px`);
 document.documentElement.style.setProperty('--kmm-vw',`${Math.round(w*100)/100}px`);
}
function readElapsed(){return session?Number(session.elapsedMs||0):0;}
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2200);}
function openLocalDb(){
 if(!('indexedDB' in window))return Promise.reject(new Error('INDEXEDDB_UNAVAILABLE'));
 if(!idbDbPromise)idbDbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open(IDB_NAME,1);
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(IDB_STORE))db.createObjectStore(IDB_STORE,{keyPath:'key'});};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('IDB_OPEN_FAILED'));
 });
 return idbDbPromise;
}
function idbGet(key){return openLocalDb().then(db=>new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,'readonly');const req=tx.objectStore(IDB_STORE).get(key);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);}));}
function idbPut(record){return openLocalDb().then(db=>new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,'readwrite');tx.objectStore(IDB_STORE).put(record);tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error||new Error('IDB_WRITE_FAILED'));tx.onabort=()=>reject(tx.error||new Error('IDB_WRITE_ABORTED'));}));}
function idbDelete(key){return openLocalDb().then(db=>new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,'readwrite');tx.objectStore(IDB_STORE).delete(key);tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error||new Error('IDB_DELETE_FAILED'));}));}
function localKey(code){return 'KMM_OFFLINE_'+String(code||'').toUpperCase();}
function localStorageRecord(code){try{return JSON.parse(localStorage.getItem(localKey(code))||'null');}catch{return null;}}
function snapshotRecord(){return {key:localKey(currentCode),code:currentCode,contestant,serverProfile,mode,isDev,session:JSON.parse(JSON.stringify(session)),updatedAt:Date.now()};}
function saveSession(){
 if(!session||!currentCode)return Promise.resolve(false);
 const record=snapshotRecord();
 try{localStorage.setItem(localKey(currentCode),JSON.stringify(record));}catch(e){console.warn('localStorage fallback failed',e);}
 idbSaveChain=idbSaveChain.catch(()=>{}).then(()=>idbPut(record)).catch(e=>{console.error('IndexedDB save failed:',e);return false;});
 return idbSaveChain;
}
async function loadLocalRecord(code){
 try{const rec=await idbGet(localKey(code));if(rec)return rec;}catch(e){console.warn('IndexedDB read fallback:',e);}
 return localStorageRecord(code);
}
async function clearLocalAttempt(code=currentCode){
 try{await idbDelete(localKey(code));}catch(e){console.warn('IndexedDB delete:',e);}
 try{localStorage.removeItem(localKey(code));}catch{}
}
function restoreRecord(record){
 if(!record)return false;
 currentCode=String(record.code||'').toUpperCase();contestant=record.contestant||null;serverProfile=record.serverProfile||null;
 isDev=!!record.isDev;mode=record.mode||record.session?.mode||null;session=record.session||null;
 // Count time spent away from the page after the last durable checkpoint.
 // This is a client-side duration for offline fairness, not a tamper-proof clock.
 if(session && session.status==='in_progress' && Number.isFinite(Number(record.updatedAt))){
  const gap=Math.max(0,Date.now()-Number(record.updatedAt));
  session.elapsedMs=Math.min(14400000,Math.max(0,Number(session.elapsedMs)||0)+gap);
 }
 if(contestant){$('contestantName').textContent=String(contestant.fullName||'').toLocaleUpperCase('vi');$('contestantMeta').textContent=`Lớp ${contestant.className||''} • ${contestant.school||''}`;}
 return !!(currentCode&&contestant&&session);
}
function apiBase(){return String(CFG.apiBase||'').replace(/\/+$/,'');}
function apiUrl(action,params={}){const u=new URL(apiBase()+'/');u.searchParams.set('action',action);Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null)u.searchParams.set(k,String(v));});return u.toString();}
async function apiGet(action,params={}){if(!apiBase())throw new Error('API_BASE_NOT_CONFIGURED');const r=await fetch(apiUrl(action,params),{method:'GET',cache:'no-store'});let d;try{d=await r.json()}catch{throw new Error('API_INVALID_RESPONSE_'+r.status)}if(!r.ok||d?.ok===false)throw new Error(d?.error||('HTTP_'+r.status));return d;}
async function apiPost(payload,options={}){if(!apiBase())throw new Error('API_BASE_NOT_CONFIGURED');const r=await fetch(apiBase()+'/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',keepalive:!!options.keepalive});let d;try{d=await r.json()}catch{throw new Error('API_INVALID_RESPONSE_'+r.status)}if(!r.ok||d?.ok===false)throw new Error(d?.error||('HTTP_'+r.status));return d;}
function errorMessage(err){const e=String(err?.message||err);const map={INVALID_CODE:'Mã dự thi không hợp lệ hoặc đã bị khóa.',OFFICIAL_ALREADY_USED:'Em đã hoàn thành lượt thi chính thức và không thể thi lại.',OFFICIAL_SESSION_EXISTS:'Lượt thi chính thức đang tồn tại. Hãy tiếp tục lượt thi đã mở.',TRIAL_LIMIT_REACHED:'Em đã sử dụng đủ 03 lượt thi thử.',ANOTHER_ATTEMPT_IN_PROGRESS:'Em đang có một lượt thi khác chưa hoàn thành. Hãy tiếp tục lượt đó.',ATTEMPT_NOT_FOUND:'Không tìm thấy lượt thi trên máy chủ. Vui lòng liên hệ Ban Tổ chức.',ATTEMPT_NOT_ACTIVE:'Lượt thi này không còn ở trạng thái đang thực hiện.',UNAUTHORIZED:'Máy chủ chưa xác thực được yêu cầu. Ban Tổ chức cần kiểm tra cấu hình API.',NEED_ONLINE_TO_START:'Cần kết nối Internet để xác thực và khởi tạo lượt thi trước khi chuyển sang chế độ ngoại tuyến.',OFFLINE_ASSET_MISSING:'Thiết bị chưa tải đủ tài nguyên ngoại tuyến.',OFFLINE_CACHE_NOT_READY:'Thiết bị chưa tải đủ tài nguyên để thi ngoại tuyến. Hãy kết nối Internet và tải lại trang.'};return map[e]||('Chưa kết nối được hệ thống: '+e);}
function showOnly(id){visibleScreen=id;['loginScreen','welcomeScreen','gameScreen','resultScreen','leaderboardScreen'].forEach(x=>$(x).hidden=x!==id);$('hud').hidden=id!=='gameScreen';}
function normalizeCode(s){return String(s||'').trim().toUpperCase().replace(/\s+/g,'');}
async function login(){
 const code=normalizeCode($('contestCode').value);$('loginError').textContent='';offlineLogin=false;
 if(!code){$('loginError').textContent='Vui lòng nhập mã dự thi.';return;}
 const btn=$('loginBtn');btn.disabled=true;btn.textContent='ĐANG XÁC THỰC...';
 try{
  const data=await apiGet('verifyCode',{code});
  if(!data.ok)throw new Error(data.error||'INVALID_CODE');
  currentCode=code;serverProfile=data;isDev=data.mode==='dev';contestant={...data.contestant,mode:data.mode};
  const cached=await loadLocalRecord(code);
  if(cached?.session?.attemptId && ['in_progress','pending'].includes(cached.session.status)){
   restoreRecord(cached);serverProfile=data;isDev=data.mode==='dev';
   const serverAttemptId=data.activeAttempt?.attemptId||'';
   if(session.status==='pending'){
    await saveSession();showPendingResult();
    // A previous upload may have succeeded while its HTTP response was lost.
    // Resubmitting the same attemptId is idempotent and safely returns its stored result.
    if(navigator.onLine)submitPending();
    return;
   }
   if(serverAttemptId===session.attemptId){
    await saveSession();
    $('modeStatus').textContent='Đã tìm thấy lượt thi đang lưu trên thiết bị. Em có thể tiếp tục; phần chơi không cần Internet.';
   }else{
    $('modeStatus').textContent='Bản lưu cục bộ không khớp lượt thi đang mở trên máy chủ. Không tự tạo lượt mới; hãy chọn đúng hình thức để máy chủ trả lại lượt đã cấp.';
   }
  }else if(data.activeAttempt){
   $('modeStatus').textContent='Máy chủ đang giữ một lượt thi chưa hoàn thành nhưng thiết bị chưa tìm thấy bản lưu. Chọn đúng hình thức để tiếp tục lượt đã cấp.';
  }
  $('contestantName').textContent=contestant.fullName.toLocaleUpperCase('vi');$('contestantMeta').textContent=`Lớp ${contestant.className} • ${contestant.school}`;
  refreshModeStatus();showOnly('welcomeScreen');
 }catch(err){
  const cached=await loadLocalRecord(code);
  if(cached?.session?.attemptId&&['in_progress','pending'].includes(cached.session.status)&&restoreRecord(cached)){
   offlineLogin=true;await saveSession();refreshModeStatus();
   $('modeStatus').textContent='ĐANG Ở CHẾ ĐỘ NGOẠI TUYẾN. Thiết bị đã lưu lượt thi này; em có thể tiếp tục mà không cần Internet. Cần Internet khi nộp bài.';
   showOnly('welcomeScreen');
   if(session.status==='pending'){showPendingResult();$('resultMessage').textContent='Bài thi đã lưu an toàn trên thiết bị. Khi có Internet, nhấn GỬI KẾT QUẢ.';}
  }else{$('loginError').textContent=errorMessage(err)+' Lần đầu xác thực mã và khởi tạo lượt thi cần Internet.';}
 }finally{btn.disabled=false;btn.textContent='XÁC NHẬN MÃ DỰ THI';}
}
function refreshModeStatus(){
 if(!serverProfile)return;
 const used=Number(serverProfile.trialsUsed||0),status=String(serverProfile.officialStatus||'AVAILABLE').toUpperCase(),active=serverProfile.activeAttempt,sessionActive=['in_progress','pending'].includes(session?.status),activeMode=active?.mode||(sessionActive?session.mode:'');
 const officialSmall=$('officialBtn').querySelector('small'),trialSmall=$('trialBtn').querySelector('small');
 officialSmall.textContent=isDev?'Không giới hạn lượt kiểm thử • chỉ lưu DEV':'Chỉ được thi 01 lần duy nhất';
 trialSmall.textContent=isDev?'Không giới hạn lượt kiểm thử • chỉ lưu DEV':'Được thi thử tối đa 03 lần để làm quen';
 if(isDev){$('modeStatus').textContent='Tài khoản DEV: được thử cả Thi chính thức và Thi thử không giới hạn. Mọi kết quả chỉ lưu trong Google Sheets DEV. '+(offlineReady?'Đã tải đủ tài nguyên để thi offline.':'Đang chuẩn bị tài nguyên offline; hãy giữ kết nối Internet.');$('trialBtn').disabled=!offlineReady||(!!activeMode&&activeMode!=='trial');$('officialBtn').disabled=!offlineReady||(!!activeMode&&activeMode!=='official');return;}
 if(active){$('modeStatus').textContent=`Em có một lượt ${activeMode==='official'?'thi chính thức':'thi thử'} chưa hoàn thành. Hệ thống sẽ tiếp tục lượt đã cấp.`;$('trialBtn').disabled=!offlineReady||activeMode!=='trial';$('officialBtn').disabled=!offlineReady||activeMode!=='official';return;}
 $('modeStatus').textContent=`Thi thử đã sử dụng: ${used}/3 lượt. `+(status==='COMPLETED'?'Thi chính thức: đã hoàn thành, không thể thi lại.':status==='IN_PROGRESS'?'Thi chính thức đang có lượt chưa hoàn tất. Hãy dùng thiết bị đã khởi tạo lượt thi.':'Thi chính thức: chưa sử dụng.');
 $('trialBtn').disabled=!offlineReady||used>=3;$('officialBtn').disabled=!offlineReady||status!=='AVAILABLE';
}
function requestLandscape(){const root=document.documentElement;if(window.matchMedia('(max-width:900px)').matches){if(root.requestFullscreen)root.requestFullscreen().catch(()=>{});if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});}}
async function start(modeName){
 if(!contestant||!currentCode)return;
 if(!offlineReady){toast(errorMessage('OFFLINE_CACHE_NOT_READY'));return;}
 const buttons=[$('trialBtn'),$('officialBtn')];buttons.forEach(b=>b.disabled=true);
 try{
  const cached=await loadLocalRecord(currentCode);
  const cachedMatchesMode=cached?.session?.attemptId&&cached.session.status==='in_progress'&&cached.mode===modeName;
  const serverAttemptId=serverProfile?.activeAttempt?.attemptId||'';
  const canResumeCached=cachedMatchesMode && (offlineLogin || serverAttemptId===cached.session.attemptId);
  if(canResumeCached && restoreRecord(cached)){
   mode=modeName;isDev=serverProfile?.mode==='dev'||isDev;offlineLogin=!navigator.onLine;
   await saveSession();requestLandscape();beginSession();return;
  }
  if(!navigator.onLine)throw new Error('NEED_ONLINE_TO_START');
  const requestId=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2));
  // This is the single online reservation call before gameplay. All ten questions then run offline.
  const result=await apiPost({action:'startAttempt',code:currentCode,mode:modeName,requestId});
  const a=result.attempt||{};mode=modeName;isDev=serverProfile.mode==='dev';
  let restored=null;
  if(cached?.session?.attemptId===a.attemptId&&cached.session.status==='in_progress')restored=cached.session;
  if(restored){session=restored;session.mode=modeName;session.status='in_progress';}
  else{
   const progress=a.progress||{};
   session={status:'in_progress',attemptId:a.attemptId,mode:modeName,index:Number(a.currentIndex||0),startedAt:Date.now(),elapsedMs:Number(a.elapsedMs||0),currentSelection:Array.isArray(progress.currentSelection)?progress.currentSelection:[],optionOrders:progress.optionOrders||{},pendingAdvance:false,answers:Array.isArray(a.answers)?a.answers:[]};
  }
  if(!result.resumed&&!isDev&&modeName==='trial')serverProfile.trialsUsed=Number(serverProfile.trialsUsed||0)+1;
  if(!isDev&&modeName==='official')serverProfile.officialStatus='IN_PROGRESS';
  serverProfile.activeAttempt={attemptId:session.attemptId,mode:modeName,currentIndex:session.index};
  offlineLogin=false;await saveSession();requestLandscape();beginSession();
 }catch(e){toast(errorMessage(e));refreshModeStatus();}
 finally{buttons.forEach(b=>b.disabled=false);refreshModeStatus();}
}
function beginSession(){
 if(!session||!session.attemptId)return;
 // If the page was refreshed after an answer was durably stored but before the
 // collision animation finished, advance exactly once on resume.
 if(session.pendingAdvance){session.index=Math.min(10,Number(session.index||0)+1);session.pendingAdvance=false;session.currentSelection=[];saveSession();}
 if(session.status==='pending'||Number(session.index)>=10){finish();return;}
 state='playing';last=performance.now();elapsed=0;phase='gap';phaseT=0;enemy=null;current=null;lastPersistAt=0;
 showOnly('gameScreen');startMusic();updateHud();renderScene();requestAnimationFrame(loop);
}
function createSession(){return {status:'in_progress',attemptId:'',index:0,startedAt:Date.now(),elapsedMs:0,currentSelection:[],answers:[],optionOrders:{},pendingAdvance:false};}
function getQuestion(){return bank.questions[session.index];}
function randomOrder(q){const ids=q.cards.map(x=>x.id),arr=ids.slice();for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function currentCardOrder(q){const k=String(session.index);if(!session.optionOrders[k]){session.optionOrders[k]=randomOrder(q);saveSession();}return session.optionOrders[k];}
function stageBounds(){const stage=$('stage').getBoundingClientRect(),panel=$('questionPanel').getBoundingClientRect();return {left:((panel.left-stage.left)/stage.width)*W,right:((panel.right-stage.left)/stage.width)*W};}
function getPlayerHomeX(){const b=stageBounds();const gap=4;return Math.max(0,b.left-playerWidth()-gap);}
function npcStopX(){const b=stageBounds();const gap=4;return Math.min(W-ENEMY_W-3,b.right+gap);}
function prepareQuestion(){if(session.index>=bank.questions.length){finish();return;}current=getQuestion();cardOrder=currentCardOrder(current);session.currentSelection=(session.currentSelection||session.answers[session.index]?.order||[]).slice();const t=NPC_TYPES[(current.id-1)%NPC_TYPES.length],air=t[0]==='A';$('questionPanel').hidden=false;$('questionPanel').style.display='block';renderQuestion();const home=getPlayerHomeX();player={...player,x:home,homeX:home,startX:home,targetX:home,air:false,jumpY:0};enemy={type:t,x:W+ENEMY_W,y:air?GROUND-220:GROUND-ENEMY_H,air,mode:'approach',alpha:1,stopX:npcStopX(),baseY:GROUND-ENEMY_H};phase='question';phaseT=0;renderCards();renderSlots();saveSession();}
function renderQuestion(){const q=current;$('topicLabel').textContent=`TÌNH HUỐNG ${String(q.id).padStart(2,'0')} / 10`;$('questionTitle').textContent=q.title;$('questionSubtitle').textContent=q.subtitle||'';$('storyText').textContent=String(q.story||'').replace(/^CÂU CHUYỆN\s*/i,'').trim();$('questionPanel').hidden=false;$('questionPanel').style.display='block';renderCards();renderSlots();updateHud();}
function updateHud(){if(!session)return;$('questionCounter').textContent=`TÌNH HUỐNG ${Math.min(session.index+1,10)}/10`;$('timeChip').textContent=`THỜI GIAN ${fmtTime(readElapsed())}`;$('scoreChip').textContent='ĐIỂM: CHỜ CHẤM';$('scoreChip').hidden=false;}
function renderCards(){const q=current,selected=session.currentSelection||[],box=$('actionCards');box.innerHTML='';for(const id of cardOrder){const card=q.cards.find(c=>c.id===id);const rank=selected.indexOf(id);const b=document.createElement('button');b.type='button';b.className='action-card'+(rank>=0?' selected':'');if(rank>=0)b.style.setProperty('--rank-color',COLORS[rank]);b.setAttribute('aria-pressed',rank>=0?'true':'false');b.title=card.text;const badge=document.createElement('span');badge.className='rank-badge';badge.textContent=rank>=0?String(rank+1):'';const txt=document.createElement('span');txt.className='action-text';txt.textContent=card.text;b.append(badge,txt);b.addEventListener('click',()=>toggleCard(id));box.appendChild(b);}}
function excerpt(text){const s=String(text).replace(/[;,.]+$/,'').trim();const words=s.split(/\s+/);let out=words.slice(0,6).join(' ');if(words.length>6)out+='…';return out;}
function renderSlots(){const selected=session.currentSelection||[],box=$('sequenceSlots');box.innerHTML='';for(let i=0;i<5;i++){const id=selected[i],slot=document.createElement('div');slot.className='sequence-slot'+(id?' filled':'');if(id){slot.style.setProperty('--rank-color',COLORS[i]);const num=document.createElement('span');num.className='slot-number';num.textContent=String(i+1);const text=document.createElement('span');text.className='slot-excerpt';const c=current.cards.find(x=>x.id===id);text.textContent=excerpt(c.text);text.title=c.text;slot.append(num,text);}else{slot.textContent=`VỊ TRÍ ${i+1}`;}box.appendChild(slot);}$('selectionCount').textContent=`Đã chọn ${selected.length}/5`;$('confirmBtn').disabled=selected.length!==5;$('clearSelectionBtn').disabled=selected.length===0;}
function toggleCard(id){
 if(phase!=='question'||answerSending)return;
 const sel=(session.currentSelection||[]).slice(),idx=sel.indexOf(id);
 if(idx>=0)sel.splice(idx,1);else if(sel.length<5)sel.push(id);
 session.currentSelection=sel;saveSession();renderCards();renderSlots();if(soundOn)playSfx('click');
}
function clearSelection(){if(!session||phase!=='question')return;session.currentSelection=[];saveSession();renderCards();renderSlots();}
async function confirmAnswer(){
 if(phase!=='question'||answerSending)return;
 const order=(session.currentSelection||[]).slice();
 if(order.length!==5){toast('Em hãy chọn đủ 05 cụm hành động trước khi chốt.');return;}
 answerSending=true;$('confirmBtn').disabled=true;$('confirmBtn').textContent='ĐANG LƯU TRÊN THIẾT BỊ...';
 try{
  session.answers[session.index]={questionId:Number(current.id),order:order.slice()};
  session.currentSelection=order.slice();session.pendingAdvance=true;
  await saveSession();
  $('confirmBtn').textContent='ĐÃ LƯU';phase='correct';phaseT=0;player.startX=player.x;player.air=true;player.jumpY=0;
  const targetX=enemy?(enemy.air?enemy.x+(ENEMY_W-playerWidth())/2:enemy.x-playerWidth()/2):player.homeX+280;
  player.targetX=Math.max(player.startX,Math.min(W-playerWidth()-4,targetX));if(soundOn)playSfx('click');updateHud();
 }catch(e){$('confirmBtn').disabled=false;$('confirmBtn').textContent='CHỐT THỨ TỰ';toast('Không lưu được tiến trình trên thiết bị. Hãy thử lại.');console.error(e);}
 finally{answerSending=false;}
}
function afterAttack(){
 const q=current;session.index++;session.pendingAdvance=false;session.currentSelection=[];saveSession();
 $('confirmBtn').textContent='CHỐT THỨ TỰ';$('questionPanel').hidden=true;$('questionPanel').style.display='none';current=null;enemy=null;phase='gap';phaseT=0;
 if(session.index>=bank.questions.length){setTimeout(finish,350);}else{updateHud();toast(`Đã lưu tình huống ${q.id}/10 trên thiết bị.`);}
}
function loop(now){
 if(state!=='playing')return;
 const realDt=Math.max(0,(now-last)/1000),dt=Math.min(realDt,.04);last=now;elapsed+=realDt;scroll+=270*dt;runT+=dt;
 if(session)session.elapsedMs=Math.min(14400000,(Number(session.elapsedMs)||0)+realDt*1000);
 updateGame(dt);
 if(['correct','groundHold','airHold','airBounce','return'].includes(phase)&&phaseT>4.5){enemy=null;phase='return';afterAttack();}
 if(now-lastPersistAt>1000){saveSession();lastPersistAt=now;}
 renderScene();updateHud();requestAnimationFrame(loop);
}
function updateGame(dt){
 // Physical sequence follows Vòng 1: approach -> jump/contact -> stomp or airborne bounce -> return.
 // Only horizontal home/stop points are anchored to the left/right edges of the question panel.
 if(phase==='gap'){phaseT+=dt;player.x=player.homeX;if(phaseT>=.45)prepareQuestion();return;}
 if(phase==='question'){if(enemy?.mode==='approach'){enemy.x=Math.max(enemy.stopX,enemy.x-95*dt);if(enemy.x<=enemy.stopX)enemy.mode='idle';}return;}
 if(phase==='correct'){
  phaseT+=dt;const targetX=player.targetX??(enemy?enemy.x+(ENEMY_W-playerWidth())/2:player.homeX+260);const distance=Math.abs(targetX-player.startX);const jumpDuration=Math.max(.38,Math.min(1.05,distance/560));const u=Math.min(1,phaseT/jumpDuration);const landingHeight=enemy?(enemy.air?Math.max(0,GROUND-(enemy.y+ENEMY_H)):ENEMY_H):0;const arcHeight=138;
  player.x=player.startX+(targetX-player.startX)*u;
  if(enemy&&enemy.air){player.jumpY=landingHeight*(2*u-u*u);}else{player.jumpY=4*arcHeight*u*(1-u)+landingHeight*u;}
  if(phaseT>=jumpDuration){player.x=targetX;player.jumpY=landingHeight;if(enemy){enemy.mode='defeatHold';enemy.t=0;enemy.alpha=1;if(soundOn){playSfx('collision');setTimeout(()=>{if(soundOn)playSfx('squash');},115);}setTimeout(playRandomVoice,260);if(enemy.air){enemy.baseY=GROUND-ENEMY_H;phase='airHold';}else{phase='groundHold';}}else{player.air=false;phase='return';phaseT=0;player.returnStartX=player.x;}}
  return;
 }
 if(phase==='groundHold'){phaseT+=dt;player.air=true;player.jumpY=ENEMY_H;if(enemy){enemy.mode='defeatHold';enemy.t+=dt;}if(phaseT>=.25){phase='return';phaseT=0;player.returnStartX=player.x;player.air=false;player.jumpY=0;if(enemy){enemy.mode='fade';enemy.t=0;}}return;}
 if(phase==='airHold'){phaseT+=dt;player.air=true;if(enemy){enemy.mode='defeatHold';player.x=enemy.x+(ENEMY_W-playerWidth())/2;player.jumpY=Math.max(0,GROUND-(enemy.y+ENEMY_H));}if(phaseT>=.15){phase='airBounce';phaseT=0;player.dropVy=0;if(enemy){enemy.mode='bounce';enemy.t=0;enemy.vy=-500;enemy.vx=285;enemy.baseY=GROUND-ENEMY_H;enemy.bounceCount=0;}}return;}
 if(phase==='airBounce'){
  phaseT+=dt;player.air=true;player.dropVy=(player.dropVy||0)+560*dt;player.jumpY=Math.max(0,player.jumpY-player.dropVy*dt);
  if(enemy){enemy.x+=enemy.vx*dt;enemy.y+=enemy.vy*dt;enemy.vy+=620*dt;if(enemy.y>=enemy.baseY){enemy.y=enemy.baseY;enemy.mode='fall';}}
  if(player.jumpY<=0){player.jumpY=0;player.air=false;phase='return';phaseT=0;player.returnStartX=player.x;}return;
 }
 if(phase==='return'){
  phaseT+=dt;const from=player.returnStartX??player.x;const home=player.homeX;const returnDuration=Math.max(.45,Math.abs(from-home)/430);const u=Math.min(1,phaseT/returnDuration);const ease=u*u*(3-2*u);player.x=from+(home-from)*ease;player.air=false;player.jumpY=0;
  if(enemy&&enemy.air&&(enemy.mode==='fall'||enemy.mode==='bounce')){enemy.x+=enemy.vx*dt;enemy.y+=enemy.vy*dt;enemy.vy+=620*dt;if(enemy.y>=enemy.baseY){enemy.y=enemy.baseY;if(enemy.bounceCount===0){enemy.mode='bounce';enemy.bounceCount=1;enemy.vy=-145;enemy.vx*=.72;}else{enemy.mode='fade';enemy.t=0;}}}
  else if(enemy&&enemy.mode==='fade'){enemy.t+=dt;enemy.alpha=Math.max(0,1-enemy.t/.48);if(enemy.t>=.48)enemy=null;}
  if(u>=1)player.x=home;if(u>=1&&!enemy)afterAttack();return;
 }
}
function showPendingResult(){
 $('resultHeading').textContent='ĐÃ HOÀN THÀNH 10 TÌNH HUỐNG';$('finalScore').textContent='CHỜ CHẤM ĐIỂM';$('finalDuration').textContent=`THỜI GIAN HOÀN THÀNH: ${fmtTime(session?.elapsedMs||0)}`;
 $('resultMessage').textContent='Bài thi đã được lưu trên thiết bị. Đang chờ kết nối Internet để gửi một lần lên hệ thống và nhận kết quả.';
 $('retrySubmitBtn').hidden=false;$('retrySubmitBtn').textContent='GỬI KẾT QUẢ';$('returnBtn').disabled=true;showOnly('resultScreen');state='pending';
}
async function finish(){
 if(!session||Number(session.index||0)<10||!Array.isArray(session.answers)||session.answers.length!==10){toast('Bài thi chưa đủ 10 tình huống.');return;}
 if(session.status==='completed')return;
 session.status='pending';session.finishedAtClient=Date.now();await saveSession();showPendingResult();
 if(navigator.onLine)submitPending();
}
async function submitPending(){
 if(!session?.attemptId||session.status==='completed'||submitInFlight)return;
 if(!navigator.onLine){showPendingResult();$('resultMessage').textContent='Thiết bị hiện không có Internet. Bài thi vẫn được giữ trong bộ nhớ cục bộ; kết nối lại rồi nhấn GỬI KẾT QUẢ.';return;}
 if(!Array.isArray(session.answers)||session.answers.length!==10||session.answers.some((a,i)=>!a||Number(a.questionId)!==i+1||!Array.isArray(a.order)||a.order.length!==5)){toast('Bản lưu chưa đủ 10 tình huống hợp lệ.');return;}
 submitInFlight=true;state='submitting';$('resultHeading').textContent='ĐANG GỬI VÀ CHẤM BÀI...';$('finalScore').textContent='—';$('finalDuration').textContent='Đang gửi 10 tình huống';$('resultMessage').textContent='Giữ trang này mở trong khi máy chủ tiếp nhận và chấm điểm.';$('retrySubmitBtn').hidden=true;$('returnBtn').disabled=true;showOnly('resultScreen');
 try{
  const payload={action:'submitOfflineAttempt',attemptId:session.attemptId,code:currentCode,mode,clientElapsedMs:Math.round(session.elapsedMs||0),answers:session.answers.map((a,i)=>({questionId:i+1,order:a.order.slice()}))};
  const result=await apiPost(payload);
  session.status='completed';session.totalScore=Number(result.score);session.durationMs=Number(result.durationSec)*1000;session.completedAt=Date.now();session.serverReceipt=result.serverReceivedAt;
  if(mode==='official'&&!isDev)serverProfile.officialStatus='COMPLETED';if(serverProfile)serverProfile.activeAttempt=null;
  $('resultHeading').textContent=mode==='official'?'HOÀN THÀNH BÀI THI CHÍNH THỨC':'HOÀN THÀNH BÀI THI THỬ';
  $('finalScore').textContent=`${Number(result.score).toLocaleString('vi-VN')}/1.000`;$('finalDuration').textContent=`THỜI GIAN HOÀN THÀNH: ${fmtTime(Number(result.durationSec)*1000)}`;
  $('resultMessage').textContent=result.storage==='dev'?'Kết quả đã được máy chủ chấm và lưu riêng trong Google Sheets DEV.':'Kết quả đã được máy chủ chấm và lưu vào hệ thống thi chính thức.';
  $('retrySubmitBtn').hidden=true;$('returnBtn').disabled=false;state='finished';await saveSession();await clearLocalAttempt(currentCode);refreshModeStatus();
 }catch(e){console.error('Offline submission failed:',e);session.status='pending';await saveSession();$('resultHeading').textContent='BÀI THI ĐANG CHỜ GỬI';$('finalScore').textContent='CHỜ CHẤM';$('finalDuration').textContent=`Thời gian đã thi: ${fmtTime(session.elapsedMs||0)}`;
  $('resultMessage').textContent=errorMessage(e)+' Bài thi vẫn được giữ trong IndexedDB. Khi có Internet, nhấn GỬI KẾT QUẢ; hệ thống không tạo lượt mới.';
  $('retrySubmitBtn').hidden=false;$('retrySubmitBtn').textContent='GỬI LẠI KẾT QUẢ';$('returnBtn').disabled=true;state='pending';
 }finally{submitInFlight=false;}
}
function backWelcome(){if(session?.status==='in_progress'||session?.status==='pending'){toast('Lượt thi đang thực hiện hoặc chờ gửi. Không thể thoát giữa bài thi.');return;}session=null;mode=null;refreshModeStatus();showOnly('welcomeScreen');requestAnimationFrame(previewLoop);}
function logout(){if(session?.status==='in_progress'||session?.status==='pending'){toast('Lượt thi đang thực hiện hoặc chờ gửi. Hãy hoàn thành và nộp bài trước.');return;}contestant=null;session=null;mode=null;isDev=false;serverProfile=null;currentCode='';offlineLogin=false;$('contestCode').value='';$('loginError').textContent='';showOnly('loginScreen');}
function playSfx(kind){if(!soundOn)return;const url=SFX[kind];if(!url)return;const a=new Audio(url);a.volume=kind==='collision'?.95:kind==='squash'?.9:.22;a.play().catch(()=>{});}
function playRandomVoice(){if(!soundOn)return;const url=voiceFiles[Math.floor(Math.random()*voiceFiles.length)];const a=new Audio(url);a.volume=.48;a.play().catch(()=>{});}
function startMusic(){if(!soundOn)return;if(!music){music=new Audio('./assets/audio/music/flowerbed_fields.ogg');music.loop=true;music.volume=.20;}music.play().catch(()=>{});}
function toggleSound(){soundOn=!soundOn;$('soundBtn').textContent=soundOn?'♫ ÂM THANH: BẬT':'♫ ÂM THANH: TẮT';if(soundOn){startMusic();playSfx('click');}else{if(music)music.pause();}}
async function openLeaderboard(){leaderboardReturnTo=visibleScreen;showOnly('leaderboardScreen');const body=$('leaderboardBody');body.textContent='Đang tải bảng xếp hạng chính thức...';try{const data=await apiGet('leaderboard');if(!Array.isArray(data.rows))throw new Error('LEADERBOARD_INVALID');renderServerLeaderboard(data.rows);}catch(e){body.textContent=errorMessage(e);}}
function fmtSeconds(sec){const n=Math.max(0,Math.round(Number(sec)||0));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function renderServerLeaderboard(rows){
 const body=$("leaderboardBody");
 if(!rows.length){body.innerHTML='<div class="leaderboard-empty">Chưa có thí sinh hoàn thành Vòng chung kết.</div>';return;}
 body.innerHTML='<div class="leaderboard-table-wrap"><table class="leaderboard-table"><thead><tr><th>Hạng</th><th>Họ và tên</th><th>Lớp</th><th>Trường</th><th>Điểm vòng loại</th><th>Thời gian vòng loại</th><th>Điểm vòng chung kết</th><th>Thời gian vòng chung kết</th><th>Điểm chung cuộc</th><th>Thời gian chung cuộc</th></tr></thead><tbody>'+
 rows.map(r=>{
  const rank=Number(r.rank)||0;
  const cupByRank={1:['Cup_KimCuong.png','Cúp kim cương'],2:['Cup_Vang.png','Cúp vàng'],3:['Cup_Bac.png','Cúp bạc'],4:['Cup_Dong.png','Cúp đồng'],5:['Cup_Dong.png','Cúp đồng']};
  if(rank>=6&&rank<=20)cupByRank[rank]=['Cup_Sat.png','Cúp sắt'];
  const cup=cupByRank[rank];
  const rankCell=`<span class="rank-cell"><span class="rank-number">${rank||''}</span>${cup?`<img class="rank-cup" src="./assets/sprites/${cup[0]}" alt="${cup[1]}" width="18" height="18" loading="eager" decoding="async">`:''}</span>`;
  return `<tr><td class="rank-column">${rankCell}</td><td>${escapeHtml(r.fullName||'')}</td><td>${escapeHtml(r.className||'')}</td><td>${escapeHtml(r.school||'')}</td><td>${Number(r.round1Score)||0}</td><td>${fmtSeconds(r.round1DurationSec)}</td><td>${Number(r.finalScore)||0}</td><td>${fmtSeconds(r.finalDurationSec)}</td><td><b>${Number(r.overallScore)||0}</b></td><td><b>${fmtSeconds(r.overallDurationSec)}</b></td></tr>`;
 }).join('')+
 '</tbody></table></div><p class="leaderboard-empty">Bảng chỉ hiển thị kết quả thi chính thức đã hoàn thành. Xếp hạng theo điểm chung cuộc giảm dần; nếu bằng điểm, ưu tiên thời gian chung cuộc ngắn hơn.</p>';
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function closeLeaderboard(){showOnly(leaderboardReturnTo||'loginScreen');if(state!=='playing')requestAnimationFrame(previewLoop);}
function bind(){
 placeSoundButton();updateVisualViewport();
 window.addEventListener('resize',updateVisualViewport,{passive:true});
 window.addEventListener('orientationchange',()=>setTimeout(updateVisualViewport,80),{passive:true});
 if(window.visualViewport){window.visualViewport.addEventListener('resize',updateVisualViewport,{passive:true});}
 $('loginBtn').addEventListener('click',login);$('contestCode').addEventListener('keydown',e=>{if(e.key==='Enter')login();});
 $('officialBtn').addEventListener('click',()=>start('official'));$('trialBtn').addEventListener('click',()=>start('trial'));$('logoutBtn').addEventListener('click',logout);
 $('clearSelectionBtn').addEventListener('click',clearSelection);$('confirmBtn').addEventListener('click',confirmAnswer);
 $('soundBtn').addEventListener('click',toggleSound);$('returnBtn').addEventListener('click',backWelcome);$('retrySubmitBtn').addEventListener('click',submitPending);$('leaderboardLoginBtn').addEventListener('click',openLeaderboard);$('resultLeaderboardBtn').addEventListener('click',openLeaderboard);$('leaderboardBackBtn').addEventListener('click',closeLeaderboard);
 window.addEventListener('keydown',e=>{const el=e.target;if(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))return;});
 window.addEventListener('pagehide',()=>{if(session&&(session.status==='in_progress'||session.status==='pending'))saveSession();});
 window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&session&&(session.status==='in_progress'||session.status==='pending'))saveSession();});
 window.addEventListener('beforeunload',()=>{if(session&&(session.status==='in_progress'||session.status==='pending'))saveSession();});
 window.addEventListener('online',()=>{if(session?.status==='pending')submitPending();});
}
const OFFLINE_ASSETS = [
 './','./index.html','./styles.css','./config.js','./app.js','./data/questions.json','./manifest.webmanifest','./assets/pwa/icon-192.png','./assets/pwa/icon-512.png','./assets/pwa/apple-touch-icon.png',
 './assets/sprites/A01a.png','./assets/sprites/A01b.png','./assets/sprites/A01dead.png','./assets/sprites/A02a.png','./assets/sprites/A02b.png','./assets/sprites/A02dead.png','./assets/sprites/A03a.png','./assets/sprites/A03b.png','./assets/sprites/A03dead.png',
 './assets/sprites/Cup_Bac.png','./assets/sprites/Cup_Contact_Sheet.png','./assets/sprites/Cup_Dong.png','./assets/sprites/Cup_KimCuong.png','./assets/sprites/Cup_Sat.png','./assets/sprites/Cup_Vang.png',
 './assets/sprites/G01a.png','./assets/sprites/G01b.png','./assets/sprites/G01dead.png','./assets/sprites/G02a.png','./assets/sprites/G02b.png','./assets/sprites/G02dead.png','./assets/sprites/G03a.png','./assets/sprites/G03b.png','./assets/sprites/G03dead.png',
 './assets/sprites/bg1.png','./assets/sprites/bg2.png','./assets/sprites/playerIdle0.png','./assets/sprites/playerIdle1.png','./assets/sprites/playerJump.png','./assets/sprites/playerRun0.png','./assets/sprites/playerRun1.png','./assets/sprites/playerRun2.png','./assets/sprites/track.png',
 './assets/audio/music/flowerbed_fields.ogg','./assets/audio/sfx/collision.ogg','./assets/audio/sfx/npc_collision.ogg','./assets/audio/sfx/player_squash.ogg','./assets/audio/sfx/ui_click.ogg',
 './assets/audio/voice/voice_lv3_correct.ogg','./assets/audio/voice/voice_lv4_correct.ogg','./assets/audio/voice/voice_lv5_correct.ogg'
];
async function prepareOfflineAssets(){
 if(!('caches' in window))throw new Error('CACHE_STORAGE_UNAVAILABLE');
 const cache=await caches.open(STATIC_CACHE);
 await Promise.all(OFFLINE_ASSETS.map(async path=>{
  const key=new URL(path,location.href).href;
  if(await cache.match(key))return;
  const response=await fetch(path,{cache:'reload'});
  if(!response.ok)throw new Error('OFFLINE_ASSET_MISSING_'+path);
  await cache.put(key,response.clone());
 }));
 offlineReady=true;
 try{if(navigator.storage?.persist)await navigator.storage.persist();}catch{}
}
async function init(){
 bind();
 if('serviceWorker' in navigator){try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;}catch(e){console.warn('Service Worker:',e);}}
 try{await prepareOfflineAssets();}catch(e){console.warn('Offline cache preparation:',e);$('loginError').textContent='Chưa tải đủ tài nguyên ngoại tuyến. Hãy giữ Internet và tải lại trang trước khi bắt đầu thi.';}
 try{
  const cache=await caches.open(STATIC_CACHE);let response=await cache.match(new URL('./data/questions.json',location.href).href);
  if(!response)response=await fetch('./data/questions.json');
  if(!response.ok)throw new Error('HTTP '+response.status);
  bank=await response.json();if(!Array.isArray(bank.questions)||bank.questions.length!==10||bank.questions.some(q=>!Array.isArray(q.cards)||q.cards.length!==5))throw new Error('Cần đúng 10 tình huống và 50 cụm hành động.');
 }catch(e){$('loginError').textContent='Không tải được bộ đề ngoại tuyến. Hãy kết nối Internet và tải lại trang.';return;}
 showOnly('loginScreen');state='idle';$('soundBtn').textContent=soundOn?'♫ ÂM THANH: BẬT':'♫ ÂM THANH: TẮT';
 if(offlineReady)$('loginError').textContent='Đã tải đủ tài nguyên để thi offline. Cần Internet khi xác thực mã và gửi bài.';
 renderScene();requestAnimationFrame(previewLoop);
}
function previewLoop(now){if(state==='playing')return;const dt=Math.min((now-(previewLoop.last||now))/1000,.04);previewLoop.last=now;scroll+=18*dt;runT+=dt;renderScene();requestAnimationFrame(previewLoop);}
init();
})();
