import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Supabase publishable keys and the project URL are public client configuration.
// Keep privileged keys such as service_role and sb_secret out of the mobile app.
const supabaseUrl = 'https://dhcjbksrmwfxgbfnadwd.supabase.co';
const supabasePublishableKey = 'sb_publishable_KQea4uvbu0F0kAmgO38Oog_7ey3dZwg';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const daylightApiUrl = 'https://daylight-next.vercel.app';

