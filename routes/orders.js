const express = require('express');
const router = express.Router();
const Order = require('../models/order');
const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");
const ordersController =require("../controllers/orders.js");

// View orders
router.get('/',isLoggedIn,(ordersController.orders_View));
router.get('/:orderId', isLoggedIn,(ordersController.orders_details));
router.get('/track/:orderId', isLoggedIn, (ordersController.trackOrder));
router.get('/delete/:orderId', ordersController.deleteOrder);

const cron = require('node-cron');
// Schedule a task to run every day at midnight
cron.schedule('0 0 * * *', () => {
    ordersController.deleteOldOrders();
});

 module.exports = router;
