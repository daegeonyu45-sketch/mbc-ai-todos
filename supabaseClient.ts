
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ydcirypsztjfauxavirx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Du4rRP7TilTVD3iDmcTJpA_R4x-zanz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
