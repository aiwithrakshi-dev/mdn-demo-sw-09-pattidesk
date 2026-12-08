<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Feature audit evidence

27/27 selected API checks passed. This is partial verification, not a full Section 16 acceptance pass. Tests create clearly labelled QA demo records in the shared managed database. The controlled Tally case explicitly injects a simulated failure; no external accounting traffic is sent.

## PASS · Login owner

```json
{
  "role": "owner"
}
```

## PASS · Login desk

```json
{
  "role": "order_desk"
}
```

## PASS · Login delivery

```json
{
  "role": "delivery_manager"
}
```

## PASS · Login sales

```json
{
  "role": "salesman"
}
```

## PASS · Login accounts

```json
{
  "role": "accounts"
}
```

## PASS · Login mysuru

```json
{
  "role": "owner"
}
```

## PASS · Login admin

```json
{
  "role": "platform_admin"
}
```

## PASS · Public three-line sample totals

```json
{
  "shopName": "Basaveshwar Nagar Stores 1",
  "status": "awaiting_confirmation",
  "totalPaise": 89202,
  "lines": [
    {
      "skuName": "Surya Gold sunflower oil 1 L",
      "quantity": 2,
      "unit": "case",
      "packSize": "1 L",
      "pricePaise": 21870,
      "lineTotalPaise": 43740,
      "confidence": "medium",
      "status": "ok"
    },
    {
      "skuName": "Kaveri sugar 1 kg",
      "quantity": 5,
      "unit": "kg",
      "packSize": "1 kg",
      "pricePaise": 3848,
      "lineTotalPaise": 19240,
      "confidence": "high",
      "status": "ok"
    },
    {
      "skuName": "Nandi biscuits 500 g",
      "quantity": 1,
      "unit": "case",
      "packSize": "500 g",
      "pricePaise": 26222,
      "lineTotalPaise": 26222,
      "confidence": "medium",
      "status": "ok"
    }
  ]
}
```

## PASS · Salesman retailer beat isolation

```json
{
  "count": 41
}
```

## PASS · Accounts cannot mutate orders

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Use the platform admin endpoint for this account"
  }
}
```

## PASS · Admin cannot use business tenant fallback

```json
{
  "distributors": 2
}
```

## PASS · Second tenant cannot read first tenant order

```json
{
  "status": 404
}
```

## PASS · Create retailer and read it back

```json
{
  "id": "e5215acf-f83c-48cf-9d50-7850c34e9f4e"
}
```

## PASS · Fixture creates an unconfirmed persisted order

```json
{
  "id": "0c3e4e3a-a17f-4590-bcd7-ab698158bc17",
  "status": "awaiting_confirmation"
}
```

## PASS · Desk cannot confirm without shop reply

```json
{
  "error": {
    "code": "SHOP_CONFIRMATION_REQUIRED",
    "message": "Only an explicit shop reply from the simulator can confirm this order"
  }
}
```

## PASS · Request confirmation produces outbound itemised slip

```json
{
  "status": "awaiting_confirmation"
}
```

## PASS · Explicit shop confirmation persists event

```json
{
  "status": "confirmed",
  "totalPaise": 85901
}
```

## PASS · Plan unassigned confirmed orders into a run

```json
{
  "runId": "3299de09-2863-462a-9c6c-d59daf03ee7a",
  "stops": 1
}
```

## PASS · Run load/start and per-stop partial-delivery reason

```json
{
  "runId": "3299de09-2863-462a-9c6c-d59daf03ee7a",
  "stopId": "f4c7df50-7aa1-4d1e-b818-2d1f349ae10f",
  "status": "partly",
  "reason": "QA demo: one packet returned",
  "retest": "Read back persisted outcome; initial assertion expected order enum partly_delivered instead of stop enum partly. Load/start and missing-reason checks succeeded in the original run."
}
```

## PASS · Human review approves alias; next order matches and money recomputes

```json
{
  "alias": "auditbhjgdheifcahj",
  "quantity": 2,
  "totalPaise": 7216
}
```

## PASS · STOP persists and suppresses later outbound

```json
{
  "outboundUnchanged": 5
}
```

## PASS · Price edit rejects wrong step-up password

```json
{
  "status": 403
}
```

## PASS · Single-use invite and reset persist for QA member

```json
{
  "inviteSingleUse": true,
  "resetSingleUse": true,
  "sixthFailureLocks": true
}
```

## PASS · Delivery slip is actual PDF

```json
{
  "bytes": 2113
}
```

## PASS · Sample run documents are actual PDFs

```json
{
  "runId": "3299de09-2863-462a-9c6c-d59daf03ee7a"
}
```

## PASS · Persisted Tally log export

```json
{
  "rows": 1,
  "mode": "simulated"
}
```

## PASS · Simulated Tally failure/retry persists as Accounts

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

All-controls crawling, every-role endpoint matrix, 40 real audio fixtures, complete historical money/confirmation audit, cut-offs, substitutions, durable jobs and live bridges remain unverified or unimplemented. Restart persistence is separately recorded in TEST_REPORT.md.

## Separate selected restart proof

Selected order, lines, event count, consent, run stops, approved learned alias and simulated Tally records survived a controlled managed-server restart; the PDF endpoint still works. The local film manifest SHA is unchanged, which is not proof of a database videos catalogue. See docs/RESTART_PERSISTENCE.json. The 27-check selected API count is unchanged.
