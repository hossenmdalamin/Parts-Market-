(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const groups = [
    { title:"ড্যাশবোর্ড", items:[["dashboard.view","ড্যাশবোর্ড দেখা"]] },
    { title:"প্রোডাক্ট ও ক্যাটাগরি", items:[["products.view","পণ্য দেখা"],["products.create","নতুন পণ্য যোগ"],["products.edit","পণ্য সম্পাদনা"],["products.delete","পণ্য মুছে ফেলা"],["categories.manage","ক্যাটাগরি পরিচালনা"],["bike_models.manage","Bike Models পরিচালনা"]] },
    { title:"অর্ডার ও কাস্টমার", items:[["orders.view","অর্ডার দেখা"],["orders.update","অর্ডার আপডেট"],["orders.delete","অর্ডার মুছে ফেলা"],["customers.view","কাস্টমার তথ্য দেখা"]] },
    { title:"স্টক ও মার্কেটিং", items:[["stock.view","স্টক হিস্ট্রি ও রিকোয়েস্ট দেখা"],["stock.manage","স্টক পরিবর্তন ও রিকোয়েস্ট আপডেট"],["marketing.recovery","Abandoned Cart / Recovery পরিচালনা"]] },
    { title:"বিক্রি ও প্রচার", items:[["coupons.manage","কুপন পরিচালনা"],["reports.view","বিক্রির রিপোর্ট দেখা"],["reports.export","রিপোর্ট CSV এক্সপোর্ট"],["growth.view","Product Insights দেখা"]] },
    { title:"ওয়েবসাইট সেটিংস", items:[["settings.manage","ওয়েবসাইট ও ব্র্যান্ডিং সেটিংস"],["storefront.manage","স্টোরফ্রন্ট সেটিংস"]] },
    { title:"অডিট ও নিরাপত্তা", items:[["activity_logs.view","Admin Activity Log দেখা"],["login_history.view","Admin Login History দেখা"]] },
  ];
  const allKeys = groups.flatMap((g) => g.items.map(([key]) => key));
  const pagePermission = {
    dashboard:"dashboard.view", products:"products.view", categories:"categories.manage",
    orders:"orders.view", customers:"customers.view", reports:"reports.view",
    coupons:"coupons.manage", settings:"settings.manage", "bike-models":"bike_models.manage",
    growth:"growth.view", "cart-recovery":"marketing.recovery", "stock-history":"stock.view", "activity-log":null, "login-history":null, "admin-management":"admins.manage",
  };
  let mainAdmin = false, currentUserId = "", permissions = {}, admins = [], selected = null;
  let wrapped = false;
  async function invoke(body) {
    const { data, error } = await db.functions.invoke("admin-management", { body });
    if (error) {
      let detail = error.message || "Request failed";
      try { const response = await error.context.json(); detail = response.error || response.message || detail; } catch {}
      throw new Error(detail);
    }
    if (!data?.success && body.action !== "list") {
      const failure = new Error(data?.error || "কাজটি সম্পন্ন হয়নি।");
      failure.code = data?.code || "";
      throw failure;
    }
    if (data?.error) throw new Error(data.error);
    return data;
  }
  function canPage(page) {
    if (mainAdmin) return true;
    if (page === "products") return ["products.view","products.create","products.edit","products.delete","stock.manage"].some((key) => permissions[key] === true);
    if (page === "orders") return ["orders.view","orders.update","orders.delete"].some((key) => permissions[key] === true);
    if (page === "growth") return ["growth.view","stock.view","stock.manage"].some((key) => permissions[key] === true);
    const key = pagePermission[page];
    return !!key && permissions[key] === true;
  }
  function wrapPage() {
    if (wrapped || typeof window.page !== "function") return;
    const original = window.page;
    window.page = (name) => {
      if (name === "admin-management" && !mainAdmin) {
        window.toast?.("Admin Management শুধু Main Admin-এর জন্য।");
        return;
      }
      if (!canPage(name)) {
        window.toast?.("এই বিভাগে আপনার অনুমতি নেই।");
        const first = Object.keys(pagePermission).find((key) => canPage(key));
        if (first) return original(first);
        return;
      }
      return original(name);
    };
    wrapped = true;
  }
  function applyActionControls() {
    const allowed = (key) => mainAdmin || permissions[key] === true;
    const hide = (selector, yes) => document.querySelectorAll(selector).forEach((node) => { node.hidden = !!yes; });
    hide("#newProduct", !allowed("products.create"));
    const productForm = $("#productForm");
    const editingProduct = !!productForm?.elements.id.value;
    hide("#productForm button[type=submit]", editingProduct ? !allowed("products.edit") : !allowed("products.create"));
    hide("#productsList [data-edit]", !allowed("products.edit"));
    hide("#productsList [data-delete]", !allowed("products.delete"));
    hide("#productsList [data-stock-inc],#productsList [data-stock-dec]", !allowed("stock.manage"));
    hide("#exportReport", !allowed("reports.export"));
    hide("#orderFilters [data-filter]", !allowed("orders.view"));
    hide("#ordersList [data-status],#ordersList [data-save-courier],#ordersList [data-book-steadfast],#ordersList [data-track-steadfast]", !allowed("orders.update"));
    hide("#ordersList [data-order-delete]", !allowed("orders.delete"));
    hide("[data-restock-contact]", !allowed("stock.manage"));
    const growthProducts = $("#growthProducts")?.closest(".panel");
    const growthRestock = $("#growthRestock")?.closest(".panel");
    if (growthProducts) growthProducts.hidden = !allowed("growth.view");
    if (growthRestock) growthRestock.hidden = !allowed("stock.view") && !allowed("stock.manage");
  }
  function observeActionChanges() {
    const app = $("app");
    if (app && !app.dataset.rbacObserver) {
      new MutationObserver(applyActionControls).observe(app,{childList:true,subtree:true});
      app.dataset.rbacObserver = "1";
    }
  }
  function applyNavigation() {
    document.querySelectorAll("[data-page]").forEach((button) => {
      const name = button.dataset.page;
      button.hidden = (name === "admin-management" || name === "activity-log") ? !mainAdmin : (!mainAdmin && !canPage(name));
    });
    applyActionControls();
    const managementPage = $("page-admin-management");
    if (managementPage) managementPage.hidden = !mainAdmin;
  }
  function renderPermissionEditor() {
    $("selectedAdminEmail").textContent = selected ? selected.email : "তালিকা থেকে Admin নির্বাচন করুন।";
    $("adminPermissionGroups").innerHTML = selected ? groups.map((group) =>
      '<fieldset class="rbac-group"><legend>' + esc(group.title) + '</legend><div class="rbac-permission-grid">' +
      group.items.map(([key,label]) => '<label class="rbac-permission"><span>' + esc(label) + '</span><input type="checkbox" data-permission="' + esc(key) + '"' + (selected.permissions?.[key] === true ? " checked" : "") + '></label>').join("") +
      '</div></fieldset>').join("") : "";
    $("saveAdminPermissions").disabled = !selected;
  }
  function renderAdmins() {
    $("adminManagementList").innerHTML = admins.length ? admins.map((admin) =>
      '<div class="admin-row rbac-admin-row"><span><b>' + esc(admin.email) + '</b><small>' +
      (admin.last_sign_in_at ? "সর্বশেষ লগইন: " + esc(new Date(admin.last_sign_in_at).toLocaleString("bn-BD")) : "এখনো লগইন করেননি") +
      '</small><small>অবস্থা: ' + (admin.is_active ? '<i class="rbac-active">চালু</i>' : '<i class="rbac-inactive">বন্ধ</i>') + '</small></span><span class="actions">' +
      '<button type="button" data-admin-select="' + esc(admin.id) + '">অনুমতি</button>' +
      '<button type="button" class="' + (admin.is_active ? "delete" : "") + '" data-admin-active="' + esc(admin.id) + '">' + (admin.is_active ? "বন্ধ করুন" : "চালু করুন") + '</button></span></div>'
    ).join("") : '<p class="muted">এখনো কোনো সাধারণ Admin নেই।</p>';
    document.querySelectorAll("[data-admin-select]").forEach((button) => button.onclick = () => {
      selected = admins.find((a) => a.id === button.dataset.adminSelect) || null;
      renderPermissionEditor();
    });
    document.querySelectorAll("[data-admin-active]").forEach((button) => button.onclick = async () => {
      const target = admins.find((a) => a.id === button.dataset.adminActive);
      if (!target) return;
      const next = !target.is_active;
      if (!confirm(target.email + " অ্যাকাউন্টটি " + (next ? "চালু" : "বন্ধ") + " করবেন?")) return;
      button.disabled = true;
      try {
        await invoke({ action:"active", user_id:target.id, is_active:next, permissions:target.permissions });
        await loadAdmins();
        window.toast?.("Admin অ্যাকাউন্টের অবস্থা আপডেট হয়েছে।");
      } catch (error) { window.toast?.("আপডেট হয়নি: " + error.message); button.disabled = false; }
    });
  }
  async function loadAdmins() {
    $("adminManagementList").innerHTML = '<p class="muted">Admin তালিকা লোড হচ্ছে...</p>';
    try {
      const data = await invoke({ action:"list" });
      admins = data.admins || [];
      if (selected) selected = admins.find((a) => a.id === selected.id) || null;
      renderAdmins(); renderPermissionEditor();
      return true;
    } catch (error) {
      $("adminManagementList").innerHTML = '<p class="muted">Admin তালিকা লোড করা যায়নি। Main Admin MFA ও সংযোগ যাচাই করে Refresh চাপুন।</p>';
      throw error;
    }
  }
  async function init(isMain, userId) {
    mainAdmin = !!isMain; currentUserId = userId || "";
    const nav = $("adminManagementNav");
    if (nav) nav.hidden = !mainAdmin;
    if (mainAdmin) {
      permissions = Object.fromEntries(allKeys.map((key) => [key,true]));
      applyNavigation(); wrapPage(); observeActionChanges();
      return true;
    }
    const { data, error } = await db.from("admin_permissions").select("permissions,is_active").eq("user_id",currentUserId).maybeSingle();
    if (error) { window.toast?.("Admin permission যাচাই হয়নি: " + error.message); return false; }
    if (!data || data.is_active !== true) {
      await db.auth.signOut();
      window.toast?.("আপনার Admin অ্যাকাউন্টটি নিষ্ক্রিয়। Main Admin-এর সঙ্গে যোগাযোগ করুন।");
      location.reload();
      return false;
    }
    permissions = data.permissions || {};
    applyNavigation(); wrapPage(); observeActionChanges();
    return true;
  }
  $("refreshAdminManagement")?.addEventListener("click", () => loadAdmins().catch((e) => window.toast?.(e.message)));
  $("approveExistingAdminForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('button[type="submit"]');
    if (!confirm("এই Verified অ্যাকাউন্টটিকে সীমিত প্রাথমিক Permission দিয়ে Admin করবেন?")) return;
    button.disabled = true; $("approveExistingAdminMsg").textContent = "অ্যাকাউন্ট যাচাই ও অনুমোদন হচ্ছে...";
    try {
      const result = await invoke({ action:"approve_existing", email:form.elements.email.value.trim() });
      $("approveExistingAdminMsg").textContent = result.already_admin
        ? "এই অ্যাকাউন্টটি ইতিমধ্যে Admin।"
        : "বিদ্যমান অ্যাকাউন্টটি Admin হিসেবে যুক্ত হয়েছে।";
      if (!result.already_admin) form.reset();
      await loadAdmins();
    } catch (error) {
      $("approveExistingAdminMsg").textContent = "অনুমোদন হয়নি: " + error.message;
    } finally { button.disabled = false; }
  });
  $("inviteAdminForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('button[type="submit"]');
    button.disabled = true; $("inviteAdminMsg").textContent = "Invitation পাঠানো হচ্ছে...";
    try {
      const result = await invoke({ action:"invite", email:form.elements.email.value.trim() });
      if (result.already_admin) {
        $("inviteAdminMsg").textContent = "এই ইমেইলটি ইতিমধ্যে Admin তালিকায় আছে।";
      } else {
        form.reset(); $("inviteAdminMsg").textContent = "Invitation পাঠানো হয়েছে।";
      }
      await loadAdmins();
    } catch (error) {
      const rateLimited = error.code === "EMAIL_RATE_LIMITED" || /email rate limit exceeded|rate.?limit/i.test(error.message);
      $("inviteAdminMsg").textContent = rateLimited
        ? "ইমেইল পাঠানোর সীমা পূর্ণ হয়েছে। এখন আর চেষ্টা করবেন না। Custom SMTP চালু হওয়ার পর আবার চেষ্টা করুন।"
        : "Invitation পাঠানো যায়নি: " + error.message;
    }
    finally { button.disabled = false; }
  });
  $("saveAdminPermissions")?.addEventListener("click", async () => {
    if (!selected) return;
    const next = Object.fromEntries(allKeys.map((key) => [key, !!document.querySelector('[data-permission="' + key + '"]')?.checked]));
    const button = $("saveAdminPermissions"); button.disabled = true;
    $("adminPermissionMsg").textContent = "অনুমতি সেভ হচ্ছে...";
    try {
      await invoke({ action:"permissions", user_id:selected.id, permissions:next });
      selected.permissions = next;
      $("adminPermissionMsg").textContent = "সব অনুমতি সেভ হয়েছে।";
      await loadAdmins();
    } catch (error) { $("adminPermissionMsg").textContent = "সেভ হয়নি: " + error.message; }
    finally { button.disabled = !selected; }
  });
  window.pmAdminManagement = { init, loadAdmins, hasPermission: (key) => mainAdmin || permissions[key] === true };
  document.addEventListener("click", (event) => {
    const button = event.target.closest('[data-page="admin-management"]');
    if (!button || !mainAdmin) return;
    loadAdmins().catch((error) => window.toast?.("Admin তালিকা লোড হয়নি: " + error.message));
  });
})();