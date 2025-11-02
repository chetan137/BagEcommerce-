const Order = require('../models/order');

const { getTrackingDetails} = require('../services/shiprocketService');

const shiprocketApiBaseUrl = 'https://apiv2.shiprocket.in/v1/external';



const axios = require('axios');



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






module.exports.orders_View = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).populate('items.productId');
    if (orders.length === 0) {
      req.flash('error', 'You have no orders now');
      return res.redirect('/listings'); // Replace with the correct route
    }
    res.render('shopping/orders', { orders });
  } catch (error) {
    console.error(error);
    req.flash('error', 'Something went wrong while fetching your orders');
    res.redirect('/listings'); // Replace with the correct route
  }
};

module.exports.orders_details = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId).populate('items.productId');
    if (!order) {
      req.flash('error', 'Order not found');
      return res.redirect('/orders');
    }
    res.render('shopping/orderDetails', { order });
    console.log(order)
  } catch (error) {
    console.error(error);
    req.flash('error', 'Something went wrong while fetching the order details');
    res.redirect('/orders');
  }
};



module.exports.trackOrder = async (req, res) => {
  try {
    const orderId = req.params.orderId;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (!order.shiprocketOrderId) {
      return res.status(400).json({ success: false, message: 'No Shiprocket order ID associated with this order.' });
    }

    const shiprocketToken = await authenticateWithShiprocket();
    const trackingResponse = await axios.get(
      `${shiprocketApiBaseUrl}/courier/track/awb/${order.shiprocketOrderId}`,
      {
        headers: {
          'Authorization': `Bearer ${shiprocketToken}`
        }
      }
    );
        res.render('shopping/track', { trackingData: trackingResponse.data });

  } catch (error) {
    console.error('Error fetching tracking details:', error.response ? error.response.data : error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch tracking details.',
      errors: error.response ? error.response.data.errors : error.message
    });
  }
};

  module.exports.deleteOrder = async (req, res) => {
    try {
        const orderId = req.params.id;
        await Order.findByIdAndDelete(orderId);
   req.flash('success', 'Order deleted successfully');
        res.redirect('/orders');
    } catch (error) {
        console.error(error);
           req.flash('error', 'Failed to delete order');
        res.status(500).send('Server Error');
    }
};

// Automatically delete orders older than 30 days
module.exports.deleteOldOrders = async () => {
    try {
        const thirtyDaysAgo = new Date(Date.now() - 300* 24 * 60 * 60 * 1000);
        await Order.deleteMany({ createdAt: { $lt: thirtyDaysAgo } });
    } catch (error) {
        console.error(error);
    }
};
