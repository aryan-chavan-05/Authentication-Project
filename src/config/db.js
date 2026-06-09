import mongoose from "mongoose";
import config from "./env.js";

async function connectDB(){
    try{
        await mongoose.connect(config.MONGO_URI);

        console.log("DataBase connected successfully");
    }
    catch(err){
        console.error("DataBase connection error: ", err)
    }
}

export default connectDB;