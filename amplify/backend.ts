import { defineBackend } from "@aws-amplify/backend";
import { auth } from "./auth/resource";
import { data } from "./data/resource";

/**
 * AWS Amplify Gen 2 backend definition for Shop Day Board.
 * Configures owner authentication and row-level-secured Amplify Data models.
 */
export const backend = defineBackend({
  auth,
  data,
});
