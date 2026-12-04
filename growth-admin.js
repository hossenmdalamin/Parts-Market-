/* Admin-only product insights and back-in-stock request manager. */
(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money=n=>"৳"+Number(n||0).toLocaleString("en-US");
  const nav=$("nav");
  const navButton=$("growthNav");
  if(nav&&navButton){
    navButton.addEventListener("click",()=>{$("pageTitle").textContent="Product Insights & Stock Alerts";loadGrowth()});
  }
  $("refreshGrowth")?.addEventListener("click",loadGrowth);
  $("growthPeriod")?.addEventListener("change",loadGrowth);
  async function loadGrowth(){
    const productsHost=$("growthProducts"),restockHost=$("growthRestock");
    if(!productsHost||!restockHost)return;
    if(typeof db==="undefined"||!db){productsHost.textContent="Supabase সংযোগ পাওয়া যায়নি।";restockHost.textContent="Supabase সংযোগ পাওয়া যায়নি।";return}
    productsHost.innerHTML='<p class="muted">রিপোর্ট লোড হচ্ছে...</p>';
    restockHost.innerHTML='<p class="muted">অনুরোধ লোড হচ্ছে...</p>';
    const period=$("growthPeriod")?.value||"30";
    const since=period==="all"?"1970-01-01T00:00:00.000Z":new Date(Date.now()-Number(period)*86400000).toISOString();
    const [analytics,requests]=await Promise.all([
      db.rpc("get_product_analytics",{p_since:since}),
      db.from("stock_notifications").select("id,product_id,phone,status,created_at").order("created_at",{ascending:false}).limit(300)
    ]);
    if(analytics.error){
      productsHost.innerHTML='<p class="message">Analytics পাওয়া যায়নি। Supabase-এ store-growth-features-migration.sql migration প্রয়োগ হয়েছে কি না দেখুন।</p>';
    }else{
      const rows=analytics.data||[];
      const totals=rows.reduce((a,r)=>({views:a.views+Number(r.views||0),adds:a.adds+Number(r.add_to_cart||0),compares:a.compares+Number(r.compares||0),orders:a.orders+Number(r.order_intents||0)}),{views:0,adds:0,compares:0,orders:0});
      $("growthViews").textContent=totals.views.toLocaleString("en-US");
      $("growthAdds").textContent=totals.adds.toLocaleString("en-US");
      $("growthRate").textContent=(totals.views?totals.adds/totals.views*100:0).toFixed(1)+"%";
      $("growthCompares").textContent=totals.compares.toLocaleString("en-US");
      $("growthOrders").textContent=totals.orders.toLocaleString("en-US");
      const sorted=[...rows].sort((a,b)=>Number(b.views||0)-Number(a.views||0)).filter(r=>Number(r.views||0)+Number(r.add_to_cart||0)+Number(r.compares||0)+Number(r.order_intents||0)>0).slice(0,30);
      productsHost.innerHTML=sorted.length?'<table class="growth-table"><thead><tr><th>পণ্য</th><th class="growth-number">Views</th><th class="growth-number">Cart</th><th class="growth-number">Cart Rate</th><th class="growth-number">Compare</th><th class="growth-number">Order</th></tr></thead><tbody>'+sorted.map(r=>'<tr><td><b>'+safe(r.product_name)+'</b></td><td class="growth-number">'+Number(r.views||0).toLocaleString("en-US")+'</td><td class="growth-number">'+Number(r.add_to_cart||0).toLocaleString("en-US")+'</td><td class="growth-number">'+(Number(r.views)?(Number(r.add_to_cart||0)/Number(r.views)*100).toFixed(1):"0.0")+'%</td><td class="growth-number">'+Number(r.compares||0).toLocaleString("en-US")+'</td><td class="growth-number">'+Number(r.order_intents||0).toLocaleString("en-US")+'</td></tr>').join("")+'</tbody></table>':'<p class="muted">এখনো পর্যাপ্ত ভিজিট/কার্ট ডেটা নেই। নতুন ইভেন্ট জমা হলে এখানে দেখা যাবে।</p>';
    }
    if(requests.error){
      restockHost.innerHTML='<p class="message">Stock notification table পাওয়া যায়নি। Migration প্রয়োগ হয়েছে কি না দেখুন।</p>';
    }else{
      const rows=requests.data||[];
      restockHost.innerHTML=rows.length?'<table class="growth-table"><thead><tr><th>পণ্য</th><th>মোবাইল</th><th>অনুরোধ</th><th>তারিখ</th><th>অ্যাকশন</th></tr></thead><tbody>'+rows.map(r=>{
        const p=typeof products!=="undefined"?products.find(x=>String(x.id)===String(r.product_id)):null;
        const name=p?.name||("Product #"+r.product_id);
        const ready=Number(p?.stock||0)>0;
        return '<tr><td><b>'+safe(name)+'</b><br><span class="growth-status '+(ready?"ready":"")+'">'+(ready?"স্টক এসেছে":"স্টক আউট")+'</span></td><td><a href="tel:'+safe(r.phone)+'">'+safe(r.phone)+'</a></td><td>'+ (r.status==="contacted"?"যোগাযোগ হয়েছে":"অপেক্ষমাণ")+'</td><td>'+new Date(r.created_at).toLocaleDateString("bn-BD")+'</td><td><button class="growth-contact" type="button" data-restock-contact="'+safe(r.id)+'" '+(r.status==="contacted"?"disabled":"")+'>'+(r.status==="contacted"?"সম্পন্ন":"যোগাযোগ হয়েছে")+'</button></td></tr>';
      }).join("")+'</tbody></table>':'<p class="muted">এখনো কোনো Back-in-Stock অনুরোধ আসেনি।</p>';
      restockHost.querySelectorAll("[data-restock-contact]").forEach(button=>button.addEventListener("click",async()=>{
        button.disabled=true;
        const {error}=await db.from("stock_notifications").update({status:"contacted"}).eq("id",button.dataset.restockContact);
        if(error){button.disabled=false;alert("স্ট্যাটাস আপডেট হয়নি: "+error.message);return}
        loadGrowth();
      }));
    }
  }
})();


