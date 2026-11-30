import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// 1) Supabase 프로젝트 URL과 anon key를 아래에 입력하세요.
// 공개 anon key만 사용하세요. service_role key는 절대 브라우저에 넣지 마세요.
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
let session = null, isAdmin = false, authMode = "login", products = [];

function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800)}
function won(value){return Number(value||0).toLocaleString("ko-KR")+"원"}
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function requireConfig(){if(!configured){toast("먼저 README의 Supabase 설정을 완료해 주세요.");return false}return true}
function openDialog(id){$(id).showModal()}
function closeDialog(id){$(id).close()}

async function refreshSession(){
  if(!supabase)return;
  const {data}=await supabase.auth.getSession();session=data.session;
  isAdmin=false;
  if(session){const {data:p}=await supabase.from("profiles").select("role").eq("id",session.user.id).maybeSingle();isAdmin=p?.role==="admin"}
  renderAccount();await loadProducts();
  if(session){$("my-orders").classList.remove("hidden");await loadMyOrders()}
  $("admin-nav").classList.toggle("hidden",!isAdmin);
}
function renderAccount(){
  $("user-label").textContent=session?.user?.email||"로그인 전";
  $("open-auth").classList.toggle("hidden",!!session);
  $("logout").classList.toggle("hidden",!session);
}
async function loadProducts(){
  if(!supabase){$("product-grid").innerHTML='<div class="empty-state">Supabase 설정 후 상품이 표시됩니다.<br><span class="small">README.md의 설치 순서를 따라주세요.</span></div>';return}
  let query=supabase.from("products").select("*").order("created_at",{ascending:false});
  if(!isAdmin) query=query.eq("active",true);
  const {data,error}=await query;
  if(error){$("product-grid").innerHTML='<div class="empty-state">상품을 불러오지 못했습니다. 데이터베이스 설정을 확인해 주세요.</div>';return}
  products=data||[];renderProducts();if(isAdmin)renderAdminProducts();
}
function renderProducts(){
  const q=$("search").value.trim().toLowerCase(),cat=$("category-filter").value;
  const filtered=products.filter(p=>(!cat||p.category===cat)&&(!q||p.name.toLowerCase().includes(q)));
  $("product-grid").innerHTML=filtered.length?filtered.map(p=>`<article class="product-card"><div class="product-image">${p.image_url?`<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.remove()">`:`<span class="product-emoji">🐾</span>`}</div><div class="product-info"><span class="tag">${escapeHtml(p.category)}</span><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||"상품 설명이 없습니다.")}</p><div class="price-row"><span class="price">${won(p.price)}</span><button class="btn btn-primary" data-request="${p.id}">요청하기</button></div></div></article>`).join(""):'<div class="empty-state">검색 결과가 없습니다.</div>';
  document.querySelectorAll("[data-request]").forEach(b=>b.addEventListener("click",()=>startRequest(b.dataset.request)));
}
function startRequest(id){
  if(!session){toast("먼저 로그인해 주세요.");openDialog("auth-dialog");return}
  const p=products.find(x=>x.id===id);if(!p)return;
  $("request-product-id").value=id;$("request-product-name").textContent=`${p.name} · ${won(p.price)}`;openDialog("request-dialog");
}
async function loadMyOrders(){
  const {data,error}=await supabase.from("orders").select("id,product_name,price,roblox_username,status,created_at").order("created_at",{ascending:false});
  $("my-order-list").innerHTML=error?'<div class="empty-state">요청 내역을 불러오지 못했습니다.</div>':(data||[]).map(o=>`<div class="activity-item"><div><strong>${escapeHtml(o.product_name)}</strong><small>${escapeHtml(o.roblox_username)} · ${new Date(o.created_at).toLocaleString("ko-KR")}</small></div><span class="tag">${escapeHtml(o.status)}</span></div>`).join("")||'<div class="empty-state">아직 요청 내역이 없습니다.</div>';
}
function renderAdminProducts(){
  $("admin-products").innerHTML=products.map(p=>`<div class="admin-item"><div><strong>${escapeHtml(p.name)}</strong><small>${won(p.price)} · ${escapeHtml(p.category)}</small></div><div class="mini-actions"><button class="btn btn-ghost" data-edit="${p.id}">수정</button><button class="btn btn-ghost" data-delete="${p.id}">삭제</button></div></div>`).join("")||'<p class="muted small">등록된 상품이 없습니다.</p>';
  document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));
  document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.delete));
}
function editProduct(id){const p=products.find(x=>x.id===id);if(!p)return;$("product-id").value=p.id;$("product-name").value=p.name;$("product-category").value=p.category;$("product-price").value=p.price;$("product-image").value=p.image_url||"";$("product-description").value=p.description||"";$("product-active").checked=p.active;document.querySelector("#product-form").scrollIntoView({behavior:"smooth"})}
function resetProductForm(){$("product-form").reset();$("product-id").value="";$("product-active").checked=true}
async function deleteProduct(id){if(!confirm("이 상품을 삭제할까요?"))return;const {error}=await supabase.from("products").delete().eq("id",id);if(error)toast("삭제 실패: 권한 또는 설정을 확인해 주세요.");else{toast("상품을 삭제했습니다.");await loadProducts()}}
async function loadAdminData(){
  if(!isAdmin)return;
  const {data:orders}=await supabase.from("orders").select("*").order("created_at",{ascending:false}).limit(100);
  $("admin-orders").innerHTML=(orders||[]).map(o=>`<div class="admin-item"><div><strong>${escapeHtml(o.product_name)} · ${escapeHtml(o.roblox_username)}</strong><small>${won(o.price)} · ${escapeHtml(o.user_email||"")} · ${new Date(o.created_at).toLocaleString("ko-KR")}</small></div><div class="mini-actions"><select class="field status-select" data-order="${o.id}"><option ${o.status==="접수"?"selected":""}>접수</option><option ${o.status==="확인 중"?"selected":""}>확인 중</option><option ${o.status==="답변 필요"?"selected":""}>답변 필요</option><option ${o.status==="완료"?"selected":""}>완료</option><option ${o.status==="취소"?"selected":""}>취소</option></select></div></div>`).join("")||'<p class="muted small">요청이 없습니다.</p>';
  document.querySelectorAll("[data-order]").forEach(s=>s.onchange=async()=>{const {error}=await supabase.from("orders").update({status:s.value}).eq("id",s.dataset.order);toast(error?"상태 변경 실패":"상태를 변경했습니다.")});
  const {data:tickets}=await supabase.from("tickets").select("*").order("created_at",{ascending:false}).limit(100);
  $("admin-tickets").innerHTML=(tickets||[]).map(t=>`<div class="admin-item"><div><strong>${escapeHtml(t.title)} · ${escapeHtml(t.category)}</strong><small>${escapeHtml(t.body)}<br>${escapeHtml(t.user_email||"")} · ${new Date(t.created_at).toLocaleString("ko-KR")}</small>${t.reply?`<small>관리자 답변: ${escapeHtml(t.reply)}</small>`:""}</div><div class="mini-actions"><button class="btn btn-ghost" data-reply="${t.id}">답변</button></div></div>`).join("")||'<p class="muted small">문의가 없습니다.</p>';
  document.querySelectorAll("[data-reply]").forEach(b=>b.onclick=async()=>{const reply=prompt("고객에게 보낼 답변을 입력하세요.");if(!reply)return;const {error}=await supabase.from("tickets").update({reply,status:"답변 완료"}).eq("id",b.dataset.reply);toast(error?"답변 저장 실패":"답변을 저장했습니다.");loadAdminData()});
}
$("open-auth").onclick=()=>openDialog("auth-dialog");
function renderAuthSwitch(){
  $("auth-title").textContent=authMode==="login"?"로그인":"회원가입";
  $("auth-submit").textContent=authMode==="login"?"로그인":"회원가입";
  $("auth-switch-text").innerHTML=authMode==="login"?'계정이 없나요? <button id="auth-switch" class="text-button">회원가입</button>':'이미 계정이 있나요? <button id="auth-switch" class="text-button">로그인</button>';
  $("auth-switch").onclick=()=>{authMode=authMode==="login"?"signup":"login";renderAuthSwitch()};
}
renderAuthSwitch();
$("auth-form").onsubmit=async e=>{e.preventDefault();if(!requireConfig())return;const email=$("auth-email").value,password=$("auth-password").value;const result=authMode==="signup"?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password});if(result.error){toast(result.error.message);return}toast(authMode==="signup"?"가입 요청 완료. 이메일 인증이 필요할 수 있습니다.":"로그인했습니다.");closeDialog("auth-dialog");await refreshSession()};
$("logout").onclick=async()=>{await supabase.auth.signOut();session=null;isAdmin=false;$("admin-panel").classList.add("hidden");$("my-orders").classList.add("hidden");renderAccount();toast("로그아웃했습니다.");loadProducts()};
$("search").oninput=renderProducts;$("category-filter").onchange=renderProducts;
$("request-form").onsubmit=async e=>{e.preventDefault();if(!requireConfig()||!session)return;const p=products.find(x=>x.id===$("request-product-id").value);if(!p)return;const {error}=await supabase.from("orders").insert({user_id:session.user.id,user_email:session.user.email,product_id:p.id,product_name:p.name,price:p.price,roblox_username:$("roblox-name").value.trim(),note:$("request-note").value.trim()});if(error){toast("요청 제출 실패: "+error.message);return}closeDialog("request-dialog");e.target.reset();toast("요청이 접수되었습니다.");await loadMyOrders()};
$("support-button").onclick=()=>{if(!session){toast("문의하려면 로그인해 주세요.");openDialog("auth-dialog")}else openDialog("ticket-dialog")};
$("ticket-form").onsubmit=async e=>{e.preventDefault();const {error}=await supabase.from("tickets").insert({user_id:session.user.id,user_email:session.user.email,category:$("ticket-category").value,title:$("ticket-title").value.trim(),body:$("ticket-body").value.trim()});if(error){toast("문의 등록 실패: "+error.message);return}closeDialog("ticket-dialog");e.target.reset();toast("문의가 등록되었습니다.")};
$("admin-nav").onclick=()=>{$("admin-panel").classList.toggle("hidden");if(!$("admin-panel").classList.contains("hidden")){loadAdminData();renderAdminProducts();$("admin-panel").scrollIntoView({behavior:"smooth"})}};
$("product-form").onsubmit=async e=>{e.preventDefault();if(!isAdmin)return;const id=$("product-id").value;const payload={name:$("product-name").value.trim(),category:$("product-category").value,price:Number($("product-price").value),image_url:$("product-image").value.trim()||null,description:$("product-description").value.trim(),active:$("product-active").checked};const result=id?await supabase.from("products").update(payload).eq("id",id):await supabase.from("products").insert(payload);if(result.error){toast("저장 실패: "+result.error.message);return}toast("상품을 저장했습니다.");resetProductForm();await loadProducts()};
$("product-reset").onclick=resetProductForm;
if(supabase){supabase.auth.onAuthStateChange(()=>setTimeout(refreshSession,0));refreshSession()}else loadProducts();
