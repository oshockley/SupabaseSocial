import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://qrqmpmakaxxkdecfidpo.supabase.co';  // Put your URL here
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycW1wbWFrYXh4a2RlY2ZpZHBvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5NTMzMTEsImV4cCI6MjA4NDUyOTMxMX0.tH9bcf-_TyKHnpAAjliZt9whqkeZzmIHQCVwaCpasN0';  // Put your anon key here

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});