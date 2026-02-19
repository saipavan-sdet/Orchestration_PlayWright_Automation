import fetch from 'node-fetch';

export class OrderApi {
  constructor(token) {
    this.baseUrl = 'https://order.api.anynetiot.com/v2/order';
    this.token = token; // Bearer token
  }

  // ---------------- CREATE ORDER ----------------
  async createOrder(orderData) {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(`Create order failed: ${JSON.stringify(data)}`);
      }
      console.log('Order created:', data);
      return data; // returns created order object
    } catch (err) {
      console.error('Error creating order:', err);
      throw err;
    }
  }

  // ---------------- UPDATE ORDER ----------------
  async updateOrder(orderId, orderData) {
    try {
      const response = await fetch(`${this.baseUrl}/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(`Update order failed: ${JSON.stringify(data)}`);
      }
      console.log(`Order ${orderId} updated:`, data);
      return data; // returns updated order object
    } catch (err) {
      console.error(`Error updating order ${orderId}:`, err);
      throw err;
    }
  }

  // ---------------- CHANGE ORDER STATUS ----------------
  async changeStatus(orderId, newStatus) {
    return this.updateOrder(orderId, { status: newStatus });
  }
}
