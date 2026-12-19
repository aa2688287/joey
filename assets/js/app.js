(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const year = $("#year"); if (year) year.textContent = new Date().getFullYear();
  const regForm = $("#reg-form");
  if (regForm) regForm.addEventListener("submit", e => {
    e.preventDefault();
    const reg = $("#registration").value.trim().toUpperCase().replace(/\s+/g,"");
    if (!reg) return;
    location.href = "quote.html?registration=" + encodeURIComponent(reg);
  });
  const regInput = $("#registration");
  if (regInput) regInput.addEventListener("input", () => {
    const p = regInput.selectionStart;
    regInput.value = regInput.value.toUpperCase();
    try { regInput.setSelectionRange(p,p); } catch {}
  });
  const quoteReg = $("#quote-registration");
  if (quoteReg) {
    const q = new URLSearchParams(location.search).get("registration");
    if (q) quoteReg.value = q;
  }
  const cfg = window.GOSHORTY_CONFIG || {};
  const client = () => {
    if (!window.supabase || !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.startsWith("ADD_")) {
      throw new Error("The Supabase publishable key has not been added to assets/js/config.js yet.");
    }
    return window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  };
  const quote = $("#quote-form");
  if (quote) quote.addEventListener("submit", async e => {
    e.preventDefault();
    const status = $("#quote-status"), btn = quote.querySelector("button[type=submit]");
    status.textContent = "Preparing secure checkout…"; btn.disabled = true;
    try {
      const sb = client(), fd = new FormData(quote), data = Object.fromEntries(fd.entries());
      data.firstName = data.first_name;
      data.lastName = data.last_name;
      data.customerName = [data.first_name,data.last_name].filter(Boolean).join(" ");
      data.customerEmail = data.email;
      data.customerPhone = data.phone;
      data.address = [data.address,data.postcode].filter(Boolean).join(", ");
      data.dateOfBirth = data.date_of_birth;
      data.drivingLicenseNumber = data.driving_licence_number;
      data.vehicleMake = data.make;
      data.vehicleModel = data.model;
      data.vehicleYear = data.year;
      data.vehicleColour = data.colour;
      data.vehicleValue = data.vehicle_value;
      data.fuelType = data.fuel_type;
      data.coverStart = new Date(data.cover_start).toISOString();
      const {data:out,error} = await sb.functions.invoke(cfg.CHECKOUT_FUNCTION,{body:data});
      if (error) throw error;
      const url = out?.url || out?.checkout_url || out?.session_url;
      if (!url) throw new Error(out?.error || "Checkout link was not returned. Please contact support.");
      location.href = url;
    } catch(err) {
      status.textContent = err.message || "Unable to start checkout. Please try again.";
      btn.disabled = false;
    }
  });
  const sign = $("#signin-form");
  if (sign) sign.addEventListener("submit", async e => {
    e.preventDefault();
    const status = $("#signin-status"), btn = sign.querySelector("button[type=submit]");
    btn.disabled = true; status.textContent = "Signing you in…";
    try {
      const sb = client(), v = Object.fromEntries(new FormData(sign).entries());
      const {data,error} = await sb.functions.invoke(cfg.CUSTOMER_SIGN_IN_FUNCTION,{
        body:{email:v.email,postcode:v.postcode,dateOfBirth:v.date_of_birth}
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.verified !== true) throw new Error("We couldn’t match those details to a paid policy. Check your email, postcode and date of birth.");
      if (data?.session) {
        const {error:sessionError} = await sb.auth.setSession(data.session);
        if (sessionError) throw sessionError;
      } else if (data?.access_token && data?.refresh_token) {
        const {error:sessionError} = await sb.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
        if (sessionError) throw sessionError;
      } else {
        const {error:authError} = await sb.auth.signInWithPassword({email:v.email,password:v.password});
        if (authError) throw authError;
      }
      location.href = "dashboard.html";
    } catch(err) {
      status.textContent = err.message || "We couldn't sign you in. Check your details and try again.";
      btn.disabled = false;
    }
  });
  const forgot = $("#forgot-password");
  if (forgot) forgot.addEventListener("click",async e => {
    e.preventDefault();
    const email = sign.elements.email.value.trim(), status = $("#signin-status");
    if (!email) { status.textContent = "Enter your email address first."; return; }
    try {
      const sb = client();
      const {error} = await sb.auth.resetPasswordForEmail(email,{redirectTo:cfg.SITE_URL+"/auth/callback/?next=%2Fset-password%2F"});
      if (error) throw error;
      status.textContent = "If an account exists for that email, a password reset email has been sent.";
    } catch(err) { status.textContent = err.message; }
  });
})();