// PARTS MARKET storefront. Configure Supabase in config.js before publishing.
const CFG = window.PM_CONFIG || {};
const supabaseReady = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
const db = supabaseReady ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

// Browser storage can contain malformed JSON or be unavailable in private/restricted
// browsing contexts. Treat saved customer preferences as optional, never as a
// prerequisite for loading the storefront.
function readStoredArray(key, area = "local") {
  try {
    const storage = area === "session" ? sessionStorage : localStorage;
    const raw = storage.getItem(key);
    if (!raw) return [];
    const value = JSON.parse(raw);
    if (Array.isArray(value)) return value;
    storage.removeItem(key);
  } catch (error) {
    try { (area === "session" ? sessionStorage : localStorage).removeItem(key); } catch {}
    console.warn("Parts Market storage read skipped:", key, error);
  }
  return [];
}
function writeStoredValue(key, value, area = "local") {
  try {
    (area === "session" ? sessionStorage : localStorage).setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Parts Market storage write skipped:", key, error);
    return false;
  }
}
function removeStoredValue(key, area = "local") {
  try { (area === "session" ? sessionStorage : localStorage).removeItem(key); } catch {}
}

let appliedCoupon = {code:"", discount:0};
let directOrderItems = null;
const isDirectCheckoutRoute = new URLSearchParams(location.search).get("checkout") === "direct";
if (isDirectCheckoutRoute) {
  const savedDirectOrder = readStoredArray("pm_direct_order", "session");
  if (savedDirectOrder.length) directOrderItems = savedDirectOrder;
  else removeStoredValue("pm_direct_order", "session");
} else { removeStoredValue("pm_direct_order", "session"); }
function checkoutItems(){ return isDirectCheckoutRoute ? (Array.isArray(directOrderItems) ? directOrderItems : []) : cart; }
let products = [], categories = [], cart = readStoredArray("pm_cart"), activeCategory = "সব", currentUser = null, wishlistIds = readStoredArray("pm_wishlist"), wishlistMode = false, productLoadError = "";
let compareIds = readStoredArray("pm_compare").map(String).slice(0,3);
const $ = (id) => document.getElementById(id);
const money = (n) => "৳" + Number(n || 0).toLocaleString("en-BD");
const esc = (s="") => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2500)}
function saveCart(){writeStoredValue("pm_cart",cart);renderCart()}
function showModal(id){$(id).classList.add("show");$("overlay").classList.add("show")}
function hideModal(id){$(id).classList.remove("show");if(id==="checkoutModal"&&directOrderItems?.length){directOrderItems=null;removeStoredValue("pm_direct_order", "session");appliedCoupon={code:"",discount:0};$("couponCode").value="";$("couponMessage").textContent="";renderCouponSummary()}if(!document.querySelector(".modal.show")&&!$("cartDrawer").classList.contains("open"))$("overlay").classList.remove("show")}
let cartHistoryEntry=false, categoryHistoryEntry=false;
function openCart(){
 const drawer=$("cartDrawer");if(drawer.classList.contains("open"))return;
 drawer.classList.add("open");$("overlay").classList.add("show");
 if(!cartHistoryEntry){history.pushState({...history.state,pmCartDrawer:true},"",window.location.href);cartHistoryEntry=true}
}
function closeCart(fromPopState=false){
 const drawer=$("cartDrawer");if(!drawer.classList.contains("open"))return;
 drawer.classList.remove("open");if(!document.querySelector(".modal.show"))$("overlay").classList.remove("show");
 if(cartHistoryEntry){cartHistoryEntry=false;if(!fromPopState)history.back()}
}
window.addEventListener("popstate",event=>{
 if(cartHistoryEntry&&!event.state?.pmCartDrawer){cartHistoryEntry=false;closeCart(true)}
 if(categoryHistoryEntry&&!event.state?.pmCategoryDialog){categoryHistoryEntry=false;window.pmCloseCategoryDialogFromHistory?.()}
});

