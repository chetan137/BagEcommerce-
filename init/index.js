const mongoose = require("mongoose");
const initdata = require("./data.js")
const Listing =require("../models/listing.js");

main().then(()=>{
    console.log("connect dbs")
}).catch((err)=>{
    console.log(err);
});
async function main() {
  await mongoose.connect('mongodb://127.0.0.1:27017/KAJWA');
  }

const initDB= async()=>{
    await Listing.deleteMany({});
    initdata.data=initdata.data.map((obj) =>({...obj,owner:"65be921f8abe2ce6a4a942d4"}))

    await Listing.insertMany(initdata.data);
    console.log("data was saved22")

}
initDB();
