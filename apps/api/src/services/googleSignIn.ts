import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env";

/** The parts of a Google account Tuple uses. */
export interface GoogleProfile {
  /** Google's permanent id for the account. Emails can change, this can't. */
  id: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

const client = new OAuth2Client();

export const googleSignIn = {
  /** Checks Google's signature, that the token was made for this app, and its expiry. Throws if any is wrong. */
  async verify(credential: string): Promise<GoogleProfile> {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email) throw new Error("Google token has no account id or email");
    return { id: p.sub, email: p.email, emailVerified: p.email_verified === true, name: p.name };
  },
};
