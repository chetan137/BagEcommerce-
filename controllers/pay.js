const Razorpay = require('razorpay');
const razorpay = new Razorpay({
  key_id:process.env.RAZORPAY_KEY_ID,
  key_secret:process.env.RAZORPAY_KEY_SECRET
});
const Cart = require('../models/cart');
const Order = require('../models/order');
const fs = require('fs');
const mongoose = require('mongoose');
const crypto = require('crypto');
const path = require('path');
const { generateInvoice, sendInvoiceEmail, AdminInvoice,sendInvoiceWhatsApp,sendInvoiceEmailToAdmin } = require('../services/invoiceService');
const Listing =require("../models/listing.js");


const axios = require('axios');

const shiprocketApiBaseUrl = 'https://apiv2.shiprocket.in/v1/external';
const shiprocketOrderDashboardUrl = 'https://app.shiprocket.in/orders/details/';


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








module.exports.order_get = async (req, res) => {
  try {
    const orderId = req.params.orderId;
    console.log(`Fetching order with ID: ${orderId}`);

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      req.flash('error', 'Invalid order ID');
      return res.redirect('/orders');
    }

    const order = await Order.findById(orderId).populate('items.productId');
    if (!order) {
      req.flash('error', 'Order not found');
      return res.redirect('/orders');
    }

     const razorpayOrder = await razorpay.orders.create({
      amount: order.totalAmount * 100, // amount in the smallest currency unit (paise)
      currency: 'INR',
      receipt: `receipt_order_${orderId}`,
      notes: {
        userId: req.user._id.toString(),
        orderId: order._id.toString()
      }
    });

    // Update the order with the Razorpay order ID
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

     res.render('shopping/pay', {
      order,
      user: req.user,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID
    });

  } catch (error) {
    console.error('Error fetching order:', error);
    req.flash('error', 'Something went wrong');
    res.redirect('/orders');
  }
};





