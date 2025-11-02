const express = require("express");
const router = express.Router();


const Razorpay = require('razorpay');


const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");

const payController =require("../controllers/pay.js");



router.get('/:orderId',isLoggedIn, (payController.pay_delivery_charge));
router.post('/:orderId/success', isLoggedIn,(payController.handleDeliveryChargePayment));

 module.exports = router;
