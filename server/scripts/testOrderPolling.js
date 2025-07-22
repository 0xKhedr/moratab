import axios from 'axios';

/**
 * Test script to manually trigger the order polling endpoint
 * This can be used during development to test the order creation logic
 */
async function testOrderPolling() {
  try {
    console.log('Testing order polling endpoint...');
    const response = await axios.get('http://localhost:3030/api/orders/poll');
    console.log(response.data.message);
    
    if (response.data.orders && response.data.orders.length > 0) {
      console.log('Created orders:');
      response.data.orders.forEach((order, index) => {
        console.log(`${index + 1}. Order ID: ${order._id} for Payment: ${order.payment}`);
      });
    } else {
      console.log('No new orders were created.');
    }
  } catch (error) {
    console.error('Error testing order polling:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

// Run the test function
testOrderPolling();