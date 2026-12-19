// Ambient types for the Deno runtime and npm: specifiers, for the type-aware linter.
declare module "npm:@supabase/supabase-js@2" {
  export * from "@supabase/supabase-js";
}

declare module "npm:zod@4.6.7" {
  export * from "zod";
}

interface DenoRuntime {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (name: string) => string | undefined };
}

declare const Deno: DenoRuntime;
