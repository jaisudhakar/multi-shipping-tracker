import { json } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  IndexTable,
  Text,
  Badge,
  Button,
  BlockStack,
  EmptyState,
  TextField,
  InlineStack,
  Link,
} from "@shopify/polaris";
import { useState } from "react";
import { authenticate, prisma } from "../shopify.server";

export async function loader({ request }) {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;

  const response = await admin.graphql(`
    query getOrders($first: Int!) {
      orders(first: $first, sortKey: CREATED_AT, reverse: true) {
        edges {
          node {
            id
            name
            email
            createdAt
            displayFulfillmentStatus
            currentTotalPriceSet {
              shopMoney { amount currencyCode }
            }
            lineItems(first: 3) {
              edges { node { title } }
            }
          }
        }
      }
    }
  `, { variables: { first: 50 } });

  const data = await response.json();
  const orders = data.data.orders.edges.map(({ node }) => ({
    id: node.id,
    name: node.name,
    email: node.email,
    createdAt: node.createdAt,
    fulfillmentStatus: node.displayFulfillmentStatus,
    totalPrice: node.currentTotalPriceSet?.shopMoney?.amount,
    currency: node.currentTotalPriceSet?.shopMoney?.currencyCode,
    items: node.lineItems.edges.map(e => e.node.title).join(", "),
  }));

  const trackingCounts = await prisma.orderTracking.groupBy({
    by: ["orderId"],
    where: { shop },
    _count: { orderId: true },
  });

  const trackingMap = {};
  trackingCounts.forEach(t => { trackingMap[t.orderId] = t._count.orderId; });

  return json({ orders, trackingMap });
}

export default function OrdersPage() {
  const { orders, trackingMap } = useLoaderData();
  const navigate = useNavigate();
  const [queryValue, setQueryValue] = useState("");

  const filteredOrders = orders.filter(order =>
    order.name.toLowerCase().includes(queryValue.toLowerCase()) ||
    (order.email || "").toLowerCase().includes(queryValue.toLowerCase())
  );

  const statusBadgeTone = (status) => {
    const map = {
      FULFILLED: "success",
      UNFULFILLED: "attention",
      PARTIALLY_FULFILLED: "warning",
      IN_PROGRESS: "info",
    };
    return map[status] || "default";
  };

  return (
    <Page
      title="Order Tracking"
      subtitle="Select an order to add or manage multiple tracking codes"
      secondaryActions={[{ content: "Export CSV", url: "/app/orders/export", external: false }]}
    >
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <div style={{ padding: "16px 16px 8px" }}>
              <TextField
                labelHidden
                label="Search"
                placeholder="Search by order number or email..."
                value={queryValue}
                onChange={setQueryValue}
                autoComplete="off"
                clearButton
                onClearButtonClick={() => setQueryValue("")}
              />
            </div>

            {filteredOrders.length === 0 ? (
              <div style={{ padding: "40px" }}>
                <EmptyState
                  heading="No orders found"
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>Try adjusting your search.</p>
                </EmptyState>
              </div>
            ) : (
              <IndexTable
                resourceName={{ singular: "order", plural: "orders" }}
                itemCount={filteredOrders.length}
                headings={[
                  { title: "Order" },
                  { title: "Date" },
                  { title: "Customer" },
                  { title: "Items" },
                  { title: "Total" },
                  { title: "Fulfillment" },
                  { title: "Trackings" },
                  { title: "" },
                ]}
                selectable={false}
              >
                {filteredOrders.map((order, index) => {
                  const rawId = order.id.replace("gid://shopify/Order/", "");
                  const trackingCount = trackingMap[order.id] || 0;
                  return (
                    <IndexTable.Row id={order.id} key={order.id} position={index}>
                      <IndexTable.Cell>
                        <Text fontWeight="bold">{order.name}</Text>
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        {new Date(order.createdAt).toLocaleDateString("en-GB")}
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        <Text tone="subdued">{order.email || "—"}</Text>
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        <Text tone="subdued">{order.items || "—"}</Text>
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        {order.currency} {parseFloat(order.totalPrice || 0).toFixed(2)}
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        <Badge tone={statusBadgeTone(order.fulfillmentStatus)}>
                          {(order.fulfillmentStatus || "").replace(/_/g, " ")}
                        </Badge>
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        <Badge tone={trackingCount > 0 ? "success" : "default"}>
                          {trackingCount} tracking{trackingCount !== 1 ? "s" : ""}
                        </Badge>
                      </IndexTable.Cell>
                      <IndexTable.Cell>
                        <Button
                          size="slim"
                          onClick={() =>
                            navigate(`/app/orders/${rawId}?name=${encodeURIComponent(order.name)}`)
                          }
                        >
                          Manage
                        </Button>
                      </IndexTable.Cell>
                    </IndexTable.Row>
                  );
                })}
              </IndexTable>
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
