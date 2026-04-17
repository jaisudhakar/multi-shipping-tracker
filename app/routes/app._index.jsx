import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  Text,
  Button,
  InlineStack,
  Box,
  Badge,
  DataTable,
} from "@shopify/polaris";
import { authenticate, prisma } from "../shopify.server";

export async function loader({ request }) {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  const totalTrackings = await prisma.orderTracking.count({ where: { shop } });
  const totalOrders = await prisma.orderTracking.groupBy({
    by: ["orderId"],
    where: { shop },
  });

  const recentTrackings = await prisma.orderTracking.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return json({
    totalTrackings,
    totalOrders: totalOrders.length,
    recentTrackings,
  });
}

export default function Index() {
  const { totalTrackings, totalOrders, recentTrackings } = useLoaderData();

  const rows = recentTrackings.map(t => [
    <Text fontWeight="bold">{t.orderName}</Text>,
    <Badge tone="info">{t.carrier}</Badge>,
    t.trackingCode,
    t.trackingUrl
      ? <a href={t.trackingUrl} target="_blank" rel="noreferrer" style={{ color: "#2c6ecb" }}>Track →</a>
      : "—",
    t.note || "—",
    new Date(t.createdAt).toLocaleDateString("en-GB"),
  ]);

  return (
    <Page title="Multi Shipping Tracker">
      <Layout>
        {/* Stats */}
        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="200">
              <Text tone="subdued">Total Tracking Entries</Text>
              <Text variant="heading2xl" as="p">{totalTrackings}</Text>
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="200">
              <Text tone="subdued">Orders with Tracking</Text>
              <Text variant="heading2xl" as="p">{totalOrders}</Text>
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="200">
              <Text tone="subdued">Carriers Supported</Text>
              <Text variant="heading2xl" as="p">6+</Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        {/* Quick Actions */}
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">Quick Actions</Text>
              <InlineStack gap="300">
                <Button variant="primary" url="/app/orders">Manage Order Tracking</Button>
                <Button url="/app/orders/export">Export CSV</Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.Section>

        {/* Recent Trackings Table */}
        <Layout.Section>
          <Card padding="0">
            <Box padding="400">
              <Text variant="headingMd" as="h2">Recent Tracking Entries</Text>
            </Box>
            {recentTrackings.length === 0 ? (
              <Box padding="600">
                <Text tone="subdued" alignment="center">
                  No tracking entries yet. Go to Order Tracking to add one.
                </Text>
              </Box>
            ) : (
              <DataTable
                columnContentTypes={["text", "text", "text", "text", "text", "text"]}
                headings={["Order", "Carrier", "Tracking Code", "Track Link", "Note", "Added"]}
                rows={rows}
              />
            )}
          </Card>
        </Layout.Section>

        {/* Supported Carriers */}
        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text variant="headingMd" as="h2">Supported Carriers</Text>
              <InlineStack gap="200" wrap>
                {["DHL", "FedEx", "UPS", "Royal Mail", "India Post", "Delhivery", "Custom"].map(c => (
                  <Badge key={c} tone={c === "Custom" ? "warning" : "info"}>{c}</Badge>
                ))}
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