function fallbackProducts(){return [
{id:"demo-1",name:"CNC Master Cylinder",price:5000,category:"Brake",stock:5,compatibility:"Universal",description:"Premium CNC brake master cylinder",image:"",demo:true},
{id:"demo-2",name:"Adeline Clutch Lever",price:2800,category:"Clutch",stock:8,compatibility:"Universal",description:"Precision clutch lever",image:"",demo:true},
{id:"demo-3",name:"Mini LED Turn Signal",price:950,category:"Lighting",stock:12,compatibility:"Universal",description:"Compact bright LED indicator",image:"",demo:true},
{id:"demo-4",name:"Handle Crown Set",price:4000,category:"Accessories",stock:3,compatibility:"Sports Bikes",description:"Stylish alloy handle crown",image:"",demo:true}
]}
async function loadCategories(){
  if(!db){categories=["Brake","Clutch","Accessories","Lighting","Other"].map(name=>({name,parent_name:null}));renderCategories();return}
  const {data,error}=await db.from("categories").select("name,parent_name").order("name");
  if(error){console.error("Category load:",error);$("categoryGrid").innerHTML='<div class="empty">ক্যাটাগরি লোড করা যায়নি।</div>';return}
  categories=data||[];renderCategories();renderCategoryOptions();
}
function categoryVisual(name){
 const n=String(name||"").toLowerCase();
 if(/brake|ব্রেক/.test(n))return "🛑";
 if(/clutch|ক্লাচ/.test(n))return "⚙️";
 if(/light|lighting|elect|লাইট/.test(n))return "💡";
 if(/body|fairing|বডি/.test(n))return "🏍️";
 if(/handle|mirror|হ্যান্ডেল/.test(n))return "🪞";
 if(/suspension|shock|ব্রেক/.test(n))return "🔧";
 if(/engine|performance|ইঞ্জিন/.test(n))return "🔩";
 if(/exhaust|sound|সাইলেন্সার/.test(n))return "💨";
 if(/wheel|tyre|tire|চাকা/.test(n))return "🛞";
 if(/accessor|এক্সেস/.test(n))return "✨";
 return "🏁";
}
function getCategoryChildren(name){return categories.filter(c=>c.parent_name===name)}
function getCategoryDescendants(name,includeSelf=true,seen=new Set()){const out=includeSelf?[name]:[];if(seen.has(name))return out;seen.add(name);for(const c of getCategoryChildren(name))out.push(...getCategoryDescendants(c.name,true,seen));return out}
function getCategoryPath(name){const path=[],seen=new Set();let c=categories.find(x=>x.name===name);while(c&&!seen.has(c.name)){seen.add(c.name);path.unshift(c.name);c=categories.find(x=>x.name===c.parent_name)}return path}
function categoryPhoto(root,children=[]){const names=[root.name,...children.flatMap(c=>getCategoryDescendants(c.name))];const p=products.find(x=>names.includes(x.category)&&(x.image_url||x.image));return p?(p.image_url||p.image):""}
function renderCategories(){
 const grid=$("categoryGrid");if(!grid)return;const roots=categories.filter(c=>!c.parent_name),activePath=activeCategory==="সব"?[]:getCategoryPath(activeCategory);
 const tree=(parent,depth=0,seen=new Set())=>getCategoryChildren(parent).filter(c=>!seen.has(c.name)).map(c=>{const next=new Set(seen);next.add(c.name);const children=getCategoryChildren(c.name),expanded=window.expandedCategory===c.name||activePath.includes(c.name),count=products.filter(p=>getCategoryDescendants(c.name).includes(p.category)).length;return '<div class="pm-category-node"><div class="pm-category-node-row"><button type="button" class="pm-category-expand" data-cat-expand="'+esc(c.name)+'" aria-expanded="'+expanded+'"><span class="pm-category-icon">'+categoryVisual(c.name)+'</span><span class="pm-category-name">'+esc(c.name)+'</span><small>'+count+'</small><span class="pm-category-chevron">'+(children.length?(expanded?'−':'+'):'›')+'</span></button><button type="button" class="pm-category-view" data-category="'+esc(c.name)+'">দেখুন</button></div>'+(expanded&&children.length?'<div class="pm-category-children">'+tree(c.name,depth+1,next)+'</div>':'')+'</div>'}).join("");
 grid.innerHTML='<div class="pm-category-launcher"><button type="button" class="pm-category-open" id="pmCategoryOpen" aria-haspopup="dialog" aria-expanded="false"><span class="pm-category-open-icon">☷</span><span><b>Categories</b><small>ক্যাটাগরি থেকে পণ্য খুঁজুন</small></span><span class="pm-category-open-count">'+categories.length+'</span><span>⌄</span></button><button type="button" class="pm-category-clear" data-category="সব">সব পণ্য</button></div>'+
'<nav class="pm-category-quick-nav" id="pmCategoryQuickNav" aria-label="দ্রুত ক্যাটাগরি নেভিগেশন">'+
'<button type="button" data-quick-category="সব" aria-pressed="'+(activeCategory==="সব"?"true":"false")+'">সব পণ্য</button>'+
roots.map(root=>'<button type="button" data-quick-category="'+esc(root.name)+'" aria-pressed="'+(activeCategory===root.name?"true":"false")+'"><span aria-hidden="true">'+categoryVisual(root.name)+'</span><span>'+esc(root.name)+'</span></button>').join("")+
'<button type="button" data-open-categories aria-haspopup="dialog">সব ক্যাটাগরি <span aria-hidden="true">›</span></button>'+
'</nav><section class="pm-category-dialog" id="pmCategoryDialog" role="dialog" aria-modal="true" aria-label="Product categories" hidden><header class="pm-category-dialog-head"><button type="button" id="pmCategoryBack" class="pm-category-back" aria-label="পেছনে যান"><span aria-hidden="true">←</span> Back</button><div><b>ক্যাটাগরি ব্রাউজ করুন</b><small>Main Category → Sub-category → Products</small></div></header><div class="pm-category-breadcrumb"><button type="button" data-category="সব">সব পণ্য</button>'+(activePath.length?' / '+activePath.map(esc).join(' / '):'')+'</div><div class="pm-category-tree">'+roots.map(root=>{const children=getCategoryChildren(root.name),expanded=window.expandedCategory===root.name||activePath.includes(root.name),count=products.filter(p=>getCategoryDescendants(root.name).includes(p.category)).length;return '<div class="pm-category-root"><div class="pm-category-node-row"><button type="button" class="pm-category-expand" data-cat-expand="'+esc(root.name)+'" aria-expanded="'+expanded+'"><span class="pm-category-icon">'+categoryVisual(root.name)+'</span><span class="pm-category-name">'+esc(root.name)+'</span><small>'+count+'</small><span class="pm-category-chevron">'+(children.length?(expanded?'−':'+'):'›')+'</span></button><button type="button" class="pm-category-view" data-category="'+esc(root.name)+'">পণ্য দেখুন</button></div>'+(expanded&&children.length?'<div class="pm-category-children">'+tree(root.name,1,new Set([root.name]))+'</div>':'')+'</div>'}).join('')+'</div></section>';
 const quickNav=$("pmCategoryQuickNav");
 quickNav?.addEventListener("click",event=>{
  const categoryButton=event.target.closest("[data-quick-category]");
  if(categoryButton){
   activeCategory=categoryButton.dataset.quickCategory||"সব";
   renderCategories();
   renderProducts();
   $("products")?.scrollIntoView({behavior:"smooth",block:"start"});
   return;
  }
  if(event.target.closest("[data-open-categories]"))$("pmCategoryOpen")?.click();
 });
 const setOpen=(value,fromPopState=false)=>{
  const d=$("pmCategoryDialog"),trigger=$("pmCategoryOpen");if(!d)return;
  window.clearTimeout(window.pmCategoryCloseTimer);
  if(value){
   if(!categoryHistoryEntry){history.pushState({...history.state,pmCategoryDialog:true},"",window.location.href);categoryHistoryEntry=true}
   d.hidden=false;document.body.classList.add("pm-category-active");trigger?.setAttribute("aria-expanded","true");
   window.requestAnimationFrame(()=>d.classList.add("is-open"));
   $("pmCategoryBack")?.focus();
  }else{
   d.classList.remove("is-open");document.body.classList.remove("pm-category-active");trigger?.setAttribute("aria-expanded","false");
   window.pmCategoryCloseTimer=window.setTimeout(()=>{if(!d.classList.contains("is-open"))d.hidden=true;},260);
   trigger?.focus();
   if(categoryHistoryEntry){categoryHistoryEntry=false;if(!fromPopState)history.back()}
  }
 };
 window.pmCloseCategoryDialogFromHistory=()=>setOpen(false,true);
 $("pmCategoryOpen").onclick=()=>setOpen(true);$("pmCategoryBack").onclick=()=>setOpen(false);
 $("pmCategoryDialog").onclick=e=>{const x=e.target.closest("[data-cat-expand]");if(x){window.expandedCategory=window.expandedCategory===x.dataset.catExpand?"":x.dataset.catExpand;renderCategories();const d=$("pmCategoryDialog");if(d){d.hidden=false;window.requestAnimationFrame(()=>d.classList.add("is-open"));}document.body.classList.add("pm-category-active");$("pmCategoryOpen")?.setAttribute("aria-expanded","true");return}const y=e.target.closest("[data-category]");if(y){activeCategory=y.dataset.category;setOpen(false);renderCategories();renderProducts();$("products")?.scrollIntoView({behavior:"smooth",block:"start"})}};
 document.onkeydown=e=>{if(e.key==="Escape"&&$("pmCategoryDialog")&&!$("pmCategoryDialog").hidden)setOpen(false)};
}
function renderCategoryOptions(selected=""){const select=$("productCategory");if(!select)return;select.innerHTML='<option value="">ক্যাটাগরি নেই (Uncategorized)</option>'+categories.map(c=>'<option value="'+esc(c.name)+'">'+esc(getCategoryPath(c.name).join(" / "))+'</option>').join("");if(selected&&categories.some(c=>c.name===selected))select.value=selected}
function renderCategoryParentOptions(selected="",exclude=""){
  const select=$("categoryParent");if(!select)return;
  select.innerHTML='<option value="">মূল ক্যাটাগরি (Parent)</option>'+categories.filter(c=>!c.parent_name&&c.name!==exclude).map(c=>'<option value="'+esc(c.name)+'">'+esc(c.name)+'</option>').join("");
  select.value=selected||"";
}
async function refreshCategoryManager(){
  const {data,error}=await db.from("categories").select("name,parent_name").order("name");
  if(error){$("adminCategories").textContent=error.message;return}
  categories=data||[];renderCategories();renderCategoryOptions();
  const roots=categories.filter(c=>!c.parent_name);
  $("adminCategories").innerHTML=roots.map(c=>{
    const children=categories.filter(x=>x.parent_name===c.name);
    const row=(x)=>'<div class="admin-item"><b>'+esc(x.name)+(x.parent_name?' <small>— '+esc(x.parent_name)+'</small>':'')+'</b><span><button data-cat-edit="'+esc(x.name)+'">এডিট</button><button data-cat-delete="'+esc(x.name)+'">ডিলিট</button></span></div>';
    return row(c)+children.map(row).join("");
  }).join("")||"কোনো ক্যাটাগরি নেই";
  renderCategoryParentOptions();
  document.querySelectorAll("[data-cat-edit]").forEach(b=>b.onclick=()=>{
    const c=categories.find(x=>x.name===b.dataset.catEdit),f=$("categoryForm");
    f.elements.old_name.value=c.name;f.elements.name.value=c.name;
    renderCategoryParentOptions(c.parent_name||"",c.name);
    $("categoryMessage").textContent="এডিট মোড";
  });
  document.querySelectorAll("[data-cat-delete]").forEach(b=>b.onclick=()=>deleteCategory(b.dataset.catDelete));
}
async function saveCategory(e){
  e.preventDefault();const f=e.target,old=f.elements.old_name.value.trim(),name=f.elements.name.value.trim(),parent_name=f.elements.parent_name?.value||null;
  if(!name){$("categoryMessage").textContent="ক্যাটাগরির নাম লিখুন";return}
  if(parent_name===name){$("categoryMessage").textContent="ক্যাটাগরি নিজেই নিজের Sub-catalogue হতে পারে না।";return}
  $("categoryMessage").textContent="সেভ হচ্ছে...";
  if(old){
    const {count,error:countError}=await db.from("products").select("id",{count:"exact",head:true}).eq("category",old);
    if(countError){$("categoryMessage").textContent=countError.message;return}
    const {error}=await db.from("categories").update({name,parent_name}).eq("name",old);
    if(error){$("categoryMessage").textContent=error.message;return}
    if(old!==name&&count){const {error:moveError}=await db.from("products").update({category:name}).eq("category",old);if(moveError){$("categoryMessage").textContent="ক্যাটাগরি বদলেছে, কিন্তু পণ্য আপডেট হয়নি: "+moveError.message;return}}
  }else{
    const {error}=await db.from("categories").insert({name,parent_name});
    if(error){$("categoryMessage").textContent=error.message;return}
  }
  f.reset();f.elements.old_name.value="";renderCategoryParentOptions();$("categoryMessage").textContent="ক্যাটাগরি সেভ হয়েছে";await refreshCategoryManager();await loadProducts();
}
async function deleteCategory(name){
   const {data:children,error:childError}=await db.from("categories").select("name").eq("parent_name",name);
   if(childError){toast(childError.message);return}
   const childNames=(children||[]).map(c=>c.name),names=[name,...childNames];
   const message=childNames.length?'"'+name+'" এবং এর '+childNames.length+'টি Sub-category মুছবেন? সংশ্লিষ্ট পণ্য Uncategorized হবে; কোনো পণ্য ডিলিট হবে না।':'"'+name+'" ক্যাটাগরি মুছবেন? সংশ্লিষ্ট পণ্য Uncategorized হবে; কোনো পণ্য ডিলিট হবে না।';
   if(!confirm(message))return;
   const {error:moveError}=await db.from("products").update({category:""}).in("category",names);
   if(moveError){toast("পণ্যের ক্যাটাগরি খালি করা যায়নি: "+moveError.message);return}
   if(childNames.length){const {error:childDeleteError}=await db.from("categories").delete().in("name",childNames);if(childDeleteError){toast("পণ্য Uncategorized হয়েছে, কিন্তু Sub-category মুছতে সমস্যা: "+childDeleteError.message);return}}
   const {error}=await db.from("categories").delete().eq("name",name);
   if(error){toast("পণ্য Uncategorized হয়েছে, কিন্তু ক্যাটাগরি মুছতে সমস্যা: "+error.message);return}
   if(names.includes(activeCategory))activeCategory="সব";
   toast("ক্যাটাগরি মুছে ফেলা হয়েছে। পণ্য All Products-এ থাকবে।");await refreshCategoryManager();await loadProducts();
 }