module.exports.completeOrder = async (req, res) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    // Verify payment signature
    const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generatedSignature = hmac.digest('hex');

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed.' });
    }

    // Find the order
    const order = await Order.findById(req.params.orderId).populate('items.productId');
    if (!order) {
      return res.status(400).json({ success: false, message: 'Order not found.' });
    }

    for (let item of order.items) {
      const product = await Listing.findById(item.productId);
      if (product) {
        product.stock -= item.quantity;
        await product.save();
      }
    }

    // Update order status
    order.paymentStatus = 'paid';
    order.status = 'completed';
    order.deliveryChargePaid = true;
    await order.save();

    // Fetch available pickup locations from Shiprocket
    const shiprocketToken = await authenticateWithShiprocket();
    console.log('Shiprocket Token:', shiprocketToken);


    let pickupLocation;
    try {
      const pickupLocationsResponse = await axios.get(
        `${shiprocketApiBaseUrl}/settings/company/pickup`,
        {
          headers: {
            'Authorization': `Bearer ${shiprocketToken}`
          }
        }
      );
      console.log('Pickup Locations Response:', JSON.stringify(pickupLocationsResponse.data));

      // Ensure data and shipping_address are present
      if (pickupLocationsResponse.data && pickupLocationsResponse.data.data && Array.isArray(pickupLocationsResponse.data.data.shipping_address)) {
        // Select the first valid pickup location with status 2
        const validLocation = pickupLocationsResponse.data.data.shipping_address.find(location => location.status === 2);
        if (validLocation) {
          pickupLocation = validLocation.pickup_location;
          console.log('Selected Pickup Location:', pickupLocation);
        } else {
          throw new Error('No valid pickup locations found');
        }
      } else {
        console.error('Invalid response structure:', JSON.stringify(pickupLocationsResponse.data));
        throw new Error('Invalid response structure for pickup locations');
      }
    } catch (error) {
      console.error('Error fetching pickup locations:', error.response ? error.response.data : error.message);
      return res.status(500).json({
        success: false,
        message: 'Payment successful but failed to fetch valid pickup location. Please create a pickup location in the Shiprocket dashboard.',
        errors: error.response ? error.response.data.errors : error.message
      });
    }



    let shiprocketOrderId;
    try {
      const shiprocketResponse = await axios.post(
        `${shiprocketApiBaseUrl}/orders/create/adhoc`,
        {
          order_id: order._id,
          order_date: new Date().toISOString(),
          pickup_location: pickupLocation,
          billing_customer_name: req.user.username,
          billing_last_name: '',
          billing_address: order.deliveryAddress,
          billing_pincode: order.pincode,
          billing_city: order.location,
          billing_state: 'State', // Change as per requirement
          billing_country: 'India',
          billing_email: req.user.email,
          billing_phone: order.WhatsApp,
          shipping_is_billing: true,
          order_items: order.items.map(item => ({
            name: item.productId.title,
            size:item.productId.country,
            color:item.productId.color,

            sku: item.productId.sku,
            units: item.quantity,
            selling_price: item.productId.price,
            discount: '',
            tax: '',
            hsn: ''
          })),
          payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
          sub_total: order.totalAmount,
          length:10,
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
      console.log('Shiprocket Response:', shiprocketResponse.data);

      if (shiprocketResponse.status === 200 || shiprocketResponse.status === 201) {
        shiprocketOrderId = shiprocketResponse.data.order_id;
        const shiprocketOrderDetails = shiprocketResponse.data;

        order.shiprocketOrderId = shiprocketOrderId;
        order.shiprocketOrderDetails = shiprocketOrderDetails;
        await order.save();

        console.log(`Order ${order._id} successfully created in Shiprocket with ID: ${shiprocketOrderId}`);
      } else {
        console.error('Unexpected response status from Shiprocket:', shiprocketResponse.status);
        return res.status(500).json({
          success: false,
          message: 'Payment successful but failed to create shipment order.',
          errors: shiprocketResponse.data
        });
      }
    } catch (shiprocketError) {
      console.error('Error creating Shiprocket order:', shiprocketError.response ? shiprocketError.response.data : shiprocketError.message);
      return res.status(500).json({
        success: false,
        message: 'Payment successful but failed to create shipment order.',
        errors: shiprocketError.response ? shiprocketError.response.data.errors : shiprocketError.message
      });
    }

    const user = req.user;

    try {
        const logoPath = path.join(__dirname, '../public/images/logo3.png');
      if (!fs.existsSync(logoPath)) {
        throw new Error('Logo file does not exist at path: ' + logoPath);
      }
      const invoicePath = await generateInvoice(order, user,logoPath);
      await sendInvoiceEmail(user, order, invoicePath);
      // await sendInvoiceWhatsApp(user, order, invoicePath);

      return res.json({
        success: true,
        message: 'Payment successful and invoice sent.',
        shiprocketOrderUrl: `${shiprocketOrderDashboardUrl}${shiprocketOrderId}`
      });
    } catch (error) {
      console.error('Error sending invoice:', error);
      return res.status(500).json({ success: false, message: 'Payment successful but failed to send the invoice.' });
    }
  } catch (error) {
    console.error('Error completing order:', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};
module.exports.pay_delivery_charge = async (req, res) => {
  try {
    const orderId = req.params.orderId;
    console.log(`Processing delivery charge for order ID: ${orderId}`);

    // Validate the orderId
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      req.flash('error', 'Invalid order ID');
      return res.redirect('/orders');
    }

    // Fetch the order
    const order = await Order.findById(orderId).populate('items.productId');
    if (!order) {
      req.flash('error', 'Order not found');
      return res.redirect('/orders');
    }

    // Check if the delivery charge has already been paid
    if (order.deliveryChargePaid) {
      req.flash('info', 'Delivery charge already paid.');
      return res.redirect(`/orders/${orderId}`);
    }

    // Calculate delivery charge (assuming location is stored in the order)
    let deliveryCharge = 0;
    const { location } = order;

    if (location === 'City A') {
      deliveryCharge = 50;
    } else if (location === 'City B') {
      deliveryCharge = 100;
    } else {
      deliveryCharge = 150;
    }

    console.log(`Delivery charge calculated: ${deliveryCharge}`);

    // Create a Razorpay order for the delivery charge only
    const razorpayOrder = await razorpay.orders.create({
      amount: deliveryCharge * 100, // amount in paise
      currency: 'INR',
      receipt: `receipt_delivery_${orderId.slice(-8)}`,
      notes: {
        userId: req.user._id.toString(),
        orderId: orderId.toString(),
      },
    });

    // Update the order with the Razorpay order ID for tracking payment
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    // Render the payment page with Razorpay details
    res.render('shopping/payCharge', {
      razorpayOrderId: razorpayOrder.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      amount: deliveryCharge,
      orderId: orderId,
      user: req.user,
      order,
    });

  } catch (error) {
    console.error('Error processing delivery charge payment:', error);
    req.flash('error', 'Something went wrong. Please try again.');
    res.redirect('/orders');
  }
};

module.exports.handleDeliveryChargePayment = async (req, res) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    // Verify payment signature
    const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generatedSignature = hmac.digest('hex');

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed.' });
    }

    // Find the order
    const order = await Order.findById(req.params.orderId).populate('items.productId');
    if (!order) {
      return res.status(400).json({ success: false, message: 'Order not found.' });
    }

    for (let item of order.items) {
      const product = await Listing.findById(item.productId);
      if (product) {
        product.stock -= item.quantity;
        await product.save();
      }
    }

    // Calculate the remaining amount after delivery charge is paid
    let remainingAmount = order.totalAmount;
    if (order.deliveryChargePaid) {
      remainingAmount -= order.deliveryCharge;
    }

    // Update order status
    order.paymentStatus = 'paid';
    order.status = 'completed';
    await order.save();

    // Fetch available pickup locations from Shiprocket
    const shiprocketToken = await authenticateWithShiprocket();
    console.log('Shiprocket Token:', shiprocketToken);

    let pickupLocation;
    try {
      const pickupLocationsResponse = await axios.get(
        `${shiprocketApiBaseUrl}/settings/company/pickup`,
        {
          headers: {
            'Authorization': `Bearer ${shiprocketToken}`
          }
        }
      );
      console.log('Pickup Locations Response:', JSON.stringify(pickupLocationsResponse.data));

      if (pickupLocationsResponse.data && pickupLocationsResponse.data.data && Array.isArray(pickupLocationsResponse.data.data.shipping_address)) {
        const validLocation = pickupLocationsResponse.data.data.shipping_address.find(location => location.status === 2);
        if (validLocation) {
          pickupLocation = validLocation.pickup_location;
          console.log('Selected Pickup Location:', pickupLocation);
        } else {
          throw new Error('No valid pickup locations found');
        }
      } else {
        console.error('Invalid response structure:', JSON.stringify(pickupLocationsResponse.data));
        throw new Error('Invalid response structure for pickup locations');
      }
    } catch (error) {
      console.error('Error fetching pickup locations:', error.response ? error.response.data : error.message);
      return res.status(500).json({
        success: false,
        message: 'Payment successful but failed to fetch valid pickup location. Please create a pickup location in the Shiprocket dashboard.',
        errors: error.response ? error.response.data.errors : error.message
      });
    }

    let shiprocketOrderId;
    try {
      // Create order in Shiprocket with remaining amount and updated payment method
      const shiprocketResponse = await axios.post(
        `${shiprocketApiBaseUrl}/orders/create/adhoc`,
        {
          order_id: order._id,
          order_date: new Date().toISOString(),
          pickup_location: pickupLocation,
          billing_customer_name: req.user.username,
          billing_last_name: '',
          billing_address: order.deliveryAddress,
          billing_pincode: order.pincode,
          billing_city: order.location,
          billing_state: 'State', // Change as per requirement
          billing_country: 'India',
          billing_email: req.user.email,
          billing_phone: order.WhatsApp,
          shipping_is_billing: true,
          order_items: order.items.map(item => ({
            name: item.productId.title,
            sku: item.productId.sku,
            units: item.quantity,
            selling_price: item.productId.price,
            discount: '',
            tax: '',
            hsn: ''
          })),
          // Payment method and total based on remaining amount
          payment_method: remainingAmount > 0 ? (order.paymentMethod === 'cod' ? 'COD' : 'Prepaid') : 'Prepaid',
          sub_total: remainingAmount,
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
      console.log('Shiprocket Response:', shiprocketResponse.data);

      if (shiprocketResponse.status === 200 || shiprocketResponse.status === 201) {
        shiprocketOrderId = shiprocketResponse.data.order_id;
        const shiprocketOrderDetails = shiprocketResponse.data;

        order.shiprocketOrderId = shiprocketOrderId;
        order.shiprocketOrderDetails = shiprocketOrderDetails;
        await order.save();

        console.log(`Order ${order._id} successfully created in Shiprocket with ID: ${shiprocketOrderId}`);
      } else {
        console.error('Unexpected response status from Shiprocket:', shiprocketResponse.status);
        return res.status(500).json({
          success: false,
          message: 'Payment successful but failed to create shipment order.',
          errors: shiprocketResponse.data
        });
      }
    } catch (shiprocketError) {
      console.error('Error creating Shiprocket order:', shiprocketError.response ? shiprocketError.response.data : shiprocketError.message);
      return res.status(500).json({
        success: false,
        message: 'Payment successful but failed to create shipment order.',
        errors: shiprocketError.response ? shiprocketError.response.data.errors : shiprocketError.message
      });
    }

    const user = req.user;
    const admin = req.subadmin.email;
    console.log(`admin1.............${req.subadmin.email} and ${req.admin}`);
    try {
      const logoPath = path.join(__dirname, '../public/images/kajwa-high-resolution-logo-transparent.png');
      if (!fs.existsSync(logoPath)) {
        throw new Error('Logo file does not exist at path: ' + logoPath);
      }
      const invoicePath = await generateInvoice(order, user, logoPath);
      const InvoicePath2= await AdminInvoice(order, user, logoPath)
      await sendInvoiceEmail(user, order, invoicePath);
      await sendInvoiceEmailToAdmin(admin,user, order, InvoicePath2);
      // await sendInvoiceWhatsApp(user, order, invoicePath);

      return res.json({
        success: true,
        message: 'Payment successful and invoice sent.',
        shiprocketOrderUrl: `${shiprocketOrderDashboardUrl}${shiprocketOrderId}`
      });
    } catch (error) {
      console.error('Error sending invoice:', error);
      return res.status(500).json({ success: false, message: 'Payment successful but failed to send the invoice.' });
    }
  } catch (error) {
    console.error('Error completing order:', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};
