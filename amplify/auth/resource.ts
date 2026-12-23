import { defineAuth } from "@aws-amplify/backend";

/**
 * Owner sign-in via email for Shop Day Board.
 * Each authenticated shop owner accesses only their own shop records.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
});
