const CFG=window.PM_CONFIG||{},db=window.supabase?.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY);const $=id=>document.getElementById(id),money=n=>'৳'+Number(n||0).toLocaleString('en-US'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let user=null,isMainAdmin=false,products=[],categories=[],orders=[],orderItems=[],coupons=[],bikeModels=[],filter='all';let selectedGalleryFiles=[];function msg(id,t){$(id).textContent=t}function toast(t){$('toast').textContent=t;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2300)}function page(p){if((p==='login-history'||p==='activity-log')&&!isMainAdmin){p='dashboard';toast('এই তথ্য শুধু Main Admin দেখতে পারবেন।')}document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('pageTitle').textContent=({dashboard:'ড্যাশবোর্ড',products:'প্রোডাক্টস',categories:'ক্যাটাগরি',orders:'অর্ডার',customers:'কাস্টমার',reports:'বিক্রির রিপোর্ট',coupons:'কুপন ম্যানেজমেন্ট',settings:'সেটিংস','bike-models':'Bike Models','login-history':'Admin Login History','activity-log':'Admin Activity Log','admin-management':'Admin Management'})[p]||p;if(p==='bike-models')renderBikeModels();if(p==='orders')renderOrders();if(p==='reports')renderReports();if(p==='coupons')renderCoupons();if(p==='login-history')loadLoginHistory();if(p==='activity-log')loadActivityLog()}let pmMfaFactorId="",pmMfaChallengeId="",pmMfaRecordLogin=false;

let adminTabSaveTimer=null,adminTabLongPressTimer=null,adminTabTouchDrag=null,adminTabDrag=null,adminTabDragMoved=false,suppressAdminTabClick=false,lastSavedAdminTabOrder=[];
function currentAdminTabOrder(){return [...$('nav').querySelectorAll(':scope > button[data-page]')].map(button=>button.dataset.page)}
function applyAdminTabOrder(order=[]){
 const nav=$('nav');if(!nav)return;
 const buttons=[...nav.querySelectorAll(':scope > button[data-page]')],byId=new Map(buttons.map(button=>[button.dataset.page,button]));
 const normalized=[...new Set(order.filter(id=>byId.has(id))),...buttons.map(button=>button.dataset.page).filter(id=>!order.includes(id))];
 normalized.forEach(id=>{const button=byId.get(id);if(button)nav.appendChild(button)});
 return normalized;
}
function moveAdminTab(target,clientX,clientY,dragged){
 const nav=$('nav');if(!nav||!target||!dragged||target===dragged||!nav.contains(target)||!nav.contains(dragged))return;
 const rect=target.getBoundingClientRect(),horizontal=window.matchMedia('(max-width:760px)').matches;
 const before=horizontal?clientX<rect.left+rect.width/2:clientY<rect.top+rect.height/2;
 const reference=before?target:target.nextSibling;
 if(reference!==dragged){nav.insertBefore(dragged,reference);adminTabDragMoved=true}
}
async function saveAdminTabOrder(){
 if(!isMainAdmin||!user?.id)return;
 const order=currentAdminTabOrder();
 const {error}=await db.from('admin_panel_settings').upsert({id:1,tab_order:order,updated_by:user.id,updated_at:new Date().toISOString()},{onConflict:'id'});
 if(error){console.error('Admin tab order save failed:',error);toast('ট্যাবের ক্রম সেভ হয়নি: '+error.message);if(lastSavedAdminTabOrder.length)applyAdminTabOrder(lastSavedAdminTabOrder);return}
 lastSavedAdminTabOrder=order;toast('Admin Panel-এর ট্যাবের ক্রম সেভ হয়েছে');
}
function finishAdminTabDrag(save=true){
 clearTimeout(adminTabLongPressTimer);adminTabLongPressTimer=null;
 if(adminTabTouchDrag)adminTabTouchDrag.classList.remove('tab-dragging');
 if(adminTabDrag)adminTabDrag.classList.remove('tab-dragging');
 $('nav')?.classList.remove('tab-reordering');
 if(save&&adminTabDragMoved)saveAdminTabOrder();
 if(save&&adminTabDragMoved){suppressAdminTabClick=true;setTimeout(()=>{suppressAdminTabClick=false},500)}
 adminTabTouchDrag=null;adminTabDrag=null;adminTabDragMoved=false;
}
function enableAdminTabReorder(){
 const nav=$('nav');if(!nav||!isMainAdmin||nav.dataset.reorderReady==='true')return;
 nav.dataset.reorderReady='true';nav.classList.add('tab-reorder-enabled');
 nav.querySelectorAll(':scope > button[data-page]').forEach(button=>{button.draggable=true;button.title=(button.title?button.title+' · ':'')+'ধরে টেনে ট্যাব সাজান'});
 nav.addEventListener('dragstart',event=>{
  const button=event.target.closest('button[data-page]');if(!button||!isMainAdmin)return;
  adminTabDrag=button;adminTabDragMoved=false;nav.classList.add('tab-reordering');button.classList.add('tab-dragging');
  if(event.dataTransfer){event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',button.dataset.page)}
 });
 nav.addEventListener('dragover',event=>{
  if(!isMainAdmin||!adminTabDrag)return;event.preventDefault();
  const target=event.target.closest('button[data-page]');if(target)moveAdminTab(target,event.clientX,event.clientY,adminTabDrag);
 });
 nav.addEventListener('drop',event=>{if(adminTabDrag){event.preventDefault();finishAdminTabDrag(true)}});
 nav.addEventListener('dragend',()=>{if(adminTabDrag)finishAdminTabDrag(true)});
 nav.addEventListener('touchstart',event=>{
  if(!isMainAdmin)return;const button=event.target.closest('button[data-page]');if(!button)return;
  clearTimeout(adminTabLongPressTimer);adminTabTouchDrag=null;
  adminTabLongPressTimer=setTimeout(()=>{adminTabTouchDrag=button;adminTabDragMoved=false;button.classList.add('tab-dragging');nav.classList.add('tab-reordering')},420);
 },{passive:true});
 nav.addEventListener('touchmove',event=>{
  if(!isMainAdmin||!adminTabTouchDrag)return;event.preventDefault();
  const touch=event.touches[0],target=document.elementFromPoint(touch.clientX,touch.clientY)?.closest('button[data-page]');
  if(target)moveAdminTab(target,touch.clientX,touch.clientY,adminTabTouchDrag);
 },{passive:false});
 nav.addEventListener('touchend',()=>{if(adminTabTouchDrag)finishAdminTabDrag(true);else clearTimeout(adminTabLongPressTimer)},{passive:true});
 nav.addEventListener('touchcancel',()=>{if(adminTabTouchDrag)finishAdminTabDrag(true);else clearTimeout(adminTabLongPressTimer)},{passive:true});
 nav.addEventListener('click',event=>{
  if(!suppressAdminTabClick)return;
  if(event.target.closest('button[data-page]')){event.preventDefault();event.stopImmediatePropagation();suppressAdminTabClick=false}
 },true);
}
async function loadAdminTabOrder(){
 const nav=$('nav');if(!nav)return;
 const fallback=currentAdminTabOrder();
 const {data,error}=await db.from('admin_panel_settings').select('tab_order').eq('id',1).maybeSingle();
 if(error){console.error('Admin tab order load failed:',error);toast('ট্যাবের সংরক্ষিত ক্রম লোড হয়নি। Database migration যাচাই করুন।');return}
 const saved=Array.isArray(data?.tab_order)?data.tab_order:[];
 const normalized=applyAdminTabOrder(saved.length?saved:fallback);
 lastSavedAdminTabOrder=normalized;
 if(isMainAdmin)enableAdminTabReorder();
}

function decodeAdminJwt(token=''){
 try{const part=String(token).split('.')[1];if(!part)return {};const raw=part.replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(raw.padEnd(Math.ceil(raw.length/4)*4,'=')))}catch{return {}}
}
function showMfaPanel({mode='choose',enrolling=false,qr='',secret=''}={}){
 $('loginScreen').hidden=false;$('loginScreen').classList.add('mfa-pending');$('app').hidden=true;$('pmMfaPanel').hidden=false;
 $('pmMfaChoices').hidden=mode!=='choose';$('pmMfaCodeWrap').hidden=mode==='choose';
 $('pmMfaVerify').hidden=mode==='choose';$('pmMfaQr').hidden=!(mode==='totp'&&qr);
 $('pmMfaSecret').hidden=!(mode==='totp'&&secret);
 $('pmMfaQr').src=qr?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr):'';
 $('pmMfaSecret').textContent=secret?'ম্যানুয়াল সেটআপ কী: '+secret:'';
 $('pmMfaTitle').textContent=mode==='choose'?'Verification পদ্ধতি বেছে নিন':mode==='email'?'Gmail OTP যাচাই':enrolling?'Authenticator App সেটআপ':'Authenticator App যাচাই';
 $('pmMfaHelp').textContent=mode==='choose'?'লগইন সম্পন্ন করতে নিচের যেকোনো একটি দ্বিতীয় ধাপ বেছে নিন।':mode==='email'?'আপনার অ্যাডমিন ইমেইলে পাঠানো ৬ সংখ্যার কোড লিখুন।':enrolling?'QR কোডটি Authenticator App দিয়ে স্ক্যান করুন। এরপর অ্যাপের ৬ সংখ্যার কোড দিন।':'আপনার Authenticator App থেকে বর্তমান ৬ সংখ্যার কোড দিন।';
 $('pmMfaCodeLabel').textContent=mode==='email'?'Gmail-এ পাওয়া ৬ সংখ্যার OTP':'৬ সংখ্যার Authenticator কোড';
 $('pmMfaCode').value='';$('pmMfaCode').inputMode='numeric';$('pmMfaCode').maxLength=6;$('pmMfaCode').pattern='[0-9]{6}';
 $('pmMfaVerify').textContent=mode==='email'?'Gmail OTP যাচাই করুন':'Authenticator কোড যাচাই করুন';
 msg('loginMsg','');
}
async function ensureAdminMfa(){
 const sessionResult=await db.auth.getSession();
 const claims=decodeAdminJwt(sessionResult.data?.session?.access_token||'');
 if(claims.pm_email_mfa===true&&Number(claims.pm_email_mfa_until)>Math.floor(Date.now()/1000))return true;
 const assurance=await db.auth.mfa.getAuthenticatorAssuranceLevel();
 if(!assurance.error&&assurance.data?.currentLevel==='aal2')return true;
 const listed=await db.auth.mfa.listFactors();
 if(listed.error){msg('loginMsg','MFA যাচাই করা যায়নি: '+listed.error.message);return false}
 const factors=(listed.data?.totp||[]).filter(x=>x.status==='verified');
 pmMfaFactorId=factors[0]?.id||'';
 showMfaPanel({mode:'choose'});
 return false;
}
async function beginAuthenticatorMfa(){
 $('pmMfaAuthenticator').disabled=true;msg('loginMsg','Authenticator যাচাইয়ের প্রস্তুতি চলছে...');
 try{
  const listed=await db.auth.mfa.listFactors();if(listed.error)throw listed.error;
  const all=(listed.data?.totp||[]),verified=all.filter(x=>x.status==='verified');
  let qr='',secret='',enrolling=false;
  if(verified.length){pmMfaFactorId=verified[0].id}
  else{
   for(const pending of all.filter(x=>x.status!=='verified')){const removed=await db.auth.mfa.unenroll({factorId:pending.id});if(removed.error)throw removed.error}
   const enrolled=await db.auth.mfa.enroll({factorType:'totp',friendlyName:'Parts Market Admin Authenticator'});
   if(enrolled.error)throw enrolled.error;
   pmMfaFactorId=enrolled.data.id;qr=enrolled.data.totp?.qr_code||'';secret=enrolled.data.totp?.secret||'';enrolling=true;
  }
  pmMfaMode='totp';showMfaPanel({mode:'totp',enrolling,qr,secret});
 }catch(error){msg('loginMsg','Authenticator প্রস্তুত করা যায়নি: '+(error.message||String(error)))}
 finally{$('pmMfaAuthenticator').disabled=false}
}
async function beginEmailMfa(){
 $('pmMfaEmail').disabled=true;msg('loginMsg','আপনার Gmail-এ OTP পাঠানো হচ্ছে...');
 try{
  const {data,error}=await db.functions.invoke('admin-email-mfa',{body:{action:'send'}});
  if(error)throw error;
  if(!data?.success)throw new Error(data?.error||'OTP পাঠানো যায়নি।');
  pmMfaMode='email';showMfaPanel({mode:'email'});
  msg('loginMsg','OTP পাঠানো হয়েছে। ৫ মিনিটের মধ্যে কোডটি লিখুন।');
 }catch(error){msg('loginMsg','Gmail OTP পাঠানো যায়নি: '+(error.message||String(error)))}
 finally{$('pmMfaEmail').disabled=false}
}
async function verifyEmailMfa(){
 const code=$('pmMfaCode').value.trim();
 if(!/^[0-9]{6}$/.test(code)){msg('loginMsg','৬ সংখ্যার সঠিক OTP লিখুন।');return}
 $('pmMfaVerify').disabled=true;msg('loginMsg','Gmail OTP যাচাই হচ্ছে...');
 try{
  const {data,error}=await db.functions.invoke('admin-email-mfa',{body:{action:'verify',code}});
  if(error)throw error;if(!data?.success)throw new Error(data?.error||'OTP সঠিক নয়।');
  const refreshed=await db.auth.refreshSession();if(refreshed.error)throw refreshed.error;
  const claims=decodeAdminJwt(refreshed.data?.session?.access_token||'');
  if(claims.pm_email_mfa!==true||Number(claims.pm_email_mfa_until)<=Math.floor(Date.now()/1000))throw new Error('Email MFA Auth Hook সক্রিয় হয়নি। Supabase Dashboard-এ Custom Access Token Hook সেটআপ করুন।');
  $('pmMfaPanel').hidden=true;pmMfaFactorId='';pmMfaChallengeId='';await authView(pmMfaRecordLogin);
 }catch(error){msg('loginMsg','Gmail OTP যাচাই হয়নি: '+(error.message||String(error)))}
 finally{$('pmMfaVerify').disabled=false}
}
async function verifyAdminMfa(){
 const code=$('pmMfaCode').value.trim();
 if(!/^[0-9]{6}$/.test(code)){msg('loginMsg','৬ সংখ্যার সঠিক কোড লিখুন।');return}
 $('pmMfaVerify').disabled=true;msg('loginMsg','Authenticator কোড যাচাই হচ্ছে...');
 try{
  const challenge=await db.auth.mfa.challenge({factorId:pmMfaFactorId});
  if(challenge.error)throw challenge.error;pmMfaChallengeId=challenge.data.id;
  const verified=await db.auth.mfa.verify({factorId:pmMfaFactorId,challengeId:pmMfaChallengeId,code});
  if(verified.error)throw verified.error;
  $('pmMfaPanel').hidden=true;pmMfaFactorId='';pmMfaChallengeId='';await authView(pmMfaRecordLogin);
 }catch(error){pmMfaChallengeId='';msg('loginMsg','Authenticator কোড যাচাই হয়নি: '+(error.message||String(error))+'। আবার চেষ্টা করুন।')}
 finally{$('pmMfaVerify').disabled=false}
}
let pmMfaMode='choose';
$('pmMfaAuthenticator').onclick=beginAuthenticatorMfa;
$('pmMfaEmail').onclick=beginEmailMfa;
$('pmMfaVerify').onclick=()=>pmMfaMode==='email'?verifyEmailMfa():verifyAdminMfa();
$('pmMfaCode').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();pmMfaMode==='email'?verifyEmailMfa():verifyAdminMfa()}});

