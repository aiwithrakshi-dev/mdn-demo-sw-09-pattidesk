<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Simulated Tally retry

A controlled failed sync row for the QA order was explicitly injected into the existing QA sync in the managed demo database, then retried through the Accounts API. Readback shows failed → synced and attempts 1 → 2. The API explicitly reports liveBridge:false. No external accounting connection was attempted.

```json
{
  "before": {
    "id": "b6ef7276-0cec-4074-90f7-03e45d8a315d",
    "distributorId": "demo-sri-manjunatha",
    "orderId": "0c3e4e3a-a17f-4590-bcd7-ab698158bc17",
    "voucherType": "Sales Order",
    "status": "failed",
    "attempts": 1,
    "responseSummary": "QA demo: simulated Tally unavailable; no external connection attempted",
    "createdAt": "2026-12-04T09:00:35.000Z",
    "updatedAt": "2026-12-04T09:12:33.000Z"
  },
  "after": {
    "id": "b6ef7276-0cec-4074-90f7-03e45d8a315d",
    "distributorId": "demo-sri-manjunatha",
    "orderId": "0c3e4e3a-a17f-4590-bcd7-ab698158bc17",
    "voucherType": "Sales Order",
    "status": "synced",
    "attempts": 2,
    "responseSummary": "Simulated Tally bridge accepted the sales order",
    "createdAt": "2026-12-04T09:00:35.000Z",
    "updatedAt": "2026-12-04T09:12:35.000Z"
  },
  "liveBridge": false,
  "scope": "Controlled QA fixture, not a WebSocket bridge or real Tally voucher"
}
```
