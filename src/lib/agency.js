import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// O perfil da agência fica nos metadados da conta (user_metadata.agency).
// Assim não precisa mudar o banco para a demo.
export function readAgency(user) {
  return user?.user_metadata?.agency || null;
}

export async function saveAgency(agency) {
  const { error } = await supabase.auth.updateUser({ data: { agency } });
  if (error) throw error;
}

export function useAgency() {
  const [agency, setAgency] = useState(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAgency(readAgency(data.user)));
  }, []);
  return agency;
}
