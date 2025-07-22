# Orders API Documentation

## Overview
The Orders API provides functionality to manage payment orders in the Moratab system. It includes endpoints for creating, retrieving, and automatically generating orders for upcoming payments.

## Endpoints

### GET /api/orders
Returns all orders with populated payment and contract details.

**Response:**
```json
[
  {
    "_id": "order_id",
    "payment": {
      "_id": "payment_id",
      "contract": {
        "_id": "contract_id",
        "client": "Client Name",
        "unit": {
          "_id": "unit_id",
          "property": {
            "_id": "property_id",
            "name": "Property Name"
          },
          "position": {
            "number": 101,
            "floor": 1
          }
        }
      },
      "due": {
        "date": "2023-12-31",
        "amount": 1000
      },
      "paid": null
    },
    "date": "2023-12-28"
  }
]
```

### GET /api/orders/:id
Returns a specific order by ID with populated payment and contract details.

**Response:**
Same structure as the GET /api/orders endpoint but for a single order.

### POST /api/orders
Creates a new order.

**Request Body:**
```json
{
  "payment": "payment_id",
  "date": "2023-12-28"
}
```

**Response:**
The created order object.

### GET /api/orders/poll
Checks for payments that are due within the next 3 days and creates orders for them if they don't already have an order.

**Response:**
```json
{
  "message": "Created 2 new orders",
  "orders": [
    {
      "_id": "order_id_1",
      "payment": "payment_id_1",
      "date": "2023-12-28"
    },
    {
      "_id": "order_id_2",
      "payment": "payment_id_2",
      "date": "2023-12-28"
    }
  ]
}
```

## Automatic Polling
The system includes a script (`scripts/pollOrders.js`) that can be run periodically to automatically check for payments that need orders. This script calls the `/api/orders/poll` endpoint.

### Running the Script
To run the script manually:

```bash
node scripts/pollOrders.js
```

### Setting Up Automatic Polling
You can set up a cron job or scheduled task to run this script periodically. For example, to run it daily at midnight:

```bash
0 0 * * * cd /path/to/moratab/server && node scripts/pollOrders.js
```

## Home Page Integration
The home page displays orders in three sections:

1. **Due** - Orders for payments due today or within the next 3 days
2. **Upcoming** - Orders for payments due more than 3 days in the future
3. **Overdue** - Orders for payments that are past due

Each section allows users to mark payments as paid, which updates the payment record and refreshes the orders list.