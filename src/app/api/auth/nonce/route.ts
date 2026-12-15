import { post, reply } from "@/lib/server/api";
import { issueNonce, sha256 } from "@/lib/server/session";
import { googleClientId } from "@/lib/server/supabase";

/** What the Google button needs. The page gets the nonce's hash; the nonce itself stays in an httpOnly cookie. */
export const POST = post(async () => reply({ clientId: googleClientId, nonce: sha256(await issueNonce()) }));
