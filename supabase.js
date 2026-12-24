const SUPABASE_URL =
    "https://rtwbiuakadtyhwqewvru.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_oOodEsFitvbLGERib3ot9w_Sd68KZYC";

if (!window.supabaseClient) {

    window.supabaseClient =
        window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_KEY
        );
}
