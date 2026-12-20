(() => {
 const $=s=>document.querySelector(s),cfg=window.GOSHORTY_CONFIG||{};
 const client=()=>{if(!window.supabase||!cfg.SUPABASE_ANON_KEY||cfg.SUPABASE_ANON_KEY.startsWith("ADD_"))throw new Error("The customer portal is not configured yet.");return window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY)};
 const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const raw=(o,...keys)=>{for(const k of keys)if(o?.[k]!==undefined&&o[k]!==null&&o[k]!=="")return o[k];return null};
 const val=(o,...keys)=>{const v=raw(o,...keys);return v===null?"—":v};
 const date=v=>{if(!v)return "—";const d=new Date(v);return Number.isNaN(d.getTime())?esc(v):d.toLocaleDateString("en-GB",{day:"2-digit",month:"long",year:"numeric"});};
 const amount=o=>{const p=raw(o,"amount_pence");if(p!==null&&Number.isFinite(Number(p)))return new Intl.NumberFormat("en-GB",{style:"currency",currency:String(o.currency||"gbp").toUpperCase()}).format(Number(p)/100);return "—";};
 const pick=(o,...keys)=>raw(o,...keys)??"—";
 let sb,user,orders=[];
 async function init(){
  try{
   sb=client();const {data:{session}}=await sb.auth.getSession();
   if(!session){location.replace("sign-in.html");return;}user=session.user;
   const {data,error}=await sb.from("orders").select("*").eq("user_id",user.id).order("created_at",{ascending:false});
   if(error)throw error;orders=data||[];
   const fullName=raw(user.user_metadata,"full_name","name")||raw(orders[0],"customer_name")||user.email||"";
   if($("#customer-firstname"))$("#customer-firstname").textContent=", "+String(fullName).trim().split(/\s+/)[0];
   if($("#account-email"))$("#account-email").textContent=user.email||"Signed in";
   if($("#active-policies"))renderDashboard();
   if($("#profile-details"))renderProfile();
   if($("#policy-details"))renderPolicy();
  }catch(e){const s=$("#portal-status")||$("#profile-status");if(s)s.textContent=e.message||"Unable to load your account.";}
 }
 function endDate(o){return raw(o,"cover_end","end_date","policy_end","expiry_date","expires_at");}
 function active(o){
  const state=String(raw(o,"status")||"").toLowerCase();
  if(["expired","cancelled","canceled","refunded"].includes(state))return false;
  const end=endDate(o),d=end?new Date(end):null;
  if(d&&!Number.isNaN(d.getTime()))return d>new Date();
  return ["active","live","in force","in_force","paid","complimentary"].includes(state)||String(raw(o,"payment_status")||"").toLowerCase()==="paid";
 }
 function countdown(v){const end=new Date(v);if(Number.isNaN(end.getTime()))return "Expiry not available";const ms=end-new Date();if(ms<=0)return "Cover has expired";const days=Math.floor(ms/86400000),hours=Math.floor((ms%86400000)/3600000),mins=Math.floor((ms%3600000)/60000);return days>0?days+" day"+(days===1?"":"s")+" "+hours+" hr remaining":hours>0?hours+" hr "+mins+" min remaining":mins+" min remaining";}
 function renderDashboard(){
  const live=orders.filter(active),past=orders.filter(o=>!active(o));
  $("#active-count").textContent=live.length;$("#expired-count").textContent=past.length;
  $("#active-policies").innerHTML=live.length?live.map(card).join(""):'<div class="loading-card">You have no active policies at the moment.</div>';
  $("#expired-policies").innerHTML=past.length?past.map(card).join(""):'<div class="loading-card">You have no expired policies.</div>';
 }
 function card(o){
  const id=raw(o,"id","policy_id")||"",reg=val(o,"vehicle_registration","registration","car_registration");
  const make=raw(o,"vehicle_make","make")||"",model=raw(o,"vehicle_model","model")||"";
  const vehicle=[make,model].filter(Boolean).join(" ")||"Insured vehicle";
  const end=endDate(o),status=active(o)?"Active":"Expired",ref=val(o,"order_reference","policy_number","reference","id");
  return '<article class="policy-card"><div class="policy-card-top"><span class="status-pill '+(status==="Expired"?"expired":"")+'">'+status+'</span><span class="eyebrow">FULLY COMPREHENSIVE</span></div><h3>'+esc(vehicle)+'</h3><span class="plate">'+esc(reg)+'</span><p>Policy number: '+esc(ref)+'</p><div class="policy-meta"><span>COVER ENDS<b>'+date(end)+'</b></span><span>AMOUNT PAID<b>'+amount(o)+'</b></span></div>'+(status==="Active"?'<p class="policy-countdown">TIME REMAINING · '+esc(countdown(end))+'</p>':'')+'<div class="policy-actions"><a href="documents.html?policy='+encodeURIComponent(id)+'">View policy details →</a><span>'+esc(val(o,"plan"))+'</span></div></article>';
 }
 function latestPersonalOrder(){return orders.find(o=>raw(o,"customer_name","customer_phone","customer_address","driver_date_of_birth","driving_license_number","driver_title","driver_occupation"))||orders[0]||{};}
 function renderProfile(){
  const o=latestPersonalOrder(),name=raw(o,"customer_name")||raw(user.user_metadata,"full_name","name");
  const address=raw(o,"customer_address","address")||"—";
  const postcode=raw(o,"postcode","customer_postcode")||(String(address).match(/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/i)||[])[0]||"Not separately recorded";
  const fields=[
   ["Title",val(o,"driver_title","title")],["Full name",name||"—"],["Email address",user.email],
   ["Phone number",val(o,"customer_phone","phone")],["Full address",address],["Postcode",postcode],
   ["Date of birth",date(raw(o,"driver_date_of_birth","date_of_birth","dob"))],
   ["Driving licence number",val(o,"driving_license_number","licence_number")],
   ["Occupation",val(o,"driver_occupation","occupation")]
  ];
  $("#profile-details").innerHTML=fields.map(([k,v])=>'<div class="detail-item"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join("");
 }
 function renderPolicy(){
  const id=new URLSearchParams(location.search).get("policy");
  const o=orders.find(x=>String(raw(x,"id","policy_id"))===String(id))||(!id?orders[0]:null);
  if(!o){$("#policy-details").innerHTML='<p>No policy details were found for this account.</p>';if($("#policy-documents"))$("#policy-documents").innerHTML='<p class="fine-print">No policy record was found.</p>';return;}
  const entries=[
   ["Policy number",val(o,"order_reference","policy_number","reference","id")],["Cover type","Fully comprehensive"],
   ["Payment status",val(o,"payment_status")],["Policy status",active(o)?"Active":"Expired"],
   ["Vehicle registration",val(o,"vehicle_registration")],["Vehicle make",val(o,"vehicle_make")],
   ["Vehicle model",val(o,"vehicle_model")],["Vehicle year",val(o,"vehicle_year")],
   ["Vehicle colour",val(o,"vehicle_colour")],["Fuel type",val(o,"fuel_type")],
   ["Cover start",date(raw(o,"cover_start"))],["Cover end",date(endDate(o))],
   ["Policy duration",val(o,"plan")],["Amount paid",amount(o)]
  ];
  $("#policy-details").innerHTML=entries.map(([k,v])=>'<div class="detail-item"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join("");
  $("#policy-status").textContent=active(o)?"Active policy":"Expired policy";
  $("#policy-status").classList.toggle("expired",!active(o));
  renderDocuments(o);
 }
 function safeUrl(v){if(!v)return null;try{const u=new URL(v,location.href);return ["https:","http:"].includes(u.protocol)?u.href:null;}catch{return null;}}
 function renderDocuments(o){
  const host=$("#policy-documents");if(!host)return;
  const docs=[
   ["Policy wording","The full terms, conditions, exclusions and obligations of the insurance product.",["policy_wording_url","wording_url"]],
   ["Insurance Product Information Document (IPID)","A summary of the main cover, exclusions, limits and important information.",["ipid_url","product_information_document_url"]]
  ];
  host.innerHTML='<article class="document-card"><span class="document-icon">PDF</span><h3>Certificate of Motor Insurance</h3><p>Draft certificate populated from your saved policy details. Not issued by an insurer and not valid as proof of insurance.</p><a href="certificate-of-motor-insurance.html?policy='+encodeURIComponent(raw(o,"id","policy_id")||"")+'" target="_blank" rel="noopener noreferrer">View draft certificate ↗</a></article>'+docs.map(([name,desc,keys])=>{
   const configured=safeUrl(raw(o,...keys));
   const policyId=encodeURIComponent(raw(o,"id","policy_id")||"");
   const url=name==="Policy wording"?"/policy-wording.html?policy="+policyId:(name==="Insurance Product Information Document (IPID)"?"/ipid.html?policy="+policyId:configured);
   return '<article class="document-card"><span class="document-icon">PDF</span><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">View document ↗</a>':'<button type="button" disabled>Not yet available</button>')+'</article>';
  }).join("");
 }
 const out=$("#signout");
 if(out)out.addEventListener("click",async()=>{try{if(!sb)sb=client();await sb.auth.signOut();location.href="sign-in.html";}catch(e){alert(e.message);}});
 const reset=$("#reset-password");
 if(reset)reset.addEventListener("click",async()=>{const status=$("#profile-status");reset.disabled=true;try{if(!sb)sb=client();const {error}=await sb.auth.resetPasswordForEmail(user.email,{redirectTo:cfg.SITE_URL+"/auth/callback/?next=%2Fset-password%2F"});if(error)throw error;status.textContent="Password reset email sent. Check your inbox.";}catch(e){status.textContent=e.message;}finally{reset.disabled=false;}});
 if($("#active-policies")||$("#profile-details")||$("#policy-details"))init();
})();