let bikeModelOptions=[],bikeSelectorModels=[],bikeSelectorBrands=[],bikeSelectorAdmin=false,bikeSelectorSchemaReady=false,bikeSelectorBrand="সব",bikeSelectorQuery="";
async function loadProducts(){
 let productCatalogLoaded=false;
 const grid=$("productGrid");
 if(grid)grid.innerHTML='<div class="loading">পণ্য লোড হচ্ছে...</div>';
 if(db){
  const {data,error}=await db.from("products").select("*").eq("active",true).order("created_at",{ascending:false});
  if(!error){products=data||[];productLoadError="";productCatalogLoaded=true;}
  else{console.error("Product load:",error);products=[];productLoadError="পণ্যগুলো এখন লোড করা যাচ্ছে না। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।"}
  await loadBikeSelectorData();
  const fromProducts=[...new Set(products.flatMap(p=>String(p.compatibility||"").split(/[,/|;]+/).map(x=>x.trim()).filter(Boolean)))];
  bikeModelOptions=bikeSelectorModels.length?bikeSelectorModels.map(x=>x.name):fromProducts;
  if(!bikeSelectorBrands.length&&bikeModelOptions.length){
   bikeSelectorBrands=[...new Set(bikeModelOptions.map(bikeBrandOf))].map((name,i)=>({id:"fallback-"+i,name}));
  }
 }else{
  products=fallbackProducts();
  bikeSelectorModels=[];
  bikeSelectorBrands=[];
  bikeSelectorSchemaReady=false;
  bikeModelOptions=[...new Set(products.flatMap(p=>String(p.compatibility||"").split(/[,/|;]+/).map(x=>x.trim()).filter(Boolean)))];
 }
 if(productCatalogLoaded)syncStoredProductReferences();
 renderCompatibilityOptions();
 renderCategories();
 renderProducts();
}
function syncStoredProductReferences(){
 const byId=new Map(products.map(product=>[String(product.id),product]));
 const syncItems=items=>(Array.isArray(items)?items:[]).flatMap(item=>{
  const product=byId.get(String(item?.id));if(!product)return [];
  const variants=Array.isArray(product.variants)?product.variants:[];
  const selected=variants.find(variant=>String(variant.name||"").toLocaleLowerCase()===String(item.color||"").toLocaleLowerCase());
  if(variants.length&&!selected)return [];
  const image=(selected?.images||[]).find(Boolean)||product.image_url||product.image||(product.images||[]).find(Boolean)||"";
  return [{...item,name:product.name,image}];
 });
 cart=syncItems(cart);writeStoredValue("pm_cart",cart);renderCart();
 wishlistIds=wishlistIds.map(String).filter(id=>byId.has(id));writeStoredValue("pm_wishlist",wishlistIds);
 compareIds=compareIds.map(String).filter(id=>byId.has(id)).slice(0,3);writeStoredValue("pm_compare",compareIds);
 let recent=[];try{recent=JSON.parse(localStorage.getItem("pm_recently_viewed")||"[]").map(String)}catch{}
 recent=[...new Set(recent.filter(id=>byId.has(id)))].slice(0,8);writeStoredValue("pm_recently_viewed",recent);
 if(Array.isArray(directOrderItems)){
  directOrderItems=syncItems(directOrderItems);
  if(directOrderItems.length)writeStoredValue("pm_direct_order",directOrderItems,"session");
  else{directOrderItems=[];removeStoredValue("pm_direct_order","session")}
 }
}
function renderCompatibilityOptions(){
 const select=$("bikeFilter");if(!select)return;
 const current=select.value;
 const models=[...new Set(bikeModelOptions)].sort((a,b)=>a.localeCompare(b));
 select.innerHTML='<option value="">সব বাইকের পার্টস</option>'+models.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("");
 let saved="";try{saved=localStorage.getItem("pm_selected_bike")||""}catch{}if(models.includes(current))select.value=current;else if(models.includes(saved))select.value=saved;
 const label=$("bikeSelectorCurrent");if(label)label.textContent=select.value||"সব বাইকের পার্টস";
 renderBikeSelectorOptions();
}
async function loadBikeSelectorData(){
 if(!db)return;
 const [models,brands]=await Promise.all([
  db.from("bike_models").select("id,name,brand").order("name"),
  db.from("bike_brands").select("id,name").order("name")
 ]);
 bikeSelectorSchemaReady=!models.error&&!brands.error;
 const warning=$("bikeSelectorSchemaWarning");
 if(warning){warning.hidden=bikeSelectorSchemaReady;warning.textContent=bikeSelectorSchemaReady?"":"এই ম্যানেজমেন্ট চালু করতে Supabase SQL Editor-এ bike-filter-management-migration.sql একবার Run করুন।";}
 bikeSelectorModels=!models.error&&Array.isArray(models.data)?models.data:[];
 bikeSelectorBrands=!brands.error&&Array.isArray(brands.data)?brands.data:[];
}
async function syncBikeSelectorAdminAccess(){
 const button=$("bikeSelectorManageOpen");if(!button||!db)return;
 try{
  const {data:{session}}=await db.auth.getSession();
  if(!session?.user){bikeSelectorAdmin=false;button.hidden=true;return}
  const {data:profile,error}=await db.from("profiles").select("role").eq("id",session.user.id).single();
  bikeSelectorAdmin=!error&&["admin","main_admin"].includes(profile?.role);
  button.hidden=!bikeSelectorAdmin;
 }catch{bikeSelectorAdmin=false;button.hidden=true}
}
function bikeBrandOf(name){
 const explicit=bikeSelectorModels.find(x=>x.name.toLocaleLowerCase()===String(name||"").toLocaleLowerCase())?.brand;
 if(explicit)return explicit;
 const n=String(name||"").toLowerCase();
 if(/\b(cbr|hornet|cb|honda)\b/.test(n))return "Honda";
 if(/\b(fzs|fz|mt-|r15|r[0-9]|fazer|yamaha)\b/.test(n))return "Yamaha";
 if(/\b(gsxr|gixxer|sf|suzuki)\b/.test(n))return "Suzuki";
 if(/\b(gpx|demon)\b/.test(n))return "GPX";
 if(/\b(kpr|keeway)\b/.test(n))return "Keeway";
 if(/\b(pulsar|ns[0-9]|bajaj)\b/.test(n))return "Bajaj";
 if(/\b(apache|rtr|tvs|4v)\b/.test(n))return "TVS";
 if(/\b(ninja|z[0-9]|kawasaki)\b/.test(n))return "Kawasaki";
 return "অন্যান্য";
}
function openBikeSelector(){
 const screen=$("bikeSelectorScreen");if(!screen)return;
 bikeSelectorQuery="";bikeSelectorBrand="সব";$("bikeSelectorSearch").value="";
 renderBikeSelectorOptions();screen.hidden=false;document.body.classList.add("bike-selector-active");
 setTimeout(()=>$("bikeSelectorSearch").focus(),80);
}
function closeBikeSelector(){
 $("bikeSelectorScreen").hidden=true;document.body.classList.remove("bike-selector-active");
 $("bikeSelectorOpen")?.focus();
}
function renderBikeSelectorOptions(){
 const host=$("bikeSelectorOptions");if(!host)return;
 const models=[...new Set(bikeModelOptions)].sort((a,b)=>a.localeCompare(b));
 const dynamicBrands=bikeSelectorBrands.map(x=>x.name);
 const brands=["সব",...(dynamicBrands.length?dynamicBrands:[...new Set(models.map(bikeBrandOf))])];
 if(!brands.includes(bikeSelectorBrand))bikeSelectorBrand="সব";
 $("bikeSelectorBrands").innerHTML=brands.map(b=>'<button type="button" class="bike-brand-chip '+(bikeSelectorBrand===b?'active':'')+'" data-bike-brand="'+esc(b)+'">'+esc(b)+'</button>').join("");
 const q=bikeSelectorQuery.trim().toLocaleLowerCase();
 const filtered=models.filter(m=>(bikeSelectorBrand==="সব"||bikeBrandOf(m)===bikeSelectorBrand)&&m.toLocaleLowerCase().includes(q));
 const selected=$("bikeFilter")?.value||"";
 $("bikeSelectorCount").textContent=filtered.length+"টি মডেল";
 const rows=filtered.map(m=>'<button type="button" class="bike-selector-option '+(selected===m?'selected':'')+'" data-bike-choice="'+esc(m)+'"><span><b>'+esc(m)+'</b><small>'+esc(bikeBrandOf(m))+'</small></span><i>'+(selected===m?'✓':'')+'</i></button>').join("");
 host.innerHTML='<button type="button" class="bike-selector-option '+(!selected?'selected':'')+'" data-bike-choice=""><span><b>সব বাইকের পার্টস</b><small>কোনো নির্দিষ্ট মডেল নয়</small></span><i>'+(!selected?'✓':'')+'</i></button>'+(rows||'<p class="bike-selector-empty">কোনো বাইক পাওয়া যায়নি। অন্য নামে খুঁজুন।</p>');
 host.querySelectorAll("[data-bike-choice]").forEach(b=>b.onclick=()=>{$("bikeFilter").value=b.dataset.bikeChoice;try{if(b.dataset.bikeChoice)localStorage.setItem("pm_selected_bike",b.dataset.bikeChoice);else localStorage.removeItem("pm_selected_bike")}catch{}$("bikeSelectorCurrent").textContent=b.dataset.bikeChoice||"সব বাইকের পার্টস";renderProducts();closeBikeSelector()});
 $("bikeSelectorBrands").querySelectorAll("[data-bike-brand]").forEach(b=>b.onclick=()=>{bikeSelectorBrand=b.dataset.bikeBrand;renderBikeSelectorOptions()});
 if(bikeSelectorAdmin&&$("bikeSelectorAdminTools")&&!$("bikeSelectorAdminTools").hidden)renderBikeSelectorManagers();
}
function openBikeSelectorManagers(){
 if(!bikeSelectorAdmin)return;
 $("bikeSelectorAdminTools").hidden=false;
 $("bikeSelectorManageOpen").hidden=true;
 renderBikeSelectorManagers();
}
function closeBikeSelectorManagers(){
 $("bikeSelectorAdminTools").hidden=true;
 $("bikeSelectorManageOpen").hidden=!bikeSelectorAdmin;
}
function resetBikeBrandForm(){
 const f=$("bikeBrandForm");if(!f)return;f.reset();f.elements.id.value="";
 $("bikeBrandFormTitle").textContent="＋ নতুন Filter";$("bikeBrandMessage").textContent="";
}
function resetBikeInlineModelForm(){
 const f=$("bikeModelInlineForm");if(!f)return;f.reset();f.elements.id.value="";
 $("bikeModelInlineTitle").textContent="＋ নতুন Bike Model";$("bikeModelInlineMessage").textContent="";
}
function renderBikeSelectorManagers(){
 if(!bikeSelectorAdmin)return;
 if(!bikeSelectorSchemaReady){$("bikeSelectorBrandManager").innerHTML="";$("bikeSelectorModelManager").innerHTML="";return;}
 const brandForm=$("bikeModelInlineForm"),brandSelect=brandForm?.elements.brand;
 if(brandSelect)brandSelect.innerHTML=bikeSelectorBrands.map(b=>'<option value="'+esc(b.name)+'">'+esc(b.name)+'</option>').join("")||'<option value="">আগে Filter তৈরি করুন</option>';
 $("bikeSelectorBrandManager").innerHTML=bikeSelectorBrands.map(b=>'<div class="bike-selector-manager-row"><b>'+esc(b.name)+'</b><span><button type="button" data-inline-brand-edit="'+esc(b.id)+'">Edit</button><button type="button" class="danger" data-inline-brand-delete="'+esc(b.id)+'">Delete</button></span></div>').join("")||'<small>এখনো কোনো Filter নেই।</small>';
 $("bikeSelectorModelManager").innerHTML=bikeSelectorModels.map(m=>'<div class="bike-selector-manager-row"><span><b>'+esc(m.name)+'</b><small>'+esc(m.brand||"অন্যান্য")+'</small></span><span><button type="button" data-inline-model-edit="'+esc(m.id)+'">Edit</button><button type="button" class="danger" data-inline-model-delete="'+esc(m.id)+'">Delete</button></span></div>').join("")||'<small>এখনো কোনো Bike Model নেই।</small>';
 $("bikeSelectorBrandManager").querySelectorAll("[data-inline-brand-edit]").forEach(b=>b.onclick=()=>{const x=bikeSelectorBrands.find(v=>String(v.id)===b.dataset.inlineBrandEdit);if(!x)return;const f=$("bikeBrandForm");f.elements.id.value=x.id;f.elements.name.value=x.name;$("bikeBrandFormTitle").textContent="Filter সম্পাদনা";$("bikeBrandMessage").textContent="এডিট মোড"});
 $("bikeSelectorBrandManager").querySelectorAll("[data-inline-brand-delete]").forEach(b=>b.onclick=()=>deleteBikeSelectorBrand(b.dataset.inlineBrandDelete));
 $("bikeSelectorModelManager").querySelectorAll("[data-inline-model-edit]").forEach(b=>b.onclick=()=>{const x=bikeSelectorModels.find(v=>String(v.id)===b.dataset.inlineModelEdit);if(!x)return;const f=$("bikeModelInlineForm");f.elements.id.value=x.id;f.elements.name.value=x.name;f.elements.brand.value=x.brand||bikeSelectorBrands[0]?.name||"";$("bikeModelInlineTitle").textContent="Bike Model সম্পাদনা";$("bikeModelInlineMessage").textContent="এডিট মোড"});
 $("bikeSelectorModelManager").querySelectorAll("[data-inline-model-delete]").forEach(b=>b.onclick=()=>deleteBikeSelectorModel(b.dataset.inlineModelDelete));
}
async function refreshBikeSelectorData(){
 await loadBikeSelectorData();
 bikeModelOptions=bikeSelectorModels.map(x=>x.name);
 renderCompatibilityOptions();
 renderBikeSelectorManagers();
}
async function saveBikeSelectorBrand(e){
 e.preventDefault();if(!bikeSelectorAdmin)return;
 const f=e.target,id=f.elements.id.value,name=f.elements.name.value.trim();
 if(!name)return;
 const duplicate=bikeSelectorBrands.find(x=>x.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&String(x.id)!==String(id));
 if(duplicate){$("bikeBrandMessage").textContent="এই Filter আগে থেকেই আছে।";return}
 $("bikeBrandMessage").textContent="সেভ হচ্ছে...";
 const q=id?db.from("bike_brands").update({name}).eq("id",id):db.from("bike_brands").insert({name});
 const {error}=await q;
 if(error){$("bikeBrandMessage").textContent="সেভ হয়নি: "+error.message;return}
 if(id){const old=bikeSelectorBrands.find(x=>String(x.id)===String(id));if(old&&old.name!==name){const {error:moveError}=await db.from("bike_models").update({brand:name}).eq("brand",old.name);if(moveError){$("bikeBrandMessage").textContent="Filter বদলেছে, কিন্তু মডেলগুলো আপডেট হয়নি: "+moveError.message;await refreshBikeSelectorData();return}}}
 resetBikeBrandForm();await refreshBikeSelectorData();$("bikeBrandMessage").textContent="Filter সেভ হয়েছে।";
}
async function deleteBikeSelectorBrand(id){
 const brand=bikeSelectorBrands.find(x=>String(x.id)===String(id));if(!brand||!confirm('"'+brand.name+'" Filter মুছবেন? এর মডেলগুলো "অন্যান্য" Filter-এ সরানো হবে।'))return;
 let other=bikeSelectorBrands.find(x=>x.name==="অন্যান্য");
 if(!other){const {data,error}=await db.from("bike_brands").insert({name:"অন্যান্য"}).select("id,name").single();if(error){toast("অন্যান্য Filter তৈরি হয়নি: "+error.message);return}other=data}
 const {error:moveError}=await db.from("bike_models").update({brand:other.name}).eq("brand",brand.name);
 if(moveError){toast("মডেল সরানো যায়নি: "+moveError.message);return}
 const {error}=await db.from("bike_brands").delete().eq("id",id);
 if(error){toast("Filter ডিলিট হয়নি: "+error.message);return}
 if(bikeSelectorBrand===brand.name)bikeSelectorBrand="সব";
 await refreshBikeSelectorData();toast("Filter মুছে ফেলা হয়েছে।");
}
async function updateBikeModelProductReferences(oldName,newName){
 const {data:linked,error:readError}=await db.from("products").select("id,compatibility");
 if(readError)throw readError;
 for(const p of linked||[]){
  const parts=String(p.compatibility||"").split(/[,/|;]+/).map(x=>x.trim()).filter(Boolean);
  if(!parts.some(x=>x.toLocaleLowerCase()===oldName.toLocaleLowerCase()))continue;
  const next=newName===null?parts.filter(x=>x.toLocaleLowerCase()!==oldName.toLocaleLowerCase()):parts.map(x=>x.toLocaleLowerCase()===oldName.toLocaleLowerCase()?newName:x);
  const {error}=await db.from("products").update({compatibility:[...new Set(next)].join(", ")}).eq("id",p.id);
  if(error)throw error;
 }
}
async function saveBikeSelectorModel(e){
 e.preventDefault();if(!bikeSelectorAdmin)return;
 const f=e.target,id=f.elements.id.value,name=f.elements.name.value.trim(),brand=f.elements.brand.value;
 if(!name||!brand){$("bikeModelInlineMessage").textContent="মডেলের নাম ও Filter নির্বাচন করুন।";return}
 const duplicate=bikeSelectorModels.find(x=>x.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&String(x.id)!==String(id));
 if(duplicate){$("bikeModelInlineMessage").textContent="এই মডেল আগে থেকেই আছে।";return}
 $("bikeModelInlineMessage").textContent="সেভ হচ্ছে...";
 if(!id){const {error}=await db.from("bike_models").insert({name,brand});if(error){$("bikeModelInlineMessage").textContent="সেভ হয়নি: "+error.message;return}}
 else{
  const old=bikeSelectorModels.find(x=>String(x.id)===String(id));if(!old)return;
  if(old.name!==name){try{await updateBikeModelProductReferences(old.name,name)}catch(err){$("bikeModelInlineMessage").textContent="সংশ্লিষ্ট পণ্যের Compatibility বদলানো যায়নি: "+err.message;return}}
  const {error}=await db.from("bike_models").update({name,brand}).eq("id",id);
  if(error){$("bikeModelInlineMessage").textContent="আপডেট হয়নি: "+error.message;return}
 }
 if(id&&$("bikeFilter").value){const prior=bikeSelectorModels.find(x=>String(x.id)===String(id));if(prior&&prior.name!==name&&$("bikeFilter").value===prior.name)$("bikeFilter").value=name}
 resetBikeInlineModelForm();await loadProducts();$("bikeModelInlineMessage").textContent="Bike Model সেভ হয়েছে।";
}
async function deleteBikeSelectorModel(id){
 const model=bikeSelectorModels.find(x=>String(x.id)===String(id));if(!model||!confirm('"'+model.name+'" মুছে ফেলবেন? সংশ্লিষ্ট পণ্যের Compatibility থেকে শুধু এই মডেলটি সরানো হবে।'))return;
 try{await updateBikeModelProductReferences(model.name,null)}catch(err){toast("পণ্যের Compatibility আপডেট হয়নি: "+err.message);return}
 const {error}=await db.from("bike_models").delete().eq("id",id);
 if(error){toast("মডেল ডিলিট হয়নি: "+error.message);return}
 if($("bikeFilter").value===model.name){$("bikeFilter").value="";$("bikeSelectorCurrent").textContent="সব বাইকের পার্টস"}
 await loadProducts();toast("Bike Model মুছে ফেলা হয়েছে।");
}
function toggleWishlist(id){
 const key=String(id);
 wishlistIds=wishlistIds.map(String);
 wishlistIds=wishlistIds.includes(key)?wishlistIds.filter(x=>x!==key):[...wishlistIds,key];
 writeStoredValue("pm_wishlist",wishlistIds);
 updateWishlistButton();renderProducts();
}
function clearWishlist(){if(!wishlistIds.length)return;if(!confirm("সব পছন্দের পণ্য তালিকা থেকে সরাবেন?"))return;wishlistIds=[];removeStoredValue("pm_wishlist");wishlistMode=false;updateWishlistButton();renderProducts();toast("পছন্দের তালিকা খালি করা হয়েছে");}
function toggleCompare(id){
 const key=String(id);
 if(compareIds.includes(key)) compareIds=compareIds.filter(x=>x!==key);
 else if(compareIds.length>=3){toast("একসঙ্গে সর্বোচ্চ ৩টি পণ্য তুলনা করতে পারবেন");return}
 else compareIds.push(key);
 writeStoredValue("pm_compare",compareIds);renderProducts();renderCompareTray();
}
function renderCompareTray(){
 const tray=$("compareTray");if(!tray)return;
 const chosen=compareIds.map(id=>products.find(p=>String(p.id)===id)).filter(Boolean);
 tray.hidden=!chosen.length;$("compareTrayItems").textContent=chosen.map(p=>p.name).join(" · ");$("compareOpen").disabled=chosen.length<2;
}
function openCompare(){
 const chosen=compareIds.map(id=>products.find(p=>String(p.id)===id)).filter(Boolean);
 if(chosen.length<2){toast("তুলনা করতে অন্তত ২টি পণ্য নির্বাচন করুন");return}
 const fields=[["পণ্যের নাম",p=>esc(p.name)],["দাম",p=>money(p.price)],["স্টক",p=>Number(p.stock)>0?"ইন স্টক":"স্টক আউট"],["বাইক মডেল",p=>esc(p.compatibility||"উল্লেখ নেই")],["ক্যাটাগরি",p=>esc(p.category||"উল্লেখ নেই")],["বিবরণ",p=>esc(p.description||"—")]];
 $("compareTable").innerHTML="<table class=compare-table><tbody>"+fields.map(([label,render])=>"<tr><th>"+label+"</th>"+chosen.map(p=>"<td>"+render(p)+"</td>").join("")+"</tr>").join("")+"</tbody></table>";
 $("compareModal").hidden=false;
}
function renderRecentlyViewed(){
 const section=$("recentlyViewedSection");if(!section)return;
 let ids=[];try{ids=JSON.parse(localStorage.getItem("pm_recently_viewed")||"[]").map(String)}catch{}
 const recent=ids.map(id=>products.find(p=>String(p.id)===id)).filter(Boolean).slice(0,8);
 section.hidden=!recent.length;
 $("recentlyViewedGrid").innerHTML=recent.map(p=>"<a class=recent-product href=./product.html?id="+encodeURIComponent(p.id)+"><span class=recent-product-image>"+((p.image_url||p.image)?"<img src="+JSON.stringify(p.image_url||p.image)+" alt=\"\">":"⚙")+"</span><b>"+esc(p.name)+"</b><strong>"+money(p.price)+"</strong></a>").join("");
}
function updateWishlistButton(){
 const b=$("wishlistToggle");if(!b)return;
 $("wishlistCount").textContent=wishlistIds.length;
 b.setAttribute("aria-pressed",String(wishlistMode));
 b.classList.toggle("active",wishlistMode);
 b.innerHTML=(wishlistMode?"♥":"♡")+" পছন্দের পণ্য <span id=\"wishlistCount\">"+wishlistIds.length+"</span>";
 const clear=$("wishlistClear");if(clear)clear.hidden=!wishlistMode||!wishlistIds.length;
}
function openProductImageViewer(src,alt="পণ্যের ছবি"){const old=document.getElementById("productImageViewer");if(old)old.remove();const viewer=document.createElement("div");viewer.id="productImageViewer";viewer.className="product-image-viewer";const close=document.createElement("button");close.type="button";close.className="product-image-viewer-close";close.textContent="✕";close.setAttribute("aria-label","ছবি বন্ধ করুন");const img=document.createElement("img");img.src=src;img.alt=alt;viewer.append(close,img);document.body.appendChild(viewer);document.body.style.overflow="hidden";const dismiss=()=>{viewer.remove();document.body.style.overflow="";document.removeEventListener("keydown",onKey)};const onKey=e=>{if(e.key==="Escape")dismiss()};close.onclick=dismiss;viewer.addEventListener("click",e=>{if(e.target===viewer)dismiss()});document.addEventListener("keydown",onKey)}
function renderProducts(){
 if(productLoadError){
  $("productCount").textContent="—";
  $("productGrid").innerHTML='<div class="empty" role="status"><p>'+esc(productLoadError)+'</p><button type="button" class="ghost" data-retry-products>আবার চেষ্টা করুন</button></div>';
  $("productGrid").querySelector("[data-retry-products]")?.addEventListener("click",()=>loadProducts());
  return;
 }
 const term=$("search").value.trim().toLowerCase(),bike=$("bikeFilter")?.value||"";
 const selectedCategories=activeCategory==="সব"?null:getCategoryDescendants(activeCategory);
 const list=products.filter(p=>{
  const compatibility=String(p.compatibility||"").split(/[,/|;]+/).map(x=>x.trim().toLocaleLowerCase()).filter(Boolean);
  const isUniversal=compatibility.some(x=>x==="universal");
  const bikeMatches=!bike||(bike.toLocaleLowerCase()==="universal"?isUniversal:(isUniversal||compatibility.includes(bike.toLocaleLowerCase())));
  return (!selectedCategories||selectedCategories.includes(p.category))&&bikeMatches&&(!wishlistMode||wishlistIds.includes(String(p.id)))&&(`${p.name} ${p.category} ${p.compatibility||""}`.toLowerCase().includes(term));
 });
 $("productCount").textContent=`${list.length}টি পণ্য`;
 $("productGrid").innerHTML=list.length?list.map(p=>{
  const saved=wishlistIds.includes(String(p.id));
  // Match the product detail gallery when the primary URL is stored in images[].
  const cardImage=p.image_url||p.image||(Array.isArray(p.images)?p.images.find(Boolean):"");
  const pricedVariants=(Array.isArray(p.variants)?p.variants:[]).filter(v=>v&&String(v.name||"").trim()!==""&&Number.isFinite(Number(v.price)));
  const distinctVariantPrices=new Set(pricedVariants.map(v=>Number(v.price))).size>1;
  const cardPrice=distinctVariantPrices?pricedVariants.map(v=>`${esc(v.name)} — ${money(v.price)}`).join(", "):money(p.price);
  return `<article class="product-card"><a class="product-card-link" href="./product.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.name)} বিস্তারিত দেখুন"><div class="product-image">${cardImage?`<img src="${esc(cardImage)}" alt="${esc(p.name)}" loading="lazy">`:'<span class="placeholder">⚙</span>'}</div></a><div class="product-action-row"><b class="price${distinctVariantPrices?" variant-price-list":""}">${cardPrice}</b><div class="product-actions"><button type="button" class="compare-toggle ${compareIds.includes(String(p.id))?"selected":""}" data-compare="${esc(p.id)}" aria-label="তুলনা করুন">${compareIds.includes(String(p.id))?"✓ তুলনা":"＋ তুলনা"}</button><button type="button" class="wishlist-heart ${saved?"saved":""}" data-wishlist="${esc(p.id)}" aria-label="পছন্দের তালিকায় ${saved?"আছে":"যোগ করুন"}">${saved?"♥":"♡"}</button></div></div><div class="product-info"><div class="product-meta"><small data-no-translate>${esc(p.category||"OTHER")}</small><span class="product-stock ${Number(p.stock)>0?"in-stock":"out-of-stock"}">${Number(p.stock)>0?"ইন স্টক":"স্টক আউট"}</span></div><h3>${esc(p.name)}</h3><p>${esc(p.compatibility||p.description||"")}</p><a class="add-btn product-details-link" href="./product.html?id=${encodeURIComponent(p.id)}">View বিস্তারিত →</a></div></article>`;
 }).join(""):'<div class="empty">কোনো পণ্য পাওয়া যায়নি।</div>';
 document.querySelectorAll("[data-wishlist]").forEach(b=>b.onclick=()=>toggleWishlist(b.dataset.wishlist));
 document.querySelectorAll("[data-compare]").forEach(b=>b.onclick=()=>toggleCompare(b.dataset.compare));
 document.querySelectorAll(".product-image img").forEach(img=>img.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();openProductImageViewer(img.currentSrc||img.src,img.alt||"পণ্যের ছবি")}));
 renderCompareTray();renderRecentlyViewed();

 updateWishlistButton();
}function cartKey(x){return String(x.id)+"::"+(x.color||"")}
function addToCart(id,color=""){
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 const variants=Array.isArray(p.variants)?p.variants:[];
 const variant=variants.find(v=>String(v.name).toLocaleLowerCase()===String(color).toLocaleLowerCase());
 if(variants.length&&!variant){toast("কার্টে যোগ করার আগে Colour নির্বাচন করুন");return}
 const price=variant?Number(variant.price):Number(p.price),stock=variant?Number(variant.stock):Number(p.stock),image=variant?.images?.[0]||p.image_url||p.image||"";
 if(stock<1){toast("এই Colour স্টক আউট");return}
 const found=cart.find(x=>cartKey(x)===String(id)+"::"+color);
 if(found){if(found.qty>=stock){toast("স্টকের চেয়ে বেশি যোগ করা যাবে না");return}found.qty++}
 else cart.push({id:p.id,name:p.name,price,qty:1,stock,color,image});
 saveCart();toast("কার্টে যোগ হয়েছে");
}
function renderCart(){
 $("cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);
 $("cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-row">${x.image?'<img class="cart-item-image" src="'+esc(x.image)+'" alt="">':''}<div><b>${esc(x.name)}</b><small>${x.color?"কালার: "+esc(x.color)+" · ":""}${money(x.price)} × ${x.qty}</small></div><div class="qty-controls"><button data-dec="${esc(cartKey(x))}">−</button><b>${x.qty}</b><button data-inc="${esc(cartKey(x))}">+</button></div></div>`).join(""):'<div class="empty">কার্ট এখনো খালি।</div>';
 $("cartTotal").textContent=money(cart.reduce((n,x)=>n+x.price*x.qty,0));
 document.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>changeQty(b.dataset.dec,-1));
 document.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>changeQty(b.dataset.inc,1));
}
function changeQty(key,d){const x=cart.find(i=>cartKey(i)===key);if(!x)return;if(d>0&&x.qty>=x.stock){toast("স্টকের চেয়ে বেশি যোগ করা যাবে না");return}x.qty+=d;if(x.qty<1)cart=cart.filter(i=>cartKey(i)!==key);saveCart()}
function renderCouponSummary(){const subtotal=checkoutItems().reduce((n,x)=>n+Number(x.price||0)*Number(x.qty||0),0);const area=$('checkoutForm')?.elements.delivery_area?.value;const fee=area==='inside_dhaka'?80:area==='outside_dhaka'?150:0;const discount=appliedCoupon.code?Math.min(appliedCoupon.discount,subtotal):0;if($('checkoutSubtotal'))$('checkoutSubtotal').textContent=money(subtotal);if($('checkoutDiscount'))$('checkoutDiscount').textContent=money(discount);if($('checkoutDelivery'))$('checkoutDelivery').textContent=money(fee);if($('checkoutGrandTotal'))$('checkoutGrandTotal').textContent=money(subtotal-discount+fee);if($('removeCoupon'))$('removeCoupon').hidden=!appliedCoupon.code}
async function applyCoupon(){const code=$('couponCode').value.trim().toUpperCase();if(!code){$('couponMessage').textContent='কুপন কোড লিখুন।';return}if(!db){$('couponMessage').textContent='সার্ভারের সাথে সংযোগ নেই।';return}$('couponMessage').textContent='কুপন যাচাই হচ্ছে...';const {data,error}=await db.rpc('get_coupon_discount',{p_coupon_code:code});if(error){$('couponMessage').textContent='কুপন যাচাই করা যায়নি: '+error.message;return}if(data==null){$('couponMessage').textContent='কুপনটি ভুল, বন্ধ অথবা ব্যবহারের সীমা শেষ।';appliedCoupon={code:'',discount:0};renderCouponSummary();return}const subtotal=checkoutItems().reduce((n,x)=>n+Number(x.price||0)*Number(x.qty||0),0);appliedCoupon={code,discount:Number(data)};$('couponMessage').textContent='সফল! '+money(Math.min(Number(data),subtotal))+' ছাড় প্রযোজ্য হয়েছে।';renderCouponSummary()}
async function checkout(e) {
  e.preventDefault();

  const itemsToCheckout = checkoutItems();
  if (!itemsToCheckout.length) {
    toast("কার্ট খালি");
    return;
  }

  const f = new FormData(e.target);

  const customer = {
    name: f.get("customer_name").trim(),
    phone: f.get("phone").trim(),
    address: f.get("address").trim(),
    note: f.get("note").trim(),
    deliveryArea: f.get("delivery_area")
  };

  if (!/^01[3-9]\d{8}$/.test(customer.phone)) {
    $("checkoutMessage").textContent = "সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন।";
    e.target.elements.phone.focus();
    return;
  }

  const deliveryFee = customer.deliveryArea === "inside_dhaka" ? 80 :
    customer.deliveryArea === "outside_dhaka" ? 150 : null;
  if (deliveryFee === null) {
    $("checkoutMessage").textContent = "ডেলিভারি এলাকা নির্বাচন করুন।";
    return;
  }
  const paymentLast3 = String(f.get("payment_last3") || "").trim();
  if (!/^[0-9]{3}$/.test(paymentLast3)) {
    $("checkoutMessage").textContent = "পেমেন্টের ট্রানজেকশনের শেষ ৩টি সংখ্যা লিখুন।";
    return;
  }

  const orderedItems = itemsToCheckout.map(x => ({ ...x }));
  const subtotal = orderedItems.reduce(
    (sum, x) => sum + x.price * x.qty, 0
  );
  const couponCode = appliedCoupon.code || "";
  const discount = couponCode ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const total = subtotal - discount + deliveryFee;

  const payload = {
    p_customer_name: customer.name,
    p_phone: customer.phone,
    p_address: customer.address,
    p_note: customer.note,
    p_delivery_area: customer.deliveryArea,
    p_delivery_fee: deliveryFee,
    p_payment_last3: String(f.get("payment_last3") || "").trim(),
    p_coupon_code: couponCode || null,
    p_items: orderedItems.map(x => ({
      product_id: x.id,
      selected_color: x.color || null,
      quantity: x.qty
    }))
  };

  $("checkoutMessage").textContent = "অর্ডার পাঠানো হচ্ছে...";

  if (!db) {
    $("checkoutMessage").textContent =
      "Supabase সেটআপ করা হয়নি।";
    return;
  }

  const { data, error } = await db.rpc("place_order", payload);

  if (error) {
    $("checkoutMessage").textContent = error.message;
    return;
  }

  if (!directOrderItems?.length) { try { const recoveryToken=localStorage.getItem("pm_cart_recovery_token"); if(recoveryToken) await db.rpc("mark_abandoned_cart_recovered",{p_session_token:recoveryToken}); } catch(error) { console.warn("Cart recovery completion marker skipped:",error); } }

  // Create WhatsApp order message
  const itemText = orderedItems.map((x, i) =>
    `${i + 1}. ${x.name}${x.color ? " (Color: " + x.color + ")" : ""} × ${x.qty} = ${money(x.price * x.qty)}`
  ).join("\n");

  const message =
`🛒 NEW ORDER - PARTS MARKET

Order Number: ${data}

Customer Name: ${customer.name}
Phone: ${customer.phone}
Address: ${customer.address}

ORDER DETAILS:
${itemText}

পণ্যের মূল্য: ${money(subtotal)}
কুপন ছাড়: ${money(discount)}
অগ্রিম কুরিয়ার চার্জ: ${money(deliveryFee)}
পণ্য হাতে পেয়ে COD পরিশোধ: ${money(Math.max(0, subtotal - discount))}
সর্বমোট অর্ডার মূল্য: ${money(total)}
পেমেন্ট মাধ্যম: বিকাশ মার্চেন্ট / নগদ পার্সোনাল
ট্রানজেকশনের শেষ ৩ সংখ্যা: ${paymentLast3}
পেমেন্ট স্ক্রিনশট: এই WhatsApp চ্যাটে সংযুক্ত করে পাঠাবেন।

Customer Note: ${customer.note || "নেই"}

Order Status: Pending — অগ্রিম পেমেন্ট যাচাই বাকি

অর্ডার নিশ্চিত হওয়ার পর ৭২ ঘণ্টার মধ্যে ডেলিভারি (ইনশাআল্লাহ)।
- Parts Market`;

  const whatsappURL =
    "https://wa.me/" + storeWhatsAppPhone + "?text=" +
    encodeURIComponent(message);

  // Direct orders use a separate payload and must preserve the existing cart.
  if (directOrderItems?.length) {
    removeStoredValue("pm_direct_order", "session");
    directOrderItems = null;
  } else {
    cart = [];
    saveCart();
  }
  appliedCoupon = {code:"", discount:0};
  e.target.reset();
  renderCouponSummary();

  $("checkoutMessage").textContent =
    "🎉 আপনার অর্ডার প্রায় সম্পন্ন!";

  // Remove previous WhatsApp button
  document.getElementById("whatsappOrderButton")?.remove();

  // Show instruction
  const instruction = document.createElement("p");
  instruction.textContent =
    "অর্ডারটি এখন Pending। WhatsApp-এ অর্ডারের মেসেজ পাঠিয়ে ডেলিভারি চার্জের পেমেন্ট স্ক্রিনশট সংযুক্ত করুন। পেমেন্ট যাচাইয়ের পর আমরা অর্ডার Confirmed করব।";

  instruction.style.cssText =
    "margin:12px 0;padding:12px;background:#e8f7ed;color:#176b35;border-radius:10px;line-height:1.7;";

  $("checkoutMessage").appendChild(instruction);

  // Create WhatsApp button
  const button = document.createElement("button");
  button.id = "whatsappOrderButton";
  button.type = "button";
  button.textContent = "🟢 Send Order on WhatsApp";

  button.style.cssText =
    "width:100%;padding:14px;margin-top:10px;background:#25D366;color:white;border:0;border-radius:10px;font-size:16px;font-weight:bold;cursor:pointer;";

  button.onclick = () => {
    window.open(whatsappURL, "_blank");
  };

  $("checkoutMessage").appendChild(button);

  toast("অর্ডার সফলভাবে সংরক্ষিত হয়েছে");
}

let adminOrdersCache=[], adminOrderFilter="all";
const bnNum=n=>Number(n||0).toLocaleString("bn-BD");
function setAdminTab(tab){
 document.querySelectorAll("[data-admin-view]").forEach(v=>v.classList.toggle("active",v.dataset.adminView===tab));
 document.querySelectorAll("[data-admin-tab]").forEach(b=>b.classList.toggle("active",b.dataset.adminTab===tab));
 const titles={dashboard:"ড্যাশবোর্ড",products:"পণ্য ব্যবস্থাপনা",categories:"ক্যাটাগরি",orders:"অর্ডার",customers:"কাস্টমার",settings:"সেটিংস"};
 $("adminPageTitle").textContent=titles[tab]||"ড্যাশবোর্ড";
 if(tab==="products") $("adminProductSearch")?.focus();
}
function renderAdminOrders(){
 const list=adminOrderFilter==="all"?adminOrdersCache:adminOrdersCache.filter(o=>o.status===adminOrderFilter);
 $("adminOrders").innerHTML=list.length?list.map(o=>`<article class="order-card"><div class="order-card-top"><div><b>#${esc(o.id)} · ${esc(o.customer_name)}</b><small>${new Date(o.created_at).toLocaleString("bn-BD")}</small></div><span class="order-badge status-${esc(o.status)}">${esc(o.status)}</span></div><div class="order-customer"><span>☎ ${esc(o.phone)}</span><span>মোট: ${money(o.total)}</span></div><p class="order-address">${esc(o.address)}</p><div class="payment-note" style="margin:8px 0;padding:10px;border-radius:8px;background:#25252b;color:#fff;line-height:1.7"><b>অগ্রিম পেমেন্ট যাচাই</b><br>ডেলিভারি চার্জ: ${money(o.delivery_fee)} · COD আদায়: ${money(Math.max(0,Number(o.total||0)-Number(o.delivery_fee||0)))}<br>ট্রানজেকশনের শেষ ৩ সংখ্যা: <b>${esc(o.payment_last3||"তথ্য নেই")}</b><br><small>WhatsApp-এ পাঠানো পেমেন্ট স্ক্রিনশট দেখে যাচাই করে তারপর Confirmed করুন।</small></div><div class="order-card-bottom"><button class="text-action" data-order-detail="${esc(o.id)}">বিস্তারিত</button><select data-status="${esc(o.id)}"><option value="pending" ${o.status==="pending"?"selected":""}>Pending</option><option value="confirmed" ${o.status==="confirmed"?"selected":""}>Confirmed</option><option value="shipped" ${o.status==="shipped"?"selected":""}>Shipped</option><option value="delivered" ${o.status==="delivered"?"selected":""}>Delivered</option><option value="cancelled" ${o.status==="cancelled"?"selected":""}>Cancelled</option></select></div><div class="courier-editor"><label>Steadfast Consignment ID<input id="consignment-${esc(o.id)}" value="${esc(o.consignment_id||"")}" placeholder="Consignment ID"></label><label>Tracking Code<input id="tracking-${esc(o.id)}" value="${esc(o.tracking_code||"")}" placeholder="Tracking Code"></label><label>কুরিয়ার স্ট্যাটাস<input id="courier-status-${esc(o.id)}" value="${esc(o.courier_status||"")}" placeholder="যেমন: Picked, In Transit, Delivered"></label><button type="button" class="text-action" data-save-courier="${esc(o.id)}">কুরিয়ার তথ্য সেভ করুন</button></div><div class="order-detail" id="orderDetail-${esc(o.id)}" hidden><b>নোট:</b> ${esc(o.note||"কোনো নোট নেই")}<div id="orderItems-${esc(o.id)}">পণ্যের তথ্য লোড হচ্ছে...</div></div></article>`).join(""):'<div class="empty">এই ক্যাটাগরিতে কোনো অর্ডার নেই।</div>';
 document.querySelectorAll("[data-status]").forEach(s=>s.onchange=async()=>{const {error}=await db.from("orders").update({status:s.value}).eq("id",s.dataset.status);if(error){toast(error.message);return}const o=adminOrdersCache.find(x=>String(x.id)===s.dataset.status);if(o)o.status=s.value;toast("অর্ডারের অবস্থা আপডেট হয়েছে");updateAdminStats();renderAdminOrders()});
 document.querySelectorAll("[data-save-courier]").forEach(b=>b.onclick=async()=>{const id=b.dataset.saveCourier;b.disabled=true;b.textContent="সেভ হচ্ছে...";const payload={consignment_id:$("consignment-"+id).value.trim()||null,tracking_code:$("tracking-"+id).value.trim()||null,courier_status:$("courier-status-"+id).value.trim()||null,courier_name:"Steadfast"};const {error}=await db.from("orders").update(payload).eq("id",id);b.disabled=false;b.textContent="কুরিয়ার তথ্য সেভ করুন";if(error){toast("সেভ হয়নি: "+error.message);return}const order=adminOrdersCache.find(x=>String(x.id)===id);if(order)Object.assign(order,payload);toast("Steadfast তথ্য সেভ হয়েছে")});
 document.querySelectorAll("[data-order-detail]").forEach(b=>b.onclick=async()=>{const id=b.dataset.orderDetail,box=$("orderDetail-"+id);box.hidden=!box.hidden;if(!box.hidden){const {data,error}=await db.from("order_items").select("product_name,unit_price,quantity,selected_color").eq("order_id",id);$("orderItems-"+id).innerHTML=error?esc(error.message):(data||[]).map(x=>`<p>${esc(x.product_name)}${x.selected_color ? " · কালার: "+esc(x.selected_color) : ""} × ${x.quantity} — ${money(x.unit_price*x.quantity)}</p>`).join("")||"পণ্যের তথ্য নেই"}});
}
function updateAdminStats(ps=[]){
 const total=adminOrdersCache.reduce((n,o)=>n+Number(o.total||0),0),pending=adminOrdersCache.filter(o=>o.status==="pending").length;
 $("statProducts").textContent=bnNum(ps.length);$("statCategories").textContent=bnNum(categories.length);$("statOrders").textContent=bnNum(adminOrdersCache.length);$("statPending").textContent=bnNum(pending);$("statRevenue").textContent=money(total);
 $("navPendingCount").textContent=bnNum(pending);
 const counts={all:adminOrdersCache.length,pending:pending,confirmed:0,shipped:0,delivered:0,cancelled:0};adminOrdersCache.forEach(o=>{if(o.status in counts)counts[o.status]++});
 Object.entries(counts).forEach(([k,v])=>{const el=$("count"+k[0].toUpperCase()+k.slice(1));if(el)el.textContent=bnNum(v)});
}
function renderCustomers(){
 const map=new Map();adminOrdersCache.forEach(o=>{const key=o.phone||o.customer_name;if(!map.has(key))map.set(key,{name:o.customer_name,phone:o.phone,address:o.address,orders:0,total:0});const c=map.get(key);c.orders++;c.total+=Number(o.total||0)});
 const term=($("adminCustomerSearch")?.value||"").toLowerCase();
 const rows=[...map.values()].filter(c=>(c.name+" "+c.phone).toLowerCase().includes(term));
 $("adminCustomers").innerHTML=rows.length?rows.map(c=>`<div class="customer-row"><span class="customer-avatar">${esc((c.name||"?").slice(0,1))}</span><div><b>${esc(c.name)}</b><small>${esc(c.phone)} · ${c.orders}টি অর্ডার</small><small>${esc(c.address||"")}</small></div><strong>${money(c.total)}</strong></div>`).join(""):'<div class="empty">কোনো কাস্টমার পাওয়া যায়নি।</div>';
}
async function refreshAdmin(){
 const [{data:ps,error:pe},{data:orders,error:oe}]=await Promise.all([
  db.from("products").select("*").order("created_at",{ascending:false}),
  db.from("orders").select("*").order("created_at",{ascending:false})
 ]);
 if(pe){$("adminProducts").textContent=pe.message;return}
 if(oe){$("adminOrders").textContent=oe.message;return}
 await refreshCategoryManager();adminOrdersCache=orders||[];updateAdminStats(ps||[]);
 const productTerm=($("adminProductSearch")?.value||"").toLowerCase();
 const filtered=(ps||[]).filter(p=>(p.name+" "+p.category+" "+(p.compatibility||"")).toLowerCase().includes(productTerm));
 $("adminProducts").innerHTML=filtered.map(p=>`<div class="admin-item"><span><b>${esc(p.name)}</b><br><small>${esc(p.category)} · ${money(p.price)} · ${Number(p.stock)>0?"ইন স্টক":"স্টক আউট"}</small></span><span><button data-edit="${p.id}">এডিট</button><button data-delete="${p.id}">ডিলিট</button></span></div>`).join("")||'<div class="empty">কোনো পণ্য নেই</div>';
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{editProduct((ps||[]).find(p=>String(p.id)===b.dataset.edit));$("productForm").hidden=false;$("productForm").scrollIntoView({behavior:"smooth",block:"start"})});
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.delete));
 $("dashboardRecentOrders").innerHTML=adminOrdersCache.slice(0,5).map(o=>`<div class="recent-order-row"><b>#${esc(o.id)} · ${esc(o.customer_name)}</b><span>${money(o.total)}</span><i class="order-badge status-${esc(o.status)}">${esc(o.status)}</i></div>`).join("")||'<div class="empty">এখনো কোনো অর্ডার নেই</div>';
 renderAdminOrders();renderCustomers();$("adminEmail").textContent=currentUser?.email||"—";
}

