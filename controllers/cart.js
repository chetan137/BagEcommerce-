

const Cart = require('../models/cart');
const Listing =require("../models/listing.js");
;

const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");
const cartController =require("../controllers/cart.js");




module.exports.viewCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
        if (!cart) {
            req.flash('error', 'Your cart is empty.');
            return res.redirect('/listings');
        }

        // Calculate total price
        let total = 0;
        cart.items.forEach(item => {
            total += item.productId.price * item.quantity;
        });

        // Calculate discount based on total
        let discount = 0;
        let couponCode = '';

        if (total >= 10000 && total <= 49999) {
            discount = total * 0.05; // 5% discount
            couponCode = 'TLK5';
        } else if (total >= 50000 && total <= 74999) {
            discount = total * 0.075; // 7.5% discount
            couponCode = 'TLK7.5';
        } else if (total >= 75000 && total <= 99999) {
            discount = total * 0.10; // 10% discount
            couponCode = 'TLK10';
        } else if (total >= 100000) {
            discount = total * 0.12; // 12% discount
            couponCode = 'TLK12 / REQUEST QUOTE';
        }

        // Final price after discount
        const finalTotal = total - discount;

        // Render the cart view with calculated values
        res.render('shopping/cart', { cart, total, discount, couponCode, finalTotal });
    }
    catch (err) {
        console.error(err);
        req.flash('error', 'Something went wrong...');
        res.redirect('/listings');
    }
};

module.exports.addCart1 = async (req, res) => {
    try {
        let cart = await Cart.findOne({ userId: req.user._id });
        if (!cart) {
            cart = new Cart({ userId: req.user._id, items: [] });
        }

        const { productId, quantity } = req.body;
        const listing = await Listing.findById(productId); // Reference Listing instead of Product
        if (!listing) {
            req.flash('error', 'Listing not found.');
            return res.redirect('/listings');
        }

        const existingItem = cart.items.find(item => item.productId.toString() === productId);
        if (existingItem) {
            existingItem.quantity += parseInt(quantity, 10);
        } else {
            cart.items.push({ productId, quantity });
        }

        await cart.save();
        req.flash('success', 'Item added to cart.');
        return res.redirect(`/listings/${listing._id}`);

    } catch (err) {
        console.error(err);
        req.flash('error', 'Something went wrong.');
        return res.redirect('/listings');
    }
};


module.exports.addCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ userId: req.user._id });
        if (!cart) {
            cart = new Cart({ userId: req.user._id, items: [] });
        }
        const { productId, quantity } = req.body;
        const listing = await Listing.findById(productId); // Reference Listing instead of Product
        if (!listing) {
            req.flash('error', 'Listing not found.');
            return res.redirect('/listings');
        }
        const existingItem = cart.items.find(item => item.productId.toString() === productId);
        if (existingItem) {
            existingItem.quantity += parseInt(quantity, 10);
        } else {
            cart.items.push({ productId, quantity });
        }
        await cart.save();
        req.flash('success', 'Item added to cart.');
          res.redirect('/cart')
    } catch (err) {
        console.error(err);
        req.flash('error', 'Something went wrong..');
    res.redirect(`/listings/${listing._id}`);
    }
};



// Remove from cart


module.exports.cart_D = async (req, res) => {
  try {
    const { productId } = req.body;
    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      req.flash('error', 'Cart not found.');
      return res.redirect('/cart');
    }

    cart.items = cart.items.filter(item => item.productId.toString() !== productId);
    await cart.save();

    req.flash('success', 'Item removed from cart.');
    res.redirect('/cart');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong.');
    res.redirect('/cart');
  }
};
module.exports.updateCartItemQuantity = async (req, res) => {
  try {
    const { productId, quantity, color } = req.body;
    if (quantity < 1) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }

    const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    const item = cart.items.find(item => item.productId._id.toString() === productId);

    if (!item) {
      return res.status(404).json({ error: 'Product not found in cart' });
    }

    const product = await Listing.findById(productId);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Ensure the chosen color is valid
    if (color && (!product.colors || !product.colors.includes(color))) {
      return res.status(400).json({ error: 'Invalid color choice' });
    }

    const quantityDifference = quantity - item.quantity;
    if (item.quantity > (product.stock) - 2) {
      item.quantity = Math.min(product.stock, 1);
      await cart.save();

      return res.status(400).json({
         error : `REFRESH IF ANY ISSUE, Not enough stock available. Maximum available quantity: ${product.stock}`,
        maxQuantity: product.stock
      });
    }

    // Update quantity and color
    item.quantity = quantity;
    if (color) {
      item.color = color; // Save the chosen color
    }

    await cart.save();

    const totalAmount = cart.items.reduce((total, item) => total + item.productId.price * item.quantity, 0);
console.log('Cart updated successfully:');
console.log('Cart Items:', JSON.stringify(cart.items, null, 2));
console.log('Total Amount:', totalAmount);
    return res.json({ success: true, cart, totalAmount });
  } catch (error) {
    console.error('Error updating cart item quantity:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};


module.exports.updatecolor = async  (req, res) => {
    try {
        const { productId, color } = req.body;

        if (!productId || !color) {
            return res.status(400).json({ error: 'Product ID and color are required' });
        }

       
        const cart = await Cart.findOneAndUpdate(
            { 'items.productId': productId },
            { $set: { 'items.$.color': color } },
            { new: true }
        );

        if (!cart) {
            return res.status(404).json({ error: 'Cart item not found' });
        }

        res.json({ success: true, message: 'Color updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
