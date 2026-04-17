import { json } from "@remix-run/node";
import { prisma } from "../shopify.server";

// Public API endpoint - returns tracking data for a given order
// Used by theme extensions or external integrations
export async function loader({ request }) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get("orderId");
  const shop = url.searchParams.get("shop");

  if (!orderId || !shop) {
    return json({ error: "orderId and shop are required" }, { status: 400 });
  }

  const fullOrderId = orderId.startsWith("gid://")
    ? orderId
    : `gid://shopify/Order/${orderId}`;

  const trackings = await prisma.orderTracking.findMany({
    where: { shop, orderId: fullOrderId },
    select: {
      carrier: true,
      trackingCode: true,
      trackingUrl: true,
      note: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return json({ trackings }, {
    headers: {
      "Access-Control-Allow-Origin": "*",
    },
  });
}
