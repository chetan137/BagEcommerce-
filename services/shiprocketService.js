const axios = require('axios');

const shiprocketApiBaseUrl = 'https://apiv2.shiprocket.in/v1/external';

const authenticateWithShiprocket = async () => {
  const shiprocketEmail = process.env.SHIPROCKET_EMAIL;
  const shiprocketPassword = process.env.SHIPROCKET_PASSWORD;

  try {
    const response = await axios.post(`${shiprocketApiBaseUrl}/auth/login`, {
      email: shiprocketEmail,
      password: shiprocketPassword,
    });
    return response.data.token;
  } catch (error) {
    console.error('Error authenticating with Shiprocket:', error);
    throw new Error('Failed to authenticate with Shiprocket');
  }
};

const createShipment = async (order, user, deliveryAddress, pincode, location, WhatsApp, totalAmount, cart) => {
  const shiprocketToken = await authenticateWithShiprocket();

  try {
    const response = await axios.post(
      `${shiprocketApiBaseUrl}/orders/create/adhoc`,
      {
        order_id: order._id,
        order_date: new Date().toISOString(),
        pickup_location: 'Warehouse',
        billing_customer_name: user.name,
        billing_last_name: '',
        billing_address: deliveryAddress,
        billing_pincode: pincode,
        billing_city: location,
        billing_state: 'State', // Change as per requirement
        billing_country: 'India',
        billing_email: user.email,
        billing_phone: WhatsApp,
        shipping_is_billing: true,
        order_items: cart.items.map(item => ({
          name: item.productId.name,
          sku: item.productId.sku,
          units: item.quantity,
          selling_price: item.productId.price,
          discount: '',
          tax: '',
          hsn: ''
        })),
        payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
        sub_total: totalAmount,
        length: 10,
        breadth: 10,
        height: 10,
        weight: 1
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${shiprocketToken}`
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error creating shipment with Shiprocket:', error);
    throw new Error('Failed to create shipment with Shiprocket');
  }
};

const getTrackingDetails = async (shipmentId) => {
  const shiprocketToken = await authenticateWithShiprocket();

  try {
    const response = await axios.get(`${shiprocketApiBaseUrl}/courier/track/shipment/${shipmentId}`, {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching tracking details from Shiprocket:', error);
    throw new Error('Failed to fetch tracking details from Shiprocket');
  }
};

module.exports = {
  authenticateWithShiprocket,
  createShipment,
  getTrackingDetails,
};
