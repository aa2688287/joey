(() => {
 const cfg=window.GOSHORTY_CONFIG||{},$=s=>document.querySelector(s);
 const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
 let orders=[],currentRole="admin",currentEmail="";
 const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const money=p=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(Number(p||0)/100);
 const date=v=>v?new Date(v).toLocaleDateString("en-GB"):"—";
 async function api(action,customer,email){
  const {data:{session}}=await sb.auth.getSession();if(!session)throw new Error("Please sign in again.");
  const res=await fetch(cfg.SUPABASE_URL+"/functions/v1/admin-portal",{method:"POST",headers:{"Content-Type":"application/json","apikey":cfg.SUPABASE_ANON_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action,customer,email})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Admin request failed.");return data;
 }
 async function load(){
  const data=await api("list-orders");orders=data.orders||[];currentRole=data.role||"admin";currentEmail=data.email||"";$("#welcome-heading").textContent="Welcome";$("#welcome-email").textContent=currentEmail;$("#owner-admin-panel").hidden=currentRole!=="owner";if(currentRole==="owner")await loadAdmins();
  const now=Date.now(),live=orders.filter(o=>new Date(o.cover_end||0).getTime()>now&&!["cancelled","canceled","expired"].includes(String(o.status||"").toLowerCase()));
  $("#total").textContent=orders.length;$("#active").textContent=live.length;$("#expired").textContent=orders.length-live.length;render();
 }
 async function loadAdmins(){
  const data=await api("list-admins");const admins=data.admins||[];
  $("#admin-rows").innerHTML=admins.length?admins.map(a=>'<tr><td>'+esc(a.email)+'</td><td>'+esc(a.role)+'</td><td>'+date(a.created_at)+'</td><td>'+(a.role==="owner"?'Owner access': '<button type="button" class="secondary remove-admin" data-email="'+esc(a.email)+'">Remove access</button>')+'</td></tr>').join(""):'<tr><td colspan="4">No administrators found.</td></tr>';
 }
 function render(){
  const q=$("#search").value.trim().toLowerCase(),list=orders.filter(o=>[o.customer_name,o.customer_email,o.vehicle_registration,o.order_reference].some(v=>String(v||"").toLowerCase().includes(q)));
  $("#rows").innerHTML=list.length?list.map(o=>'<tr><td><strong>'+esc(o.customer_name)+'</strong><small>'+esc(o.customer_email)+'</small></td><td>'+esc([o.vehicle_make,o.vehicle_model].filter(Boolean).join(" "))+'<small>'+esc(o.vehicle_registration)+'</small></td><td>'+esc(o.plan)+'</td><td>'+money(o.amount_pence)+'</td><td class="paid">Paid</td><td>'+date(o.created_at)+'</td></tr>').join(""):'<tr><td colspan="6">No matching policies found.</td></tr>';
 }
 async function sessionCheck(){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){$("#login").hidden=false;$("#app").hidden=true;$("#signout").hidden=true;return;}
  try{await load();$("#login").hidden=true;$("#app").hidden=false;$("#signout").hidden=false;}
  catch(e){$("#login").hidden=false;$("#app").hidden=true;$("#login-msg").textContent=e.message;}
 }
 $("#login-form").addEventListener("submit",async e=>{
  e.preventDefault();const b=e.currentTarget.querySelector("button");b.disabled=true;$("#login-msg").textContent="Signing in…";
  try{const {error}=await sb.auth.signInWithPassword({email:$("#email").value.trim(),password:$("#password").value});if(error)throw error;await sessionCheck();}
  catch(err){$("#login-msg").textContent=err.message;}finally{b.disabled=false;}
 });
 $("#signout").addEventListener("click",async()=>{await sb.auth.signOut();location.reload();});
 $("#refresh").addEventListener("click",async()=>{try{await load();}catch(e){$("#login-msg").textContent=e.message;}});
 $("#password-reset-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const b=$("#send-password-reset"),msg=$("#password-reset-msg"),email=$("#reset-email").value.trim();
  b.disabled=true;msg.textContent="Checking account and sending password reset email…";
  try{
   const result=await api("send-password-reset",null,email);
   msg.textContent=result.message||"Password reset email sent.";
   $("#password-reset-form").reset();
  }catch(err){msg.textContent=err.message;}
  finally{b.disabled=false;}
 });

 $("#add-admin-form").addEventListener("submit",async e=>{
  e.preventDefault();const b=$("#add-admin-btn"),msg=$("#owner-admin-msg"),email=$("#new-admin-email").value.trim();
  b.disabled=true;msg.textContent="Adding administrator…";
  try{const result=await api("add-admin",null,email);msg.textContent=result.message||"Administrator added.";$("#add-admin-form").reset();await loadAdmins();}
  catch(err){msg.textContent=err.message;}finally{b.disabled=false;}
 });
 $("#admin-rows").addEventListener("click",async e=>{
  const b=e.target.closest(".remove-admin");if(!b)return;
  const email=b.dataset.email;if(!confirm("Remove all GoShorty admin portal access for "+email+"?"))return;
  b.disabled=true;$("#owner-admin-msg").textContent="Removing administrator access…";
  try{const result=await api("remove-admin",null,email);$("#owner-admin-msg").textContent=result.message||"Administrator access removed.";await loadAdmins();}
  catch(err){$("#owner-admin-msg").textContent=err.message;b.disabled=false;}
 });
 $("#search").addEventListener("input",render);
 $("#create-form").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,b=$("#create-btn"),msg=$("#create-msg");b.disabled=true;msg.textContent="Creating policy…";
  const v=id=>$("#"+id).value.trim();
  try{
   const price=Number(v("amount"));if(!Number.isFinite(price)||price<=0)throw new Error("Enter a valid policy amount.");
   const customer={
    title:v("title"),customerName:v("name"),customerEmail:v("customer-email"),customerPhone:v("phone"),
    dateOfBirth:v("dob"),occupation:v("occupation"),address:v("address"),drivingLicenseNumber:v("licence"),
    registration:v("reg"),vehicleMake:v("make"),vehicleModel:v("model"),vehicleYear:v("year"),
    vehicleColour:v("colour"),vehicleValue:Number(v("vehicle-value")),fuelType:v("fuel"),plan:v("plan"),amountPence:Math.round(price*100),
    coverStart:new Date(v("start")).toISOString()
   };
   const result=await api("create-free-order",customer);
   msg.textContent="Policy "+result.order.order_reference+" created for "+money(result.order.amount_pence)+". "+(result.emailSent?"Confirmation email sent.":(result.emailWarning||""));
   f.reset();await load();
  }catch(err){msg.textContent=err.message;}finally{b.disabled=false;}
 });
 sessionCheck();
})();