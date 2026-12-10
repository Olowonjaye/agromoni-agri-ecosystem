import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export const SUPABASE_URL = "https://gptwjuxzdejqwtskmkol.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdwdHdqdXh6ZGVqcXd0c2tta29sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MzkwODksImV4cCI6MjExMjMxNTA4OX0.nElK31r41Fdzev8aySd8P1Zx9YHX8K03yRDOrjL-Fnc";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);