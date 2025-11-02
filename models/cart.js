const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const CartSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
    quantity: { type: Number, required: true, default: 1 },
    color: { type: String, default: null },
  }],
});

module.exports = mongoose.model('Cart', CartSchema);