/* Parts Market Admin Growth panels: cart recovery, stock history and protected audit trail. */
(()=>{
 const main=document.querySelector(".main"),nav=document.getElementById("nav"),app=document.getElementById("app");
 if(!main||!nav)return;
 const addNav=(id,label)=>{if(document.querySelector('[data-page="'+id+'"]'))return;const b=document.createElement("button");b.type="button";b.dataset.page=id;b.innerHTML='◷ <span>'+label+'</span>';nav.appendChild(b);b.addEventListener("click",()=>show(id));};
 const addPage=(id,title,desc)=>{if(document.getElementById("page-"+id))return;const s=document.createElement("section");s.className="page";s.id="page-"+id;s.innerHTML='<div class="section-head"><div><h2>'+title+'</h2><p>'+desc+'</p></div><button class="ghost" type="button" data-refresh="'+id+'">রিফ্রেশ</button></div><div class="panel"><div id="'+id+'List">লোড হচ্ছে...</div></div>';main.querySelector(".main")?.append(s)||main.append(s);};
 function show(id){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+id));document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x.dataset.page===id));const title=({"cart-recovery":"Abandoned Cart Recovery","stock-history":"Stock Movement History","activity-log":"Admin Activity Log"})[id];if(title)document.getElementById("pageTitle").textContent=title;load(id)}
 addNav("cart-recovery","Abandoned Carts");addNav("stock-history","Stock History");addNav("activity-log","Activity Log");
 addPage("cart-recovery","Abandoned Cart Recovery","অসম্পূর্ণ কার্ট—সাম্প্রতিক ৩০ দিন; শুধু সম্মতিপ্রাপ্ত নম্বরে WhatsApp যোগাযোগ করুন");
 addPage("stock-history","Stock Movement History","পণ্যের স্টক পরিবর্তনের স্বয়ংক্রিয় ইতিহাস");
 addPage("activity-log","Admin Activity Log","অনুমতিপ্রাপ্ত Admin-দের জন্য Product ও Order পরিবর্তনের audit history");
 const auditAccessObserver=new MutationObserver(()=>{{addNav("activity-log","Activity Log");addPage("activity-log","Admin Activity Log","অনুমতিপ্রাপ্ত Admin-দের জন্য Product ও Order পরিবর্তনের audit history");}});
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
  }else if(id==="activity-log"&&(isMainAdmin||window.pmAdminManagement?.hasPermission("activity_logs.view"))){
   const {data,error}=await db.from("admin_activity_logs").select("actor_email,action,entity_type,entity_id,before_data,after_data,created_at").order("created_at",{ascending:false}).limit(150);
   if(error){host.textContent="Audit log লোড হয়নি: "+error.message;return}
   host.innerHTML=(data||[]).map(x=>'<article class="admin-row"><span><b>'+esc(x.action.toUpperCase())+' · '+esc(x.entity_type)+' #'+esc(x.entity_id||"")+'</b><small>'+esc(x.actor_email||"Admin")+' · '+new Date(x.created_at).toLocaleString("bn-BD")+'</small></span></article>').join("")||'<p>এখনো কোনো activity নেই।</p>';
  }
 }
 document.addEventListener("click",e=>{const b=e.target.closest("[data-refresh]");if(b)load(b.dataset.refresh)});
 const oldPage=window.page;if(typeof oldPage==="function")window.page=function(p){oldPage(p)};
 window.PMAdminGrowth={show,load};
})();