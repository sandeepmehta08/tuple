/** Turns PostgreSQL errors into messages a user can act on, without leaking passwords. */

/** Hides the password of any postgres:// URL inside a string. */
export function maskUri(text: string): string {
  return text.replace(/(postgres(?:ql)?:\/\/[^:/@\s]+):[^\s]*@/gi, "$1:****@");
}

export function isPostgresUri(uri: string): boolean {
  return /^postgres(ql)?:\/\//i.test(uri.trim());
}

export function describeSqlError(err: unknown): string {
  const e = err as { message?: string; code?: string; hint?: string } | undefined;
  const raw = maskUri(e?.message ?? String(err));
  const msg = raw.toLowerCase();

  switch (e?.code) {
    case "28P01":
    case "28000":
      return "Authentication failed. Check the username and password in the URL (special characters must be URL-encoded).";
    case "3D000":
      return "That database doesn't exist on this server. Check the name at the end of the URL.";
    case "42501":
      return "This database user doesn't have permission to read that table.";
    case "57014":
      return "The query took longer than 10 seconds and was stopped. Try a narrower question.";
    case "25006":
      return "Only read-only queries are allowed.";
    case "53300":
      return "The database has too many open connections. Try again in a minute.";
    case "ENOTFOUND":
    case "EAI_AGAIN":
      return "Couldn't find that database host. Check the hostname in the URL.";
    case "ECONNREFUSED":
    case "ETIMEDOUT":
    case "EHOSTUNREACH":
    case "ENETUNREACH":
      return "Couldn't reach the database. Check the host and port, and that it accepts connections from other computers.";
  }
  if (msg.includes("does not support ssl")) {
    return "This server doesn't support encrypted connections. Add ?sslmode=disable to the URL if you accept that.";
  }
  if (msg.includes("timeout expired") || msg.includes("connection terminated")) {
    return "Couldn't reach the database in time. Check the host and port, then try again.";
  }
  // SQL mistakes: the server's own message (and hint) lets the model fix its query
  return e?.hint ? `${raw} (${maskUri(e.hint)})` : raw;
}
