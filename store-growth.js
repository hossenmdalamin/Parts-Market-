/* Parts Market: lightweight product analytics and back-in-stock requests. */
(function(){
  "use strict";
  const detailRoot=document.getElementById("productDetail");
  function initDeliveryEstimator(){
    const form=document.getElementById("checkoutForm");
    const area=form?.elements?.delivery_area;
    const summary=document.getElementById("pmDeliveryEstimate");
    if(!area||!summary||area.dataset.pmEstimatorReady)return;
    area.dataset.pmEstimatorReady="1";
    const update=()=>{
      const selected=area.value;
      if(selected==="inside_dhaka")summary.innerHTML='<b>ঢাকা সিটির মধ্যে:</b> আনুমানিক কুরিয়ার চার্জ <strong>৳৮০</strong>। অর্ডার নিশ্চিত হওয়ার পর সাধারণত ৭২ ঘণ্টার মধ্যে ডেলিভারির লক্ষ্য।';
      else if(selected==="outside_dhaka")summary.innerHTML='<b>ঢাকা সিটির বাইরে:</b> আনুমানিক কুরিয়ার চার্জ <strong>৳১৫০</strong>। অর্ডার নিশ্চিত হওয়ার পর সাধারণত ৭২ ঘণ্টার মধ্যে ডেলিভারির লক্ষ্য।';
      else summary.textContent="এলাকা নির্বাচন করলে ডেলিভারি চার্জ ও সম্ভাব্য সময় এখানে দেখানো হবে।";
    };
    area.addEventListener("change",update);
    update();
  }
  initDeliveryEstimator();

  const getProduct=()=>{try{return typeof product!=="undefined"?product:null}catch{return null}};
  async function recordEvent(productId,eventType,source){
    try{
      if(typeof db==="undefined"||!db||!productId)return;
      const {error}=await db.from("product_analytics").insert({product_id:productId,event_type:eventType,source:source||"product_detail"});
      if(error)console.debug("Parts Market analytics skipped:",error.message);
    }catch(error){console.debug("Parts Market analytics unavailable:",error)}
  }
  function mountProductTools(){
    const p=getProduct();
    if(!detailRoot||!p||!p.id)return;
    const viewKey="pm_viewed_session_"+String(p.id);
    try{if(!sessionStorage.getItem(viewKey)){sessionStorage.setItem(viewKey,"1");recordEvent(p.id,"view","product_detail")}}catch{recordEvent(p.id,"view","product_detail")}
    const variants=Array.isArray(p.variants)?p.variants:[];
    const hasStock=variants.length?variants.some(v=>Number(v&&v.stock)>0):Number(p.stock)>0;
    if(hasStock||document.getElementById("pmRestockPanel"))return;
    const actions=detailRoot.querySelector(".detail-actions");
    if(!actions)return;
    const panel=document.createElement("section");
    panel.id="pmRestockPanel";
    panel.className="pm-restock-panel";
    panel.innerHTML='<h3>পণ্যটি স্টক আউট</h3><p>স্টক ফিরে এলে আপনাকে জানাতে আপনার ১১ সংখ্যার মোবাইল নম্বর দিন। Parts Market-এর Admin আপনার সঙ্গে যোগাযোগ করবেন।</p><form class="pm-restock-form" id="pmRestockForm"><input name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="11" minlength="11" pattern="01[3-9][0-9]{8}" placeholder="01XXXXXXXXX" aria-label="মোবাইল নম্বর" required><button type="submit">স্টক এলে জানাবেন</button></form><small class="pm-restock-message" id="pmRestockMessage" role="status"></small>';
    actions.insertAdjacentElement("afterend",panel);
    panel.querySelector("#pmRestockForm").addEventListener("submit",async e=>{
      e.preventDefault();
      const form=e.currentTarget,button=form.querySelector("button"),message=panel.querySelector("#pmRestockMessage");
      const phone=String(new FormData(form).get("phone")||"").trim();
      if(!/^01[3-9][0-9]{8}$/.test(phone)){message.textContent="সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর লিখুন।";return}
      if(typeof db==="undefined"||!db){message.textContent="এখন অনুরোধ পাঠানো যাচ্ছে না। পরে আবার চেষ্টা করুন।";return}
      button.disabled=true;message.textContent="অনুরোধ পাঠানো হচ্ছে...";
      try{
        const {error}=await db.from("stock_notifications").insert({product_id:p.id,phone:phone});
        if(error){message.textContent=error.code==="23505"?"এই নম্বর দিয়ে আগে থেকেই অনুরোধ করা হয়েছে।":"অনুরোধ পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।";return}
        form.reset();message.textContent="অনুরোধ গ্রহণ করা হয়েছে। স্টক এলে Parts Market আপনার সঙ্গে যোগাযোগ করবে।";message.classList.add("success");
      }catch(error){message.textContent="অনুরোধ পাঠানো যায়নি। পরে আবার চেষ্টা করুন।"}
      finally{button.disabled=false}
    });
  }
  if(detailRoot){
    const observer=new MutationObserver(mountProductTools);
    observer.observe(detailRoot,{childList:true,subtree:true});
    mountProductTools();
  }
  document.addEventListener("click",event=>{
    const p=getProduct();
    if(p&&p.id){
      if(event.target.closest("#detailAdd"))recordEvent(p.id,"add_to_cart","product_detail");
      else if(event.target.closest("#detailOrder"))recordEvent(p.id,"order_intent","product_detail");
    }
    const compare=event.target.closest("[data-compare]");
    if(compare)recordEvent(compare.dataset.compare,"compare",detailRoot?"product_detail":"storefront");
  });
})();
