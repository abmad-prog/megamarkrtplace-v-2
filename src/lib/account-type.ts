import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

export type AccountType = "individual";

export interface MyAccount {
  id: string;
  accountType: AccountType;
  displayName: string;
}

export interface MyAccountState {
  account: MyAccount | null;
  accountId: string | null;
  accountType: AccountType | null;
  isLoading: boolean;
}

/**
 * The single account of the signed-in user.
 * One user has one account and one account type.
 * @returns The account state and loading flag.
 */
export function useMyAccount(): MyAccountState {
  const { userId } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["my-account", userId],
    queryFn: async (): Promise<MyAccount | null> => {
      if (userId === null) { return null; }
      const { data: rows, error } = await supabase
        .from("account_members")
        .select("account_id, accounts(id, account_type, display_name)")
        .eq("user_id", userId)
        .limit(1);
      if (error !== null) { throw new Error(error.message); }
      const row = (rows ?? [])[0];
      const acc = row?.accounts;
      if (acc === null || acc === undefined) {return null;}
      return {
        id: acc.id,
        accountType: "individual",
        displayName: acc.display_name,
      };
    },
    enabled: userId !== null,
    staleTime: 60_000,
  });

  return {
    account: data ?? null,
    accountId: data?.id ?? null,
    accountType: data?.accountType ?? null,
    isLoading,
  };
}
