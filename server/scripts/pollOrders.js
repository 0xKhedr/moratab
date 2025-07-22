import axios from 'axios';

/**
 * Script to poll for payments that need orders
 * This can be run as a cron job or scheduled task
 */
async function pollOrders() {
  try {
    console.log('Polling for payments that need orders...');
    const response = await axios.get('http://localhost:3030/api/orders/poll');
    console.log(response.data.message);
    console.log(`Created ${response.data.orders.length} new orders`);
  } catch (error) {
    console.error('Error polling for orders:', error.message);
  }
}

// Run the poll function
pollOrders();