function ensureProductColorField(){
 const form=$("productForm");
 if(!form||form.elements.colors)return;
 const nameField=form.querySelector('[name="name"]');
 if(!nameField)return;
 const wrap=document.createElement("label");
 wrap.style.cssText="display:block;margin:14px 0;padding:12px;border:2px solid #e63946;border-radius:9px;background:#24171b;color:#fff;font-weight:700";
 wrap.innerHTML='🎨 পণ্যের কালার / রং<input name="colors" type="text" placeholder="যেমন: Black, Red, Blue" style="display:block;width:100%;margin-top:8px;padding:12px;background:#101318;color:#fff;border:1px solid #e63946;border-radius:7px"><small style="display:block;margin-top:7px;color:#ffd1d5;font-weight:400">একাধিক কালার হলে কমা দিয়ে আলাদা করুন। যেমন: Black, Red, Blue</small>';
 nameField.parentElement.insertAdjacentElement("afterend",wrap);
}
function editProduct(p){ensureProductColorField();const f=$("productForm");["id","name","price","stock","category","compatibility","description"].forEach(k=>f.elements[k].value=p[k]??"");f.elements.colors.value=(p.colors||[]).join(", ");$("productMessage").textContent="এডিট মোড";renderCategoryOptions(p.category)}
async function deleteProduct(id){
 if(!confirm("এই পণ্যটি মুছে ফেলতে চান?"))return;
 const mediaCleanup=window.PMProductMediaCleanup;if(!mediaCleanup)return toast("ছবি পরিষ্কারের নিরাপদ মডিউল লোড হয়নি।");
 const previous=await db.from("products").select("id,image_url,images,variants").eq("id",id).maybeSingle();
 if(previous.error)return toast("প্রোডাক্টের ছবি যাচাই করা যায়নি: "+previous.error.message);
 if(!previous.data)return toast("প্রোডাক্টটি আর পাওয়া যাচ্ছে না।");
 const removed=await db.from("products").delete().eq("id",id).select("id");
 if(removed.error)return toast(removed.error.message);
 if(!removed.data?.length)return toast("প্রোডাক্ট ডিলিট নিশ্চিত করা যায়নি; কোনো ছবি মুছিনি।");
 let warning="";
 try{const result=await mediaCleanup.removeUnreferencedUrls(db,mediaCleanup.collectProductMediaUrls(previous.data),CFG.SUPABASE_URL);if(result.failures.length)warning=" কিছু পুরোনো ছবি Storage-এ রয়ে গেছে; পরে Cleanup tool চালান।"}
 catch(error){console.warn("Legacy deleted product media cleanup deferred:",error);warning=" ছবির ব্যবহার যাচাই করা যায়নি; Storage-এর ছবি মুছিনি।"}
 toast("পণ্য মুছে ফেলা হয়েছে।"+warning);await refreshAdmin();await loadProducts();
}
async function optimizeProductImage(file){
 const optimizer=window.PMImageOptimizer;
 if(!optimizer||typeof optimizer.optimize!=="function"){
  throw new Error("Image optimizer লোড হয়নি। নিরাপত্তার জন্য Original ছবি আপলোড বন্ধ রাখা হয়েছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।");
 }
 return optimizer.optimize(file);
}
async function saveProduct(e){
 e.preventDefault();const f=e.target,fd=new FormData(f),id=fd.get("id"),mediaCleanup=window.PMProductMediaCleanup;let image_url=null,uploadedUrl=null,previousProduct=null,saved=false;
 $("productMessage").textContent="সেভ হচ্ছে...";
 try{
  if(!mediaCleanup)throw new Error("ছবি পরিষ্কারের নিরাপদ মডিউল লোড হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।");
  if(id){const previous=await db.from("products").select("id,image_url,images,variants").eq("id",id).maybeSingle();if(previous.error)throw new Error("আগের ছবির তালিকা যাচাই করা যায়নি: "+previous.error.message);if(!previous.data)throw new Error("এডিট করার প্রোডাক্টটি আর পাওয়া যাচ্ছে না।");previousProduct=previous.data}
  const file=f.elements.image.files[0];
  if(file){
   const optimized=await optimizeProductImage(file),optimizedFile=optimized.file,extension=optimizedFile.name.split(".").pop().toLowerCase(),path=crypto.randomUUID()+"."+extension;
   const {error:upErr}=await db.storage.from("product-images").upload(path,optimizedFile,{upsert:false,contentType:optimizedFile.type});
   if(upErr)throw upErr;
   uploadedUrl=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;image_url=uploadedUrl;
   const originalKB=Math.max(1,Math.round(optimized.originalSize/1024)),savedKB=Math.max(1,Math.round(optimized.optimizedSize/1024));
   $("productMessage").textContent=optimized.compressed
    ? "ছবি কমপ্রেস হয়েছে ("+originalKB+" KB → "+savedKB+" KB)। পণ্য সেভ হচ্ছে..."
    : "ছবিটি আগে থেকেই ছোট ছিল ("+savedKB+" KB)। পণ্য সেভ হচ্ছে...";
  }
  const colors=[...new Set(String(fd.get("colors")||"").split(",").map(c=>c.trim()).filter(Boolean))];
  const row={name:fd.get("name").trim(),price:Number(fd.get("price")),stock:Number(fd.get("stock")),category:fd.get("category"),compatibility:fd.get("compatibility"),description:fd.get("description"),colors,active:true};
  if(image_url)row.image_url=image_url;
  const query=id?db.from("products").update(row).eq("id",id):db.from("products").insert(row);
  const {error}=await query;if(error)throw error;saved=true;
  const nextProduct={...(previousProduct||{}),...row};
  const nextUrls=new Set(mediaCleanup.collectProductMediaUrls(nextProduct));
  const obsolete=mediaCleanup.collectProductMediaUrls(previousProduct).filter(url=>!nextUrls.has(url));
  let cleanupWarning="";
  if(obsolete.length){try{const result=await mediaCleanup.removeUnreferencedUrls(db,obsolete,CFG.SUPABASE_URL);if(result.failures.length)cleanupWarning=" কিছু পুরোনো ছবি Storage-এ রয়ে গেছে; পরে Cleanup tool চালান।"}catch(error){console.warn("Legacy product image cleanup deferred:",error);cleanupWarning=" পুরোনো ছবির ব্যবহার যাচাই করা যায়নি; নিরাপত্তার জন্য মুছিনি।"}}
  $("productMessage").textContent="সফলভাবে সেভ হয়েছে"+cleanupWarning;f.reset();f.elements.id.value="";$("productForm").hidden=true;await refreshAdmin();await loadProducts();
 }catch(error){
  if(!saved&&uploadedUrl){try{await mediaCleanup.removeUnreferencedUrls(db,[uploadedUrl],CFG.SUPABASE_URL)}catch(cleanupError){console.warn("Failed product upload cleanup deferred:",cleanupError)}}
  $("productMessage").textContent="সেভ হয়নি: "+(error.message||String(error));
 }
}
async function openAdmin(){
 if(!document.body.classList.contains("admin-route")){window.location.assign("./admin.html");return}
 if(!db){$("adminAuth").innerHTML='<p class="form-message">Supabase সেটআপ করা হয়নি। README অনুসরণ করে config.js তৈরি করুন।</p>';return}
 const {data:{session}}=await db.auth.getSession();currentUser=session?.user||null;await updateAdminView();
}
async function updateAdminView(){
 if(!currentUser){$("adminAuth").hidden=false;$("adminPanel").hidden=true;return}
 const {data:profile,error}=await db.from("profiles").select("role").eq("id",currentUser.id).single();
 if(error||!["admin","main_admin"].includes(profile?.role)){await db.auth.signOut();currentUser=null;$("loginMessage").textContent="এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।";$("adminAuth").hidden=false;$("adminPanel").hidden=true;await syncBikeSelectorAdminAccess();return}
 $("adminAuth").hidden=true;$("adminPanel").hidden=false;await syncBikeSelectorAdminAccess();setAdminTab("dashboard");await refreshAdmin();
}
$("search").addEventListener("input",renderProducts);$("searchBtn").onclick=renderProducts;$("bikeFilter")?.addEventListener("change",()=>{try{if($("bikeFilter").value)localStorage.setItem("pm_selected_bike",$("bikeFilter").value);else localStorage.removeItem("pm_selected_bike")}catch{}if($("bikeSelectorCurrent"))$("bikeSelectorCurrent").textContent=$("bikeFilter").value||"সব বাইকের পার্টস";renderProducts()});
try{const savedBike=localStorage.getItem("pm_selected_bike");if(savedBike&&$("bikeFilter")){$("bikeFilter").value=savedBike;if($("bikeSelectorCurrent"))$("bikeSelectorCurrent").textContent=savedBike}}catch{}
$("bikeSelectorOpen")?.addEventListener("click",openBikeSelector);$("bikeSelectorBack")?.addEventListener("click",closeBikeSelector);$("bikeSelectorManageOpen")?.addEventListener("click",openBikeSelectorManagers);$("bikeSelectorManageClose")?.addEventListener("click",closeBikeSelectorManagers);$("bikeBrandForm")?.addEventListener("submit",saveBikeSelectorBrand);$("bikeModelInlineForm")?.addEventListener("submit",saveBikeSelectorModel);$("bikeBrandReset")?.addEventListener("click",resetBikeBrandForm);$("bikeModelInlineReset")?.addEventListener("click",resetBikeInlineModelForm);$("bikeSelectorSearch")?.addEventListener("input",e=>{bikeSelectorQuery=e.target.value;$("bikeSelectorClear").hidden=!bikeSelectorQuery;renderBikeSelectorOptions()});$("bikeSelectorClear")?.addEventListener("click",()=>{$("bikeSelectorSearch").value="";bikeSelectorQuery="";$("bikeSelectorClear").hidden=true;renderBikeSelectorOptions();$("bikeSelectorSearch").focus()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("bikeSelectorScreen")?.hidden)closeBikeSelector()});$("wishlistToggle")?.addEventListener("click",()=>{wishlistMode=!wishlistMode;updateWishlistButton();renderProducts();$("products").scrollIntoView({behavior:"smooth"})});
document.querySelectorAll("[data-category]").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;document.querySelectorAll("[data-category]").forEach(x=>x.classList.toggle("active",x===b));renderProducts()});
$("cartOpen").onclick=openCart;$("cartClose").onclick=closeCart;$("overlay").onclick=()=>{closeCart();document.querySelectorAll(".modal.show").forEach(m=>hideModal(m.id))};
$("checkoutOpen").onclick=()=>{if(!checkoutItems().length){toast("কার্ট খালি");return}showModal("checkoutModal")};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>hideModal(b.dataset.close));
$("checkoutForm").onsubmit=checkout;$("applyCoupon").onclick=applyCoupon;$("removeCoupon").onclick=()=>{appliedCoupon={code:"",discount:0};$("couponCode").value="";$("couponMessage").textContent="কুপন সরানো হয়েছে।";renderCouponSummary()};$("checkoutForm").elements.delivery_area.onchange=renderCouponSummary;$("adminOpen")?.addEventListener("click",openAdmin);
$("loginForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);$("loginMessage").textContent="লগইন হচ্ছে...";const {data,error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error){$("loginMessage").textContent=error.message;return}currentUser=data.user;await updateAdminView();await syncBikeSelectorAdminAccess()};
$("logoutBtn").onclick=async()=>{await db.auth.signOut();currentUser=null;await updateAdminView()};
$("productForm").onsubmit=saveProduct;$("categoryForm").onsubmit=saveCategory;
$("resetCategory").onclick=()=>{$("categoryForm").reset();$("categoryForm").elements.old_name.value="";$("categoryMessage").textContent=""};
$("resetProduct").onclick=()=>{$("productForm").reset();$("productForm").elements.id.value="";$("productMessage").textContent=""};
$("showProductForm").onclick=()=>{ensureProductColorField();$("productForm").hidden=false;$("productForm").scrollIntoView({behavior:"smooth",block:"start"})};
$("closeProductForm").onclick=()=>{$("productForm").hidden=true};
$("adminRefresh").onclick=async()=>{await refreshAdmin();toast("ড্যাশবোর্ড আপডেট হয়েছে")};
$("adminProductSearch").oninput=refreshAdmin;$("adminCustomerSearch").oninput=renderCustomers;
document.querySelectorAll("[data-admin-tab]").forEach(b=>b.onclick=()=>setAdminTab(b.dataset.adminTab));
document.querySelectorAll("[data-go-tab]").forEach(b=>b.onclick=()=>setAdminTab(b.dataset.goTab));
document.querySelectorAll("[data-order-filter]").forEach(b=>b.onclick=()=>{adminOrderFilter=b.dataset.orderFilter;document.querySelectorAll("[data-order-filter]").forEach(x=>x.classList.toggle("active",x===b));renderAdminOrders()});
$("settingsLogout").onclick=$("mobileLogoutBtn").onclick=$("logoutBtn").onclick=async()=>{await db.auth.signOut();currentUser=null;await updateAdminView();await syncBikeSelectorAdminAccess()};
$("wishlistClear")?.addEventListener("click",clearWishlist);$("compareOpen")?.addEventListener("click",openCompare);$("compareClose")?.addEventListener("click",()=>$("compareModal").hidden=true);$("compareModal")?.addEventListener("click",e=>{if(e.target===$("compareModal"))$("compareModal").hidden=true});$("compareClear")?.addEventListener("click",()=>{compareIds=[];localStorage.removeItem("pm_compare");renderProducts();renderCompareTray()});
$("year").textContent=new Date().getFullYear();renderCart();renderCouponSummary();updateWishlistButton();syncBikeSelectorAdminAccess();loadCategories().then(loadProducts);

let storeWhatsAppPhone = "8801954191730";
async function loadStoreBranding(){
  if(!db)return;
  const {data,error}=await db.from("store_settings").select("store_name,logo_url,facebook_url,youtube_url,tiktok_url,whatsapp_phone").eq("id",1).maybeSingle();
  if(error||!data)return;
  const name=data.store_name||"PARTS MARKET";
  const configuredPhone=String(data.whatsapp_phone||"8801954191730").replace(/\D/g,"");
  if(/^8801[3-9][0-9]{8}$/.test(configuredPhone)) storeWhatsAppPhone=configuredPhone;
  const whatsappContact=document.getElementById("whatsappContactLink");
  if(whatsappContact) whatsappContact.href="https://wa.me/"+storeWhatsAppPhone;
  const callContact=document.getElementById("callContactLink");
  if(callContact){callContact.href="tel:+"+storeWhatsAppPhone;callContact.setAttribute("aria-label",storeWhatsAppPhone+" নম্বরে সরাসরি কল করুন");}
  $("siteBrandName").textContent=name;
  document.title=name+" | Everything in One Place";
  if(data.logo_url){$("siteLogo").src=data.logo_url;$("siteLogo").hidden=false;$("brandMark").hidden=true}
  const icons={
    facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.4-.1-2.6-.1-2.6 0-4.3 1.6-4.3 4.5v1.9H7v3.1h2.9v8h3.6Z"/></svg>',
    tiktok:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 8.2a7.1 7.1 0 0 1-4.3-1.4v7.1a5.8 5.8 0 1 1-5-5.7v3.2a2.7 2.7 0 1 0 1.9 2.6V2.8h3.1c.2 2.2 1.9 4 4.3 4.2v3.2Z"/></svg>',
    youtube:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.1a3 3 0 0 0-2.1-2.2C19 4.4 12 4.4 12 4.4s-7 0-8.9.5A3 3 0 0 0 1 7.1 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.9 3 3 0 0 0 2.1 2.2c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.2 31 31 0 0 0 .5-4.9 31 31 0 0 0-.5-4.9ZM9.7 15.5v-7l6 3.5-6 3.5Z"/></svg>'
  };
  const items=[["facebook_url","Facebook","facebook"],["tiktok_url","TikTok","tiktok"],["youtube_url","YouTube","youtube"]];
  $("socialLinks").innerHTML=items.filter(([key])=>data[key]).map(([key,label,icon])=>'<a class="social-icon-link '+icon+'" href="'+esc(data[key])+'" target="_blank" rel="noopener noreferrer" aria-label="'+label+'" title="'+label+'">'+icons[icon]+'</a>').join("");
}
loadStoreBranding();
const initialParams = new URLSearchParams(location.search);
if(initialParams.get("checkout")==="direct"){
  if(directOrderItems?.length){showModal("checkoutModal");renderCouponSummary();}
  else toast("সরাসরি অর্ডারের পণ্য পাওয়া যায়নি।");
  history.replaceState({}, "", location.pathname);
}
if(initialParams.get("cart")==="1"){openCart();history.replaceState({}, "", location.pathname)}


/* Customer-selectable storefront themes and mobile navigation */
function applyStoreTheme(theme){
 const allowed=["cyber","light","dark"];
 const selected=allowed.includes(theme)?theme:"cyber";
 document.body.dataset.storeTheme=selected;
 try{localStorage.setItem("pm_store_theme",selected)}catch{}
 document.querySelectorAll("[data-store-theme]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.storeTheme===selected)));
}
document.querySelectorAll("[data-store-theme]").forEach(button=>button.addEventListener("click",()=>applyStoreTheme(button.dataset.storeTheme)));
try{applyStoreTheme(localStorage.getItem("pm_store_theme")||"cyber")}catch{applyStoreTheme("cyber")}
const mobileNavItems=[...document.querySelectorAll(".pm-mobile-bottom-nav [data-mobile-nav]")];
function setMobileNavActive(active){mobileNavItems.forEach(item=>{const selected=item===active;item.classList.toggle("active",selected);if(selected)item.setAttribute("aria-current","page");else item.removeAttribute("aria-current")})}
$("mobileHomeOpen")?.addEventListener("click",()=>{setMobileNavActive($("mobileHomeOpen"));$("products")?.scrollIntoView({behavior:"smooth",block:"start"})});
$("mobileCatalogueOpen")?.addEventListener("click",()=>{setMobileNavActive($("mobileCatalogueOpen"));const trigger=$("pmCategoryOpen");if(trigger)trigger.click();else $("categories")?.scrollIntoView({behavior:"smooth",block:"start"})});
$("mobileSearchOpen")?.addEventListener("click",()=>{setMobileNavActive($("mobileSearchOpen"));const search=$("search");search?.scrollIntoView({behavior:"smooth",block:"center"});search?.focus({preventScroll:true})});
$("mobileCartOpen")?.addEventListener("click",()=>{setMobileNavActive($("mobileCartOpen"));openCart()});
$("mobileAccountOpen")?.addEventListener("click",()=>{setMobileNavActive($("mobileAccountOpen"));openAdmin()});
const syncMobileCartCount=()=>{const count=$("mobileCartCount");if(count)count.textContent=String(cart.reduce((n,item)=>n+Number(item.qty||0),0))};
const originalRenderCart=renderCart;
renderCart=function(){originalRenderCart();syncMobileCartCount()};
syncMobileCartCount();

