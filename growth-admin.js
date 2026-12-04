/* Parts Market Admin Growth panels: cart recovery, stock history and protected audit trail. */
(()=>{
 const main=document.querySelector(".main"),nav=document.getElementById("nav"),app=document.getElementById("app");
 if(!main||!nav)return;
 const addNav=(id,label)=>{if(document.querySelector('[data-page="'+id+'"]'))return;const b=document.createElement("button");b.type="button";b.dataset.page=id;b.innerHTML='◷ <span>'+label+'</span>';nav.appendChild(b);b.addEventListener("click",()=>show(id));};
 const addPage=(id,title,desc)=>{if(document.getElementById("page-"+id))return;const s=document.createElement("section");s.className="page";s.id="page-"+id;s.innerHTML='<div class="section-head"><div><h2>'+title+'</h2><p>'+desc+'</p></div><button class="ghost" type="button" data-refresh="'+id+'">রিফ্রেশ</button></div><div class="panel"><div id="'+id+'List">লোড হচ্ছে...</div></div>';main.querySelector(".main")?.append(s)||main.append(s);};
 function show(id){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+id));document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x.dataset.page===id));const title=({cart-recovery:"Abandoned Cart Recovery",stock-history:"Stock Movement History",activity-log:"Admin Activity Log"})[id];if(title)document.getElementById("pageTitle").textContent=title;load(id)}
 addNav("cart-recovery","Abandoned Carts");addNav("stock-history","Stock History");if(isMainAdmin)addNav("activity-log","Activity Log");
 addPage("cart-recovery","Abandoned Cart Recovery","অসম্পূর্ণ কার্ট—সাম্প্রতিক ৩০ দিন; শুধু সম্মতিপ্রাপ্ত নম্বরে WhatsApp যোগাযোগ করুন");
 addPage("stock-history","Stock Movement History","পণ্যের স্টক পরিবর্তনের স্বয়ংক্রিয় ইতিহাস");
 if(isMainAdmin)addPage("activity-log","Admin Activity Log","Product ও Order পরিবর্তনের Main Admin-only audit history");
 const auditAccessObserver=new MutationObserver(()=>{if(isMainAdmin){addNav("activity-log","Activity Log");addPage("activity-log","Admin Activity Log","Product ও Order পরিবর্তনের Main Admin-only audit history");}});
 const loginHistoryNav=document.getElementById("loginHistoryNav");if(loginHistoryNav)auditAccessObserver.observe(loginHistoryNav,{attributes:true,attributeFilter:["hidden"]});
 async function load(id){
  const host=document.getElementById(id+"List");if(!host||!db)return;
  host.textContent="লোড হচ্ছে...";
  if(id==="cart-recovery"){
   const {data,error}=await db.from("abandoned_carts").select("id,items,item_count,estimated_total,recovery_phone,recovery_consent,last_seen_at,recovered_at").is("recovered_at",null).gte("last_seen_at",new Date(Date.now()-30*86400000).toISOString()).lte("last_seen_at",new Date(Date.now()-60*60*1000).toISOString()).order("last_seen_at",{ascending:false}).limit(100);
   if(error){host.textContent="কার্ট রিপোর্ট লোড হয়নি: "+error.message;return}
   host.innerHTML=(data||[]).map(c=>{const lines=(c.items||[]).map(i=>String(i.name||"Product")+" × "+Number(i.qty||1)).join(", ");const wa=c.recovery_consent&&c.recovery_phone?'<a target="_blank" rel="noopener" href="https://wa.me/88'+encodeURIComponent(c.recovery_phone)+'?text='+encodeURIComponent("আপনার Parts Market কার্টে রাখা পণ্যগুলো: "+lines+". অর্ডার সম্পন্ন করতে ওয়েবসাইটে ফিরে আসুন: https://parts-market.pages.dev/")+'">WhatsApp Reminder</a>':'<span class="muted">যোগাযোগের সম্মতি/নম্বর নেই</span>';return '<article class="admin-row"><span><b>'+Number(c.item_count)+'টি পণ্য · ৳'+Number(c.estimated_total).toLocaleString("en-BD")+'</b><small>'+esc(lines)+'<br>'+new Date(c.last_seen_at).toLocaleString("bn-BD")+'</small></span><span>'+wa+'</span></article>'}).join("")||'<p>এখনো কোনো অসম্পূর্ণ কার্ট নেই।</p>';
  }else if(id==="stock-history"){
   const {data,error}=await db.from("product_stock_movements").select("product_name,old_stock,new_stock,delta,source,created_at").order("created_at",{ascending:false}).limit(150);
   if(error){host.textContent="স্টক ইতিহাস লোড হয়নি: "+error.message;return}
   host.innerHTML=(data||[]).map(x=>'<article class="admin-row"><span><b>'+esc(x.product_name)+'</b><small>'+esc(x.source)+' · '+new Date(x.created_at).toLocaleString("bn-BD")+'</small></span><b>'+Number(x.old_stock)+' → '+Number(x.new_stock)+' ('+(x.delta>0?"+":"")+Number(x.delta)+')</b></article>').join("")||'<p>এখনো স্টক পরিবর্তনের রেকর্ড নেই।</p>';
  }else if(id==="activity-log"&&isMainAdmin){
   const {data,error}=await db.from("admin_activity_logs").select("actor_email,action,entity_type,entity_id,before_data,after_data,created_at").order("created_at",{ascending:false}).limit(150);
   if(error){host.textContent="Audit log লোড হয়নি: "+error.message;return}
   host.innerHTML=(data||[]).map(x=>'<article class="admin-row"><span><b>'+esc(x.action.toUpperCase())+' · '+esc(x.entity_type)+' #'+esc(x.entity_id||"")+'</b><small>'+esc(x.actor_email||"Admin")+' · '+new Date(x.created_at).toLocaleString("bn-BD")+'</small></span></article>').join("")||'<p>এখনো কোনো activity নেই।</p>';
  }
 }
 document.addEventListener("click",e=>{const b=e.target.closest("[data-refresh]");if(b)load(b.dataset.refresh)});
 const oldPage=window.page;if(typeof oldPage==="function")window.page=function(p){oldPage(p)};
 window.PMAdminGrowth={show,load};
})();