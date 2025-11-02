const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const OrderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
    quantity: { type: Number, required: true },
      color: { type: String, default: null },

  }],
  totalAmount: { type: Number, required: true },
  deliveryAddress: { type: String, required: true },
  deliveryCharge: { type: Number, required: true },
  location: { type: String, required: true },
  pincode: { type: Number, required: true },
  WhatsApp: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['online', 'cod'], default: 'online' },
  deliveryChargePaid: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
  shiprocketOrderId: {
    type: String,
    required: false
  },
  shiprocketOrderDetails: {
    type: Object,
    required: false
  },


  shipmentId: { type: String, required: false },
  trackingId: { type: String },
  razorpayOrderId: { type: String },
  updatedAt: { type: Date, default: Date.now }
},{ timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);
