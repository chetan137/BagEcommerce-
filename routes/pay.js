const express = require("express");
const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");

const payController =require("../controllers/pay.js");
const router = express.Router();
const Order = require('../models/order');
const Razorpay = require('razorpay');

 // Place order and generate invoice Verify payment here and update order status

router.get('/:orderId',isLoggedIn,(payController.order_get));
router.post('/:orderId/success',isLoggedIn,(payController.completeOrder));






module.exports = router;
