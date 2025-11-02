const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose");

const userName = new Schema({
    email:{
        type:String,
        unique: true,
    required:true,
    },
      username: {
    type: String,
    required: true,
    unique: true
  },
    role: { type: String, enum: ['admin', 'subadmin', 'user'], default: 'user' },
    googleId: { type: String, unique: true, sparse: true },
    resetPasswordToken: String,
    resetPasswordExpires: Date,

});

userName.plugin(passportLocalMongoose,{

    usernameLowerCase: true,
    usernameField: 'email',
    usernameQueryFields: ['email'],
});
module.exports=mongoose.model("User",userName);
