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
