import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, "Username is required"],
        unique: [true, "Username should be unique"],
    },
    email: {
         type: String,
        required: [true, "Email is required"],
        unique: [true, "Email should be unique"],
    },
    password: {
        type: String,
        required: [true, "password is required"]
    },
    verified: {
        type: Boolean,
        default: false
    }
});

const userModel = new mongoose.model("users", userSchema);

export default userModel;