$('pmMfaCancel').onclick=async()=>{await db.auth.signOut();user=null;pmMfaFactorId='';pmMfaChallengeId='';$('pmMfaPanel').hidden=true;$('loginScreen').classList.remove('mfa-pending');$('loginScreen').hidden=false;$('app').hidden=true;msg('loginMsg','নিরাপত্তার জন্য লগআউট করা হয়েছে।')};
async function authView(recordLogin=false){if(!user){$('loginScreen').hidden=false;$('app').hidden=true;return}try{const {data,error}=await db.from('profiles').select('role').eq('id',user.id).single();if(error){msg('loginMsg','প্রোফাইল যাচাই করা যায়নি: '+error.message);await db.auth.signOut();user=null;$('loginScreen').hidden=false;$('app').hidden=true;return}if(!['admin','main_admin'].includes(data?.role)){msg('loginMsg','লগইন হয়েছে, কিন্তু এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়।');await db.auth.signOut();user=null;$('loginScreen').hidden=false;$('app').hidden=true;return}if(!(await ensureAdminMfa()))return;isMainAdmin=data.role==='main_admin';window.pmIsMainAdmin=isMainAdmin;await loadAdminTabOrder();$('loginHistoryNav').hidden=!isMainAdmin;$('activityLogNav').hidden=!isMainAdmin;if(window.pmAdminManagement){const access=await window.pmAdminManagement.init(isMainAdmin,user.id);if(access===false)return;}$('loginScreen').classList.remove('mfa-pending');$('loginScreen').hidden=true;$('app').hidden=false;$('adminEmail').textContent=user.email;$('settingsEmail').textContent=user.email;if(recordLogin){const audit=await db.rpc('record_admin_login');if(audit.error)toast('Login History সংরক্ষণ হয়নি। Supabase-এ admin-login-history-migration.sql চালানো হয়েছে কি না দেখুন।')}page('dashboard');await refresh();await loadStoreSettings();const directEditId=new URLSearchParams(location.search).get('edit');if(directEditId){const target=products.find(x=>String(x.id)===String(directEditId));if(target){editProduct(directEditId);toast('নির্বাচিত প্রোডাক্ট সরাসরি এডিট করুন')}else toast('প্রোডাক্টটি পাওয়া যায়নি বা অ্যাক্সেস নেই।')}}catch(err){msg('loginMsg','Admin যাচাইয়ে সমস্যা: '+(err.message||String(err)));$('loginScreen').hidden=false;$('app').hidden=true}}async function login(e){e.preventDefault();if(!db){msg('loginMsg','Supabase সংযোগ পাওয়া যায়নি। config.js এবং নেটওয়ার্ক পরীক্ষা করুন।');return}const captchaToken=window.pmCaptchaToken;if(!captchaToken){msg('loginMsg','প্রথমে Bot Verification সম্পন্ন করুন।');return}msg('loginMsg','লগইন হচ্ছে...');const f=new FormData(e.target);try{const {data,error}=await db.auth.signInWithPassword({email:f.get('email'),password:f.get('password'),options:{captchaToken}});window.pmCaptchaToken='';if(window.turnstile&&window.pmTurnstileWidget!==undefined)window.turnstile.reset(window.pmTurnstileWidget);if(error){msg('loginMsg','লগইন ব্যর্থ: '+error.message);return}user=data.user;pmMfaRecordLogin=true;await authView(true)}catch(err){window.pmCaptchaToken='';if(window.turnstile&&window.pmTurnstileWidget!==undefined)window.turnstile.reset(window.pmTurnstileWidget);msg('loginMsg','লগইন ত্রুটি: '+(err.message||String(err)))}}async function refresh(){const [p,c,o,i,k,bm]=await Promise.all([db.from('products').select('*').order('created_at',{ascending:false}),db.from('categories').select('name,parent_name').order('name'),db.from('orders').select('*').order('created_at',{ascending:false}),db.from('order_items').select('order_id,product_name,unit_price,quantity'),db.from('coupons').select('*').order('created_at',{ascending:false}),db.from('bike_models').select('*').order('name')]);if(p.error)toast(p.error.message);if(c.error)toast('ক্যাটাগরি টেবিল পাওয়া যায়নি। Supabase-এ dynamic-categories.sql চালান।');if(o.error)toast(o.error.message);if(i.error)console.warn('Order item report unavailable:',i.error.message);if(k.error)console.warn('Coupon table unavailable:',k.error.message);if(bm.error)console.warn('Bike models table unavailable. Run bike-models-migration.sql:',bm.error.message);products=p.data||[];categories=c.data||[];orders=o.data||[];orderItems=i.data||[];coupons=k.data||[];bikeModels=bm.data||[];renderBikeModelPickerOptions();renderStats();renderProducts();renderCategories();renderOrders();renderCustomers();renderReports();renderStockAlerts();renderCoupons();renderBikeModels();$('recent').innerHTML=orders.slice(0,5).map(orderLine).join('')||'<p>এখনো কোনো অর্ডার নেই</p>';$('productCategory').innerHTML='<option value="">ক্যাটাগরি নেই (Uncategorized)</option>'+categories.map(c=>'<option value="'+esc(c.name)+'">'+(c.parent_name?esc(c.parent_name)+' / ':'')+esc(c.name)+'</option>').join('');return ![p,c,o].some(x=>x.error)}function renderStats(){const pending=orders.filter(o=>o.status==='pending').length;$('sProducts').textContent=products.length.toLocaleString('en-US');$('sCategories').textContent=categories.length.toLocaleString('en-US');$('sOrders').textContent=orders.length.toLocaleString('en-US');$('sPending').textContent=pending.toLocaleString('en-US');$('sRevenue').textContent=money(orders.reduce((n,o)=>n+Number(o.total||0),0));$('pendingBadge').textContent=pending}function renderStockAlerts(){const low=products.filter(p=>Number(p.stock)<=5).sort((a,b)=>Number(a.stock)-Number(b.stock));$('stockAlerts').innerHTML=low.length?low.map(p=>'<div class="admin-row"><span><b>'+esc(p.name)+'</b><small>'+esc(p.category||'')+' · '+money(p.price)+'</small></span><i class="stock-alert '+(Number(p.stock)===0?'out':'low')+'">'+(Number(p.stock)===0?'স্টক শেষ':'স্টক '+Number(p.stock))+'</i></div>').join(''):'<p class="muted">সব পণ্যের স্টক পর্যাপ্ত আছে।</p>'}function reportOrdersForPeriod(){const period=$('reportPeriod')?.value||'30';const cutoff=period==='all'?0:Date.now()-Number(period)*86400000;return orders.filter(o=>{const time=new Date(o.created_at).getTime();return time>=cutoff&&['confirmed','shipped','delivered'].includes(o.status)})}function renderReports(){if(!$('reportSales'))return;const selected=reportOrdersForPeriod(),ids=new Set(selected.map(o=>String(o.id))),productSales=new Map();let sales=0,delivery=0;selected.forEach(o=>{sales+=Math.max(0,Number(o.total||0)-Number(o.delivery_fee||0));delivery+=Number(o.delivery_fee||0)});orderItems.filter(x=>ids.has(String(x.order_id))).forEach(x=>{const key=x.product_name;const row=productSales.get(key)||{name:key,qty:0,total:0};row.qty+=Number(x.quantity||0);row.total+=Number(x.unit_price||0)*Number(x.quantity||0);productSales.set(key,row)});$('reportSales').textContent=money(sales);$('reportOrders').textContent=selected.length.toLocaleString('en-US');$('reportAverage').textContent=money(selected.length?sales/selected.length:0);$('reportDelivery').textContent=money(delivery);const top=[...productSales.values()].sort((a,b)=>b.qty-a.qty).slice(0,10);$('topProducts').innerHTML=top.length?top.map((x,i)=>'<div class="admin-row"><span><b>'+(i+1)+'. '+esc(x.name)+'</b><small>'+x.qty.toLocaleString('en-US')+'টি বিক্রি</small></span><b>'+money(x.total)+'</b></div>').join(''):'<p class="muted">এই সময়ের মধ্যে কোনো বিক্রির তথ্য নেই।</p>'}function resetCouponForm(){const f=$('couponForm');f.reset();f.elements.id.value='';f.elements.max_uses.value='0';f.elements.active.checked=true;$('couponFormTitle').textContent='নতুন কুপন তৈরি';msg('couponMsg','')}
function splitBikeModels(value){return String(value||'').split(/[,/|;]+/).map(x=>x.trim()).filter(Boolean)}
let selectedBikeModels=[];
function renderBikeModelPickerOptions(){
 const list=$('bikeModelOptions'),search=($('bikeModelSearch')?.value||'').trim().toLocaleLowerCase();
 if(!list)return;
 const matches=bikeModels.filter(m=>m.name.toLocaleLowerCase().includes(search));
 list.innerHTML=matches.length?matches.map(m=>'<button type="button" class="bike-model-option '+(selectedBikeModels.some(x=>x.toLocaleLowerCase()===m.name.toLocaleLowerCase())?'selected':'')+'" data-bike-option="'+esc(m.id)+'"><span>'+esc(m.name)+'</span><b>'+(selectedBikeModels.some(x=>x.toLocaleLowerCase()===m.name.toLocaleLowerCase())?'✓':'＋')+'</b></button>').join(''):'<p class="bike-model-empty">কোনো মডেল পাওয়া যায়নি। Bike Models বিভাগ থেকে মডেল যোগ করুন।</p>';
}
function setSelectedBikeModels(names=[]){
 selectedBikeModels=[...new Map(names.map(x=>String(x).trim()).filter(Boolean).map(x=>[x.toLocaleLowerCase(),x])).values()];
 const hidden=$('productCompatibility');if(hidden)hidden.value=selectedBikeModels.join(', ');
 const chips=$('bikeModelSelected');
 if(chips)chips.innerHTML=selectedBikeModels.map(name=>'<span class="bike-model-chip">'+esc(name)+'<button type="button" data-bike-remove="'+esc(name)+'" aria-label="'+esc(name)+' বাদ দিন">×</button></span>').join('')||'<span class="bike-model-placeholder">কোনো মডেল নির্বাচন করা হয়নি</span>';
 renderBikeModelPickerOptions();
}
function toggleBikeModelPicker(force){
 const dropdown=$('bikeModelDropdown'),trigger=$('bikeModelTrigger');if(!dropdown||!trigger)return;
 const open=typeof force==='boolean'?force:dropdown.hidden;
 dropdown.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
 if(open){$('bikeModelSearch').value='';renderBikeModelPickerOptions();$('bikeModelSearch').focus()}
}

