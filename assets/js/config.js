/* GoShorty frontend configuration.
   The Supabase project URL is the existing GoShorty project.
   Add the project's publishable/anon key below in Supabase project settings.
   Never put a service_role or secret key in this public file. */
window.GOSHORTY_CONFIG = {
  SUPABASE_URL: "https://koaseuqmbelvxuzrvwnv.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_xrYJCCtbkxaKH8L2ZXjozA_QXqCtAvg",
  SITE_URL: "https://goshortyy.netlify.app",
  CHECKOUT_FUNCTION: "create-checkout-session",
  CUSTOMER_SIGN_IN_FUNCTION: "customer-sign-in"
};