/* Parts Market Global Language System — compact bilingual UI */
(function(){
  "use strict";
  const KEY="pm_language";
  const translations={
    "হোম":"Home","হোমপেজ":"Home","শপ":"Shop","সব পণ্য":"All Products","সব পণ্য দেখুন":"View All Products",
    "ক্যাটাগরি":"Categories","ক্যাটাগরিসমূহ":"Categories","অর্ডার ট্র্যাক":"Track Order","অর্ডার ট্র্যাকিং":"Order Tracking",
    "অর্ডার ট্র্যাক করুন":"Track Your Order","কার্ট":"Cart","কার্ট দেখুন":"View Cart","খুঁজুন":"Search",
    "পার্টস, এক্সেসরিজ বা বাইক মডেল খুঁজুন...":"Search parts, accessories or bike models...",
    "বাইকের মডেল লিখুন...":"Enter bike model...","সব বাইকের পার্টস":"Parts for All Bikes",
    "সব":"All","পছন্দের পণ্য":"Wishlist","তালিকা খালি করুন":"Clear List","বাইক নির্বাচন":"Select Bike",
    "বাইকের মডেল":"Bike Model","বাইক মডেল":"Bike Model","বাইক মডেল নির্বাচন":"Select Bike Model",
    "কোনো নির্দিষ্ট মডেল নয়":"No specific model","কোনো বাইক পাওয়া যায়নি। অন্য নামে খুঁজুন।":"No bikes found. Try another name.",
    "বাইক মডেল পাওয়া যায়নি":"No bike models found","Filter":"Filter","Filter ম্যানেজ করুন":"Manage Filters",
    "Filter ও Model ম্যানেজ করুন":"Manage Filters & Models","Filter সম্পাদনা":"Edit Filter",
    "Bike Model সম্পাদনা":"Edit Bike Model","＋ নতুন Filter":"+ New Filter","＋ নতুন Bike Model":"+ New Bike Model",
    "আগে Filter তৈরি করুন":"Create a filter first","এখনো কোনো Filter নেই।":"No filters yet.",
    "এখনো কোনো Bike Model নেই।":"No bike models yet.","মডেলের নাম ও Filter নির্বাচন করুন।":"Enter a model name and select a filter.",
    "নতুন":"New","এডিট":"Edit","ডিলিট":"Delete","মুছুন":"Delete","সেভ":"Save","সেভ করুন":"Save",
    "বাতিল":"Cancel","বন্ধ":"Close","চালু":"Active","বন্ধ আছে":"Inactive","রিফ্রেশ":"Refresh",
    "ড্যাশবোর্ড":"Dashboard","পণ্য ব্যবস্থাপনা":"Product Management","প্রোডাক্টস":"Products",
    "অর্ডার":"Orders","কাস্টমার":"Customers","সেটিংস":"Settings","বিক্রির রিপোর্ট":"Sales Report",
    "কুপন ম্যানেজমেন্ট":"Coupon Management","প্রোফাইল":"Profile","লগইন":"Login","লগআউট":"Logout",
    "ইমেইল":"Email","পাসওয়ার্ড":"Password","নাম":"Name","ফোন":"Phone","মোবাইল নম্বর":"Mobile Number",
    "ঠিকানা":"Address","বিবরণ":"Description","দাম":"Price","স্টক":"Stock","ক্যাটাগরির নাম":"Category Name",
    "পণ্যের নাম":"Product Name","পণ্যের ছবি":"Product Image","পণ্য":"Product","পণ্য যোগ করুন":"Add Product",
    "পণ্য সম্পাদনা":"Edit Product","নতুন পণ্য":"New Product","পণ্যের বিস্তারিত":"Product Details",
    "কার্টে যোগ করুন":"Add to Cart","সরাসরি অর্ডার করুন":"Order Now","অর্ডার করুন":"Place Order",
    "চেকআউট":"Checkout","অর্ডার নিশ্চিত করুন":"Confirm Order","কুপন কোড লিখুন।":"Enter coupon code.",
    "কুপন কোড":"Coupon Code","কুপন প্রয়োগ করুন":"Apply Coupon","ডেলিভারি এলাকা":"Delivery Area",
    "পেমেন্ট পদ্ধতি":"Payment Method","ট্রানজেকশন আইডি":"Transaction ID","অর্ডার পাঠানো হচ্ছে...":"Submitting order...",
    "অর্ডার খোঁজা হচ্ছে...":"Searching for order...","ট্র্যাক করুন":"Track","অর্ডার আইডি":"Order ID",
    "আপনার অর্ডার ট্র্যাক করুন":"Track Your Order","অর্ডার আইডি এবং অর্ডার করার সময় দেওয়া ফোন নম্বর লিখুন।":"Enter your order ID and the phone number used when placing the order.",
    "যেমন: 125":"Example: 125","অর্ডারের অবস্থা":"Order Status","কুরিয়ার":"Courier",
    "কুরিয়ারের সর্বশেষ অবস্থা":"Latest Courier Status","এখনো বুকিং হয়নি":"Not booked yet",
    "এখনো যোগ করা হয়নি":"Not added yet","তথ্য পাওয়া যায়নি":"No information available",
    "পণ্যের তথ্য লোড হচ্ছে...":"Loading product details...","পণ্য লোড হচ্ছে...":"Loading products...",
    "তথ্য লোড হচ্ছে...":"Loading information...","কোনো পণ্য পাওয়া যায়নি।":"No products found.",
    "কোনো পণ্য নেই":"No products","কার্ট এখনো খালি।":"Your cart is empty.",
    "এই ক্যাটাগরিতে কোনো অর্ডার নেই।":"There are no orders in this category.",
    "কোনো কাস্টমার পাওয়া যায়নি।":"No customers found.","এখনো কোনো অর্ডার নেই":"No orders yet",
    "স্টক শেষ":"Out of Stock","ইন স্টক":"In Stock","স্টক আউট":"Out of Stock","উল্লেখ নেই":"Not specified",
    "ক্যাটাগরি নেই (Uncategorized)":"Uncategorized","অন্যান্য":"Other","মূল ছবি":"Main Image",
    "ছবি বন্ধ করুন":"Close Image","ছবি লোড হচ্ছে…":"Loading image…","ছবি প্রস্তুত হচ্ছে...":"Preparing image...",
    "প্রধান ছবি":"Main Image","অতিরিক্ত ছবি ":"Additional Image ","কালার: ":"Color: ","Colour নির্বাচন করুন":"Select a Color",
    "রং নির্বাচন করুন":"Select a Color","মূল ভিডিও দেখুন ↗":"Watch Original Video ↗","ভিডিও চালু হয়নি—TikTok-এ খুলুন ↗":"Video did not play — Open on TikTok ↗",
    "হোমপেজে ফিরে যান":"Back to Home","সব পণ্যে ফিরে যান":"Back to All Products",
    "পণ্যটি পাওয়া যায়নি। ":"Product not found. ","পণ্যটি পাওয়া যায়নি অথবা মুছে ফেলা হয়েছে। ":"Product not found or has been removed. ",
    "সার্ভারের সাথে সংযোগ নেই।":"No connection to the server.","Supabase সংযোগ পাওয়া যায়নি।":"Supabase connection unavailable.",
    "Supabase সেটআপ করা হয়নি।":"Supabase has not been configured.","লগইন হচ্ছে...":"Logging in...",
    "লগইন ব্যর্থ: ":"Login failed: ","লগইন ত্রুটি: ":"Login error: ","এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।":"This account does not have admin permission.",
    "সেভ হচ্ছে...":"Saving...","সফলভাবে সেভ হয়েছে":"Saved successfully","সেভ হয়নি: ":"Could not save: ",
    "পণ্য সেভ হয়েছে":"Product saved","পণ্য মুছে ফেলা হয়েছে":"Product deleted",
    "Bike Model সেভ হয়েছে।":"Bike model saved.","Bike Model মুছে ফেলা হয়েছে।":"Bike model deleted.",
    "Filter সেভ হয়েছে।":"Filter saved.","Filter মুছে ফেলা হয়েছে।":"Filter deleted.",
    "অর্ডারের অবস্থা আপডেট হয়েছে":"Order status updated","ড্যাশবোর্ড আপডেট হয়েছে":"Dashboard updated",
    "রিফ্রেশ হচ্ছে...":"Refreshing...","রিফ্রেশ সম্পন্ন":"Refresh complete","রিফ্রেশে সমস্যা":"Refresh error",
    "কুপন যাচাই হচ্ছে...":"Validating coupon...","কুপনটি ভুল, বন্ধ অথবা ব্যবহারের সীমা শেষ।":"Invalid, inactive, or expired coupon.",
    "সফল! ":"Success! "," ছাড় প্রযোজ্য হয়েছে।":" discount applied.","কার্ট খালি":"Clear Cart",
    "সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন।":"Enter a valid 11-digit mobile number.",
    "ডেলিভারি এলাকা নির্বাচন করুন।":"Select a delivery area.","পেমেন্টের ট্রানজেকশনের শেষ ৩টি সংখ্যা লিখুন।":"Enter the last 3 digits of the payment transaction ID.",
    "🎉 আপনার অর্ডার প্রায় সম্পন্ন!":"🎉 Your order is almost complete!",
    "অর্ডার সফলভাবে সংরক্ষিত হয়েছে":"Your order has been saved successfully",
    "কোনো বাইক মডেল যোগ করা হয়নি।":"No bike models have been added.",
    "পণ্যের নাম":"Product Name","দাম":"Price","স্টক":"Stock","ক্যাটাগরি":"Category",
    "এখনো কোনো ছবি নির্বাচন করা হয়নি":"No image selected yet","নির্বাচিত ছবি":"Selected Image",
    "ছবি ও পণ্যের তথ্য সেভ হচ্ছে...":"Saving image and product details...",
    "পণ্যের তথ্য নেই":"Product information unavailable","বিস্তারিত":"Details",
    "প্রোডাক্টটি পাওয়া যায়নি বা অ্যাক্সেস নেই।":"Product not found or access denied.",
    "এই অর্ডার আইডি ও ফোন নম্বরের সঙ্গে কোনো অর্ডার মেলেনি।":"No order matches this order ID and phone number.",
    "অর্ডার আইডি":"Order ID","আপনার পছন্দের বাইক পার্টস খুঁজুন":"Find your favorite bike parts",
    "সেরা মানের বাইক পার্টস ও অ্যাক্সেসরিজ":"Quality bike parts and accessories",
    "বাইক নির্বাচন করুন":"Select Your Bike","বাইকের মডেল লিখুন":"Enter bike model",
    "সব পার্টস দেখুন":"Browse All Parts","পণ্যের তথ্য লোড হচ্ছে":"Loading product information"
  };
  const reverse=Object.fromEntries(Object.entries(translations).map(([bn,en])=>[en,bn]));
  const maps={bn:reverse,en:translations};
  let current="bn",observer=null,queued=false;
  function clean(v){return String(v??"").replace(/\s+/g," ").trim()}
  function translateValue(v,target){
    const raw=String(v??""),key=clean(raw),mapped=maps[target][key];
    if(!mapped)return v;
    const lead=raw.match(/^\s*/)?.[0]||"",tail=raw.match(/\s*$/)?.[0]||"";
    return lead+mapped+tail;
  }
  function translateNode(root){
    if(!root)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(n){
        if(!n.nodeValue||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
        const p=n.parentElement;
        if(!p||p.closest("script,style,textarea,code,pre,[data-no-translate]"))return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    for(const n of nodes){const v=translateValue(n.nodeValue,current);if(v!==n.nodeValue)n.nodeValue=v}
    const attrs=["placeholder","title","aria-label","alt"];
    const els=root.nodeType===1?[root,...root.querySelectorAll("*")]:root.querySelectorAll("*");
    for(const el of els)for(const a of attrs){if(el.hasAttribute?.(a)){const v=translateValue(el.getAttribute(a),current);if(v!==el.getAttribute(a))el.setAttribute(a,v)}}
  }
  function apply(lang){
    current=lang==="en"?"en":"bn";
    document.documentElement.lang=current==="bn"?"bn":"en";
    document.documentElement.dataset.language=current;
    translateNode(document.body);
    const bn=document.querySelector("#pmLanguageBn"),en=document.querySelector("#pmLanguageEn");
    if(bn&&en){bn.setAttribute("aria-pressed",String(current==="bn"));en.setAttribute("aria-pressed",String(current==="en"));bn.classList.toggle("active",current==="bn");en.classList.toggle("active",current==="en")}
    try{localStorage.setItem(KEY,current)}catch(e){}
    window.dispatchEvent(new CustomEvent("pm:languagechange",{detail:{language:current}}));
  }
  function mount(){
    if(!document.body||document.getElementById("pmLanguageSwitcher"))return;
    const wrap=document.createElement("div");wrap.id="pmLanguageSwitcher";wrap.setAttribute("role","group");wrap.setAttribute("aria-label","Language");
    wrap.innerHTML='<button type="button" id="pmLanguageBn" aria-pressed="true">বাংলা</button><span aria-hidden="true"></span><button type="button" id="pmLanguageEn" aria-pressed="false">EN</button>';
    document.body.appendChild(wrap);
    wrap.querySelector("#pmLanguageBn").addEventListener("click",()=>apply("bn"));
    wrap.querySelector("#pmLanguageEn").addEventListener("click",()=>apply("en"));
    let saved="bn";try{saved=localStorage.getItem(KEY)||"bn"}catch(e){}
    apply(saved);
    if(observer)observer.disconnect();
    observer=new MutationObserver(records=>{
      if(queued)return;queued=true;
      queueMicrotask(()=>{queued=false;for(const r of records){for(const n of r.addedNodes){if(n.nodeType===1||n.nodeType===11)translateNode(n);else if(n.nodeType===3){const v=translateValue(n.nodeValue,current);if(v!==n.nodeValue)n.nodeValue=v}}}});
    });
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  window.PartsMarketI18n={
    get language(){return current},
    setLanguage:apply,
    t(value){return translateValue(value,current)},
    refresh(){translateNode(document.body)}
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();