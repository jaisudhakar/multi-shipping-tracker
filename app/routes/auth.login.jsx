import { useState } from "react";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import { json, redirect } from "@remix-run/node";
import { login } from "../../app/shopify.server";

export async function loader({ request }) {
  const errors = {};
  return json({ errors, polarisVersion: "13" });
}

export async function action({ request }) {
  const errors = {};
  const formData = await request.formData();
  const shop = formData.get("shop");

  if (!shop) {
    errors.shop = "Shop is required";
    return json({ errors });
  }

  return redirect(await login(request));
}

export default function Auth() {
  const loaderData = useLoaderData();
  const actionData = useActionData();
  const [shop, setShop] = useState("");

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "#f4f6f8" }}>
      <div style={{ background: "white", padding: "40px", borderRadius: "8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", width: "400px" }}>
        <h1 style={{ marginBottom: "24px", fontSize: "24px" }}>Multi Shipping Tracker</h1>
        <Form method="post">
          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", marginBottom: "6px", fontWeight: "500" }}>Shop domain</label>
            <input
              type="text"
              name="shop"
              value={shop}
              onChange={(e) => setShop(e.target.value)}
              placeholder="your-store.myshopify.com"
              style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: "4px", fontSize: "14px" }}
            />
            {actionData?.errors?.shop && (
              <p style={{ color: "red", marginTop: "4px", fontSize: "12px" }}>{actionData.errors.shop}</p>
            )}
          </div>
          <button
            type="submit"
            style={{ width: "100%", padding: "10px", background: "#008060", color: "white", border: "none", borderRadius: "4px", fontSize: "14px", cursor: "pointer" }}
          >
            Log in
          </button>
        </Form>
      </div>
    </div>
  );
}
