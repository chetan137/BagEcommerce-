const Razorpay = require('razorpay');
const razorpay = new Razorpay({
  key_id: 'your_razorpay_key_id',
  key_secret: 'your_razorpay_key_secret'
});


module.exports.viewCart=async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
  res.render('cart', { cart });
};

module.exports.addCart=async (req, res) => {
  const { productId, quantity } = req.body;
  let cart = await Cart.findOne({ userId: req.user._id });

  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const itemIndex = cart.items.findIndex(item => item.productId.equals(productId));
  if (itemIndex > -1) {
    cart.items[itemIndex].quantity += parseInt(quantity);
  } else {
    cart.items.push({ productId, quantity: parseInt(quantity) });
  }

  await cart.save();
  res.redirect('/cart');
};

// Remove from cart
module.exports.cart_D = async (req, res) => {
  const { productId } = req.body;
  let cart = await Cart.findOne({ userId: req.user._id });

  cart.items = cart.items.filter(item => !item.productId.equals(productId));
  await cart.save();
  res.redirect('/cart');
};


  module.exports.Checkout=async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
  res.render('checkout', { cart });
};

module.exports.Checkout_P= async (req, res) => {
  const { items, deliveryAddress, paymentMethod, location } = req.body;

  // Calculate delivery charges based on location
  let deliveryCharge = 0;
  if (location === 'vikhroli') {
    deliveryCharge = 50;
  } else if (location === 'ghatkopar') {
    deliveryCharge = 100;
  } else {
    deliveryCharge = 150;
  }

  const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0) + deliveryCharge;

  const newOrder = new Order({
    userId: req.user._id,
    items: items.map(item => ({ productId: item.id, quantity: item.quantity })),
    totalAmount,
    deliveryAddress,
    deliveryCharge,
    paymentMethod: paymentMethod === 'cod' ? 'cod' : 'online',
    deliveryChargePaid: paymentMethod === 'cod' ? false : true
  });

  await newOrder.save();

  if (paymentMethod === 'online') {
    // Redirect to payment gateway (e.g., Razorpay)
    res.redirect(`/pay/${newOrder._id}`);
  } else {
    req.flash('success', 'Order placed successfully. Please pay the delivery charges.');
    res.redirect('/orders');
  }
};



 module.exports.order_get=async (req, res) => {
  const order = await Order.findById(req.params.orderId).populate('items.productId');
  res.render('pay', { order, razorpayKeyId: razorpay.key_id });
};

 module.exports.Place_order=async (req, res) => {
  const { payment_id, order_id, signature } = req.body;
  const order = await Order.findById(req.params.orderId).populate('items.productId');

  // Verify payment here and update order status
  order.status = 'completed';
  order.deliveryChargePaid = true;
  await order.save();

  const user = req.user;
  const invoicePath = await generateInvoice(order, user, './path/to/your/company-logo.png');
  await sendInvoiceEmail(user, order, invoicePath);
  await sendInvoiceWhatsApp(user, order, invoicePath);

  req.flash('success', 'Payment successful and invoice sent to your email and WhatsApp.');
  res.redirect('/orders');
};


  module.exports.orders_View=async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).populate('items.productId');
  res.render('orders', { orders });
};
  module.exports.orders_details =async (req, res) => {
  const order = await Order.findById(req.params.orderId).populate('items.productId');
  res.render('orderDetails', { order });
};
