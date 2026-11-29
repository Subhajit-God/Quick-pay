(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const KEYS = { settings:"qup_settings_v2", history:"qup_requests_v2", favourites:"qup_favourites_v2", theme:"qup_theme_v2" };
  const defaults = { upiId:"", brandName:"Quick UPI Pay", tagline:"Simple • Quick • Clear", accent:"#6d5dfc" };
  let settings = load(KEYS.settings, defaults);
  let history = load(KEYS.history, []);
  let favourites = load(KEYS.favourites, [50,100,200,500]);
  let currentRequest = null;
  let toastTimer;

  function load(key, fallback){ try { const v=JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
  function save(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
  function money(n){ return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n)||0); }
  function safeText(s){ return String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function toast(msg){ const el=$("toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2400); }
  function validUpi(id){ return /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(id.trim()); }
  function applyBrand(){ document.documentElement.style.setProperty("--accent",settings.accent||defaults.accent); $("brandNameTop").textContent=settings.brandName||defaults.brandName; $("footerBrand").textContent=settings.brandName||defaults.brandName; document.title=(settings.brandName||defaults.brandName)+" — Version 2.0"; }
  function setTheme(theme){ document.documentElement.dataset.theme=theme; save(KEYS.theme,theme); $("themeToggle").textContent=theme==="dark"?"☾":"☼"; }
  function switchView(name){ document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.view===name)); document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name)); if(name==="history") renderHistory(); }
  function renderFavourites(){ $("favouriteButtons").innerHTML=favourites.map(v=>`<button type="button" class="fav-chip" data-amount="${v}">${money(v)}</button>`).join(""); $("favouriteManager").innerHTML=favourites.map(v=>`<span class="fav-item">${money(v)} <button type="button" aria-label="Remove ${v}" data-remove="${v}">×</button></span>`).join(""); }
  function makeUri(req){ const p=new URLSearchParams({pa:req.upiId,pn:req.payee||settings.brandName||"Payment",am:Number(req.amount).toFixed(2),cu:"INR"}); if(req.note)p.set("tn",req.note); return "upi://pay?"+p.toString(); }
  function renderQR(uri){ const node=$("qrcode"); node.innerHTML=""; if(!window.QRCode){ node.textContent="QR library could not load. Check your internet connection and reload."; return; } new QRCode(node,{text:uri,width:192,height:192,colorDark:"#111827",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M}); }
  function createRequest(e){
    e.preventDefault();
    const upi=$("upiId").value.trim(), amount=Number($("amount").value), note=$("note").value.trim();
    if(!validUpi(upi)){toast("Enter a UPI ID in the format name@bank.");$("upiId").focus();return;}
    if(!Number.isFinite(amount)||amount<1||amount>1000000){toast("Enter an amount from ₹1 to ₹10,00,000.");return;}
    const req={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),upiId:upi,amount:Number(amount.toFixed(2)),note,payee:settings.brandName||"Payment",createdAt:new Date().toISOString(),status:"Request created · unverified"};
    currentRequest=req; history.unshift(req); history=history.slice(0,200); save(KEYS.history,history); save(KEYS.settings,{...settings,upiId:upi}); renderHistoryCount();
    $("emptyResult").classList.add("hidden"); $("resultContent").classList.remove("hidden"); $("resultStatus").textContent="Unverified request";
    $("resultAmount").textContent=money(req.amount); $("resultNote").textContent=note||"No payment note"; $("resultUpi").textContent=upi; renderQR(makeUri(req)); toast("Payment request created. Payment is not verified.");
  }
  function renderHistoryCount(){ $("historyCount").textContent=history.length; }
  function renderHistory(){
    const q=$("historySearch").value.trim().toLowerCase(), filter=$("historyFilter").value, now=Date.now();
    const rows=history.filter(r=>{
      const hay=[r.upiId,r.note,r.amount,r.payee].join(" ").toLowerCase(); if(q&&!hay.includes(q))return false;
      const age=now-new Date(r.createdAt).getTime(); if(filter==="today"&&new Date(r.createdAt).toDateString()!==new Date().toDateString())return false;
      if(filter==="week"&&age>7*86400000)return false; return true;
    });
    $("historyList").innerHTML=rows.length?rows.map(r=>`<div class="history-item"><div><strong>${money(r.amount)}</strong><small>${safeText(r.note||"No note")} · ${new Date(r.createdAt).toLocaleString()}</small><small>${safeText(r.upiId)} · Request created — unverified</small></div><div class="history-actions"><button data-receipt="${safeText(r.id)}">Receipt</button><button data-reuse="${safeText(r.id)}">Reuse</button></div></div>`).join(""):`<div class="empty-state compact"><div class="empty-icon">◷</div><h3>No matching requests</h3><p>Try another search or create a new request.</p></div>`;
  }
  function downloadQR(){
    const canvas=$("qrcode").querySelector("canvas"), img=$("qrcode").querySelector("img");
    let url=canvas?canvas.toDataURL("image/png"):img?.src;
    if(!url){toast("QR is not ready yet.");return;} const a=document.createElement("a");a.href=url;a.download="quick-upi-payment-request.png";a.click();
  }
  async function shareRequest(){
    if(!currentRequest)return; const uri=makeUri(currentRequest), text=`Payment request: ${money(currentRequest.amount)}\nUPI ID: ${currentRequest.upiId}\nNote: ${currentRequest.note||"—"}\n\nOpen this link in a supported UPI app: ${uri}\n\nPayment status is not verified by Quick UPI Pay.`;
    if(navigator.share){try{await navigator.share({title:"UPI payment request",text});}catch(e){if(e.name!=="AbortError")toast("Sharing was not available.");}}
    else{await copyText(text);}
  }
  async function copyText(text){try{await navigator.clipboard.writeText(text);toast("Copied to clipboard.");}catch{const t=document.createElement("textarea");t.value=text;document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();toast("Copied to clipboard.");}}
  function receipt(req){
    const area=$("printArea"); area.innerHTML=`<div class="receipt-box"><h1>${safeText(req.payee||settings.brandName||"Quick UPI Pay")}</h1><p><b>UPI PAYMENT REQUEST RECEIPT</b></p><hr><p><b>Amount requested:</b> ${money(req.amount)}</p><p><b>UPI ID:</b> ${safeText(req.upiId)}</p><p><b>Note:</b> ${safeText(req.note||"—")}</p><p><b>Created:</b> ${new Date(req.createdAt).toLocaleString()}</p><p><b>Request reference:</b> ${safeText(req.id)}</p><div class="receipt-warning">NOT PROOF OF PAYMENT — PAYMENT NOT VERIFIED. Confirm receipt independently in your bank or official UPI app.</div><p style="font-size:11px;color:#555">Generated by ${safeText(settings.brandName||"Quick UPI Pay")} Version 2.0</p></div>`;
    window.print();
  }
  function initSettings(){
    $("brandName").value=settings.brandName||""; $("brandTagline").value=settings.tagline||""; $("brandColor").value=settings.accent||defaults.accent; $("settingsUpi").value=settings.upiId||""; $("upiId").value=settings.upiId||"";
  }
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
  $("requestForm").addEventListener("submit",createRequest);
  $("favouriteButtons").addEventListener("click",e=>{const b=e.target.closest("[data-amount]");if(b)$("amount").value=b.dataset.amount;});
  $("themeToggle").addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
  $("downloadQr").addEventListener("click",downloadQR);
  $("shareRequest").addEventListener("click",shareRequest);
  $("copyLink").addEventListener("click",()=>currentRequest&&copyText(makeUri(currentRequest)));
  $("printReceipt").addEventListener("click",()=>currentRequest&&receipt(currentRequest));
  $("historySearch").addEventListener("input",renderHistory); $("historyFilter").addEventListener("change",renderHistory);
  $("historyList").addEventListener("click",e=>{
    const r=e.target.closest("[data-receipt]"); const u=e.target.closest("[data-reuse]");
    if(r){const req=history.find(x=>x.id===r.dataset.receipt);if(req)receipt(req);}
    if(u){const req=history.find(x=>x.id===u.dataset.reuse);if(req){$("upiId").value=req.upiId;$("amount").value=req.amount;$("note").value=req.note;switchView("create");toast("Request details copied into the form.");}}
  });
  $("clearHistory").addEventListener("click",()=>{if(confirm("Delete all locally saved request history? This cannot be undone.")){history=[];save(KEYS.history,history);renderHistory();renderHistoryCount();}});
  $("saveBrand").addEventListener("click",()=>{settings={...settings,brandName:$("brandName").value.trim()||defaults.brandName,tagline:$("brandTagline").value.trim(),accent:$("brandColor").value};save(KEYS.settings,settings);applyBrand();toast("Brand settings saved.");});
  $("saveUpi").addEventListener("click",()=>{const id=$("settingsUpi").value.trim();if(id&&!validUpi(id)){toast("Check the UPI ID format.");return;}settings={...settings,upiId:id};save(KEYS.settings,settings);$("upiId").value=id;toast("UPI profile saved.");});
  $("addFavourite").addEventListener("click",()=>{const n=Number($("newFavourite").value);if(!Number.isFinite(n)||n<1||n>1000000){toast("Enter a valid amount.");return;}if(!favourites.includes(n))favourites.push(Number(n.toFixed(2)));favourites.sort((a,b)=>a-b);save(KEYS.favourites,favourites);$("newFavourite").value="";renderFavourites();});
  $("favouriteManager").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){favourites=favourites.filter(x=>x!==Number(b.dataset.remove));save(KEYS.favourites,favourites);renderFavourites();}});
  $("exportData").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),notice:"These are locally generated payment requests, not verified payments.",requests:history},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="quick-upi-request-history.json";a.click();URL.revokeObjectURL(a.href);});
  applyBrand();initSettings();renderFavourites();renderHistoryCount();setTheme(load(KEYS.theme,"light"));
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();