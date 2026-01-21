// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

// 🔐 Ambil dari Supabase Dashboard
const SUPABASE_URL = 'https://ovccmltwjouotcvsmqoj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_1mLam8YaVXAw8N9FhwnUCg_hkwZfkNR';


export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
