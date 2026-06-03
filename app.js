// ====== 配置 ======
const API = window.location.origin;
const TOKEN_KEY = "family_menu_token";

// ====== API 客户端 ======
async function api(method, path, data) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = "Bearer " + token;
  const opts = { method, headers };
  if (data !== undefined) opts.body = JSON.stringify(data);
  const res = await fetch(API + path, opts);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || `请求失败 (${res.status})`);
  return body;
}

// ====== 加载状态 ======
let loadingCount = 0;
function showLoading() {
  loadingCount++;
  document.getElementById("loadingOverlay").style.display = "flex";
}
function hideLoading() {
  loadingCount = Math.max(0, loadingCount - 1);
  if (loadingCount === 0) document.getElementById("loadingOverlay").style.display = "none";
}

// ====== Toast ======
function showToast(msg) {
  const c = document.getElementById("toastContainer");
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ====== Helper ======
function escapeHtml(s) { return (s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function formatTime(d) {
  const t = new Date(d);
  return (t.getMonth()+1)+"月"+t.getDate()+"日 "+String(t.getHours()).padStart(2,"0")+":"+String(t.getMinutes()).padStart(2,"0");
}
function getCategoryEmoji(c) { return {热菜:"🔥",凉菜:"🥗",汤品:"🍲",主食:"🍚",小吃:"🍿",饮品:"🥤",甜品:"🍰"}[c]||"🍽️"; }

// ====== 屏幕管理 ======
function showScreen(id) {
  document.querySelectorAll(".screen, #app-screen").forEach(s => s.style.display = "none");
  const el = document.getElementById(id);
  if (el) el.style.display = "";
}

function showAuthScreen() { showScreen("auth-screen"); }
function showSetupScreen() { showScreen("setup-screen"); }
function showAppScreen() { showScreen("app-screen"); }

// ====== 认证相关 ======
function toggleAuthForm() {
  const l = document.getElementById("login-form");
  const r = document.getElementById("register-form");
  const isLogin = l.style.display !== "none";
  l.style.display = isLogin ? "none" : "";
  r.style.display = isLogin ? "" : "none";
  document.getElementById("loginError").textContent = "";
  document.getElementById("registerError").textContent = "";
}

async function handleLogin() {
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  const err = document.getElementById("loginError");
  if (!username || !password) { err.textContent = "请填写用户名和密码"; return; }
  err.textContent = "";
  try {
    showLoading();
    const data = await api("POST", "/api/auth/login", { username, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    showToast("登录成功，欢迎回来！");
    await checkAuthAndLoad();
  } catch (e) {
    err.textContent = e.message;
  } finally { hideLoading(); }
}

async function handleRegister() {
  const username = document.getElementById("regUsername").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;
  const displayName = document.getElementById("regDisplay").value.trim() || username;
  const inviteCode = document.getElementById("regInvite").value.trim().toUpperCase();
  const err = document.getElementById("registerError");
  if (!username || !email || !password) { err.textContent = "用户名、邮箱和密码为必填项"; return; }
  if (password.length < 6) { err.textContent = "密码至少需要6位"; return; }
  err.textContent = "";
  try {
    showLoading();
    const body = { username, email, password, displayName };
    if (inviteCode) body.inviteCode = inviteCode;
    const data = await api("POST", "/api/auth/register", body);
    localStorage.setItem(TOKEN_KEY, data.token);
    showToast("注册成功！");
    await checkAuthAndLoad();
  } catch (e) {
    err.textContent = e.message;
  } finally { hideLoading(); }
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  showToast("已退出登录");
  showAuthScreen();
}

// ====== 家庭设置 ======
function switchSetupTab(tab) {
  document.querySelectorAll(".setup-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".setup-content").forEach(c => c.style.display = "none");
  if (tab === "create") {
    document.getElementById("setupTabCreate").classList.add("active");
    document.getElementById("setup-create").style.display = "";
  } else {
    document.getElementById("setupTabJoin").classList.add("active");
    document.getElementById("setup-join").style.display = "";
  }
}

async function handleCreateFamily() {
  const name = document.getElementById("familyName").value.trim();
  const err = document.getElementById("createFamilyError");
  if (!name) { err.textContent = "请输入家庭名称"; return; }
  err.textContent = "";
  try {
    showLoading();
    const data = await api("POST", "/api/family/create", { name });
    // Refresh token to get updated family_id
    const loginData = await api("POST", "/api/auth/login", { username: document.getElementById("loginUsername").value.trim() || document.getElementById("regUsername").value.trim(), password: document.getElementById("loginPassword").value || document.getElementById("regPassword").value });
    localStorage.setItem(TOKEN_KEY, loginData.token);
    showToast(`🎉 家庭「${data.name}」创建成功！邀请码: ${data.inviteCode}`);
    await checkAuthAndLoad();
  } catch (e) {
    err.textContent = e.message;
  } finally { hideLoading(); }
}

async function handleJoinFamily() {
  const code = document.getElementById("inviteCodeInput").value.trim().toUpperCase();
  const err = document.getElementById("joinFamilyError");
  if (!code) { err.textContent = "请输入邀请码"; return; }
  err.textContent = "";
  try {
    showLoading();
    const data = await api("POST", "/api/family/join", { inviteCode: code });
    // Refresh token
    const loginData = await api("POST", "/api/auth/login", { username: document.getElementById("loginUsername").value.trim() || document.getElementById("regUsername").value.trim(), password: document.getElementById("loginPassword").value || document.getElementById("regPassword").value });
    localStorage.setItem(TOKEN_KEY, loginData.token);
    showToast(`🎉 已加入「${data.familyName}」！`);
    await checkAuthAndLoad();
  } catch (e) {
    err.textContent = e.message;
  } finally { hideLoading(); }
}

async function getCurrentUserWithFamily() {
  try { return await api("GET", "/api/auth/me"); } catch { return null; }
}

// ====== 应用状态 ======
let state = {
  dishes: [], orders: [], cart: [], members: [],
  currentFilter: "all", searchQuery: "",
  editingDishId: null, user: null, family: null
};

// ====== 初始化流程 ======
async function checkAuthAndLoad() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) { showAuthScreen(); return; }

  const user = await getCurrentUserWithFamily();
  if (!user) { localStorage.removeItem(TOKEN_KEY); showAuthScreen(); return; }

  state.user = user;

  // Update user info in header
  const avatar = document.getElementById("userAvatar");
  const name = document.getElementById("userName");
  avatar.textContent = user.displayName.charAt(0);
  avatar.style.background = user.avatarColor || "#ff6b35";
  name.textContent = user.displayName;

  if (!user.familyId) {
    showSetupScreen();
    // Pre-fill login fields for token refresh
    return;
  }

  showAppScreen();
  try {
    showLoading();
    await loadAll();
  } catch (e) { showToast("加载数据失败: " + e.message); }
  finally { hideLoading(); }
}

async function loadAll() {
  const [dishes, orders, family] = await Promise.all([
    api("GET", "/api/dishes").catch(() => []),
    api("GET", "/api/orders").catch(() => []),
    api("GET", "/api/family").catch(() => null)
  ]);
  state.dishes = dishes || [];
  state.orders = orders || [];
  state.family = family;
  state.members = family?.members || [];

  // Update family info
  document.getElementById("familyInfoText").textContent = family ? family.name : "我的家庭";
  document.getElementById("inviteCodeDisplay").textContent = family ? family.invite_code : "------";

  renderAll();
}

// ====== 全部渲染 ======
function renderAll() {
  renderCategoryFilter();
  renderDishes();
  renderCart();
  renderOrders();
  renderManageList();
  renderMembers();
  renderOrderMemberFilter();
  updateCartBadge();
}

// ====== Tab ======
function switchTab(tabId) {
  document.querySelectorAll(".tab-content").forEach(e => e.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(e => e.classList.remove("active"));
  document.getElementById("tab-" + tabId).classList.add("active");
  document.querySelector('.tab-btn[data-tab="' + tabId + '"]').classList.add("active");
}

// ====== 菜单 ======
function renderCategoryFilter() {
  const cats = ["热菜","凉菜","汤品","主食","小吃","饮品","甜品"];
  const active = state.currentFilter || "all";
  document.getElementById("categoryFilter").innerHTML =
    '<button class="filter-btn ' + (active==="all"?"active":"") + '" onclick="filterByCategory(\'all\')">全部</button>' +
    cats.map(c => '<button class="filter-btn ' + (active===c?"active":"") + '" onclick="filterByCategory(\''+c+'\')">'+c+'</button>').join("");
}

function filterByCategory(cat) {
  state.currentFilter = cat;
  renderCategoryFilter();
  renderDishes();
}

function searchDishes(q) {
  state.searchQuery = q;
  renderDishes();
}

function renderDishes() {
  let list = [...state.dishes];
  const cat = state.currentFilter;
  if (cat !== "all") list = list.filter(d => d.category === cat);
  const q = (state.searchQuery || "").toLowerCase();
  if (q) list = list.filter(d => d.name.toLowerCase().includes(q) || (d.description||"").toLowerCase().includes(q));

  const grid = document.getElementById("dishGrid");
  const empty = document.getElementById("menuEmptyState");

  if (list.length === 0) { grid.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  grid.innerHTML = list.map(d => `
    <div class="dish-card" onclick="addToCart('${d.id}')">
      ${d.image ? '<img class="dish-card-image" src="'+escapeHtml(d.image)+'" alt="'+escapeHtml(d.name)+'" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><div class="dish-card-placeholder" style="display:none">'+getCategoryEmoji(d.category)+'</div>'
        : '<div class="dish-card-placeholder">'+getCategoryEmoji(d.category)+'</div>'}
      <div class="dish-card-body">
        <div class="dish-card-name">${escapeHtml(d.name)}</div>
        <div class="dish-card-category">${d.category}</div>
        <div class="dish-card-footer">
          <span class="dish-card-price">${Number(d.price).toFixed(2)}</span>
          <button class="add-to-cart-btn" onclick="event.stopPropagation();addToCart('${d.id}')" title="加入购物车">+</button>
        </div>
      </div>
    </div>`).join("");
}

// ====== 菜品管理 ======
function renderManageList() {
  const list = document.getElementById("manageList");
  const empty = document.getElementById("manageEmpty");
  if (state.dishes.length === 0) { list.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";
  list.innerHTML = state.dishes.map(d => `
    <div class="manage-item">
      <div class="manage-item-image" style="display:flex;align-items:center;justify-content:center;font-size:24px">${getCategoryEmoji(d.category)}</div>
      <div class="manage-item-info">
        <div class="manage-item-name">${escapeHtml(d.name)}</div>
        <div class="manage-item-meta">${d.category} · ¥${Number(d.price).toFixed(2)}</div>
      </div>
      <div class="manage-item-actions">
        <button class="icon-btn edit" onclick="editDish('${d.id}')" title="编辑">✏️</button>
        <button class="icon-btn delete" onclick="deleteDish('${d.id}')" title="删除">🗑️</button>
      </div>
    </div>`).join("");
}

function showDishModal(dish) {
  document.getElementById("dishModalTitle").textContent = dish ? "编辑菜品" : "添加菜品";
  document.getElementById("saveDishBtn").textContent = dish ? "保存修改" : "保存";
  document.getElementById("dishName").value = dish ? dish.name : "";
  document.getElementById("dishPrice").value = dish ? dish.price : "";
  document.getElementById("dishDesc").value = dish ? (dish.description||"") : "";
  document.getElementById("dishImage").value = dish ? (dish.image||"") : "";
  document.getElementById("dishCategory").value = dish ? dish.category : "热菜";
  document.querySelectorAll(".cat-option").forEach((el,i) => el.classList.toggle("active", dish ? el.dataset.cat===dish.category : i===0));
  state.editingDishId = dish ? dish.id : null;
  document.getElementById("dishModal").classList.add("show");
}

function closeDishModal(e) { if (e && e.target !== e.currentTarget) return; document.getElementById("dishModal").classList.remove("show"); state.editingDishId = null; }
function selectCategory(c) { document.querySelectorAll(".cat-option").forEach(e => e.classList.remove("active")); document.querySelector('.cat-option[data-cat="'+c+'"]').classList.add("active"); document.getElementById("dishCategory").value = c; }

async function saveDish() {
  const name = document.getElementById("dishName").value.trim();
  const price = parseFloat(document.getElementById("dishPrice").value);
  const category = document.getElementById("dishCategory").value;
  const image = document.getElementById("dishImage").value.trim();
  const desc = document.getElementById("dishDesc").value.trim();
  if (!name) { showToast("请输入菜品名称"); return; }
  if (!price || price <= 0) { showToast("请输入有效价格"); return; }

  try {
    showLoading();
    if (state.editingDishId) {
      await api("PUT", "/api/dishes/" + state.editingDishId, { name, price, category, image, description: desc });
      showToast(`已更新「${name}」`);
    } else {
      await api("POST", "/api/dishes", { name, price, category, image, description: desc });
      showToast(`已添加「${name}」`);
    }
    state.editingDishId = null;
    closeDishModal();
    state.dishes = await api("GET", "/api/dishes").catch(() => []);
    renderManageList();
    renderDishes();
    renderCategoryFilter();
  } catch(e) { showToast(e.message); }
  finally { hideLoading(); }
}

function editDish(id) { const d = state.dishes.find(x => x.id === id); if (d) showDishModal(d); }

async function deleteDish(id) {
  const d = state.dishes.find(x => x.id === id);
  if (!d || !confirm("确定要删除「"+d.name+"」吗？")) return;
  try {
    showLoading();
    await api("DELETE", "/api/dishes/" + id);
    state.dishes = await api("GET", "/api/dishes").catch(() => []);
    renderManageList();
    renderDishes();
    renderCategoryFilter();
    showToast("已删除「"+d.name+"」");
  } catch(e) { showToast(e.message); }
  finally { hideLoading(); }
}

// ====== 购物车 (本地) ======
function addToCart(dishId) {
  const d = state.dishes.find(x => x.id === dishId);
  if (!d) return;
  const exist = state.cart.find(x => x.dishId === dishId);
  if (exist) exist.quantity++;
  else state.cart.push({ dishId: d.id, name: d.name, price: d.price, quantity: 1 });
  renderCart();
  updateCartBadge();
  showToast("已加入： " + d.name);
}

function updateCartQuantity(dishId, delta) {
  const item = state.cart.find(x => x.dishId === dishId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) state.cart = state.cart.filter(x => x.dishId !== dishId);
  renderCart();
  updateCartBadge();
}

function removeFromCart(dishId) { state.cart = state.cart.filter(x => x.dishId !== dishId); renderCart(); updateCartBadge(); }

function renderCart() {
  const items = document.getElementById("cartItems");
  const empty = document.getElementById("cartEmpty");
  const footer = document.getElementById("cartFooter");
  const total = document.getElementById("cartTotal");

  if (state.cart.length === 0) { items.innerHTML = ""; empty.style.display = "block"; footer.style.display = "none"; return; }
  empty.style.display = "none";
  footer.style.display = "block";

  items.innerHTML = state.cart.map((item, idx) => `
    <div class="cart-item" style="animation-delay:${idx*0.05}s">
      <div class="cart-item-image" style="display:flex;align-items:center;justify-content:center;font-size:20px">🍽️</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(item.name)}</div>
        <div class="cart-item-price">¥${item.price.toFixed(2)}</div>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn minus" onclick="updateCartQuantity('${item.dishId}',-1)">−</button>
        <span class="qty-num">${item.quantity}</span>
        <button class="qty-btn" onclick="updateCartQuantity('${item.dishId}',1)">+</button>
      </div>
      <div class="cart-item-total">${(item.price * item.quantity).toFixed(2)}</div>
    </div>`).join("");

  total.textContent = state.cart.reduce((s,i) => s + i.price * i.quantity, 0).toFixed(2);
}

function updateCartBadge() {
  const b = document.getElementById("cartBadge");
  const t = state.cart.reduce((s,i) => s + i.quantity, 0);
  b.style.display = t > 0 ? "flex" : "none";
  b.textContent = t > 99 ? "99+" : t;
}

// ====== 订单 ======
async function submitOrder() {
  if (state.cart.length === 0) { showToast("购物车是空的"); return; }
  if (!confirm("确认提交订单吗？合计：¥" + state.cart.reduce((s,i) => s + i.price * i.quantity, 0).toFixed(2))) return;

  try {
    showLoading();
    const note = document.getElementById("orderNote").value.trim();
    await api("POST", "/api/orders", {
      items: state.cart.map(i => ({ dishId: i.dishId, quantity: i.quantity })),
      note
    });
    state.cart = [];
    document.getElementById("orderNote").value = "";
    state.orders = await api("GET", "/api/orders").catch(() => []);
    renderAll();
    showToast("🎉 订单提交成功！");
    switchTab("orders");
  } catch(e) { showToast(e.message); }
  finally { hideLoading(); }
}

function renderOrders() {
  const list = document.getElementById("ordersList");
  const empty = document.getElementById("ordersEmpty");
  const filter = document.getElementById("orderMemberFilter");

  let orders = [...state.orders];
  const selected = filter.value;
  if (selected !== "all") orders = orders.filter(o => o.user_id === selected);

  if (orders.length === 0) { list.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  list.innerHTML = orders.map((o, i) => `
    <div class="order-card" onclick="showOrderDetail('${o.id}')" style="animation-delay:${i*0.05}s">
      <div class="order-card-header">
        <div class="order-member">
          <div class="order-member-avatar" style="background:${o.user_color}">${escapeHtml(o.user_name).charAt(0)}</div>
          <span>${escapeHtml(o.user_name)}</span>
        </div>
        <span class="order-time">${formatTime(o.created_at)}</span>
      </div>
      <div class="order-items-summary">${o.items ? o.items.map(x => escapeHtml(x.dish_name)+"×"+x.quantity).join("、") : ""}</div>
      <div class="order-card-footer">
        <span class="order-total">${Number(o.total).toFixed(2)}</span>
        ${o.note ? '<span class="order-note-badge">📝 有备注</span>' : ""}
      </div>
    </div>`).join("");
}

function renderOrderMemberFilter() {
  const f = document.getElementById("orderMemberFilter");
  const current = f.value;
  f.innerHTML = '<option value="all">全部成员</option>' +
    state.members.map(m => '<option value="'+m.id+'" '+(current===m.id?"selected":"")+'>'+escapeHtml(m.display_name||m.username)+'</option>').join("");
}

function showOrderDetail(id) {
  const order = state.orders.find(o => o.id === id);
  if (!order) return;
  document.getElementById("orderDetailBody").innerHTML = `
    <div class="order-detail-info">
      <div class="order-detail-member">
        <div style="width:28px;height:28px;border-radius:50%;background:${order.user_color};display:flex;align-items:center;justify-content:center;font-size:13px;color:#fff;font-weight:600">${escapeHtml(order.user_name).charAt(0)}</div>
        <span>${escapeHtml(order.user_name)}</span>
      </div>
      <div class="order-detail-time">${formatTime(order.created_at)}</div>
    </div>
    <div class="order-detail-items">${order.items ? order.items.map(i => '<div class="order-detail-item"><span>'+escapeHtml(i.dish_name)+' <span class="order-detail-item-qty">×'+i.quantity+'</span></span><span>¥'+(i.price * i.quantity).toFixed(2)+'</span></div>').join("") : ""}</div>
    <div class="order-detail-total"><span>合计</span><span>¥${Number(order.total).toFixed(2)}</span></div>
    ${order.note ? '<div class="order-detail-note">📝 '+escapeHtml(order.note)+'</div>' : ""}`;
  document.getElementById("orderDetailModal").classList.add("show");
}

function closeOrderDetailModal(e) { if (e && e.target !== e.currentTarget) return; document.getElementById("orderDetailModal").classList.remove("show"); }

// ====== 家庭成员 ======
function renderMembers() {
  const grid = document.getElementById("membersGrid");
  const empty = document.getElementById("membersEmpty");
  if (state.members.length === 0) { grid.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  const isOwner = state.user && state.user.role === "owner";

  grid.innerHTML = state.members.map((m, i) => `
    <div class="member-card" style="animation-delay:${i*0.05}s">
      <div class="member-card-avatar" style="background:${m.avatar_color||"#ff6b35"}">${(m.display_name||m.username).charAt(0)}</div>
      <div class="member-card-name">${escapeHtml(m.display_name||m.username)}</div>
      <div class="member-card-role" style="font-size:11px;color:var(--color-text-light)">${m.role === "owner" ? "👑 创建者" : "👤 成员"}</div>
      ${isOwner && m.role !== "owner" ? '<button class="member-card-delete" onclick="removeMember(\''+m.id+'\')">移除</button>' : ""}
    </div>`).join("");
}

async function removeMember(id) {
  if (!confirm("确定移除该成员？")) return;
  try {
    showLoading();
    await api("DELETE", "/api/family/member/" + id);
    const family = await api("GET", "/api/family");
    state.members = family.members || [];
    renderMembers();
    showToast("已移除成员");
  } catch(e) { showToast(e.message); }
  finally { hideLoading(); }
}

// ====== 家庭邀请码 ======
function showFamilyInviteModal() {
  document.getElementById("familyModal").classList.add("show");
}
function closeFamilyInviteModal(e) { if (e && e.target !== e.currentTarget) return; document.getElementById("familyModal").classList.remove("show"); }

async function generateNewInvite() {
  try {
    showLoading();
    const data = await api("POST", "/api/family/invite");
    document.getElementById("inviteCodeDisplay").textContent = data.inviteCode;
    showToast("新邀请码已生成");
  } catch(e) { showToast(e.message); }
  finally { hideLoading(); }
}

// ====== 用户下拉菜单 ======
function toggleUserDropdown() {
  const dd = document.getElementById("userDropdown");
  dd.style.display = dd.style.display === "none" ? "block" : "none";
}

// 点击页面其他位置关闭下拉菜单
document.addEventListener("click", (e) => {
  const menu = document.getElementById("userMenu");
  if (menu && !menu.contains(e.target)) {
    const dd = document.getElementById("userDropdown");
    if (dd) dd.style.display = "none";
  }
});

// ====== 键盘事件 ======
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-overlay.show").forEach(el => el.classList.remove("show"));
    state.editingDishId = null;
  }
});

// ====== 启动 ======
async function init() {
  await checkAuthAndLoad();
}
document.addEventListener("DOMContentLoaded", init);
