# Setting Up External Cron Job for Order Polling

This document provides instructions on how to set up an external cron job to poll for payments that need orders.

## Overview

The application needs to regularly check for payments that are due within the next 3 days and create orders for them. This was previously handled by an internal cron job, but has been moved to an external cron job for better control and reliability.

## Polling Endpoint

The endpoint that needs to be called is:

```
GET http://your-server-address:3030/api/orders/poll
```

This endpoint:
1. Finds payments due in the next 3 days that don't have orders yet
2. Creates new orders for these payments
3. Returns a summary of the created orders

## Setting Up a Cron Job

### Using crontab (Linux/Unix/macOS)

1. Open your crontab file:
   ```
   crontab -e
   ```

2. Add a line to run the job daily at midnight:
   ```
   0 0 * * * curl http://your-server-address:3030/api/orders/poll
   ```
   
   Or to use the provided script (if you have Node.js installed on the server):
   ```
   0 0 * * * cd /path/to/moratab/server && node scripts/pollOrders.js
   ```

### Using Task Scheduler (Windows)

1. Open Task Scheduler
2. Create a new task
3. Set the trigger to run daily at midnight
4. For the action, you can either:
   - Set it to run a program: `curl` with arguments: `http://your-server-address:3030/api/orders/poll`
   - Or set it to run a program: `node` with arguments: `scripts/pollOrders.js` (set start in to your server directory)

### Using a Cron Job Service

Alternatively, you can use a cron job service like:
- [cron-job.org](https://cron-job.org)
- [EasyCron](https://www.easycron.com)
- [SetCronJob](https://www.setcronjob.com)

These services allow you to set up HTTP requests to be made at regular intervals without managing your own server.

## Testing

You can manually test the polling endpoint by:

1. Running the test script:
   ```
   npm run test-poll
   ```

2. Or making a direct HTTP request:
   ```
   curl http://your-server-address:3030/api/orders/poll
   ```

## Troubleshooting

If the cron job is not working as expected:

1. Check that your server is accessible from where the cron job is running
2. Verify that the authentication middleware allows the request (if applicable)
3. Check the server logs for any errors related to the polling endpoint
4. Try running the test script to see if it works manually