import mongoose, { Schema, Document } from "mongoose";


const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
     
    assistantName: {
      type: String,
     default:null
    },
    assistantImage: {
      type: String,
      default: null,
    },
    history:[{type:String}],
     otp:{
      type: String,
      default: null,
    },
    otpExpiry:{
        type: Date,
      default: null,
    }
  },
  { timestamps: true }
);

const User = mongoose.model("User", UserSchema);

export default User
