import { authenticate, prisma } from "../shopify.server";

export async function loader({ request }) {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  const trackings = await prisma.orderTracking.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });

  const csv = [
    ["Order Name", "Order ID", "Carrier", "Tracking Code", "Tracking URL", "Note", "Created At"].join(","),
    ...trackings.map(t =>
      [
        t.orderName,
        t.orderId.replace("gid://shopify/Order/", ""),
        t.carrier,
        t.trackingCode,
        t.trackingUrl || "",
        `"${(t.note || "").replace(/"/g, '""')}"`,
        new Date(t.createdAt).toISOString(),
      ].join(",")
    ),
  ].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="tracking-export-${Date.now()}.csv"`,
    },
  });
}
