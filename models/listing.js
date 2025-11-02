const mongoose =require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");


const  listingSchema = new Schema ({
    title:{
        type:String,
        required:true,
    },
    description:String,

    image:{ url : String,
    filename :String ,},
    price:Number,
  colors: {
        type: [String],
        required: true,
    },
    country:String,
    category: {
        type: String,
        required: true,
    },
    sku: {
        type: String,
        required: true,
    },
    stock: {
        type: Number,
        required: true,
    },
    reviews:[{
      type:Schema.Types.ObjectId,
      ref:"Review",

    },],
    owner:{
      type:Schema.Types.ObjectId,
      ref:"User",

    }



});

listingSchema.post("findOneAndDelete", async(listing)=>{

  if(listing){
    await Review.deleteMany({_id:{$in:listing.reviews}})
  }
});

const Listing=mongoose.model("Listing",listingSchema);
module.exports=Listing;
