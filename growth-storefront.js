/* Parts Market Growth: persistent cart recovery. No phone collection without explicit opt-in. */
(()=>{
 const CFG=window.PM_CONFIG||{},client=window.supabase?.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY);
 if(!client)return;
 const tokenKey="pm_cart_recovery_token";
 function token(){try{let v=localStorage.getItem(tokenKey);if(!v){v=crypto.randomUUID()+crypto.randomUUID();localStorage.setItem(tokenKey,v)}return v}catch{return null}}
 function consent(){return {phone:document.getElementById("pmRecoveryPhone")?.value?.trim()||null,ok:!!document.getElementById("pmRecoveryConsent")?.checked}}
 function persist(){
  let items=[];try{items=JSON.parse(localStorage.getItem("pm_cart")||"[]")}catch{}
  if(!Array.isArray(items)||!items.length)return;
  const t=token();if(!t)return;
  const c=consent();
  client.rpc("save_abandoned_cart",{p_session_token:t,p_items:items.map(x=>({id:String(x.id||""),name:String(x.name||"").slice(0,160),qty:Number(x.qty||1),price:Number(x.price||0),color:String(x.color||"")})),p_phone:c.ok?c.phone:null,p_recovery_consent:c.ok})
   .then(({error})=>{if(error)console.warn("Cart recovery save failed:",error.message)});
 }
 function mount(){
  const drawer=document.getElementById("cartDrawer"),summary=drawer?.querySelector(".cart-summary");if(!summary||document.getElementById("pmCartRecovery"))return;
  const wrap=document.createElement("section");wrap.id="pmCartRecovery";wrap.style.cssText="padding:12px;margin:8px 0;border:1px solid #ddd;border-radius:10px;font-size:13px";
  wrap.innerHTML='<label style="display:block;margin-bottom:8px">অর্ডার পরে সম্পন্ন করতে চাইলে মোবাইল নম্বর (ঐচ্ছিক)<input id="pmRecoveryPhone" type="tel" inputmode="numeric" maxlength="11" placeholder="01XXXXXXXXX" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #ccc;border-radius:8px"></label><label style="display:flex;gap:8px;align-items:flex-start"><input id="pmRecoveryConsent" type="checkbox" style="margin-top:3px">আমি সম্মতি দিচ্ছি—কার্ট অসম্পূর্ণ থাকলে Parts Market WhatsApp-এ একবার যোগাযোগ করতে পারবে।</label>';
  summary.prepend(wrap);
  wrap.addEventListener("change",persist);wrap.addEventListener("input",()=>{clearTimeout(window.pmRecoverySaveTimer);window.pmRecoverySaveTimer=setTimeout(persist,700)});
 }
 const original=window.saveCart;
 if(typeof original==="function")window.saveCart=function(...args){const result=original.apply(this,args);persist();return result};
 document.addEventListener("DOMContentLoaded",mount);mount();
 const observer=new MutationObserver(()=>{mount()});observer.observe(document.body,{childList:true,subtree:true});
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")persist()});
 window.addEventListener("pagehide",persist);
 setTimeout(persist,1200);
 window.PMCartRecovery={persist};
})();