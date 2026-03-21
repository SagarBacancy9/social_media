const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const;

export function getEnv() {
  required.forEach((key) => {
    if (!process.env[key]) {
      console.warn(`${key} is not set`); // warn but don't crash to ease onboarding
    }
  });

  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
    supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "",
    jobsSecret: process.env.JOBS_SECRET || "",
    shortlinkSalt: process.env.SHORTLINK_SALT || "",
  };
}