function renderBikeModels(){const list=$('bikeModelsList');if(!list)return;$('bikeModelCount').textContent=bikeModels.length.toLocaleString('en-US');list.innerHTML=bikeModels.length?bikeModels.map(m=>'<div class="admin-row"><span><b>'+esc(m.name)+'</b></span><span class="actions"><button type="button" data-bike-edit="'+esc(m.id)+'">এডিট</button><button type="button" class="delete" data-bike-delete="'+esc(m.id)+'">ডিলিট</button></span></div>').join(''):'<p class="muted">কোনো Bike Model যোগ করা হয়নি।</p>';document.querySelectorAll('[data-bike-edit]').forEach(b=>b.onclick=()=>{const m=bikeModels.find(x=>String(x.id)===b.dataset.bikeEdit);if(!m)return;const f=$('bikeModelForm');f.elements.id.value=m.id;f.elements.name.value=m.name;$('bikeModelFormTitle').textContent='বাইক মডেল সম্পাদনা';msg('bikeModelMsg','')});document.querySelectorAll('[data-bike-delete]').forEach(b=>b.onclick=()=>deleteBikeModel(b.dataset.bikeDelete))}
function resetBikeModelForm(){const f=$('bikeModelForm');if(!f)return;f.reset();f.elements.id.value='';$('bikeModelFormTitle').textContent='নতুন বাইক মডেল';msg('bikeModelMsg','')}
async function saveBikeModel(e){e.preventDefault();const f=e.target,id=f.elements.id.value,name=f.elements.name.value.trim();if(!name)return;const duplicate=bikeModels.find(m=>m.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&String(m.id)!==String(id));if(duplicate){msg('bikeModelMsg','এই মডেলটি আগে থেকেই আছে।');return}msg('bikeModelMsg','সেভ হচ্ছে...');if(!id){const {error}=await db.from('bike_models').insert({name});if(error){msg('bikeModelMsg','সেভ হয়নি: '+error.message);return}}else{const old=bikeModels.find(m=>String(m.id)===String(id));if(!old)return;const affected=products.filter(p=>splitBikeModels(p.compatibility).some(x=>x.toLocaleLowerCase()===old.name.toLocaleLowerCase()));for(const p of affected){const updated=splitBikeModels(p.compatibility).map(x=>x.toLocaleLowerCase()===old.name.toLocaleLowerCase()?name:x);const {error}=await db.from('products').update({compatibility:[...new Set(updated)].join(', ')}).eq('id',p.id);if(error){msg('bikeModelMsg','পণ্যের Compatibility আপডেট হয়নি: '+error.message+'। মডেলের নাম পরিবর্তন করা হয়নি।');await refresh();return}}const {error}=await db.from('bike_models').update({name}).eq('id',id);if(error){msg('bikeModelMsg','মডেল আপডেট হয়নি: '+error.message);await refresh();return}}resetBikeModelForm();await refresh();page('bike-models');toast('Bike Model সেভ হয়েছে')}
async function deleteBikeModel(id){const model=bikeModels.find(m=>String(m.id)===String(id));if(!model||!confirm('"'+model.name+'" মুছে ফেলবেন? পণ্যের অন্য তথ্য ও অন্য মডেল অক্ষত থাকবে; শুধু এই Compatibility নামটি সরানো হবে।'))return;for(const p of products.filter(p=>splitBikeModels(p.compatibility).some(x=>x.toLocaleLowerCase()===model.name.toLocaleLowerCase()))){const remaining=splitBikeModels(p.compatibility).filter(x=>x.toLocaleLowerCase()!==model.name.toLocaleLowerCase());const {error}=await db.from('products').update({compatibility:remaining.join(', ')}).eq('id',p.id);if(error){toast('পণ্যের Compatibility আপডেট হয়নি: '+error.message);await refresh();return}}const {error}=await db.from('bike_models').delete().eq('id',id);if(error){toast('মডেল ডিলিট হয়নি: '+error.message);await refresh();return}await refresh();toast('Bike Model মুছে ফেলা হয়েছে')}
function renderCoupons(){if(!$('couponsList'))return;$('couponsList').innerHTML=coupons.length?coupons.map(c=>'<div class="admin-row coupon-row"><span><b>'+esc(c.code)+'</b><small>ছাড় '+money(c.discount_amount)+' · ব্যবহার '+Number(c.used_count||0)+'/'+(c.max_uses==null?'সীমাহীন':Number(c.max_uses))+'</small></span><span class="actions"><i class="coupon-state '+(c.active?'on':'off')+'">'+(c.active?'চালু':'বন্ধ')+'</i><button data-coupon-edit="'+esc(c.id)+'">এডিট</button><button data-coupon-toggle="'+esc(c.id)+'">'+(c.active?'বন্ধ':'চালু')+'</button><button class="delete" data-coupon-delete="'+esc(c.id)+'">ডিলিট</button></span></div>').join(''):'<p class="muted">এখনো কোনো কুপন তৈরি করা হয়নি।</p>';document.querySelectorAll('[data-coupon-edit]').forEach(b=>b.onclick=()=>{const c=coupons.find(x=>String(x.id)===b.dataset.couponEdit);if(!c)return;const f=$('couponForm');f.elements.id.value=c.id;f.elements.code.value=c.code;f.elements.discount_amount.value=c.discount_amount;f.elements.max_uses.value=c.max_uses??0;f.elements.active.checked=!!c.active;$('couponFormTitle').textContent='কুপন সম্পাদনা';page('coupons');f.scrollIntoView({behavior:'smooth',block:'center'})});document.querySelectorAll('[data-coupon-toggle]').forEach(b=>b.onclick=async()=>{const c=coupons.find(x=>String(x.id)===b.dataset.couponToggle);if(!c)return;const {error}=await db.from('coupons').update({active:!c.active}).eq('id',c.id);if(error){toast(error.message);return}await refresh();toast('কুপনের অবস্থা আপডেট হয়েছে')});document.querySelectorAll('[data-coupon-delete]').forEach(b=>b.onclick=async()=>{const c=coupons.find(x=>String(x.id)===b.dataset.couponDelete);if(!c||!confirm('এই কুপনটি ডিলিট করবেন?'))return;const {error}=await db.from('coupons').delete().eq('id',c.id);if(error){toast(error.message);return}await refresh();resetCouponForm();toast('কুপন ডিলিট হয়েছে')})}
async function saveCoupon(e){e.preventDefault();const f=e.target,code=f.elements.code.value.trim().toUpperCase(),discount=Number(f.elements.discount_amount.value),maxRaw=Number(f.elements.max_uses.value||0);if(!code){msg('couponMsg','কুপন কোড লিখুন।');return}if(!Number.isInteger(discount)||discount<1){msg('couponMsg','ছাড়ের পরিমাণ কমপক্ষে ১ টাকা হতে হবে।');return}if(!Number.isInteger(maxRaw)||maxRaw<0){msg('couponMsg','ব্যবহার সংখ্যা ০ অথবা তার বেশি পূর্ণসংখ্যা দিন।');return}const row={code,discount_amount:discount,max_uses:maxRaw===0?null:maxRaw,active:f.elements.active.checked};const q=f.elements.id.value?db.from('coupons').update(row).eq('id',f.elements.id.value):db.from('coupons').insert(row);const {error}=await q;if(error){msg('couponMsg',error.message);return}resetCouponForm();await refresh();toast('কুপন সফলভাবে সেভ হয়েছে')}
function exportReportCSV(){const selected=reportOrdersForPeriod();const rows=[['Order ID','Date','Customer','Phone','Status','Product subtotal','Delivery fee','Total'],...selected.map(o=>[o.id,o.created_at,o.customer_name,o.phone,o.status,Math.max(0,Number(o.total||0)-Number(o.delivery_fee||0)),Number(o.delivery_fee||0),Number(o.total||0)])];const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='parts-market-sales-report.csv';a.click();URL.revokeObjectURL(url)}function renderProducts(){const term=($('productSearch').value||'').toLowerCase();$('productsList').innerHTML=products.filter(p=>(p.name+' '+p.category+' '+(p.compatibility||'')).toLowerCase().includes(term)).map(p=>'<div class="admin-row product-admin-row"><span class="product-admin-info"><b data-no-translate>'+esc(p.name)+'</b><small><span data-product-value data-no-translate>'+esc(p.category)+'</span> · '+money(p.price)+' · বাইক: <span data-product-value data-no-translate>'+esc(p.compatibility||'সব')+'</span> · '+(Number(p.stock)>0?'স্টক '+Number(p.stock):'স্টক আউট')+'</small></span><span class="actions" aria-label="Product actions"><button data-stock-dec="'+p.id+'" '+(Number(p.stock)<=0?'disabled':'')+'>−</button><button data-stock-inc="'+p.id+'">+</button><button data-edit="'+p.id+'">এডিট</button><button class="delete" data-delete="'+p.id+'">ডিলিট</button></span></div>').join('')||'<p>কোনো পণ্য নেই</p>';document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteProduct(b.dataset.delete));document.querySelectorAll('[data-stock-inc],[data-stock-dec]').forEach(b=>b.onclick=()=>adjustStock(b.dataset.stockInc||b.dataset.stockDec,b.hasAttribute('data-stock-inc')?1:-1))}async function adjustStock(id,delta){const p=products.find(x=>String(x.id)===String(id));if(!p)return;const next=Math.max(0,Number(p.stock||0)+delta);const {error}=await db.from('products').update({stock:next}).eq('id',id);if(error)return msg('productMsg','স্টক আপডেট হয়নি: '+error.message);p.stock=next;renderProducts();renderStockAlerts();}
function categoryDescendants(name,includeSelf=true,seen=new Set()){const out=includeSelf?[name]:[];if(seen.has(name))return out;seen.add(name);categories.filter(c=>c.parent_name===name).forEach(c=>out.push(...categoryDescendants(c.name,true,seen)));return out}
function categoryPath(name){const path=[],seen=new Set();let c=categories.find(x=>x.name===name);while(c&&!seen.has(c.name)){seen.add(c.name);path.unshift(c.name);c=categories.find(x=>x.name===c.parent_name)}return path}
function renderCategoryParentOptions(selected='',exclude=''){const s=$('categoryParent');if(!s)return;const blocked=new Set(exclude?categoryDescendants(exclude):[]);s.innerHTML='<option value="">মূল ক্যাটাগরি (Main Category)</option>'+categories.filter(c=>!blocked.has(c.name)).map(c=>'<option value="'+esc(c.name)+'">'+esc(categoryPath(c.name).join(' / '))+'</option>').join('');s.value=selected||''}
function renderCategories(){
 $('categoryCount').textContent=categories.length.toLocaleString('en-US');
 const row=(c,depth=0,seen=new Set())=>{if(seen.has(c.name))return '';const next=new Set(seen);next.add(c.name);const children=categories.filter(x=>x.parent_name===c.name);return '<div class="pm-admin-category-row" style="--category-depth:'+Math.min(depth,5)+'"><div class="pm-admin-category-label"><b data-no-translate>'+esc(c.name)+'</b><small>'+(children.length?children.length+'টি Sub-category':'')+'</small></div><span class="actions"><button type="button" data-cat-edit="'+esc(c.name)+'">এডিট</button><button type="button" class="delete" data-cat-delete="'+esc(c.name)+'">ডিলিট</button></span></div>'+children.map(x=>row(x,depth+1,next)).join('')};
 $('categoriesList').innerHTML=categories.filter(c=>!c.parent_name).map(c=>row(c)).join('')||'<p>কোনো ক্যাটাগরি নেই</p>';renderCategoryParentOptions();
 document.querySelectorAll('[data-cat-edit]').forEach(b=>b.onclick=()=>{const c=categories.find(x=>x.name===b.dataset.catEdit),f=$('categoryForm');if(!c)return;f.elements.old.value=c.name;f.elements.name.value=c.name;renderCategoryParentOptions(c.parent_name||'',c.name);$('categoryHeading').textContent='ক্যাটাগরি এডিট';f.scrollIntoView({behavior:'smooth',block:'center'})});
 document.querySelectorAll('[data-cat-delete]').forEach(b=>b.onclick=()=>deleteCategory(b.dataset.catDelete));
}
async function saveCategory(e){
 e.preventDefault();const f=e.target,old=f.elements.old.value.trim(),name=f.elements.name.value.trim(),parent_name=f.elements.parent_name.value||null;
 if(!name)return msg('categoryMsg','ক্যাটাগরির নাম লিখুন');
 if(parent_name===name||(old&&parent_name&&categoryDescendants(old).includes(parent_name)))return msg('categoryMsg','নিজের বা নিজের অধস্তন Category-কে Parent করা যাবে না।');
 if(categories.some(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&c.name!==old))return msg('categoryMsg','এই নামে Category আগে থেকেই আছে।');
 msg('categoryMsg','সেভ হচ্ছে...');
 if(old){const renamed=old!==name,{error}=await db.from('categories').update({name,parent_name}).eq('name',old);if(error)return msg('categoryMsg',error.message);if(renamed){const child=await db.from('categories').update({parent_name:name}).eq('parent_name',old);if(child.error)return msg('categoryMsg','নাম বদলেছে; Sub-category parent update হয়নি: '+child.error.message);const moved=await db.from('products').update({category:name}).eq('category',old);if(moved.error)return msg('categoryMsg','নাম বদলেছে; Product category update হয়নি: '+moved.error.message)}}else{const {error}=await db.from('categories').insert({name,parent_name});if(error)return msg('categoryMsg',error.message)}
 f.reset();f.elements.old.value='';$('categoryHeading').textContent='নতুন ক্যাটাগরি';renderCategoryParentOptions();msg('categoryMsg','সফলভাবে সেভ হয়েছে');await refresh();
}
async function deleteCategory(name){const children=categories.filter(c=>c.parent_name===name),assigned=products.filter(p=>p.category===name);if(children.length||assigned.length)return toast('এই Category-তে '+(children.length?'Sub-category':'')+(children.length&&assigned.length?' ও ':'')+(assigned.length?assigned.length+'টি Product':'')+' যুক্ত আছে। আগে এগুলো অন্য Category-তে সরান; কোনো তথ্য মুছে ফেলা হয়নি।');if(!confirm('"'+name+'" Category মুছবেন?'))return;const {error}=await db.from('categories').delete().eq('name',name);if(error)return toast('Category মুছতে সমস্যা: '+error.message);await refresh();toast('Category মুছে ফেলা হয়েছে।')}
function clearVariantEditor(){const list=$('variantsList');if(list)list.innerHTML=''}
function addVariantRow(v={}){const list=$('variantsList');if(!list)return;const row=document.createElement('div');row.className='variant-editor-row';row.dataset.images=JSON.stringify(Array.isArray(v.images)?v.images:[]);row.innerHTML='<div class="variant-editor-fields"><label>Colour Name<input class="variant-name" required maxlength="40" placeholder="যেমন: Red" value="'+esc(v.name||'')+'"></label><label>দাম (৳) <small>ঐচ্ছিক</small><input class="variant-price" type="number" min="0" step="1" value="'+(v.price??'')+'" placeholder="খালি রাখলে মূল দাম"></label><label>স্টক <small>ঐচ্ছিক</small><input class="variant-stock" type="number" min="0" step="1" value="'+(v.stock??'')+'" placeholder="খালি রাখলে মূল স্টক"></label></div><label class="variant-image-label">এই Colour-এর ছবি (একাধিক নির্বাচন করা যাবে)<input class="variant-image-files" type="file" accept="image/*" multiple></label><div class="variant-selected-preview"></div><div class="variant-existing-images"></div><button type="button" class="variant-remove">এই Colour বাদ দিন</button>';const preview=row.querySelector('.variant-existing-images');const images=Array.isArray(v.images)?v.images:[];preview.innerHTML=images.map((url,i)=>'<div class="variant-existing-item"><img src="'+esc(url)+'" alt="বর্তমান Colour ছবি"><small>আগের ছবি</small><button type="button" data-edit-variant-existing="'+esc(url)+'" data-photo-index="'+i+'">Edit</button></div>').join('')+(images.length?'<small>আগের ছবি সংরক্ষিত থাকবে।</small>':'');row.querySelector('.variant-remove').onclick=()=>row.remove();list.appendChild(row);bindVariantPhotoEditors(row)}
async function prepareProductImage(file,options={}){
  const optimizer=window.PMImageOptimizer;
  if(!optimizer||typeof optimizer.optimize!=="function"){
    throw new Error("Image optimizer লোড হয়নি। নিরাপত্তার জন্য Original ছবি আপলোড বন্ধ রাখা হয়েছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।");
  }
  const result=await optimizer.optimize(file,options);
  const ext=result.file.name.split(".").pop().toLowerCase();
  return{
    blob:result.file,
    ext,
    contentType:result.file.type,
    originalSize:result.originalSize,
    optimizedSize:result.optimizedSize,
    compressed:result.compressed
  };
}
async function uploadVariantImage(file,uploadedUrls=[]){if(!file.type.startsWith('image/'))throw new Error('শুধু ছবির ফাইল নির্বাচন করুন।');const prepared=await prepareProductImage(file),path='variants/'+crypto.randomUUID()+'.'+prepared.ext;const up=await db.storage.from('product-images').upload(path,prepared.blob,{upsert:false,contentType:prepared.contentType});if(up.error)throw up.error;const url=db.storage.from('product-images').getPublicUrl(path).data.publicUrl;uploadedUrls.push(url);return url}
function clearGallerySelection(){selectedGalleryFiles.forEach(x=>{if(x.preview)URL.revokeObjectURL(x.preview)});selectedGalleryFiles=[];const picker=$('galleryPicker');if(picker)picker.value='';renderGalleryPreview()}function renderGalleryPreview(){const preview=$('galleryPreview');preview.innerHTML=selectedGalleryFiles.map((x,i)=>'<div class="gallery-thumb" draggable="true" data-new-gallery-card="'+i+'"><img src="'+x.preview+'" alt="নির্বাচিত ছবি"><small>নতুন ছবি '+(i+1)+'</small><button type="button" data-gallery-up="'+i+'" '+(i===0?'disabled':'')+'>↑ আগে</button><button type="button" data-gallery-down="'+i+'" '+(i===selectedGalleryFiles.length-1?'disabled':'')+'>↓ পরে</button><button type="button" data-gallery-edit="'+i+'">✎ Edit</button><button type="button" data-gallery-remove="'+i+'">✕ বাদ দিন</button></div>').join('');const count=selectedGalleryFiles.length;const note=$('gallerySelectionCount');if(note)note.textContent=count?count.toLocaleString('en-US')+'টি ছবি নির্বাচিত':'এখনো কোনো ছবি নির্বাচন করা হয়নি';preview.querySelectorAll('[data-gallery-remove],[data-gallery-up],[data-gallery-down]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.galleryRemove??b.dataset.galleryUp??b.dataset.galleryDown);if(b.hasAttribute('data-gallery-remove')){const item=selectedGalleryFiles.splice(i,1)[0];if(item?.preview)URL.revokeObjectURL(item.preview)}else{const to=b.hasAttribute('data-gallery-up')?i-1:i+1;if(to<0||to>=selectedGalleryFiles.length)return;[selectedGalleryFiles[i],selectedGalleryFiles[to]]=[selectedGalleryFiles[to],selectedGalleryFiles[i]]}renderGalleryPreview()});preview.querySelectorAll('[data-gallery-edit]').forEach(b=>b.onclick=()=>attachGalleryEditor(selectedGalleryFiles[Number(b.dataset.galleryEdit)].file,Number(b.dataset.galleryEdit)));preview.querySelectorAll('[data-new-gallery-card]').forEach(card=>{card.ondragstart=e=>{e.dataTransfer.setData('text/plain',card.dataset.newGalleryCard);e.dataTransfer.effectAllowed='move'};card.ondragover=e=>{e.preventDefault();card.classList.add('drag-over')};card.ondragleave=()=>card.classList.remove('drag-over');card.ondrop=e=>{e.preventDefault();card.classList.remove('drag-over');const from=Number(e.dataTransfer.getData('text/plain')),to=Number(card.dataset.newGalleryCard);if(from===to||!selectedGalleryFiles[from]||!selectedGalleryFiles[to])return;const [moved]=selectedGalleryFiles.splice(from,1);selectedGalleryFiles.splice(to,0,moved);renderGalleryPreview()}})}async function uploadImagesWithLimit(files,limit=3,uploadedUrls=[]){const results=new Array(files.length);let next=0;async function worker(){while(next<files.length){const index=next++;results[index]=await uploadVariantImage(files[index],uploadedUrls)}}const settled=await Promise.allSettled(Array.from({length:Math.min(limit,files.length)},()=>worker()));const failed=settled.find(result=>result.status==='rejected');if(failed)throw failed.reason;return results}function editProduct(id){const p=products.find(x=>String(x.id)===String(id)),f=$('productForm');clearGallerySelection();f.elements.image.value='';for(const k of ['id','name','price','stock','category','description','youtube_video_url','facebook_video_url','tiktok_video_url','seo_title','seo_description','image_alt'])if(f.elements[k])f.elements[k].value=p[k]??'';setSelectedBikeModels(splitBikeModels(p.compatibility));f.dataset.productMedia=JSON.stringify([...new Set([p.image_url,...(Array.isArray(p.images)?p.images:[])].filter(Boolean))]);f.dataset.productMediaBefore=f.dataset.productMedia;f.dataset.oldMainImageUrl=p.image_url||'';pendingImageReplacements.clear();replacedStorageUrls.clear();$('mainImageEditor').textContent='';renderExistingProductImages();clearVariantEditor();const variants=Array.isArray(p.variants)&&p.variants.length?p.variants:(Array.isArray(p.colors)?p.colors.map(name=>({name,price:p.price,stock:p.stock,images:[]})):[]);variants.forEach(v=>addVariantRow(v));$('productFormTitle').textContent='পণ্য সম্পাদনা';f.hidden=false;page('products');f.scrollIntoView({behavior:'smooth'})}

/* Product photo editor */
let photoEditorCanvas=null,photoEditorContext=null,photoEditorFileCallback=null,photoEditorTexts=[],photoEditorSelectedText=-1,photoEditorDrag=null,photoEditorBrightness=100,photoEditorContrast=100,photoEditorCropCanvas=null,photoEditorCropContext=null,photoEditorCropRect=null,photoEditorCropStart=null,photoEditorCropImage=null,pendingImageReplacements=new Map(),replacedStorageUrls=new Set();
function photoEditorDrawCropStage(){if(!photoEditorCropCanvas||!photoEditorCropImage)return;const c=photoEditorCropCanvas,ctx=photoEditorCropContext;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(photoEditorCropImage,0,0,c.width,c.height);if(photoEditorCropRect){const r=photoEditorCropRect;ctx.save();ctx.fillStyle='rgba(0,0,0,.48)';ctx.fillRect(0,0,c.width,c.height);ctx.clearRect(r.x,r.y,r.w,r.h);ctx.drawImage(photoEditorCropImage,r.x,r.y,r.w,r.h,r.x,r.y,r.w,r.h);ctx.strokeStyle='#ff4058';ctx.lineWidth=Math.max(2,c.width/700);ctx.setLineDash([10,6]);ctx.strokeRect(r.x,r.y,r.w,r.h);ctx.setLineDash([]);ctx.restore()}}
function photoEditorCropPoint(e){const r=photoEditorCropCanvas.getBoundingClientRect();return{x:Math.max(0,Math.min(photoEditorCropCanvas.width,(e.clientX-r.left)*photoEditorCropCanvas.width/r.width)),y:Math.max(0,Math.min(photoEditorCropCanvas.height,(e.clientY-r.top)*photoEditorCropCanvas.height/r.height))}}
function bindPhotoEditorCropCanvas(){const c=photoEditorCropCanvas;c.onpointerdown=e=>{const p=photoEditorCropPoint(e);photoEditorCropStart=p;photoEditorCropRect={x:p.x,y:p.y,w:1,h:1};c.setPointerCapture(e.pointerId);photoEditorDrawCropStage()};c.onpointermove=e=>{if(!photoEditorCropStart)return;const p=photoEditorCropPoint(e),x=Math.min(p.x,photoEditorCropStart.x),y=Math.min(p.y,photoEditorCropStart.y);photoEditorCropRect={x,y,w:Math.abs(p.x-photoEditorCropStart.x),h:Math.abs(p.y-photoEditorCropStart.y)};photoEditorDrawCropStage()};const finish=()=>{if(photoEditorCropRect&&(photoEditorCropRect.w<20||photoEditorCropRect.h<20))photoEditorCropRect={x:0,y:0,w:c.width,h:c.height};photoEditorCropStart=null;photoEditorDrawCropStage()};c.onpointerup=finish;c.onpointercancel=finish}
function photoEditorRotate(degrees){if(!photoEditorCropImage||!photoEditorCropCanvas)return;const old=photoEditorCropImage,w=old.width,h=old.height,tmp=document.createElement('canvas'),swap=Math.abs(degrees)%180===90;tmp.width=swap?h:w;tmp.height=swap?w:h;const ctx=tmp.getContext('2d');ctx.translate(tmp.width/2,tmp.height/2);ctx.rotate(degrees*Math.PI/180);ctx.drawImage(old,-w/2,-h/2);photoEditorCropImage=tmp;photoEditorCropCanvas.width=tmp.width;photoEditorCropCanvas.height=tmp.height;photoEditorCropRect={x:0,y:0,w:tmp.width,h:tmp.height};photoEditorDrawCropStage()}
function openPhotoEditor(file,onSave){if(!file)return;photoEditorFileCallback=onSave;photoEditorTexts=[];photoEditorSelectedText=-1;photoEditorBrightness=100;photoEditorContrast=100;photoEditorDrag=null;$('photoEditorBrightness').value=100;$('photoEditorContrast').value=100;$('photoEditorText').value='';$('photoEditorTextSize').value=5;$('photoEditorTextColor').value='#ffffff';$('photoEditorBold').checked=true;$('photoEditorCanvasWrap').hidden=true;$('photoEditorCropWrap').hidden=false;$('photoEditorCropActions').hidden=false;$('photoEditorSave').disabled=true;$('photoEditorMessage').textContent='ছবি লোড হচ্ছে…';$('photoEditorModal').hidden=false;photoEditorCropCanvas=$('photoEditorCropCanvas');photoEditorCropContext=photoEditorCropCanvas.getContext('2d');const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);try{const scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight));photoEditorCropImage=document.createElement('canvas');photoEditorCropImage.width=Math.max(1,Math.round(img.naturalWidth*scale));photoEditorCropImage.height=Math.max(1,Math.round(img.naturalHeight*scale));photoEditorCropImage.getContext('2d').drawImage(img,0,0,photoEditorCropImage.width,photoEditorCropImage.height);photoEditorCropCanvas.width=photoEditorCropImage.width;photoEditorCropCanvas.height=photoEditorCropImage.height;photoEditorCropRect={x:0,y:0,w:photoEditorCropCanvas.width,h:photoEditorCropCanvas.height};bindPhotoEditorCropCanvas();photoEditorDrawCropStage();$('photoEditorMessage').textContent='ছবির ওপর আঙুল টেনে Crop-এর জায়গা নির্বাচন করুন। পুরো ছবি রাখতে Crop Apply চাপুন।'}catch(err){$('photoEditorMessage').textContent='ছবি প্রস্তুত করা যায়নি: '+err.message;toast('ছবি খোলা যায়নি: '+err.message)}};img.onerror=()=>{URL.revokeObjectURL(url);$('photoEditorMessage').textContent='ছবিটি পড়া যায়নি। JPG/PNG ছবি দিয়ে চেষ্টা করুন।'};img.src=url}
function closePhotoEditor(){$('photoEditorModal').hidden=true;photoEditorFileCallback=null;photoEditorCanvas=null;photoEditorContext=null;photoEditorCropImage=null;photoEditorCropStart=null;photoEditorDrag=null}
async function openExistingPhotoEditor(url,onSave){try{const response=await fetch(url);if(!response.ok)throw new Error('পুরোনো ছবিটি লোড করা যায়নি।');const blob=await response.blob();openPhotoEditor(new File([blob],'product-photo.jpg',{type:blob.type||'image/jpeg'}),onSave)}catch(err){toast('ছবি এডিট করা যায়নি: '+err.message)}}
function drawPhotoEditorCanvas(){if(!photoEditorCanvas||!photoEditorContext)return;const c=photoEditorCanvas,ctx=photoEditorContext;ctx.clearRect(0,0,c.width,c.height);ctx.filter='brightness('+photoEditorBrightness+'%) contrast('+photoEditorContrast+'%)';ctx.drawImage(c._source,0,0,c.width,c.height);ctx.filter='none';photoEditorTexts.forEach((t,i)=>{const size=Math.max(12,Math.round(t.size*c.width/1000));ctx.font=(t.bold?'bold ':'')+size+'px Arial,sans-serif';ctx.textBaseline='middle';ctx.lineWidth=Math.max(2,size*.09);ctx.strokeStyle='rgba(0,0,0,.65)';ctx.fillStyle=t.color;const x=t.x*c.width,y=t.y*c.height;ctx.strokeText(t.text,x,y);ctx.fillText(t.text,x,y);if(i===photoEditorSelectedText){ctx.strokeStyle='#ff5364';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(x-5,y-size*.7,ctx.measureText(t.text).width+10,size*1.4);ctx.setLineDash([])}})}
function photoEditorPoint(e){const r=photoEditorCanvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*photoEditorCanvas.width,y:(e.clientY-r.top)/r.height*photoEditorCanvas.height}}
function bindPhotoEditorCanvas(){photoEditorCanvas.onpointerdown=e=>{const p=photoEditorPoint(e);let hit=-1;for(let i=photoEditorTexts.length-1;i>=0;i--){const t=photoEditorTexts[i],size=Math.max(12,Math.round(t.size*photoEditorCanvas.width/1000));photoEditorContext.font=(t.bold?'bold ':'')+size+'px Arial,sans-serif';const w=photoEditorContext.measureText(t.text).width;if(p.x>=t.x*photoEditorCanvas.width-8&&p.x<=t.x*photoEditorCanvas.width+w+8&&p.y>=t.y*photoEditorCanvas.height-size&&p.y<=t.y*photoEditorCanvas.height+size){hit=i;break}}photoEditorSelectedText=hit;if(hit>=0){const selected=photoEditorTexts[hit];$('photoEditorText').value=selected.text;$('photoEditorTextColor').value=selected.color;$('photoEditorTextSize').value=selected.size;$('photoEditorBold').checked=selected.bold;photoEditorDrag={x:p.x,y:p.y,tx:selected.x,ty:selected.y};photoEditorCanvas.setPointerCapture(e.pointerId)}drawPhotoEditorCanvas()};photoEditorCanvas.onpointermove=e=>{if(!photoEditorDrag)return;const p=photoEditorPoint(e),t=photoEditorTexts[photoEditorSelectedText];t.x=Math.max(0,Math.min(1,photoEditorDrag.tx+(p.x-photoEditorDrag.x)/photoEditorCanvas.width));t.y=Math.max(0,Math.min(1,photoEditorDrag.ty+(p.y-photoEditorDrag.y)/photoEditorCanvas.height));drawPhotoEditorCanvas()};photoEditorCanvas.onpointerup=()=>photoEditorDrag=null;photoEditorCanvas.onpointercancel=()=>photoEditorDrag=null}
function replaceInputFile(input,file){const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))}
function drawPhotoEditorCanvas(){if(!photoEditorCanvas||!photoEditorContext)return;const c=photoEditorCanvas,ctx=photoEditorContext;ctx.clearRect(0,0,c.width,c.height);ctx.filter='brightness('+photoEditorBrightness+'%) contrast('+photoEditorContrast+'%)';ctx.drawImage(c._source,0,0,c.width,c.height);ctx.filter='none';photoEditorTexts.forEach((t,i)=>{const size=Math.max(12,Math.round(t.size*c.width/1000));ctx.font=(t.bold?'bold ':'')+size+'px Arial,sans-serif';ctx.textBaseline='middle';ctx.lineWidth=Math.max(2,size*.09);ctx.strokeStyle='rgba(0,0,0,.6)';ctx.fillStyle=t.color;const x=t.x*c.width,y=t.y*c.height;ctx.strokeText(t.text,x,y);ctx.fillText(t.text,x,y);if(i===photoEditorSelectedText){ctx.strokeStyle='#ff5364';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(x-5,y-size*.7,ctx.measureText(t.text).width+10,size*1.4);ctx.setLineDash([])}})}
function photoEditorPoint(e){const r=photoEditorCanvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*photoEditorCanvas.width,y:(e.clientY-r.top)/r.height*photoEditorCanvas.height}}
function bindPhotoEditorCanvas(){photoEditorCanvas.onpointerdown=e=>{const p=photoEditorPoint(e);let hit=-1;for(let i=photoEditorTexts.length-1;i>=0;i--){const t=photoEditorTexts[i],size=Math.max(12,Math.round(t.size*photoEditorCanvas.width/1000));photoEditorContext.font=(t.bold?'bold ':'')+size+'px Arial,sans-serif';const w=photoEditorContext.measureText(t.text).width;if(p.x>=t.x*photoEditorCanvas.width-8&&p.x<=t.x*photoEditorCanvas.width+w+8&&p.y>=t.y*photoEditorCanvas.height-size&&p.y<=t.y*photoEditorCanvas.height+size){hit=i;break}}photoEditorSelectedText=hit;if(hit>=0){const selected=photoEditorTexts[hit];$('photoEditorText').value=selected.text;$('photoEditorTextColor').value=selected.color;$('photoEditorTextSize').value=selected.size;$('photoEditorBold').checked=selected.bold;photoEditorDrag={x:p.x,y:p.y,tx:photoEditorTexts[hit].x,ty:photoEditorTexts[hit].y};photoEditorCanvas.setPointerCapture(e.pointerId)}drawPhotoEditorCanvas()};photoEditorCanvas.onpointermove=e=>{if(!photoEditorDrag)return;const p=photoEditorPoint(e),t=photoEditorTexts[photoEditorSelectedText];t.x=Math.max(0,Math.min(1,photoEditorDrag.tx+(p.x-photoEditorDrag.x)/photoEditorCanvas.width));t.y=Math.max(0,Math.min(1,photoEditorDrag.ty+(p.y-photoEditorDrag.y)/photoEditorCanvas.height));drawPhotoEditorCanvas()};photoEditorCanvas.onpointerup=()=>photoEditorDrag=null;photoEditorCanvas.onpointercancel=()=>photoEditorDrag=null}
$('photoEditorClose').onclick=closePhotoEditor;$('photoEditorModal').addEventListener('click',e=>{if(e.target===$('photoEditorModal'))closePhotoEditor()});$('photoEditorRotateLeft').onclick=()=>photoEditorRotate(-90);$('photoEditorRotateRight').onclick=()=>photoEditorRotate(90);
$('photoEditorApplyCrop').onclick=()=>{if(!photoEditorCropImage||!photoEditorCropRect)return;const r=photoEditorCropRect,c=document.createElement('canvas');c.width=Math.max(1,Math.round(r.w));c.height=Math.max(1,Math.round(r.h));c.getContext('2d').drawImage(photoEditorCropImage,r.x,r.y,r.w,r.h,0,0,c.width,c.height);photoEditorCanvas=$('photoEditorCanvas');photoEditorCanvas.width=c.width;photoEditorCanvas.height=c.height;photoEditorContext=photoEditorCanvas.getContext('2d');photoEditorCanvas._source=c;$('photoEditorCropWrap').hidden=true;$('photoEditorCanvasWrap').hidden=false;$('photoEditorCropActions').hidden=true;$('photoEditorSave').disabled=false;bindPhotoEditorCanvas();drawPhotoEditorCanvas();$('photoEditorMessage').textContent='Text লিখে ＋ Text যোগ চাপুন। ছবির ওপর Text টেনে সরাতে পারবেন。'};
$('photoEditorBrightness').oninput=e=>{photoEditorBrightness=Number(e.target.value);drawPhotoEditorCanvas()};$('photoEditorContrast').oninput=e=>{photoEditorContrast=Number(e.target.value);drawPhotoEditorCanvas()};
$('photoEditorText').oninput=e=>{if(photoEditorSelectedText>=0){photoEditorTexts[photoEditorSelectedText].text=e.target.value;drawPhotoEditorCanvas()}};$('photoEditorTextColor').oninput=e=>{if(photoEditorSelectedText>=0){photoEditorTexts[photoEditorSelectedText].color=e.target.value;drawPhotoEditorCanvas()}};$('photoEditorTextSize').oninput=e=>{if(photoEditorSelectedText>=0){photoEditorTexts[photoEditorSelectedText].size=Number(e.target.value);drawPhotoEditorCanvas()}};$('photoEditorBold').onchange=e=>{if(photoEditorSelectedText>=0){photoEditorTexts[photoEditorSelectedText].bold=e.target.checked;drawPhotoEditorCanvas()}};
$('photoEditorAddText').onclick=()=>{const value=$('photoEditorText').value.trim();if(!value||!photoEditorCanvas){toast('আগে Crop Apply করুন, তারপর Text যোগ করুন।');return}photoEditorTexts.push({text:value,color:$('photoEditorTextColor').value,size:Number($('photoEditorTextSize').value)||5,bold:$('photoEditorBold').checked,x:.5,y:.5});photoEditorSelectedText=photoEditorTexts.length-1;drawPhotoEditorCanvas()};$('photoEditorDeleteText').onclick=()=>{if(photoEditorSelectedText<0)return;photoEditorTexts.splice(photoEditorSelectedText,1);photoEditorSelectedText=-1;drawPhotoEditorCanvas()};
$('photoEditorSave').onclick=async()=>{if(!photoEditorCanvas||!photoEditorFileCallback)return;try{$('photoEditorSave').disabled=true;$('photoEditorMessage').textContent='ছবি প্রস্তুত হচ্ছে...';const out=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(photoEditorCanvas.width,photoEditorCanvas.height));out.width=Math.max(1,Math.round(photoEditorCanvas.width*scale));out.height=Math.max(1,Math.round(photoEditorCanvas.height*scale));photoEditorSelectedText=-1;drawPhotoEditorCanvas();const ctx=out.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(photoEditorCanvas,0,0,out.width,out.height);const blob=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(new Error('ছবি তৈরি করা যায়নি。')),'image/jpeg',.86));const file=new File([blob],'edited-'+Date.now()+'.jpg',{type:'image/jpeg'}),callback=photoEditorFileCallback;closePhotoEditor();callback(file)}catch(err){$('photoEditorMessage').textContent='সমস্যা: '+err.message;$('photoEditorSave').disabled=false}};
function attachGalleryEditor(file,index){openPhotoEditor(file,edited=>{const old=selectedGalleryFiles[index];if(old?.preview)URL.revokeObjectURL(old.preview);selectedGalleryFiles[index]={file:edited,preview:URL.createObjectURL(edited)};renderGalleryPreview()})}
function renderExistingProductImages(){const el=$('currentProductImages'),items=JSON.parse($('productForm').dataset.productMedia||'[]');el.innerHTML=items.length?'<div class="existing-photo-grid">'+items.map((url,i)=>'<div class="existing-photo-card" draggable="true" data-media-card="'+i+'"><img src="'+esc(String(url).startsWith("__REPLACED__:")?String(url).slice(13):url)+'" alt="পণ্যের ছবি"><small>'+(i===0?'★ প্রধান ছবি':'ছবি '+(i+1))+'</small><div class="media-actions"><button type="button" data-media-main="'+i+'" '+(i===0?'disabled':'')+'>প্রধান</button><button type="button" data-media-up="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" data-media-down="'+i+'" '+(i===items.length-1?'disabled':'')+'>↓</button><button type="button" data-media-edit="'+i+'">Edit</button><button type="button" data-media-remove="'+i+'">✕ মুছুন</button></div></div>').join('')+'</div><small class="media-order-hint">ছবি টেনে সাজান, অথবা ↑ ↓ ব্যবহার করুন। প্রথম ছবিটিই প্রধান ছবি হবে।</small>':'এখনো কোনো ছবি নেই';el.querySelectorAll('[data-media-main],[data-media-up],[data-media-down],[data-media-remove]').forEach(b=>b.onclick=()=>{const arr=JSON.parse($('productForm').dataset.productMedia||'[]'),i=Number(b.dataset.mediaMain??b.dataset.mediaUp??b.dataset.mediaDown??b.dataset.mediaRemove);if(b.hasAttribute('data-media-remove')){arr.splice(i,1)}else{const target=b.hasAttribute('data-media-main')?0:b.hasAttribute('data-media-up')?i-1:i+1;if(target<0||target>=arr.length)return;[arr[i],arr[target]]=[arr[target],arr[i]]} $('productForm').dataset.productMedia=JSON.stringify(arr);renderExistingProductImages()});el.querySelectorAll('[data-media-edit]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.mediaEdit),arr=JSON.parse($('productForm').dataset.productMedia||'[]'),url=arr[i];if(String(url).startsWith('__REPLACED__:'))return toast('এই ছবির এডিট ইতিমধ্যে প্রস্তুত হয়েছে।');openExistingPhotoEditor(url,edited=>{pendingImageReplacements.set(url,edited);arr[i]='__REPLACED__:'+url;$('productForm').dataset.productMedia=JSON.stringify(arr);renderExistingProductImages()})});el.querySelectorAll('[data-media-card]').forEach(card=>{card.ondragstart=e=>{e.dataTransfer.setData('text/plain',card.dataset.mediaCard);e.dataTransfer.effectAllowed='move'};card.ondragover=e=>{e.preventDefault();card.classList.add('drag-over')};card.ondragleave=()=>card.classList.remove('drag-over');card.ondrop=e=>{e.preventDefault();card.classList.remove('drag-over');const from=Number(e.dataTransfer.getData('text/plain')),to=Number(card.dataset.mediaCard),arr=JSON.parse($('productForm').dataset.productMedia||'[]');if(from===to||!arr[from]||!arr[to])return;const [moved]=arr.splice(from,1);arr.splice(to,0,moved);$('productForm').dataset.productMedia=JSON.stringify(arr);renderExistingProductImages()}})}
$('productForm').elements.image.addEventListener('change',()=>{const input=$('productForm').elements.image,oldUrl=input.dataset.previewUrl;if(oldUrl)URL.revokeObjectURL(oldUrl);const file=input.files[0];if(!file){input.dataset.previewUrl='';$('mainImageEditor').innerHTML='';return}const url=URL.createObjectURL(file);input.dataset.previewUrl=url;$('mainImageEditor').innerHTML='<div class="main-image-preview"><img src="'+url+'" alt="প্রধান ছবির প্রিভিউ"><button type="button" id="editMainSelected" class="photo-edit-button">✎ নির্বাচিত ছবি Edit করুন</button></div>';const b=$('editMainSelected');if(b)b.onclick=()=>openPhotoEditor(input.files[0],f=>{replaceInputFile(input,f)})});
function bindVariantPhotoEditors(row){const input=row.querySelector('.variant-image-files'),preview=row.querySelector('.variant-selected-preview');const render=()=>{preview.innerHTML=Array.from(input.files||[]).map((f,i)=>'<span>'+esc(f.name)+' <button type="button" data-edit-variant-new="'+i+'">Edit</button></span>').join('')};input.addEventListener('change',render);preview.addEventListener('click',e=>{const b=e.target.closest('[data-edit-variant-new]');if(!b)return;const i=Number(b.dataset.editVariantNew),files=Array.from(input.files);openPhotoEditor(files[i],edited=>{files[i]=edited;const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files;render()})})}
$('variantsList').addEventListener('click',e=>{const b=e.target.closest('[data-edit-variant-existing]');if(!b)return;const url=b.dataset.editVariantExisting;openExistingPhotoEditor(url,edited=>{pendingImageReplacements.set(url,edited);replacedStorageUrls.add(url);const row=b.closest('.variant-editor-row'),images=JSON.parse(row.dataset.images||'[]');images[Number(b.dataset.photoIndex)]='__REPLACED__:'+url;row.dataset.images=JSON.stringify(images);b.closest('.variant-existing-item').querySelector('small').textContent='এডিট করা ছবি প্রস্তুত'})});

async function saveProduct(e){
 e.preventDefault();const f=e.target,d=new FormData(f),id=d.get('id'),basePrice=Number(d.get('price')),baseStock=Number(d.get('stock'));msg('productMsg','ছবি ও পণ্যের তথ্য সেভ হচ্ছে...');
 const mediaCleanup=window.PMProductMediaCleanup,uploadedMediaUrls=[];let previousProduct=null,productSaved=false;
 try{
  if(!mediaCleanup)throw new Error('ছবি পরিষ্কারের নিরাপদ মডিউল লোড হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');
  if(!Number.isFinite(basePrice)||basePrice<0||!Number.isInteger(baseStock)||baseStock<0)throw new Error('মূল পণ্যের সঠিক দাম ও স্টক লিখুন।');
  if(id){
   const previous=await db.from('products').select('id,image_url,images,variants').eq('id',id).maybeSingle();
   if(previous.error)throw new Error('আগের ছবির তালিকা যাচাই করা যায়নি: '+previous.error.message);
   if(!previous.data)throw new Error('এডিট করার প্রোডাক্টটি আর পাওয়া যাচ্ছে না।');
   previousProduct=previous.data;
  }
  let media=JSON.parse(f.dataset.productMedia||'[]');
  const mainFile=f.elements.image.files[0];let uploadedMain=null;
  if(mainFile){const prepared=await prepareProductImage(mainFile),path=crypto.randomUUID()+'.'+prepared.ext,up=await db.storage.from('product-images').upload(path,prepared.blob,{upsert:false,contentType:prepared.contentType});if(up.error)throw up.error;uploadedMain=db.storage.from('product-images').getPublicUrl(path).data.publicUrl;uploadedMediaUrls.push(uploadedMain)}
  const replacementSources=new Set([...media.filter(x=>String(x).startsWith('__REPLACED__:')).map(x=>String(x).slice(13))]);
  document.querySelectorAll('.variant-editor-row').forEach(vr=>JSON.parse(vr.dataset.images||'[]').forEach(url=>{if(String(url).startsWith('__REPLACED__:'))replacementSources.add(String(url).slice(13))}));
  const replacementUrls=new Map();
  for(const [oldUrl,file] of pendingImageReplacements){if(!replacementSources.has(oldUrl))continue;replacementUrls.set(oldUrl,await uploadVariantImage(file,uploadedMediaUrls))}
  media=media.map(url=>String(url).startsWith('__REPLACED__:')?(replacementUrls.get(String(url).slice(13))||url):url);
  const newImages=await uploadImagesWithLimit(selectedGalleryFiles.map(x=>x.file),3,uploadedMediaUrls);
  const variants=[];
  for(const vr of document.querySelectorAll('.variant-editor-row')){
   const name=vr.querySelector('.variant-name').value.trim(),priceRaw=vr.querySelector('.variant-price').value.trim(),stockRaw=vr.querySelector('.variant-stock').value.trim(),price=priceRaw===''?basePrice:Number(priceRaw),stock=stockRaw===''?baseStock:Number(stockRaw);
   if(!name||!Number.isFinite(price)||price<0||!Number.isInteger(stock)||stock<0)throw new Error('প্রতিটি Colour-এর নাম দিন; দাম ও স্টক দিলে সঠিক সংখ্যা লিখুন।');
   const images=JSON.parse(vr.dataset.images||'[]').map(url=>String(url).startsWith('__REPLACED__:')?(replacementUrls.get(String(url).slice(13))||url):url);
   for(const file of vr.querySelector('.variant-image-files').files)images.push(await uploadVariantImage(file,uploadedMediaUrls));
   variants.push({name,price,stock,images:[...new Set(images)]});
  }
  if(new Set(variants.map(v=>v.name.toLocaleLowerCase())).size!==variants.length)throw new Error('একই Colour একাধিকবার যোগ করা যাবে না।');
  let orderedMedia=[...media,...newImages];if(uploadedMain)orderedMedia=[uploadedMain,...orderedMedia.filter(url=>url!==f.dataset.oldMainImageUrl)];
  orderedMedia=[...new Set(orderedMedia.filter(Boolean))];
  const mainUrl=orderedMedia[0]||null,galleryUrls=orderedMedia.slice(1);
  const row={seo_title:(d.get('seo_title')||'').trim()||null,seo_description:(d.get('seo_description')||'').trim()||null,image_alt:(d.get('image_alt')||'').trim()||null,name:d.get('name').trim(),price:variants.length?Math.min(...variants.map(v=>v.price)):basePrice,stock:variants.length?variants.reduce((n,v)=>n+v.stock,0):baseStock,category:d.get('category'),compatibility:selectedBikeModels.join(', '),description:d.get('description'),youtube_video_url:(d.get('youtube_video_url')||'').trim()||null,facebook_video_url:(d.get('facebook_video_url')||'').trim()||null,tiktok_video_url:(d.get('tiktok_video_url')||'').trim()||null,colors:variants.map(v=>v.name),variants,image_url:mainUrl,images:galleryUrls,active:true};
  const r=id?await db.from('products').update(row).eq('id',id):await db.from('products').insert(row);if(r.error)throw r.error;
  productSaved=true;
  const nextUrls=new Set(mediaCleanup.collectProductMediaUrls(row));
  const obsolete=mediaCleanup.collectProductMediaUrls(previousProduct).filter(url=>!nextUrls.has(url));
  let cleanupWarning='';
  if(obsolete.length){
   try{const cleaned=await mediaCleanup.removeUnreferencedUrls(db,obsolete,CFG.SUPABASE_URL);if(cleaned.failures.length)cleanupWarning=' কিছু পুরোনো ছবি Storage থেকে মুছতে পারেনি; Cleanup tool দিয়ে আবার চেষ্টা করুন।';}
   catch(error){console.warn('Old product media cleanup deferred:',error);cleanupWarning=' পুরোনো ছবির ব্যবহার যাচাই করা যায়নি; নিরাপত্তার জন্য ছবিগুলো মুছিনি।';}
  }
  pendingImageReplacements.clear();replacedStorageUrls.clear();f.reset();$('mainImageEditor').textContent='';setSelectedBikeModels([]);clearGallerySelection();clearVariantEditor();f.dataset.productMedia='[]';f.dataset.productMediaBefore='[]';f.dataset.oldMainImageUrl='';$('currentProductImages').textContent='';f.hidden=true;msg('productMsg','');await refresh();toast('পণ্য সেভ হয়েছে।'+cleanupWarning);
 }catch(err){
  if(!productSaved&&uploadedMediaUrls.length&&mediaCleanup){
   try{const cleaned=await mediaCleanup.removeUnreferencedUrls(db,uploadedMediaUrls,CFG.SUPABASE_URL);if(cleaned.failures.length)console.warn('Failed-upload image cleanup needs retry:',cleaned.failures);}
   catch(cleanupError){console.warn('Failed-upload image cleanup deferred:',cleanupError);}
  }
  msg('productMsg','সেভ হয়নি: '+(err.message||String(err)));
 }
}
async function deleteProduct(id){
 if(!confirm('এই পণ্যটি মুছবেন?'))return;
 const mediaCleanup=window.PMProductMediaCleanup;
 if(!mediaCleanup)return toast('ছবি পরিষ্কারের নিরাপদ মডিউল লোড হয়নি।');
 const previous=await db.from('products').select('id,image_url,images,variants').eq('id',id).maybeSingle();
 if(previous.error)return toast('প্রোডাক্টের ছবি যাচাই করা যায়নি: '+previous.error.message);
 if(!previous.data)return toast('প্রোডাক্টটি আর পাওয়া যাচ্ছে না।');
 const removed=await db.from('products').delete().eq('id',id).select('id');
 if(removed.error)return toast(removed.error.message);
 if(!removed.data?.length)return toast('প্রোডাক্ট ডিলিট নিশ্চিত করা যায়নি; কোনো ছবি মুছিনি।');
 let cleanupMessage='';
 try{
  const result=await mediaCleanup.removeUnreferencedUrls(db,mediaCleanup.collectProductMediaUrls(previous.data),CFG.SUPABASE_URL);
  if(result.failures.length)cleanupMessage=' প্রোডাক্ট ডিলিট হয়েছে; কিছু পুরোনো ছবি Storage-এ রয়ে গেছে। Cleanup tool দিয়ে আবার চেষ্টা করুন।';
 }catch(error){console.warn('Deleted product media cleanup deferred:',error);cleanupMessage=' প্রোডাক্ট ডিলিট হয়েছে; ছবি যাচাই করা যায়নি, তাই Storage-এর ছবি মুছিনি।';}
 await refresh();toast('প্রোডাক্ট ডিলিট হয়েছে।'+cleanupMessage);
}
function orderLine(o){return '<div class="admin-row"><span><b data-no-translate>#'+esc(o.id)+' · '+esc(o.customer_name)+'</b><small data-no-translate>'+esc(o.phone)+' · '+money(o.total)+'</small></span><i class="status '+esc(o.status)+'">'+esc(o.status)+'</i></div>'}async function callSteadfast(action,id,button){
if(action==='book'&&!confirm('এই অর্ডারটি এখন Steadfast-এ বুক করবেন? এটি বাস্তব কুরিয়ার বুকিং তৈরি করবে।'))return;
const original=button.textContent;button.disabled=true;button.textContent=action==='book'?'Steadfast-এ বুক হচ্ছে...':'স্ট্যাটাস আনা হচ্ছে...';
try{
const {data,error}=await db.functions.invoke('Steadfast_integration',{body:{action,order_id:id}});
if(error){let detail=error.message||'Function request failed';try{const body=await error.context.json();detail=body.error||body.message||detail}catch{}throw new Error(detail)}
if(!data?.success)throw new Error(data?.error||'Steadfast request failed');
toast(action==='book'?'Steadfast বুকিং সফল হয়েছে। Consignment ID: '+data.consignment_id:'Steadfast স্ট্যাটাস আপডেট হয়েছে: '+data.delivery_status);
await refresh();
}catch(err){button.disabled=false;button.textContent=original;toast('Steadfast সমস্যা: '+(err.message||String(err)))}
}
function renderOrders(){const list=filter==='all'?orders:orders.filter(o=>o.status===filter);$('ordersList').innerHTML=list.map(o=>'<div class="order-row"><div><b data-no-translate>#'+esc(o.id)+' · '+esc(o.customer_name)+'</b><small data-no-translate>'+esc(o.phone)+' · '+new Date(o.created_at).toLocaleString('en-US')+'</small><small data-no-translate>'+esc(o.address)+'</small><small>'+((Number(o.discount_amount||0)>0)?'কুপন: '+esc(o.coupon_code||'')+' · ছাড় '+money(o.discount_amount):'কুপন ব্যবহার হয়নি')+'</small><button class="link" data-detail="'+o.id+'">পণ্যের বিস্তারিত</button><div id="detail-'+o.id+'"></div><div class="courier-editor" style="margin-top:10px;padding:10px;border:1px solid #ddd;border-radius:8px"><b>Steadfast কুরিয়ার ট্র্যাকিং</b><input data-consignment="'+esc(o.id)+'" placeholder="Consignment ID" value="'+esc(o.consignment_id||'')+'" style="display:block;width:100%;margin:6px 0;padding:8px"><input data-tracking="'+esc(o.id)+'" placeholder="Tracking Code" value="'+esc(o.tracking_code||'')+'" style="display:block;width:100%;margin:6px 0;padding:8px"><input data-courier-status="'+esc(o.id)+'" placeholder="কুরিয়ার স্ট্যাটাস (যেমন: Pending, In Transit)" value="'+esc(o.courier_status||'')+'" style="display:block;width:100%;margin:6px 0;padding:8px"><button data-save-courier="'+esc(o.id)+'">কুরিয়ার তথ্য সেভ করুন</button><button type="button" data-book-steadfast="'+esc(o.id)+'" '+(o.consignment_id?'disabled':'')+'>Steadfast-এ বুক করুন</button><button type="button" data-track-steadfast="'+esc(o.id)+'" '+(!o.consignment_id?'disabled':'')+'>Steadfast স্ট্যাটাস আপডেট</button></div></div><div><b>'+money(o.total)+'</b><select data-status="'+o.id+'" data-translate-options><option value="pending" '+(o.status==='pending'?'selected':'')+'>Pending</option><option value="confirmed" '+(o.status==='confirmed'?'selected':'')+'>Confirmed</option><option value="shipped" '+(o.status==='shipped'?'selected':'')+'>Shipped</option><option value="delivered" '+(o.status==='delivered'?'selected':'')+'>Delivered</option><option value="cancelled" '+(o.status==='cancelled'?'selected':'')+'>Cancelled</option></select><button class="delete" data-order-delete="'+o.id+'">অর্ডার মুছুন</button></div></div>').join('')||'<p>কোনো অর্ডার নেই</p>';document.querySelectorAll('[data-status]').forEach(s=>s.onchange=async()=>{const r=await db.from('orders').update({status:s.value}).eq('id',s.dataset.status);if(r.error)return toast(r.error.message);await refresh()});document.querySelectorAll('[data-book-steadfast]').forEach(b=>b.onclick=()=>callSteadfast('book',b.dataset.bookSteadfast,b));document.querySelectorAll('[data-track-steadfast]').forEach(b=>b.onclick=()=>callSteadfast('track',b.dataset.trackSteadfast,b));document.querySelectorAll('[data-save-courier]').forEach(b=>b.onclick=async()=>{const id=b.dataset.saveCourier,consignment_id=document.querySelector('[data-consignment="'+id+'"]').value.trim(),tracking_code=document.querySelector('[data-tracking="'+id+'"]').value.trim(),courier_status=document.querySelector('[data-courier-status="'+id+'"]').value.trim();b.disabled=true;b.textContent='সেভ হচ্ছে...';const r=await db.from('orders').update({courier_name:'Steadfast',consignment_id,tracking_code,courier_status}).eq('id',id);if(r.error){b.disabled=false;b.textContent='কুরিয়ার তথ্য সেভ করুন';return toast('কুরিয়ার তথ্য সেভ হয়নি: '+r.error.message)}toast('কুরিয়ার তথ্য সেভ হয়েছে');await refresh()});document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=async()=>{const id=b.dataset.detail,el=$('detail-'+id);if(el.dataset.loaded){el.hidden=!el.hidden;return}const r=await db.from('order_items').select('product_name,unit_price,quantity').eq('order_id',id);el.innerHTML=r.error?esc(r.error.message):(r.data||[]).map(x=>'<small data-no-translate>'+esc(x.product_name)+' × '+x.quantity+' — '+money(x.unit_price*x.quantity)+'</small>').join('');el.dataset.loaded='1'});document.querySelectorAll('[data-order-delete]').forEach(b=>b.onclick=()=>deleteOrder(b.dataset.orderDelete))}async function deleteOrder(id){const order=orders.find(o=>String(o.id)===String(id));if(!order)return toast('অর্ডারটি পাওয়া যায়নি');if(!confirm('অর্ডার #'+id+' ('+order.customer_name+') স্থায়ীভাবে মুছে ফেলতে চান? এই অর্ডারের পণ্যের বিস্তারিতও মুছে যাবে।'))return;const b=document.querySelector('[data-order-delete="'+id+'"]');if(b){b.disabled=true;b.textContent='মুছে ফেলা হচ্ছে...'}const r=await db.from('orders').delete().eq('id',id).select('id');if(r.error){if(b){b.disabled=false;b.textContent='অর্ডার মুছুন'}return toast('অর্ডার মুছতে সমস্যা: '+r.error.message)}if(!r.data?.length){if(b){b.disabled=false;b.textContent='অর্ডার মুছুন'}return toast('অর্ডার মুছার অনুমতি নেই। Supabase SQL সেটআপ করুন।')}await refresh();toast('অর্ডার #'+id+' মুছে ফেলা হয়েছে')}function renderCustomers(){const map=new Map();orders.forEach(o=>{const k=o.phone||o.customer_name;if(!map.has(k))map.set(k,{name:o.customer_name,phone:o.phone,count:0,total:0});let x=map.get(k);x.count++;x.total+=Number(o.total||0)});const term=($('customerSearch').value||'').toLowerCase();$('customersList').innerHTML=[...map.values()].filter(x=>(x.name+' '+x.phone).toLowerCase().includes(term)).map(x=>'<div class="customer-row"><span><b>'+esc(x.name)+'</b><small>'+esc(x.phone)+' · '+x.count+'টি অর্ডার</small></span><b>'+money(x.total)+'</b></div>').join('')||'<p>কাস্টমার পাওয়া যায়নি</p>'}
async function loadLoginHistory(){if(!isMainAdmin)return;const list=$('loginHistoryList');list.innerHTML='<p class="muted">তথ্য লোড হচ্ছে...</p>';const {data,error}=await db.from('admin_login_history').select('email,logged_in_at').order('logged_in_at',{ascending:false}).limit(200);if(error){list.innerHTML='<p class="message">Login History পাওয়া যায়নি: '+esc(error.message)+'। Supabase SQL migration চালানো হয়েছে কি না দেখুন।</p>';return}list.innerHTML=data?.length?'<div class="login-history-table"><div class="login-history-row login-history-head"><b>ইমেইল</b><b>লগইনের সময়</b></div>'+data.map(x=>'<div class="login-history-row"><span>'+esc(x.email)+'</span><time>'+new Date(x.logged_in_at).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'medium'})+'</time></div>').join('')+'</div>':'<p class="muted">এখনো কোনো লগইন রেকর্ড নেই।</p>'}async function loadActivityLog(){
 if(!isMainAdmin){$('activityLogList').innerHTML='<p class="message">এই তথ্য শুধু Main Admin দেখতে পারবেন।</p>';return}
 const list=$('activityLogList');if(!list)return;
 list.innerHTML='<p class="muted">Activity Log লোড হচ্ছে...</p>';
 const {data,error}=await db.from('admin_activity_logs').select('id,actor_email,action,entity_type,entity_id,before_data,after_data,created_at').order('created_at',{ascending:false}).limit(200);
 if(error){list.innerHTML='<p class="message">Activity Log পাওয়া যায়নি: '+esc(error.message)+'</p>';return}
 const label={products:'Product',orders:'Order',insert:'তৈরি',update:'পরিবর্তন',delete:'মুছে ফেলা'};
 const value=(v)=>{if(v===null||v===undefined)return '—';const raw=typeof v==='string'?v:JSON.stringify(v);return raw.length>180?raw.slice(0,177)+'...':raw};
 const details=(row)=>{
  const before=row.before_data||{},after=row.after_data||{};
  const keys=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]));
  if(row.action==='insert')return Object.entries(after).map(([k,v])=>'<div class="audit-change"><b>'+esc(k)+'</b><span>'+esc(value(v))+'</span></div>').join('');
  if(row.action==='delete')return Object.entries(before).map(([k,v])=>'<div class="audit-change"><b>'+esc(k)+'</b><span>'+esc(value(v))+'</span></div>').join('');
  return keys.map(k=>'<div class="audit-change"><b>'+esc(k)+'</b><span>'+esc(value(before[k]))+' → '+esc(value(after[k]))+'</span></div>').join('')||'<span class="muted">কোনো দৃশ্যমান ফিল্ড পরিবর্তন নেই।</span>';
 };
 list.innerHTML=data?.length?'<div class="audit-log-list">'+data.map(row=>'<article class="audit-log-row"><div class="audit-log-head"><b>'+esc(label[row.entity_type]||row.entity_type)+' #'+esc(row.entity_id||'—')+'</b><span>'+esc(label[row.action]||row.action)+'</span></div><div class="audit-log-meta"><span>কর্তা: '+esc(row.actor_email||'Unknown')+'</span><time>'+new Date(row.created_at).toLocaleString('bn-BD',{dateStyle:'medium',timeStyle:'medium'})+'</time></div><details><summary>পরিবর্তনের বিবরণ</summary><div class="audit-change-list">'+details(row)+'</div></details></article>').join('')+'</div>':'<p class="muted">এখনো কোনো Product বা Order পরিবর্তনের রেকর্ড নেই।</p>';
}async function loadStoreSettings(){const r=await db.from('store_settings').select('*').eq('id',1).maybeSingle();if(r.error){msg('settingsMsg','সেটিংস টেবিল তৈরি হয়নি। Supabase-এ store-settings.sql চালান।');return}const f=$('storeSettingsForm');if(!f)return;const s=r.data||{};for(const k of ['store_name','whatsapp_phone','facebook_url','youtube_url','tiktok_url','ticker_message'])f.elements[k].value=s[k]||'';f.elements.ticker_enabled.checked=s.ticker_enabled===true;$('logoPreview').innerHTML=s.logo_url?'<img src="'+esc(s.logo_url)+'" alt="Business logo">':'<span>লোগো প্রিভিউ</span>';f.dataset.logoUrl=s.logo_url||''}
async function saveStoreSettings(e){
 e.preventDefault();const f=e.target,d=new FormData(f),mediaCleanup=window.PMProductMediaCleanup;
 if(!mediaCleanup)return msg('settingsMsg','ছবি পরিষ্কারের নিরাপদ মডিউল লোড হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');
 msg('settingsMsg','সেভ হচ্ছে...');
 const oldLogoUrl=f.dataset.logoUrl||null;let logo_url=oldLogoUrl,uploadedLogoUrl=null;
 try{
  const file=f.elements.logo.files[0];
  if(file){
   if(file.size>5*1024*1024)throw new Error('লোগোর সাইজ ৫ MB-এর মধ্যে রাখুন।');
   const prepared=await prepareProductImage(file,{preserveTransparency:true}),path='branding/logo-'+crypto.randomUUID()+'.'+prepared.ext;
   const up=await db.storage.from('product-images').upload(path,prepared.blob,{upsert:false,contentType:prepared.contentType});
   if(up.error)throw up.error;
   uploadedLogoUrl=db.storage.from('product-images').getPublicUrl(path).data.publicUrl;logo_url=uploadedLogoUrl;
  }
  const row={id:1,store_name:d.get('store_name').trim(),whatsapp_phone:String(d.get('whatsapp_phone')||'').replace(/\D/g,''),logo_url,facebook_url:d.get('facebook_url').trim(),youtube_url:d.get('youtube_url').trim(),tiktok_url:d.get('tiktok_url').trim(),ticker_message:d.get('ticker_message').trim(),ticker_enabled:f.elements.ticker_enabled.checked,updated_at:new Date().toISOString()};
  const r=await db.from('store_settings').upsert(row,{onConflict:'id'});
  if(r.error)throw r.error;
  f.dataset.logoUrl=logo_url||'';f.elements.logo.value='';
  $('logoPreview').innerHTML=logo_url?'<img src="'+esc(logo_url)+'" alt="Business logo">':'<span>লোগো প্রিভিউ</span>';
  let cleanupMessage='';
  if(oldLogoUrl&&oldLogoUrl!==logo_url&&isMainAdmin){
   try{const result=await mediaCleanup.removeUnreferencedUrls(db,[oldLogoUrl],CFG.SUPABASE_URL);if(result.failures.length)cleanupMessage=' পুরোনো লোগোটি এখনও Storage-এ আছে; পরে Cleanup tool চালান।';}
   catch(error){console.warn('Old logo cleanup deferred:',error);cleanupMessage=' পুরোনো লোগোর ব্যবহার যাচাই করা যায়নি; সেটি মুছিনি।';}
  }
  msg('settingsMsg','সেটিংস সফলভাবে সেভ হয়েছে। নিউজ টিকারসহ পরিবর্তন ওয়েবসাইট রিফ্রেশ করলে দেখা যাবে।'+cleanupMessage);
  toast('ব্র্যান্ডিং ও নিউজ টিকার আপডেট হয়েছে');
 }catch(error){
  if(uploadedLogoUrl){
   try{await mediaCleanup.removeUnreferencedUrls(db,[uploadedLogoUrl],CFG.SUPABASE_URL);}
   catch(cleanupError){console.warn('Failed logo upload cleanup deferred:',cleanupError);}
  }
  msg('settingsMsg',error.message||String(error));
 }
}
$('couponForm').onsubmit=saveCoupon;$('bikeModelForm').onsubmit=saveBikeModel;$('resetBikeModel').onclick=resetBikeModelForm;$('refreshBikeModels').onclick=async()=>{await refresh();toast('Bike Models আপডেট হয়েছে')};$('resetCoupon').onclick=resetCouponForm;$('refreshCoupons').onclick=refresh;$('reportPeriod').onchange=renderReports;$('exportReport').onclick=exportReportCSV;$('storeSettingsForm').onsubmit=saveStoreSettings;
async function runProductMediaCleanup(){
 const button=$('cleanupProductMedia'),message=$('mediaCleanupMsg'),mediaCleanup=window.PMProductMediaCleanup;
 if(!button||!message)return;
 if(!mediaCleanup){message.textContent='ছবি পরিষ্কারের মডিউল লোড হয়নি।';return}
 if(!isMainAdmin){message.textContent='পুরোনো Storage ছবি bulk cleanup শুধুমাত্র Main Admin চালাতে পারবেন।';return}
 button.disabled=true;message.textContent='Storage-এর ছবি ও লাইভ রেফারেন্স যাচাই হচ্ছে...';
 try{
  const report=await mediaCleanup.findOrphanFiles(db,CFG.SUPABASE_URL,{gracePeriodMs:mediaCleanup.defaultGracePeriodMs});
  const bytes=n=>{if(n<1024)return n+' B';if(n<1024*1024)return (n/1024).toFixed(1)+' KB';return (n/(1024*1024)).toFixed(2)+' MB'};
  if(!report.orphaned.length){message.textContent='কোনো নিরাপদে মুছে ফেলার মতো পুরোনো ছবি পাওয়া যায়নি। '+report.liveFiles+'টি লাইভ ছবি সুরক্ষিত আছে।';return}
  const summary=report.orphaned.length+'টি পুরোনো অব্যবহৃত ছবি ('+bytes(report.orphanedBytes)+') পাওয়া গেছে। '+report.liveFiles+'টি লাইভ ছবি সুরক্ষিত রাখা হয়েছে।';
  message.textContent=summary+' সাম্প্রতিক আপলোড '+report.skippedRecent+'টি, তারিখ যাচাই করা যায়নি '+report.skippedUnknownDate+'টি এবং image নয়/ধরন অজানা '+report.skippedNonImages+'টি—এগুলো মুছবে না।';
  if(!confirm(summary+'\n\nশুধু এই নিশ্চিত পুরোনো ছবিগুলো Storage থেকে মুছে ফেলবেন? লাইভ প্রোডাক্ট ও লোগোর ছবি মুছবে না।'))return;
  message.textContent='লাইভ রেফারেন্স আবার যাচাই করে পুরোনো ছবি মুছছি...';
  const result=await mediaCleanup.deleteOrphanPaths(db,report.orphaned.map(file=>file.path),CFG.SUPABASE_URL);
  message.textContent='মুছে ফেলা হয়েছে '+result.deleted+'টি। লাইভ হিসেবে পুনরায় শনাক্ত হওয়ায় বাদ '+result.skippedLive+'টি। ব্যর্থ '+result.failures.length+'টি।';
  toast('পুরোনো ছবি পরিষ্কার: '+result.deleted+'টি');
 }catch(error){console.error('Product media cleanup failed:',error);message.textContent='Cleanup করা যায়নি: '+(error.message||String(error))+'। যাচাই ব্যর্থ হলে কোনো ছবি মুছে ফেলা হবে না।';}
 finally{button.disabled=false}
}
$('cleanupProductMedia').onclick=runProductMediaCleanup;$('loginForm').onsubmit=login;$('refreshLoginHistory').onclick=loadLoginHistory;$('refreshActivityLog').onclick=loadActivityLog;if($('addGalleryImage')&&$('galleryPicker')){$('addGalleryImage').onclick=()=>$('galleryPicker').click();$('galleryPicker').onchange=e=>{const files=Array.from(e.target.files||[]);let added=0,skipped=0;files.forEach(file=>{if(!file.type.startsWith('image/')){skipped++;return}const duplicate=selectedGalleryFiles.some(x=>x.file.name===file.name&&x.file.size===file.size&&x.file.lastModified===file.lastModified);if(duplicate){skipped++;return}selectedGalleryFiles.push({file,preview:URL.createObjectURL(file)});added++});renderGalleryPreview();if(skipped)toast(added+'টি ছবি যোগ হয়েছে, '+skipped+'টি বাদ (ভুল ফাইল/ডুপ্লিকেট)।');else if(added)toast(added+'টি ছবি একসঙ্গে যোগ হয়েছে।');e.target.value='';};}async function quickAddProductCategory(){
 const raw=prompt('নতুন ক্যাটাগরির নাম লিখুন:');if(raw===null)return;
 const name=raw.trim();if(!name)return toast('ক্যাটাগরির নাম লিখুন।');
 if(categories.some(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return toast('এই ক্যাটাগরিটি আগে থেকেই আছে।');
 const {error}=await db.from('categories').insert({name,parent_name:null});
 if(error)return toast('ক্যাটাগরি যোগ হয়নি: '+error.message);
 await refresh();$('productCategory').value=name;toast('নতুন ক্যাটাগরি যোগ হয়েছে এবং নির্বাচিত হয়েছে।');
}
async function quickAddProductBikeModel(){
 const raw=prompt('নতুন বাইক মডেলের নাম লিখুন:');if(raw===null)return;
 const name=raw.trim();if(!name)return toast('বাইক মডেলের নাম লিখুন।');
 if(bikeModels.some(m=>m.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return toast('এই বাইক মডেলটি আগে থেকেই আছে।');
 const {error}=await db.from('bike_models').insert({name});
 if(error)return toast('বাইক মডেল যোগ হয়নি: '+error.message);
 await refresh();setSelectedBikeModels([...selectedBikeModels,name]);toast('নতুন বাইক মডেল যোগ হয়েছে এবং নির্বাচিত হয়েছে।');
}
$('quickAddCategory').onclick=quickAddProductCategory;
$('quickAddBikeModel').onclick=quickAddProductBikeModel;
$('bikeModelTrigger').onclick=()=>toggleBikeModelPicker();
$('bikeModelSearch').oninput=renderBikeModelPickerOptions;
$('bikeModelOptions').onclick=e=>{const b=e.target.closest('[data-bike-option]');if(!b)return;const model=bikeModels.find(m=>String(m.id)===b.dataset.bikeOption);if(!model)return;const exists=selectedBikeModels.some(x=>x.toLocaleLowerCase()===model.name.toLocaleLowerCase());setSelectedBikeModels(exists?selectedBikeModels.filter(x=>x.toLocaleLowerCase()!==model.name.toLocaleLowerCase()):[...selectedBikeModels,model.name]);};
$('bikeModelSelected').onclick=e=>{const b=e.target.closest('[data-bike-remove]');if(b)setSelectedBikeModels(selectedBikeModels.filter(x=>x.toLocaleLowerCase()!==b.dataset.bikeRemove.toLocaleLowerCase()))};
document.addEventListener('click',e=>{if(!$('bikeModelPicker')?.contains(e.target))toggleBikeModelPicker(false)});
$('addVariant').onclick=()=>addVariantRow();$('productForm').onsubmit=saveProduct;$('categoryForm').onsubmit=saveCategory;document.querySelectorAll('[data-dashboard-page]').forEach(card=>{const open=()=>{const target=card.dataset.dashboardPage;if(target==='orders'){filter=card.dataset.dashboardFilter||'all';document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x.dataset.filter===filter));}page(target)};card.addEventListener('click',open);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>page(b.dataset.jump));document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderOrders()});$('newProduct').onclick=()=>{pendingImageReplacements.clear();replacedStorageUrls.clear();$('productForm').dataset.oldMainImageUrl='';$('productForm').dataset.productMedia='[]';$('productForm').dataset.productMediaBefore='[]';$('mainImageEditor').textContent='';clearGallerySelection();clearVariantEditor();$('productForm').hidden=false;$('productForm').reset();$('currentProductImages').textContent='';$('productForm').elements.id.value='';setSelectedBikeModels([]);$('productFormTitle').textContent='নতুন পণ্য'};$('cancelProduct').onclick=()=>$('productForm').hidden=true;$('resetCategory').onclick=()=>{$('categoryForm').reset();$('categoryHeading').textContent='নতুন ক্যাটাগরি'};$('productSearch').oninput=renderProducts;$('customerSearch').oninput=renderCustomers;$('refresh').onclick=async()=>{const b=$('refresh');if(b.disabled)return;const original='↻ রিফ্রেশ';b.disabled=true;b.classList.remove('refresh-success','refresh-error');b.textContent='↻ রিফ্রেশ হচ্ছে...';try{const ok=await refresh();if(ok){b.classList.add('refresh-success');b.textContent='✓ রিফ্রেশ সম্পন্ন';}else{b.classList.add('refresh-error');b.textContent='! রিফ্রেশে সমস্যা';}}catch(err){b.classList.add('refresh-error');b.textContent='! রিফ্রেশে সমস্যা';toast('রিফ্রেশ করা যায়নি: '+(err.message||String(err)));}finally{setTimeout(()=>{b.disabled=false;b.classList.remove('refresh-success','refresh-error');b.textContent=original;},1800)}};$('logout').onclick=$('logout2').onclick=async()=>{await db.auth.signOut();user=null;await authView()};if(!db){msg('loginMsg','Supabase config.js পাওয়া যায়নি।');}else db.auth.getSession().then(({data})=>{user=data.session?.user||null;authView()});

// On mobile, keep the full two/three-row pill grid at the top and collapse it to a
// single horizontally swipeable row after the page starts scrolling.
function updateAdminNavScrollState(){
 const sidebar=document.querySelector('.sidebar');
 if(!sidebar)return;
 sidebar.classList.toggle('sidebar-compact',window.matchMedia('(max-width:760px)').matches&&window.scrollY>90);
}
window.addEventListener('scroll',updateAdminNavScrollState,{passive:true});
window.addEventListener('resize',updateAdminNavScrollState);
document.addEventListener('DOMContentLoaded',updateAdminNavScrollState);
