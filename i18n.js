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
  Object.assign(translations,{"ঢাকাসহ সারা বাংলাদেশে ডেলিভারি • অর্ডার সহায়তা: 01954 191730":"Delivery across Bangladesh • Order support: 01954 191730","এখান থেকেই Filter ও Bike Model পরিচালনা করুন":"Manage filters and bike models from here","Filter-এর নাম":"Filter name","Filter সেভ":"Save Filter","রিসেট":"Reset","কোন Filter-এর মধ্যে থাকবে?":"Which filter should it belong to?","Model সেভ":"Save Model","রাইড হবে আরও":"Make every ride","প্রিমিয়াম।":"Premium.","আপনার স্পোর্টস বাইকের জন্য বাছাইকৃত পার্টস, স্মার্ট এক্সেসরিজ আর রাইডিং এসেনশিয়াল—সব এক ঠিকানায়।":"Curated parts, smart accessories and riding essentials for your sports bike — all in one place.","কালেকশন দেখুন":"Explore Collection","ক্যাটাগরি এক্সপ্লোর করুন":"Explore Categories","বাছাইকৃত পার্টস":"Curated Parts","দেশজুড়ে ডেলিভারি":"Nationwide Delivery","সহজ অর্ডার":"Easy Ordering","বাছাইকৃত কালেকশন":"Curated Collection","রাইডারদের প্রয়োজনীয় পণ্য":"Essentials for Riders","সারা দেশে ডেলিভারি":"Delivery Nationwide","নিরাপদ প্যাকেজিং ও পাঠানো":"Safe Packaging & Shipping","WhatsApp-এ সরাসরি সহায়তা":"Direct WhatsApp Support","ক্যাটাগরি অনুযায়ী খুঁজুন":"Shop by Category","আপনার বাইকের প্রয়োজনীয় পার্টস এক নজরে বেছে নিন।":"Find the parts your bike needs at a glance.","ক্যাটাগরি লোড হচ্ছে...":"Loading categories...","রাইডারদের পছন্দের পণ্য":"Rider Favorites","আপনার পরবর্তী আপগ্রেড শুরু হোক এখান থেকেই।":"Start your next upgrade here.","সম্প্রতি দেখা পণ্য":"Recently Viewed Products","তুলনার জন্য:":"Selected to compare:","তুলনা দেখুন":"View Comparison","পণ্যের তুলনা":"Product Comparison","আপনার কার্ট":"Your Cart","সাবটোটাল":"Subtotal","অর্ডার সম্পন্ন করুন":"Complete Order","ডেলিভারি তথ্য":"Delivery Information","সম্পূর্ণ নাম":"Full Name","সম্পূর্ণ ঠিকানা":"Full Address","এলাকা নির্বাচন করুন":"Select Area","ঢাকা সিটির মধ্যে — ৳৮০":"Inside Dhaka City — ৳80","ঢাকা সিটির বাইরে — ৳১৫০":"Outside Dhaka City — ৳150","অর্ডার সিস্টেম":"Order System","ক্যাশ অন ডেলিভারি নিতে হলে শুধু কুরিয়ার চার্জ অগ্রিম দিয়ে অর্ডার নিশ্চিত করতে হবে। পণ্য হাতে পাওয়ার পর বাকি টাকা ডেলিভারি ম্যানকে দেবেন।":"For Cash on Delivery, pay only the courier charge in advance to confirm your order. Pay the remaining amount to the delivery person after receiving the product.","কুরিয়ার চার্জ (সর্বনিম্ন):":"Courier Charge (minimum):","ঢাকা সিটির ভিতরে ৳৮০ · বাইরে ৳১৫০":"Inside Dhaka City ৳80 · Outside Dhaka City ৳150","অগ্রিম পেমেন্ট:":"Advance Payment:","বিকাশ মার্চেন্ট / নগদ পার্সোনাল":"bKash Merchant / Nagad Personal","নম্বর: 01954191730":"Number: 01954191730","কুপন কোড (ঐচ্ছিক)":"Coupon Code (Optional)","কুপন বাতিল":"Remove Coupon","পণ্যের মূল্য:":"Product Total:","কুপন ছাড়:":"Coupon Discount:","ডেলিভারি চার্জ:":"Delivery Charge:","সর্বমোট:":"Grand Total:","পেমেন্টের ট্রানজেকশনের শেষ ৩টি সংখ্যা":"Last 3 digits of payment transaction ID","নোট (ঐচ্ছিক)":"Note (Optional)","পণ্যের বাকি মূল্য ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে পরিশোধ করবেন।":"Pay the remaining product amount by Cash on Delivery after receiving the product.","অর্ডার জমা দিন":"Submit Order","শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট ব্যবহার করুন।":"Use an authorized admin account only.","সংযুক্ত":"Connected","আপনার স্টোরের সারসংক্ষেপ":"Store Overview","আজকের ব্যবসা ও অর্ডারের অবস্থা এক নজরে দেখুন।":"View today's business and order status at a glance.","মোট পণ্য":"Total Products","স্টোরে থাকা পণ্য":"Products in Store","সক্রিয় ক্যাটাগরি":"Active Categories","মোট অর্ডার":"Total Orders","সকল অর্ডার":"All Orders","অ্যাকশন প্রয়োজন":"Action Required","মোট অর্ডার মূল্য":"Total Order Value","রেকর্ডকৃত অর্ডারের যোগফল":"Sum of recorded orders","সাম্প্রতিক অর্ডার":"Recent Orders","সর্বশেষ ৫টি অর্ডার":"Latest 5 Orders","সব অর্ডার দেখুন →":"View All Orders →","＋ নতুন পণ্য যোগ করুন":"+ Add New Product","＋ ক্যাটাগরি যোগ করুন":"+ Add Category","অর্ডার পরিচালনা করুন →":"Manage Orders →","পণ্য যোগ, সম্পাদনা, স্টক ও তালিকা নিয়ন্ত্রণ করুন।":"Add products, edit details, manage stock and listings.","পণ্যের তথ্য":"Product Information","একাধিক কালার হলে কমা (,) দিয়ে আলাদা করুন। উদাহরণ: Black, Red, Blue। কালার না থাকলে খালি রাখুন।":"Separate multiple colors with commas. Example: Black, Red, Blue. Leave blank if there are no color options.","ছবি না দিলে আগের ছবিই থাকবে।":"If no image is selected, the previous image will be kept.","সকল পণ্য":"All Products","সম্পাদনা বা মুছে ফেলতে পণ্য নির্বাচন করুন।":"Select a product to edit or delete.","ক্যাটাগরি ব্যবস্থাপনা":"Category Management","স্টোরের পণ্যের ক্যাটাগরি তৈরি ও সাজান।":"Create and organize your store's product categories.","নতুন ক্যাটাগরি":"New Category","ক্যাটাগরির নাম লিখে সেভ করুন।":"Enter a category name and save.","কোন মূল ক্যাটাগরির অধীনে থাকবে?":"Which parent category should it belong to?","মূল ক্যাটাগরি (Parent)":"Parent Category","খালি রাখলে এটি মূল ক্যাটাগরি হবে।":"Leave blank to make this a parent category.","ক্যাটাগরি সেভ করুন":"Save Category","ক্যাটাগরির তালিকা":"Category List","নাম পরিবর্তন বা মুছে ফেলুন।":"Rename or delete categories.","অর্ডার ব্যবস্থাপনা":"Order Management","প্রতিটি অর্ডারের বিস্তারিত দেখুন এবং ডেলিভারি স্ট্যাটাস আপডেট করুন।":"View order details and update delivery status.","অর্ডার করা কাস্টমারদের যোগাযোগের তথ্য।":"Contact information of customers who placed orders.","কাস্টমার তালিকা":"Customer List","অর্ডারের তথ্য থেকে সংগৃহীত।":"Collected from order information.","অ্যাডমিন অ্যাকাউন্ট ও স্টোর পরিচালনা।":"Manage admin accounts and store settings.","নিরাপত্তার জন্য Supabase Auth থেকেই অ্যাডমিন পাসওয়ার্ড পরিবর্তন করুন। Public website-এ কখনো Secret বা service_role key যোগ করবেন না।":"For security, change the admin password through Supabase Auth. Never add a Secret or service_role key to the public website.","যোগাযোগ ও গুরুত্বপূর্ণ লিংক":"Contact & Important Links","সরাসরি যোগাযোগ":"Contact Directly","WhatsApp Chat বা Call":"WhatsApp Chat or Call","Messenger-এ Chat করুন":"Chat on Messenger","01954191730 নম্বরে সরাসরি কল করুন":"Call 01954191730 directly","Facebook, TikTok ও YouTube লিংক":"Facebook, TikTok and YouTube Links","ফিরে যান":"Go Back","বাইকের নাম লিখুন...":"Enter bike name...","সার্চ মুছুন":"Clear Search","ব্র্যান্ড ফিল্টার":"Brand Filters","Bike filter ও model management":"Bike filter and model management","ম্যানেজমেন্ট বন্ধ করুন":"Close Management","যেমন: KTM / Sports Bike":"Example: KTM / Sports Bike","যেমন: Duke 200":"Example: Duke 200","স্টোরের সুবিধা":"Store Benefits","ঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন":"Enter a valid 11-digit mobile number","যেমন: PARTS100":"Example: PARTS100","যেমন: 527":"Example: 527","যেমন: Black, Red, Blue":"Example: Black, Red, Blue","যেমন: R15 V3":"Example: R15 V3","পণ্য খুঁজুন...":"Search products...","যেমন: Engine Parts":"Example: Engine Parts","নাম বা ফোন খুঁজুন...":"Search by name or phone...","স্টোর পরিচালনার জন্য লগইন করুন":"Log in to manage your store","লগইন করুন":"Log In","← ওয়েবসাইটে ফিরে যান":"← Back to Website","লগইন হিস্ট্রি":"Login History","ওয়েবসাইট দেখুন ↗":"View Website ↗","আপনার স্টোরের অবস্থা":"Your Store Status","আজকের ব্যবসা ও অর্ডার এক নজরে।":"Today's business and orders at a glance.","রেকর্ডকৃত অর্ডার":"Recorded Orders","সব অর্ডার →":"All Orders →","স্টক সতর্কতা":"Low Stock Alerts","যেসব পণ্যের স্টক ৫ বা তার কম":"Products with stock of 5 or less","পণ্য দেখুন →":"View Products →","পণ্য যোগ, সম্পাদনা ও স্টক নিয়ন্ত্রণ":"Add products, edit details and manage stock","বন্ধ করুন ✕":"Close ✕","দাম ও স্টক ঐচ্ছিক। খালি রাখলে মূল পণ্যের দাম ও স্টক ব্যবহার হবে। প্রতিটি রঙে একাধিক ছবি যোগ করতে পারবেন।":"Price and stock are optional. If left blank, the main product price and stock will be used. You can add multiple images for each color.","＋ Colour যোগ করুন":"+ Add Color","কোনো Colour Variant না থাকলে সাধারণ পণ্যের দাম ও স্টক ব্যবহার হবে।":"If there are no color variants, the regular product price and stock will be used.","＋ নতুন ক্যাটাগরি যোগ করুন":"+ Add New Category","বাইক মডেল নির্বাচন করুন":"Select Bike Models","＋ নতুন বাইক মডেল যোগ করুন":"+ Add New Bike Model","একাধিক মডেল নির্বাচন করতে পারবেন। সিলেক্ট করা মডেলগুলোতে এই পণ্য দেখা যাবে।":"You can select multiple models. This product will appear for the selected models.","অতিরিক্ত ছবি যোগ করুন":"Add Additional Images","＋ আরও ছবি যোগ করুন":"+ Add More Images","একবারে একাধিক ছবি নির্বাচন করুন। প্রয়োজনে আবারও ছবি যোগ করতে পারবেন। সর্বোচ্চ ২০টি ছবি একসঙ্গে নির্বাচন করার পরামর্শ দেওয়া হচ্ছে।":"Select multiple images at once. You can add more images later. We recommend selecting up to 20 images at a time.","এখনো কোনো ছবি নির্বাচন করা হয়নি":"No images selected yet","প্রোডাক্ট ভিডিও লিংক (ঐচ্ছিক)":"Product Video Links (Optional)","যে প্ল্যাটফর্মে ভিডিও নেই, সেই ঘর খালি রাখুন।":"Leave blank for platforms where you don't have a video.","প্রোডাক্ট ক্যাটালগ":"Product Catalog","নিজের মতো ক্যাটাগরি তৈরি ও পরিচালনা করুন":"Create and manage your own categories","সেভ ক্যাটাগরি":"Save Category","অর্ডার ম্যানেজমেন্ট":"Order Management","স্ট্যাটাস অনুযায়ী অর্ডার দেখুন ও আপডেট করুন":"View and update orders by status","টাকার অঙ্কে ছাড়, ব্যবহারসীমা ও কুপনের অবস্থা নিয়ন্ত্রণ করুন":"Manage discounts, usage limits and coupon status","নতুন কুপন তৈরি":"Create New Coupon","ছাড়ের পরিমাণ (৳)":"Discount Amount (৳)","সর্বোচ্চ ব্যবহার সংখ্যা":"Maximum Uses","০ রাখলে সীমাহীনবার ব্যবহার করা যাবে।":"Set to 0 for unlimited uses.","কুপন চালু রাখুন":"Enable Coupon","কুপন সেভ করুন":"Save Coupon","নতুন কুপন":"New Coupon","কুপনের তালিকা":"Coupon List","ব্যবহার ও সক্রিয় অবস্থা":"Usage and Active Status","নির্বাচিত সময়ের অর্ডার, পণ্যের বিক্রি ও ডেলিভারি চার্জের হিসাব":"Order, product sales and delivery charge summary for the selected period","গত ৭ দিন":"Last 7 Days","গত ৩০ দিন":"Last 30 Days","সব সময়":"All Time","CSV ডাউনলোড":"Download CSV","বিক্রয় (পণ্যের মূল্য)":"Sales (Product Value)","Pending/Cancelled বাদে":"Excluding Pending/Cancelled","সম্পন্ন/চলমান অর্ডার":"Completed/Active Orders","গড় অর্ডার মূল্য":"Average Order Value","পণ্যের মূল্য অনুযায়ী":"Based on product value","আদায়কৃত ডেলিভারি চার্জ":"Collected Delivery Charges","রেকর্ডকৃত ডেলিভারি চার্জ":"Recorded Delivery Charges","সর্বাধিক বিক্রি হওয়া পণ্য":"Best-Selling Products","নির্বাচিত সময়ের অর্ডার আইটেম অনুযায়ী":"By order items in selected period","বাইক মডেল যোগ, সম্পাদনা ও মুছে ফেলুন। পরিবর্তন পণ্যের Compatibility-তেও প্রযোজ্য হবে।":"Add, edit and delete bike models. Changes will also update product compatibility.","নতুন বাইক মডেল":"New Bike Model","মডেলের নাম":"Model Name","মডেল সেভ করুন":"Save Model","মডেলের তালিকা":"Model List","মোট মডেল:":"Total Models:","ওয়েবসাইট ও ব্র্যান্ডিং":"Website & Branding","লোগো এবং সোশ্যাল মিডিয়া লিংক এখান থেকে পরিবর্তন করুন":"Update your logo and social media links here","বিজনেস পরিচিতি":"Business Identity","ব্যবসার নাম":"Business Name","বিজনেস লোগো আপলোড":"Upload Business Logo","লোগো প্রিভিউ":"Logo Preview","PNG, JPG অথবা WebP ফাইল ব্যবহার করুন। স্বচ্ছ ব্যাকগ্রাউন্ডের PNG লোগো সবচেয়ে ভালো দেখাবে।":"Use PNG, JPG or WebP files. A transparent PNG logo works best.","সোশ্যাল মিডিয়া লিংক":"Social Media Links","নিউজ টিকার / চলন্ত হেডলাইন":"News Ticker / Scrolling Headline","কাস্টম মেসেজ":"Custom Message","এই মেসেজটি ওয়েবসাইটের সব কাস্টমার পেজে WhatsApp যোগাযোগ বারের নিচে চলতে থাকবে।":"This message will scroll below the WhatsApp contact bar on all customer pages.","নিউজ টিকার চালু রাখুন":"Enable News Ticker","পরিবর্তনগুলো সেভ করুন":"Save Changes","অ্যাডমিন পাসওয়ার্ড Supabase Authentication থেকে পরিবর্তন করুন। Public website-এ কখনো Secret বা service_role key রাখবেন না।":"Change the admin password through Supabase Authentication. Never place a Secret or service_role key on the public website.","কোন Admin কখন লগইন করেছে তার তালিকা":"List of admin login activity","তথ্য লোড হচ্ছে...":"Loading data...","✕ বন্ধ":"✕ Close","ছবি এডিট করুন":"Edit Image","＋ Text যোগ":"+ Add Text","নির্বাচিত Text মুছুন":"Delete Selected Text","এডিট করা ছবি সেভ":"Save Edited Image","পণ্য তালিকায় যান":"Go to Product List","ক্যাটাগরি তালিকায় যান":"Go to Category List","সকল অর্ডার দেখুন":"View All Orders","Pending অর্ডার দেখুন":"View Pending Orders","অর্ডার তালিকায় যান":"Go to Order List","মডেল খুঁজুন...":"Search models...","যেমন: 100":"Example: 100","যেমন: Yamaha R15 V4":"Example: Yamaha R15 V4","এখানে কাস্টমারদের দেখানোর মেসেজ লিখুন...":"Write a message to display to customers...","ছবি Crop নির্বাচন":"Select Image Crop","ছবির ওপর লেখা লিখুন":"Enter text for the image","লেখার রং":"Text Color"});
  Object.assign(translations,{"স্টোর ম্যানেজমেন্ট":"STORE MANAGEMENT","অর্ডার স্ট্যাটাস":"ORDER STATUS","এভরিথিং ইন ওয়ান প্লেস":"EVERYTHING IN ONE PLACE","বাইক সিলেকশন":"Bike Selection","মডেল":"Model","Filter":"Filter","Colour":"Color","Text":"Text","Crop":"Crop","কাস্টমার":"Customer","পণ্য ব্যবস্থাপনা":"Product Management","প্রোডাক্টস":"Products","লগইন হিস্ট্রি":"Login History","স্টোর সেটিংস":"Store Settings","ব্র্যান্ডিং":"Branding","বাইক ফিল্টার":"Bike Filter","অর্ডার আইডি":"Order ID","অ্যাকাউন্ট":"Account","অ্যাক্টিভ":"Active","ইনঅ্যাক্টিভ":"Inactive","সাবমিট":"Submit","রিপোর্ট":"Reports","ইনভেন্টরি":"Inventory","ডেলিভারি":"Delivery","পেমেন্ট":"Payment","সারাংশ":"Overview","রাইড • আপগ্রেড • পুনরায়":"RIDE • UPGRADE • REPEAT","স্টোর ম্যানেজার":"STORE MANAGEMENT","কুরিয়ার ট্র্যাকিং":"Courier Tracking","অর্ডার হিস্ট্রি":"Order History","প্রোডাক্ট ভিডিও":"Product Video","ব্র্যান্ড":"Brand","সোশ্যাল মিডিয়া":"Social Media","প্রাইস":"Price","সার্চ":"Search","সিলেক্ট করুন":"Select","আপলোড":"Upload","ডাউনলোড":"Download","সাব-ক্যাটাগরি":"Subcategory","প্যারেন্ট ক্যাটাগরি":"Parent Category","অ্যাকশন":"Action","সেভড":"Saved","পেন্ডিং":"Pending","কনফার্মড":"Confirmed","শিপড":"Shipped","ডেলিভারড":"Delivered","ক্যানসেলড":"Cancelled"});
  Object.assign(translations,{
"স্টোর পরিচালনার জন্য লগইন করুন":"Sign in to manage your store","লগইন করুন":"Sign In","ওয়েবসাইটে ফিরে যান":"Back to Website","ড্যাশবোর্ড":"Dashboard","ক্যাটাগরি":"Categories","অর্ডার":"Orders","কাস্টমার":"Customer","বিক্রির রিপোর্ট":"Sales Report","কুপন ম্যানেজমেন্ট":"Coupon Management","সেটিংস":"Settings","লগইন হিস্ট্রি":"Login History","লগআউট":"Log Out","ওয়েবসাইট দেখুন ↗":"View Website ↗","রিফ্রেশ":"Refresh",
"আপনার স্টোরের অবস্থা":"Your Store Overview","আজকের ব্যবসা ও অর্ডার এক নজরে।":"Today's business and orders at a glance.","মোট পণ্য":"Total Products","স্টোরে থাকা পণ্য":"Products in Store","সক্রিয় ক্যাটাগরি":"Active Categories","মোট অর্ডার":"Total Orders","সকল অর্ডার":"All Orders","অ্যাকশন প্রয়োজন":"Action Required","মোট অর্ডার মূল্য":"Total Order Value","রেকর্ডকৃত অর্ডার":"Recorded Orders","সাম্প্রতিক অর্ডার":"Recent Orders","সর্বশেষ ৫টি অর্ডার":"Latest 5 Orders","সব অর্ডার →":"All Orders →","স্টক সতর্কতা":"Stock Alerts","যেসব পণ্যের স্টক ৫ বা তার কম":"Products with stock of 5 or less","পণ্য দেখুন →":"View Products →",
"পণ্য যোগ, সম্পাদনা ও স্টক নিয়ন্ত্রণ":"Add, edit and manage product stock","＋ নতুন পণ্য":"+ New Product","বন্ধ করুন ✕":"Close ✕","পণ্যের নাম":"Product Name","দাম (৳)":"Price (৳)","স্টক":"Stock","বাইক মডেল নির্বাচন করুন":"Select Bike Model","＋ নতুন ক্যাটাগরি যোগ করুন":"+ Add New Category","＋ নতুন বাইক মডেল যোগ করুন":"+ Add New Bike Model","মডেল খুঁজুন...":"Search models...","প্রধান ছবি":"Main Image","অতিরিক্ত ছবি যোগ করুন":"Add Additional Images","＋ আরও ছবি যোগ করুন":"+ Add More Images","এখনো কোনো ছবি নির্বাচন করা হয়নি":"No images selected yet","বিবরণ":"Description","পণ্য সেভ করুন":"Save Product","পণ্য আপডেট করুন":"Update Product",
"অর্ডারের তথ্য থেকে কাস্টমার তালিকা":"Customer list based on order information","নাম বা ফোন দিয়ে খুঁজুন...":"Search by name or phone...","কাস্টমার পাওয়া যায়নি":"No customers found","কোনো কাস্টমার পাওয়া যায়নি":"No customers found",
"নির্বাচিত সময়ের সারাংশ":"Summary for selected period","সর্বশেষ ৩০ দিন":"Last 30 Days","CSV ডাউনলোড":"Download CSV","পণ্যের বিক্রয়মূল্য":"Sales (Product Value)","সম্পন্ন/সক্রিয় অর্ডার":"Completed/Active Orders","গড় অর্ডার মূল্য":"Average Order Value","সংগৃহীত ডেলিভারি চার্জ":"Collected Delivery Charges","পণ্যের মূল্যের ভিত্তিতে":"Based on product value","রেকর্ডকৃত ডেলিভারি চার্জ":"Recorded Delivery Charges","সেরা বিক্রিত পণ্য":"Best-Selling Products","নির্বাচিত সময়ের অর্ডার আইটেম অনুযায়ী":"By order items in selected period","এই সময়ের মধ্যে কোনো বিক্রির তথ্য নেই।":"No sales data for this period.",
"ডিসকাউন্ট, ব্যবহার সীমা ও কুপনের অবস্থা পরিচালনা করুন":"Manage discounts, usage limits and coupon status","নতুন কুপন তৈরি":"Create New Coupon","কুপন কোড":"Coupon Code","ছাড়ের পরিমাণ (৳)":"Discount Amount (৳)","সর্বোচ্চ ব্যবহার":"Maximum Uses","কুপন চালু রাখুন":"Enable Coupon","কুপন সেভ করুন":"Save Coupon","নতুন কুপন":"New Coupon","কুপন তালিকা":"Coupon List","ব্যবহার ও সক্রিয় অবস্থা":"Usage and Active Status","এখনো কোনো কুপন তৈরি করা হয়নি।":"No coupons have been created yet.","কুপন কোড লিখুন।":"Enter coupon code.","ছাড়ের পরিমাণ কমপক্ষে ১ টাকা হতে হবে।":"Discount amount must be at least 1.","ব্যবহার সংখ্যা ০ অথবা তার বেশি পূর্ণসংখ্যা দিন।":"Enter 0 or a positive whole number for usage limit.","কুপন সফলভাবে সেভ হয়েছে":"Coupon saved successfully","কুপনের অবস্থা আপডেট হয়েছে":"Coupon status updated","কুপন ডিলিট হয়েছে":"Coupon deleted",
"অর্ডার ব্যবস্থাপনা":"Order Management","অর্ডার স্ট্যাটাস অনুযায়ী দেখুন ও আপডেট করুন":"View and update orders by status","কুপন ব্যবহার হয়নি":"No coupon used","পণ্যের বিস্তারিত":"Product Details","কুরিয়ার ট্র্যাকিং":"Courier Tracking","Steadfast কুরিয়ার ট্র্যাকিং":"Steadfast Courier Tracking","কুরিয়ার স্ট্যাটাস (যেমন: Pending, In Transit)":"Courier Status (e.g. Pending, In Transit)","কুরিয়ার তথ্য সেভ করুন":"Save Courier Details","Steadfast-এ বুক করুন":"Book with Steadfast","Steadfast স্ট্যাটাস আপডেট":"Update Steadfast Status","অর্ডার মুছুন":"Delete Order","কোনো অর্ডার নেই":"No orders found","অর্ডারটি পাওয়া যায়নি":"Order not found",
"বাইক মডেল যোগ, সম্পাদনা ও মুছে ফেলুন। পরিবর্তন পণ্যের Compatibility-তেও প্রযোজ্য হবে।":"Add, edit and delete bike models. Changes also apply to product compatibility.","নতুন বাইক মডেল":"New Bike Model","মডেলের নাম":"Model Name","মডেল সেভ করুন":"Save Model","রিসেট":"Reset","মডেলের তালিকা":"Model List","মোট মডেল":"Total Models","কোনো Bike Model যোগ করা হয়নি।":"No bike models have been added.","এই মডেলটি আগে থেকেই আছে।":"This model already exists.","বাইক মডেল সম্পাদনা":"Edit Bike Model",
"ওয়েবসাইট ও ব্র্যান্ডিং":"Website & Branding","লোগো এবং সোশ্যাল মিডিয়া লিংক এখান থেকে পরিবর্তন করুন":"Manage logo and social media links here","বিজনেস পরিচিতি":"Business Information","ব্যবসার নাম":"Business Name","বিজনেস লোগো আপলোড":"Upload Business Logo","লোগো প্রিভিউ":"Logo Preview","সোশ্যাল মিডিয়া লিংক":"Social Media Links","নিউজ টিকার / চলন্ত হেডলাইন":"News Ticker / Scrolling Headline","কাস্টম মেসেজ":"Custom Message","নিউজ টিকার চালু রাখুন":"Enable News Ticker","পরিবর্তনগুলো সেভ করুন":"Save Changes","বর্তমানে লগইন করা অ্যাকাউন্ট":"Currently signed-in account","কোন Admin কখন লগইন করেছে তার তালিকা":"List of admin login activity","লগইনের সময়":"Login Time","এখনো কোনো লগইন রেকর্ড নেই।":"No login records yet","তথ্য লোড হচ্ছে...":"Loading information...",
"এই তথ্য শুধু Main Admin দেখতে পারবেন।":"This information is available to the Main Admin only.","প্রোফাইল যাচাই করা যায়নি":"Could not verify profile","লগইন হয়েছে, কিন্তু এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়।":"Signed in, but this account is not authorized as an Admin.","লগইন হচ্ছে...":"Signing in...","লগইন ব্যর্থ: ":"Sign-in failed: ","লগইন ত্রুটি: ":"Sign-in error: ","সেভ হচ্ছে...":"Saving...","সফলভাবে সেভ হয়েছে":"Saved successfully","সেভ হয়নি: ":"Could not save: ","কোনো পণ্য নেই":"No products found","কোনো ক্যাটাগরি নেই":"No categories found","ক্যাটাগরি নেই (Uncategorized)":"Uncategorized","মূল ক্যাটাগরি (Parent)":"Parent Category","ক্যাটাগরি এডিট":"Edit Category","নতুন ক্যাটাগরি":"New Category","ক্যাটাগরির নাম লিখুন":"Enter category name","ক্যাটাগরি নিজেই নিজের Sub-catalogue হতে পারে না।":"A category cannot be its own subcategory.",
"আগে Crop Apply করুন, তারপর Text যোগ করুন।":"Apply Crop first, then add text.","ছবি প্রস্তুত হচ্ছে...":"Preparing image...","ছবি তৈরি করা যায়নি।":"Could not create image.","এডিট করা ছবি প্রস্তুত":"Edited image ready","নির্বাচিত ছবি Edit করুন":"Edit Selected Image","ছবি এডিট করুন":"Edit Image","নির্বাচিত Text মুছুন":"Delete Selected Text","＋ Text যোগ":"＋ Add Text"
  });
  // Additional admin-console strings, including empty states, courier controls and dynamic notices.
  Object.assign(translations,{
    "প্রোফাইল যাচাই করা যায়নি: ":"Could not verify profile: ",
    "Login History সংরক্ষণ হয়নি। Supabase-এ admin-login-history-migration.sql চালানো হয়েছে কি না দেখুন।":"Login History was not saved. Check whether admin-login-history-migration.sql has been run in Supabase.",
    "নির্বাচিত প্রোডাক্ট সরাসরি এডিট করুন":"Edit the selected product directly",
    "Admin যাচাইয়ে সমস্যা: ":"Admin verification error: ",
    "Supabase সংযোগ পাওয়া যায়নি। config.js এবং নেটওয়ার্ক পরীক্ষা করুন।":"Supabase connection unavailable. Check config.js and your network.",
    "ক্যাটাগরি টেবিল পাওয়া যায়নি। Supabase-এ dynamic-categories.sql চালান।":"Category table not found. Run dynamic-categories.sql in Supabase.",
    "এখনো কোনো অর্ডার নেই":"No orders yet",
    "সব পণ্যের স্টক পর্যাপ্ত আছে।":"All products have sufficient stock.",
    "এই সময়ের মধ্যে কোনো বিক্রির তথ্য নেই।":"No sales data for this period.",
    "কোনো মডেল পাওয়া যায়নি। Bike Models বিভাগ থেকে মডেল যোগ করুন।":"No models found. Add models from the Bike Models section.",
    "কোনো মডেল নির্বাচন করা হয়নি":"No model selected",
    "কোনো Bike Model যোগ করা হয়নি।":"No bike models have been added.",
    "পণ্যের Compatibility আপডেট হয়নি: ":"Product compatibility was not updated: ",
    "। মডেলের নাম পরিবর্তন করা হয়নি।":". The model name was not changed.",
    "মডেল আপডেট হয়নি: ":"Model was not updated: ",
    "Bike Model সেভ হয়েছে":"Bike model saved",
    "মডেল ডিলিট হয়নি: ":"Model could not be deleted: ",
    "Bike Model মুছে ফেলা হয়েছে":"Bike model deleted",
    "সীমাহীন":"Unlimited",
    "এখনো কোনো কুপন তৈরি করা হয়নি।":"No coupons have been created yet.",
    "কুপন সম্পাদনা":"Edit Coupon",
    "এই কুপনটি ডিলিট করবেন?":"Delete this coupon?",
    "স্টক আপডেট হয়নি: ":"Stock was not updated: ",
    "মূল ক্যাটাগরি (Parent)":"Parent Category",
    "কোনো ক্যাটাগরি নেই":"No categories found",
    "ক্যাটাগরি বদলেছে, পণ্য আপডেট হয়নি: ":"Category changed, but products were not updated: ",
    "টি Sub-category মুছবেন? সংশ্লিষ্ট পণ্য Uncategorized হবে; কোনো পণ্য ডিলিট হবে না।":" subcategories will be deleted? Related products will become Uncategorized; no products will be deleted.",
    "ক্যাটাগরি মুছবেন? সংশ্লিষ্ট পণ্য Uncategorized হবে; কোনো পণ্য ডিলিট হবে না।":"Delete this category? Related products will become Uncategorized; no products will be deleted.",
    "পণ্যের ক্যাটাগরি খালি করা যায়নি: ":"Could not clear product categories: ",
    "পণ্য Uncategorized হয়েছে, কিন্তু Sub-category মুছতে সমস্যা: ":"Products were set to Uncategorized, but subcategories could not be deleted: ",
    "পণ্য Uncategorized হয়েছে, কিন্তু ক্যাটাগরি মুছতে সমস্যা: ":"Products were set to Uncategorized, but the category could not be deleted: ",
    "ক্যাটাগরি মুছে ফেলা হয়েছে। পণ্য All Products-এ থাকবে।":"Category deleted. Products will remain under All Products.",
    "এই Colour-এর ছবি (একাধিক নির্বাচন করা যাবে)":"Images for this color (multiple selection allowed)",
    "এই Colour বাদ দিন":"Remove this color",
    "বর্তমান Colour ছবি":"Current color images",
    "আগের ছবি সংরক্ষিত থাকবে।":"Previous images will be kept.",
    "শুধু JPG, PNG অথবা WebP ছবির ফাইল নির্বাচন করুন।":"Select JPG, PNG or WebP image files only.",
    "ছবিটি খোলা যাচ্ছে না। অন্য ছবি নির্বাচন করুন।":"Unable to open this image. Select another image.",
    "ছবির সাইজ পড়া যাচ্ছে না।":"Could not read image dimensions.",
    "ছবি প্রসেস করার সুবিধা পাওয়া যাচ্ছে না।":"Image processing is unavailable.",
    "ছবি কমপ্রেস করা যায়নি।":"Could not compress the image.",
    "ছবিটি প্রসেস করা যাচ্ছে না। JPG/PNG/WebP ছবি ব্যবহার করুন।":"Unable to process this image. Use a JPG/PNG/WebP image.",
    "শুধু ছবির ফাইল নির্বাচন করুন।":"Select image files only.",
    "টি ছবি নির্বাচিত":" images selected",
    "ছবির ওপর আঙুল টেনে Crop-এর জায়গা নির্বাচন করুন। পুরো ছবি রাখতে Crop Apply চাপুন।":"Drag on the image to select the crop area. Press Apply Crop to keep the full image.",
    "ছবি প্রস্তুত করা যায়নি: ":"Could not prepare image: ",
    "ছবি খোলা যায়নি: ":"Could not open image: ",
    "ছবিটি পড়া যায়নি। JPG/PNG ছবি দিয়ে চেষ্টা করুন।":"Could not read the image. Try a JPG/PNG image.",
    "পুরোনো ছবিটি লোড করা যায়নি।":"Could not load the previous image.",
    "ছবি এডিট করা যায়নি: ":"Could not edit image: ",
    "Text লিখে ＋ Text যোগ চাপুন। ছবির ওপর Text টেনে সরাতে পারবেন。":"Enter text and press ＋ Add Text. You can drag the text to move it on the image.",
    "ছবি তৈরি করা যায়নি。":"Could not create the image.",
    "সমস্যা: ":"Error: ",
    "এখনো কোনো ছবি নেই":"No images yet",
    "নির্বাচিত ছবি Edit করুন":"Edit selected image",
    "মূল পণ্যের সঠিক দাম ও স্টক লিখুন।":"Enter the correct price and stock for the main product.",
    "প্রতিটি Colour-এর নাম দিন; দাম ও স্টক দিলে সঠিক সংখ্যা লিখুন।":"Enter each color name; if you add a price or stock, enter a valid number.",
    "একই Colour একাধিকবার যোগ করা যাবে না।":"The same color cannot be added more than once.",
    "পণ্য সেভ হয়েছে, তবে পুরোনো কিছু ছবি Storage থেকে মুছতে পারেনি: ":"Product saved, but some old images could not be deleted from Storage: ",
    "এই পণ্যটি মুছবেন?":"Delete this product?",
    "এই অর্ডারটি এখন Steadfast-এ বুক করবেন? এটি বাস্তব কুরিয়ার বুকিং তৈরি করবে।":"Book this order with Steadfast now? This will create a real courier booking.",
    "Steadfast-এ বুক হচ্ছে...":"Booking with Steadfast...",
    "স্ট্যাটাস আনা হচ্ছে...":"Fetching status...",
    "Steadfast বুকিং সফল হয়েছে। Consignment ID: ":"Steadfast booking successful. Consignment ID: ",
    "Steadfast স্ট্যাটাস আপডেট হয়েছে: ":"Steadfast status updated: ",
    "Steadfast সমস্যা: ":"Steadfast error: ",
    "পণ্যের বিস্তারিত":"Product Details",
    "Steadfast কুরিয়ার ট্র্যাকিং":"Steadfast Courier Tracking",
    "কুরিয়ার তথ্য সেভ করুন":"Save Courier Information",
    "Steadfast-এ বুক করুন":"Book with Steadfast",
    "Steadfast স্ট্যাটাস আপডেট":"Update Steadfast Status",
    "অর্ডার মুছুন":"Delete Order",
    "কুরিয়ার তথ্য সেভ হয়নি: ":"Courier information was not saved: ",
    "কুরিয়ার তথ্য সেভ হয়েছে":"Courier information saved",
    " স্থায়ীভাবে মুছে ফেলতে চান? এই অর্ডারের পণ্যের বিস্তারিতও মুছে যাবে।":" permanently? The product details for this order will also be deleted.",
    "মুছে ফেলা হচ্ছে...":"Deleting...",
    "অর্ডার মুছতে সমস্যা: ":"Could not delete order: ",
    "অর্ডার মুছার অনুমতি নেই। Supabase SQL সেটআপ করুন।":"Permission to delete orders denied. Complete the Supabase SQL setup.",
    " মুছে ফেলা হয়েছে":" deleted",
    "টি অর্ডার":" orders",
    "কাস্টমার পাওয়া যায়নি":"No customers found",
    "Login History পাওয়া যায়নি: ":"Login History unavailable: ",
    "। Supabase SQL migration চালানো হয়েছে কি না দেখুন।":". Check whether the Supabase SQL migration has been run.",
    "এখনো কোনো লগইন রেকর্ড নেই।":"No login records yet.",
    "সেটিংস টেবিল তৈরি হয়নি। Supabase-এ store-settings.sql চালান।":"Settings table not found. Run store-settings.sql in Supabase.",
    "লোগো প্রিভিউ":"Logo Preview",
    "লোগোর সাইজ ৫ MB-এর মধ্যে রাখুন।":"Keep the logo file size under 5 MB.",
    "সেটিংস সফলভাবে সেভ হয়েছে। নিউজ টিকারসহ পরিবর্তন ওয়েবসাইট রিফ্রেশ করলে দেখা যাবে।":"Settings saved successfully. Refresh the website to see the changes, including the news ticker.",
    "ব্র্যান্ডিং ও নিউজ টিকার আপডেট হয়েছে":"Branding and news ticker updated",
    "Bike Models আপডেট হয়েছে":"Bike models updated",
    "টি ছবি যোগ হয়েছে, ":" images added, ",
    "টি বাদ (ভুল ফাইল/ডুপ্লিকেট)।":" skipped (invalid files/duplicates).",
    "টি ছবি একসঙ্গে যোগ হয়েছে।":" images added together.",
    "নতুন ক্যাটাগরির নাম লিখুন:":"Enter the new category name:",
    "ক্যাটাগরির নাম লিখুন।":"Enter a category name.",
    "এই ক্যাটাগরিটি আগে থেকেই আছে।":"This category already exists.",
    "ক্যাটাগরি যোগ হয়নি: ":"Category was not added: ",
    "নতুন ক্যাটাগরি যোগ হয়েছে এবং নির্বাচিত হয়েছে।":"New category added and selected.",
    "নতুন বাইক মডেলের নাম লিখুন:":"Enter the new bike model name:",
    "বাইক মডেলের নাম লিখুন।":"Enter a bike model name.",
    "এই বাইক মডেলটি আগে থেকেই আছে।":"This bike model already exists.",
    "বাইক মডেল যোগ হয়নি: ":"Bike model was not added: ",
    "নতুন বাইক মডেল যোগ হয়েছে এবং নির্বাচিত হয়েছে।":"New bike model added and selected.",
    "↻ রিফ্রেশ":"↻ Refresh",
    "↻ রিফ্রেশ হচ্ছে...":"↻ Refreshing...",
    "✓ রিফ্রেশ সম্পন্ন":"✓ Refresh complete",
    "! রিফ্রেশে সমস্যা":"! Refresh error",
    "রিফ্রেশ করা যায়নি: ":"Could not refresh: ",
    "Supabase config.js পাওয়া যায়নি।":"Supabase config.js not found."
  });
  Object.assign(translations,{
    "কুপন ব্যবহার হয়নি":"No coupon used",
    "কুরিয়ার স্ট্যাটাস (যেমন: Pending, In Transit)":"Courier status (e.g. Pending, In Transit)",
    "কুপন: ":"Coupon: ",
    " · ছাড় ":" · Discount ",
    " টি বিক্রি":" sold",
    "টি বিক্রি":" sold",
    "টি অর্ডার":" orders",
    "টি পণ্য":" products",
    "টি মডেল":" models",
    "টি ছবি":" images",
    "বাদ দিন":"Remove",
    "নির্বাচিত ছবি Edit করুন":"Edit selected image",
    "এখনো কোনো ছবি নেই":"No images yet",
    "কোনো অর্ডার নেই":"No orders",
    "কোনো কাস্টমার পাওয়া যায়নি":"No customers found",
    "এই সময়ের মধ্যে কোনো বিক্রির তথ্য নেই।":"No sales data for this period.",
    "ক্যাটাগরি নেই":"No categories",
    "কোনো পণ্য নেই":"No products",
    "অর্ডারের তথ্য থেকে কাস্টমার তালিকা":"Customer list based on order information",
    "নাম বা ফোন দিয়ে খুঁজুন...":"Search by name or phone...",
    "সর্বাধিক বিক্রি হওয়া পণ্য":"Best-Selling Products",
    "সর্বোচ্চ ব্যবহার":"Maximum Uses",
    "ছাড়ের পরিমাণ":"Discount Amount",
    "ব্যবহারের সংখ্যা":"Usage Count",
    "সক্রিয় অবস্থা":"Active Status",
    "অর্ডার তারিখ":"Order Date",
    "ডেলিভারি ঠিকানা":"Delivery Address",
    "কাস্টমার ফোন":"Customer Phone",
    "পেমেন্টের অবস্থা":"Payment Status",
    "অর্ডার আপডেট করুন":"Update Order",
    "অর্ডার বাতিল করুন":"Cancel Order",
    "অর্ডার নিশ্চিত করুন":"Confirm Order",
    "কুরিয়ার তথ্য":"Courier Information",
    "ট্র্যাকিং কোড":"Tracking Code",
    "কনসাইনমেন্ট আইডি":"Consignment ID",
    "স্ট্যাটাস আপডেট":"Update Status"
  });
  Object.assign(translations,{
    "স্টক ":"Stock ",
    " বাদ দিন":" Remove",
    " মুছে ফেলবেন? পণ্যের অন্য তথ্য ও অন্য মডেল অক্ষত থাকবে; শুধু এই Compatibility নামটি সরানো হবে।":"? Other product details and bike models will remain unchanged; only this compatibility name will be removed.",
    " · ব্যবহার ":" · Uses ",
    " · বাইক: ":" · Bike: ",
    " এবং এর ":" and its ",
    " ক্যাটাগরি মুছবেন? সংশ্লিষ্ট পণ্য Uncategorized হবে; কোনো পণ্য ডিলিট হবে না।":" category? Related products will become Uncategorized; no products will be deleted.",
    "যেমন: Red":"Example: Red",
    "খালি রাখলে মূল দাম":"Leave blank to use the main price",
    "খালি রাখলে মূল স্টক":"Leave blank to use the main stock",
    "অর্ডার #":"Order #",
    ") স্থায়ীভাবে মুছে ফেলতে চান? এই অর্ডারের পণ্যের বিস্তারিতও মুছে যাবে।":") permanently? The product details for this order will also be deleted."
  });
  Object.assign(translations,{
    "পণ্যগুলো এখন লোড করা যাচ্ছে না। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।":"Products could not be loaded. Check your internet connection and try again.",
    "আবার চেষ্টা করুন":"Try Again"
  });
  // Keep a deliberate Bengali-to-English dictionary and an independently
  // curated English-to-Bengali dictionary. The reverse map is only a fallback;
  // canonical labels below resolve ambiguous English values explicitly.
  const reverse=Object.create(null);
  for(const [bn,en] of Object.entries(translations)){
    if(typeof en==="string" && !Object.prototype.hasOwnProperty.call(reverse,en))reverse[en]=bn;
  }
  Object.assign(reverse,{
    "Language":"ভাষা",
    "Home":"হোম",
    "Homepage":"হোমপেজ",
    "Categories":"ক্যাটাগরি",
    "Category":"ক্যাটাগরি",
    "Back":"ফিরে যান",
    "Go Back":"ফিরে যান",
    "View":"দেখুন",
    "View Details →":"বিস্তারিত দেখুন →",
    "All rights reserved.":"সর্বস্বত্ব সংরক্ষিত।",
    "Search":"খুঁজুন",
    "Pending":"অপেক্ষমাণ",
    "Confirmed":"নিশ্চিত",
    "Shipped":"পাঠানো হয়েছে",
    "Delivered":"ডেলিভারি সম্পন্ন",
    "Cancelled":"বাতিল",
    "Canceled":"বাতিল"
  });
  const maps={bn:reverse,en:translations};
  const statusLabels={
    pending:{bn:"অপেক্ষমাণ",en:"Pending"},
    confirmed:{bn:"নিশ্চিত",en:"Confirmed"},
    shipped:{bn:"পাঠানো হয়েছে",en:"Shipped"},
    delivered:{bn:"ডেলিভারি সম্পন্ন",en:"Delivered"},
    cancelled:{bn:"বাতিল",en:"Cancelled"},
    canceled:{bn:"বাতিল",en:"Cancelled"},
    processing:{bn:"প্রক্রিয়াধীন",en:"Processing"},
    in_transit:{bn:"পথে আছে",en:"In Transit"},
    picked_up:{bn:"পিকআপ সম্পন্ন",en:"Picked Up"},
    partial_delivered:{bn:"আংশিক ডেলিভারি সম্পন্ন",en:"Partially Delivered"},
    returned:{bn:"ফেরত",en:"Returned"},
    on_hold:{bn:"স্থগিত",en:"On Hold"},
    failed:{bn:"ব্যর্থ",en:"Failed"},
    success:{bn:"সফল",en:"Success"},
    unknown:{bn:"অজানা",en:"Unknown"}
  };
  const statusLookup=Object.create(null);
  for(const [key,labels] of Object.entries(statusLabels)){
    statusLookup[key]=labels;
    statusLookup[labels.en.toLowerCase().replace(/[\\s-]+/g,"_")]=labels;
    statusLookup[labels.bn.toLowerCase().replace(/[\\s-]+/g,"_")]=labels;
  }
  let current="bn",observer=null,queued=false;
  const textStates=new WeakMap();
  const attributeStates=new WeakMap();
  const missingTranslations=new Set();
  const translatedAttributes=["placeholder","title","aria-label","alt"];
  const skipSelector=[
    "script","style","textarea","code","pre",
    "[contenteditable='true']","[data-no-translate]","#pmLanguageSwitcher",
    ".product-meta small",".product-info h3",".product-info p",
    ".pm-category-name",".detail-category",".detail-info h1",
    ".detail-description",".detail-meta b",".product-card img",
    ".recent-product b",".recent-product img",
    ".product-admin-info b",".product-admin-info [data-product-value]",
    ".pm-admin-category-label b"
  ].join(",");
  function clean(v){return String(v??"").replace(/\s+/g," ").trim()}
  function preserveEdges(raw,value){
    const lead=raw.match(/^\s*/u)?.[0]||"";
    const tail=raw.match(/\s*$/u)?.[0]||"";
    return lead+value+tail;
  }
  // Keep Western digits consistently, independent of the selected language.
  function englishDigits(value){
    return String(value??"").replace(/[০-৯]/g,d=>String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  }
  function escapeRegExp(value){
    return String(value).replace(/[.*+?^{}()|[\]\\]/g,"\\$&").replace(/\$/g,"\\$");
  }
  const phraseEntries={
    bn:Object.entries(reverse).sort((a,b)=>b[0].length-a[0].length),
    en:Object.entries(translations).sort((a,b)=>b[0].length-a[0].length)
  };
  function replaceKnownPhrases(value,target){
    let result=String(value??"");
    const entries=phraseEntries[target]||[];
    for(const [source,destination] of entries){
      if(!source||source===destination)continue;
      const chars=[...source];
      const firstIsWord=/[\p{L}\p{N}_]/u.test(chars[0]||"");
      const lastIsWord=/[\p{L}\p{N}_]/u.test(chars[chars.length-1]||"");
      const left=firstIsWord?"(^|[^\\p{L}\\p{N}_])":"";
      const right=lastIsWord?"(?![\\p{L}\\p{N}_])":"";
      const pattern=new RegExp(left+escapeRegExp(source)+right,"giu");
      result=result.replace(pattern,function(match,prefix){
        return (firstIsWord?(prefix||""):"")+destination;
      });
    }
    return result;
  }
  function translateValue(value,target){
    const raw=String(value??""),key=clean(raw);
    const statusKey=key.toLowerCase().replace(/[\s-]+/g,"_");
    const status=statusLookup[statusKey];
    if(status)return preserveEdges(raw,status[target]);
    const mapped=(maps[target]||{})[key];
    let result=raw;
    if(mapped!==undefined){
      result=preserveEdges(raw,mapped);
    }else{
      result=replaceKnownPhrases(raw,target);
    }
    if(target==="en"){
      result=result.replace(/([0-9০-৯]+)টি অর্ডার/g,"$1 orders")
        .replace(/([0-9০-৯]+)টি বিক্রি/g,"$1 sold")
        .replace(/ছাড় /g,"Discount ").replace(/ব্যবহার /g,"Used ")
        .replace(/মোট মডেল: /g,"Total models: ");
    }
    return englishDigits(result);
  }
  function shouldSkipElement(element){
    if(!element||element.nodeType!==1)return false;
    if(element.closest(skipSelector))return true;
    const select=element.closest("select");
    return !!(select&&!select.hasAttribute("data-translate-options"));
  }
  function translateTextNode(node){
    if(!node||node.nodeType!==3||!node.parentElement||shouldSkipElement(node.parentElement))return;
    const raw=node.nodeValue;
    let state=textStates.get(node);
    if(!state){
      state={source:raw,applied:raw};
      textStates.set(node,state);
    }else if(raw!==state.applied){
      // The application changed this node. Treat that new value as the source,
      // not as a translation of the previously displayed value.
      state.source=raw;
    }
    const translated=translateValue(state.source,current);
    if(translated!==raw)node.nodeValue=translated;
    state.applied=translated;
  }
  function translateAttribute(element,name){
    if(!element||shouldSkipElement(element)||!element.hasAttribute?.(name))return;
    let values=attributeStates.get(element);
    if(!values){values=new Map();attributeStates.set(element,values)}
    const raw=element.getAttribute(name);
    let state=values.get(name);
    if(!state){
      state={source:raw,applied:raw};
      values.set(name,state);
    }else if(raw!==state.applied){
      state.source=raw;
    }
    const translated=translateValue(state.source,current);
    if(translated!==raw)element.setAttribute(name,translated);
    state.applied=translated;
  }
  function translateNode(root){
    if(!root)return;
    if(root.nodeType===3){translateTextNode(root);return}
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(node){
        if(!node.nodeValue||!node.nodeValue.trim())return NodeFilter.FILTER_REJECT;
        if(!node.parentElement||shouldSkipElement(node.parentElement))return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes)translateTextNode(node);
    const elements=root.nodeType===1?[root,...root.querySelectorAll("*")]:[...root.querySelectorAll("*")];
    for(const element of elements){
      if(shouldSkipElement(element))continue;
      for(const name of translatedAttributes)translateAttribute(element,name);
    }
  }
  function diagnoseMissingTranslations(root){
    if(current!=="en"||!root)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(node){
        if(!node.nodeValue||!node.nodeValue.trim()||!node.parentElement||shouldSkipElement(node.parentElement))return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while(walker.nextNode()){
      const value=clean(walker.currentNode.nodeValue);
      if(/[\u0980-\u09FF]/u.test(value)&&!missingTranslations.has(value)){
        missingTranslations.add(value);
        if(typeof console!=="undefined"&&console.warn)console.warn("[Parts Market i18n] Missing English translation:",value);
      }
    }
  }
  function apply(lang){
    current=lang==="en"?"en":"bn";
    document.documentElement.lang=current==="bn"?"bn-BD":"en";
    document.documentElement.dataset.language=current;
    translateNode(document.body);
    diagnoseMissingTranslations(document.body);
    const bn=document.querySelector("#pmLanguageBn"),en=document.querySelector("#pmLanguageEn");
    if(bn&&en){
      bn.setAttribute("aria-pressed",String(current==="bn"));
      en.setAttribute("aria-pressed",String(current==="en"));
      bn.classList.toggle("active",current==="bn");
      en.classList.toggle("active",current==="en");
    }
    try{localStorage.setItem(KEY,current)}catch(e){}
    window.dispatchEvent(new CustomEvent("pm:languagechange",{detail:{language:current}}));
  }
  function mount(){
    if(!document.body||document.getElementById("pmLanguageSwitcher"))return;
    const wrap=document.createElement("div");
    wrap.id="pmLanguageSwitcher";
    wrap.setAttribute("role","group");
    wrap.setAttribute("aria-label","Language");
    wrap.innerHTML='<button type="button" id="pmLanguageBn" aria-pressed="true">বাংলা</button><span aria-hidden="true"></span><button type="button" id="pmLanguageEn" aria-pressed="false">EN</button>';
    const topline=document.querySelector(".topline");
    const adminHost=document.getElementById("adminLanguageHost");
    if(topline)topline.appendChild(wrap);
    else if(adminHost)adminHost.appendChild(wrap);
    else{wrap.classList.add("pm-language-floating");document.body.appendChild(wrap)}
    wrap.querySelector("#pmLanguageBn").addEventListener("click",()=>apply("bn"));
    wrap.querySelector("#pmLanguageEn").addEventListener("click",()=>apply("en"));
    // Convert Bengali numerals entered or pasted into form fields to Western digits.
    document.addEventListener("input",event=>{
      const element=event.target;
      if(element&&typeof element.value==="string"){
        const converted=englishDigits(element.value);
        if(converted!==element.value){
          const start=element.selectionStart,end=element.selectionEnd;
          element.value=converted;
          if(typeof element.setSelectionRange==="function"&&start!==null&&end!==null){
            try{element.setSelectionRange(start,end)}catch(e){}
          }
        }
      }
    },true);
    let saved="bn";
    try{saved=localStorage.getItem(KEY)||"bn"}catch(e){}
    apply(saved);
    if(observer)observer.disconnect();
    observer=new MutationObserver(records=>{
      if(queued)return;
      queued=true;
      queueMicrotask(()=>{
        queued=false;
        for(const record of records){
          if(record.type==="childList"){
            for(const node of record.addedNodes){
              if(node.nodeType===3)translateTextNode(node);
              else translateNode(node);
              diagnoseMissingTranslations(node);
            }
          }else if(record.type==="characterData"){
            translateTextNode(record.target);
            diagnoseMissingTranslations(record.target.parentElement||document.body);
          }else if(record.type==="attributes"){
            translateAttribute(record.target,record.attributeName);
          }
        }
      });
    });
    observer.observe(document.body,{
      childList:true,subtree:true,characterData:true,characterDataOldValue:true,
      attributes:true,attributeOldValue:true,attributeFilter:translatedAttributes
    });
  }
  window.PartsMarketI18n={
    get language(){return current},
    setLanguage:apply,
    t(value){return translateValue(value,current)},
    refresh(){translateNode(document.body);diagnoseMissingTranslations(document.body)}
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});
  else mount();
})();