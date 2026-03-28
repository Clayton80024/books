import { init } from "@instantdb/admin";
import schema from "@/instant.schema";

export function getAdminDb() {
  const appId = process.env.NEXT_PUBLIC_INSTANT_APP_ID;
  const adminToken = process.env.INSTANT_ADMIN_TOKEN;
  if (!appId || !adminToken) return null;
  return init({ appId, adminToken, schema });
}
