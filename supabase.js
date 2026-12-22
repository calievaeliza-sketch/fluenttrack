const SUPABASE_URL = "https://rtwbiuakadtyhwqewvru.supabase.co/rest/v1/";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_oOodEsFitvbLGERib3ot9w_Sd68KZYC";

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
