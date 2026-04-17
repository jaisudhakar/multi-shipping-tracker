import { json, redirect } from "@remix-run/node";
import { useLoaderData, useActionData, useNavigation, Form, useSearchParams } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  InlineStack,
  Text,
  Button,
  Select,
  TextField,
  Banner,
  DataTable,
  Badge,
  Divider,
  Box,
  Modal,
  ButtonGroup,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { authenticate, prisma } from "../shopify.server";

const CARRIERS = [
  { label: "Select a carrier...", value: "" },
  { label: "DHL", value: "DHL" },
  { label: "FedEx", value: "FedEx" },
  { label: "UPS", value: "UPS" },
  { label: "Royal Mail", value: "Royal Mail" },
  { label: "India Post", value: "India Post" },
  { label: "Delhivery", value: "Delhivery" },
  { label: "Custom / Manual Entry", value: "Custom" },
];

const TRACKING_URLS = {
  DHL: (code) => `https://www.dhl.com/en/express/tracking.html?AWB=${code}`,
  FedEx: (code) => `https://www.fedex.com/fedextrack/?trknbr=${code}`,
  UPS: (code) => `https://www.ups.com/track?tracknum=${code}`,
  "Royal Mail": (code) => `https://www.royalmail.com/track-your-item#/tracking-results/${code}`,
  "India Post": (code) => `https://www.indiapost.gov.in/_layouts/15/DOP.Portal.Tracking/TrackConsignment.aspx`,
  Delhivery: (code) => `https://www.delhivery.com/track/package/${code}`,
};

export async function loader({ request, params }) {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const rawOrderId = params.orderId;
  const orderId = `gid://shopify/Order/${rawOrderId}`;

  const trackings = await prisma.orderTracking.findMany({
    where: { shop, orderId },
    orderBy: { createdAt: "desc" },
  });

  return json({ trackings, orderId, rawOrderId });
}

export async function action({ request, params }) {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const rawOrderId = params.orderId;
  const orderId = `gid://shopify/Order/${rawOrderId}`;

  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "add") {
    const carrier = formData.get("carrier");
    const trackingCode = formData.get("trackingCode");
    const customCarrier = formData.get("customCarrier");
    const note = formData.get("note");
    const orderName = formData.get("orderName");

    if (!carrier || !trackingCode) {
      return json({ error: "Carrier and tracking code are required." }, { status: 400 });
    }

    const finalCarrier = carrier === "Custom" ? (customCarrier || "Custom") : carrier;
    const trackingUrl = TRACKING_URLS[finalCarrier]
      ? TRACKING_URLS[finalCarrier](trackingCode)
      : null;

    await prisma.orderTracking.create({
      data: {
        shop,
        orderId,
        orderName: orderName || `#${rawOrderId}`,
        carrier: finalCarrier,
        trackingCode,
        trackingUrl,
        note,
      },
    });

    return json({ success: "Tracking entry added successfully." });
  }

  if (intent === "delete") {
    const trackingId = parseInt(formData.get("trackingId"));
    await prisma.orderTracking.delete({ where: { id: trackingId } });
    return json({ success: "Tracking entry removed." });
  }

  return json({ error: "Unknown action." }, { status: 400 });
}

