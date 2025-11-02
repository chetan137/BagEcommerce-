const Cart = require('../models/cart');
const Razorpay = require('razorpay');
const User = require('../models/user');
const Joi = require('joi');
const Order = require('../models/order');
const { createShipment } = require('../services/shiprocketService');
const axios = require('axios');
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});



module.exports.Checkout = async (req, res) => {
    try {
        const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');

        if (!cart) {
            req.flash('error', 'No items in cart to checkout.');
            return res.redirect('/cart');
        }

        const cartItems = cart.items;
        const totalAmount = cartItems.reduce((total, item) => total + item.productId.price * item.quantity, 0);
        const deliveryChargePaid = false;

        res.render('shopping/checkout', { cartItems, totalAmount,Order, deliveryChargePaid });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Something went wrong.');
        res.redirect('/cart');
    }
};


module.exports.Checkout_P = async (req, res) => {
    const { items: itemsJSON, deliveryAddress, pincode, paymentMethod, location, WhatsApp } = req.body;

    // Parse the items JSON string
    const items = JSON.parse(itemsJSON);

    if (!Array.isArray(items) || items.length === 0) {
        req.flash('error', 'Invalid items array.');
        return res.redirect('/cart');
    }

    try {
        const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
        if (!cart || cart.items.length === 0) {
            req.flash('error', 'Your cart is empty.');
            return res.redirect('/cart');
        }

        // Calculate delivery charges based on location
        let deliveryCharge = 0;
        if (location === 'City A') {
            deliveryCharge = 50;
        } else if (location === 'City B') {
            deliveryCharge = 100;
        } else {
            deliveryCharge = 150;
        }

        // Calculate total amount
        let totalAmount = 0;
        for (const item of cart.items) {
            totalAmount += item.productId.price * item.quantity;
        }

        // Add delivery charges
        totalAmount += deliveryCharge;

        // Calculate discounts
        let discount = 0;
        if (totalAmount >= 100000) {
            discount = totalAmount * 0.12; // 12% discount
        } else if (totalAmount >= 75000) {
            discount = totalAmount * 0.10; // 10% discount
        } else if (totalAmount >= 50000) {
            discount = totalAmount * 0.075; // 7.5% discount
        } else if (totalAmount >= 10000) {
            discount = totalAmount * 0.05; // 5% discount
        }

        // Calculate final amount after discount
        const finalAmount = totalAmount - discount;

        // Create a new order
        const newOrder = new Order({
            userId: req.user._id,
            items: cart.items.map(item => ({ productId: item.productId._id, quantity: item.quantity })),
            totalAmount: finalAmount, // Use the final amount after discount
            deliveryAddress,
            deliveryCharge,
            WhatsApp,
            pincode,
            location,
            paymentMethod: paymentMethod === 'cod' ? 'cod' : 'online',
            deliveryChargePaid: paymentMethod !== 'cod'
        });

        console.log(items);
        await newOrder.save();

        // Clear the cart after successful order placement
        await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } });

        if (paymentMethod === 'online') {
            res.redirect(`/pay/${newOrder._id}`);
        } else {
            req.flash('success', 'Order placed successfully. Please pay the delivery charges.');
            res.redirect(`/payCharge/${newOrder._id}`);
        }
    } catch (error) {
        console.error('Error processing order:', error);
        req.flash('error', 'Something went wrong. Please try again.');
        res.redirect('/cart');
    }
};

