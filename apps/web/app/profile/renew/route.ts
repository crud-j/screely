import { exchangeTokens } from "../../_identity/provider";
import {
  clearSession,
  readSession,
  writeSession,
} from "../../_identity/session";

const noStore = { "Cache-Control": "private, no-store" };

function sendTo(path: "/profile" | "/sign-in") {
  return new Response(null, {
    status: 307,
    headers: { ...noStore, Location: path },
  });
}

export async function GET() {
  const { accessToken, refreshToken } = await readSession();
  if (accessToken || !refreshToken) {
    return sendTo(accessToken ? "/profile" : "/sign-in");
  }

  const session = await exchangeTokens("refresh_token", {
    refresh_token: refreshToken,
  });
  if (session.status === "unavailable") {
    return new Response(
      "Your session could not be renewed. Refresh to try again.",
      {
        status: 503,
        headers: noStore,
      },
    );
  }

  if (session.status === "invalid") {
    await clearSession();
    return sendTo("/sign-in");
  }

  await writeSession(session.data);
  return sendTo("/profile");
}