export default function OrderDetailPage() {
  const { trackings, orderId, rawOrderId } = useLoaderData();
  const actionData = useActionData();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const orderName = searchParams.get("name") || `#${rawOrderId}`;

  const isSubmitting = navigation.state === "submitting";

  const [carrier, setCarrier] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [customCarrier, setCustomCarrier] = useState("");
  const [note, setNote] = useState("");
  const [deleteId, setDeleteId] = useState(null);

  const handleCarrierChange = useCallback((val) => {
    setCarrier(val);
    if (val !== "Custom") setCustomCarrier("");
  }, []);

  const rows = trackings.map((t) => [
    <Badge tone="info">{t.carrier}</Badge>,
    t.trackingCode,
    t.trackingUrl ? (
      <a href={t.trackingUrl} target="_blank" rel="noreferrer" style={{ color: "#2c6ecb" }}>
        Track →
      </a>
    ) : "—",
    t.note || "—",
    new Date(t.createdAt).toLocaleDateString(),
    <Form method="post">
      <input type="hidden" name="intent" value="delete" />
      <input type="hidden" name="trackingId" value={t.id} />
      <Button submit size="slim" tone="critical" variant="plain">Remove</Button>
    </Form>,
  ]);

  return (
    <Page
      title={`Tracking for ${orderName}`}
      backAction={{ content: "Orders", url: "/app/orders" }}
    >
      <Layout>
        {actionData?.success && (
          <Layout.Section>
            <Banner tone="success" title={actionData.success} />
          </Layout.Section>
        )}
        {actionData?.error && (
          <Layout.Section>
            <Banner tone="critical" title={actionData.error} />
          </Layout.Section>
        )}

        {/* Add Tracking Form */}
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">Add New Tracking Entry</Text>
              <Form method="post">
                <input type="hidden" name="intent" value="add" />
                <input type="hidden" name="orderName" value={orderName} />
                <BlockStack gap="400">
                  <Select
                    label="Shipping Carrier"
                    options={CARRIERS}
                    value={carrier}
                    onChange={handleCarrierChange}
                    name="carrier"
                  />

                  {carrier === "Custom" && (
                    <TextField
                      label="Custom Carrier Name"
                      name="customCarrier"
                      value={customCarrier}
                      onChange={setCustomCarrier}
                      placeholder="e.g. Local Courier, BlueDart..."
                      autoComplete="off"
                    />
                  )}

                  <TextField
                    label="Tracking Code"
                    name="trackingCode"
                    value={trackingCode}
                    onChange={setTrackingCode}
                    placeholder="Enter tracking number..."
                    autoComplete="off"
                  />

                  <TextField
                    label="Note (optional)"
                    name="note"
                    value={note}
                    onChange={setNote}
                    placeholder="e.g. Parcel 1 of 2, Fragile items..."
                    autoComplete="off"
                    multiline={2}
                  />

                  <InlineStack>
                    <Button
                      submit
                      variant="primary"
                      loading={isSubmitting}
                      disabled={!carrier || !trackingCode}
                    >
                      Add Tracking Entry
                    </Button>
                  </InlineStack>
                </BlockStack>
              </Form>
            </BlockStack>
          </Card>
        </Layout.Section>

        {/* Existing Trackings */}
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between">
                <Text variant="headingMd" as="h2">
                  Tracking Entries ({trackings.length})
                </Text>
              </InlineStack>

              {trackings.length === 0 ? (
                <Box padding="600" background="bg-surface-secondary" borderRadius="200">
                  <BlockStack gap="200" align="center">
                    <Text tone="subdued" alignment="center">
                      No tracking entries yet for this order. Add one above.
                    </Text>
                  </BlockStack>
                </Box>
              ) : (
                <DataTable
                  columnContentTypes={["text", "text", "text", "text", "text", "text"]}
                  headings={["Carrier", "Tracking Code", "Track Link", "Note", "Added On", "Action"]}
                  rows={rows}
                />
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        {/* Carrier Tracking URL Info */}
        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text variant="headingMd" as="h2">Supported Carriers & Tracking URLs</Text>
              <Text tone="subdued">Tracking links are automatically generated for these carriers:</Text>
              <BlockStack gap="200">
                {[
                  { carrier: "DHL", url: "dhl.com" },
                  { carrier: "FedEx", url: "fedex.com" },
                  { carrier: "UPS", url: "ups.com" },
                  { carrier: "Royal Mail", url: "royalmail.com" },
                  { carrier: "Delhivery", url: "delhivery.com" },
                  { carrier: "India Post", url: "indiapost.gov.in" },
                ].map((c) => (
                  <InlineStack key={c.carrier} gap="300">
                    <Badge>{c.carrier}</Badge>
                    <Text tone="subdued">{c.url}</Text>
                  </InlineStack>
                ))}
                <InlineStack gap="300">
                  <Badge tone="warning">Custom</Badge>
                  <Text tone="subdued">Manual carrier — no auto link generated</Text>
                </InlineStack>
              </BlockStack>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
