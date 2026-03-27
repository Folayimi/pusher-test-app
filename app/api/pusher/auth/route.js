// app/api/pusher/auth/route.js
import { NextResponse } from "next/server";
import Pusher from "pusher";

const pusher = new Pusher({
  appId: process.env.NEXT_PUBLIC_PUSHER_APP_ID,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY,
  secret: process.env.NEXT_PUBLIC_PUSHER_SECRET,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
  useTLS: true,
});

export async function POST(request) {
  try {
    // Get the raw body - Pusher sends URL-encoded form data
    const rawBody = await request.text();
    const params = new URLSearchParams(rawBody);

    const socket_id = params.get("socket_id");
    const channel_name = params.get("channel_name");

    console.log("Socket ID:", socket_id);
    console.log("Channel Name:", channel_name);

    if (!socket_id || !channel_name) {
      return NextResponse.json(
        { error: "Missing socket_id or channel_name" },
        { status: 400 },
      );
    }

    // For private channels - USE authorizeChannel (not authenticate)
    if (channel_name.startsWith("private-")) {
      // This is the CORRECT method for private channels
      const auth = pusher.authorizeChannel(socket_id, channel_name);
      console.log("Auth response:", auth);
      return NextResponse.json(auth);
    }

    // For presence channels
    if (channel_name.startsWith("presence-")) {
      const presenceData = {
        user_id: socket_id, // Use actual user ID in production
        user_info: {
          name: "User Name",
          // Add any other user info
        },
      };
      const auth = pusher.authorizeChannel(
        socket_id,
        channel_name,
        presenceData,
      );
      return NextResponse.json(auth);
    }

    // Public channels don't need auth
    return NextResponse.json({});
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { error: "Authentication failed", details: error.message },
      { status: 500 },
    );
  }
}

// Handle CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
