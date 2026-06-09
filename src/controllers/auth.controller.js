import userModel from "../models/user.model.js";
import sessionModel from "../models/session.model.js";
import jwt from 'jsonwebtoken';
import bcrypt from "bcryptjs";
import config from "../config/env.js";
import crypto from 'crypto';
import  sendEmail  from "../services/email.service.js";
import {generateOtp , getOtpHtml} from "../utils/utils.js";
import otpModel from "../models/otp.model.js";

export async function register(req, res){
    try{
        const {username , email , password} = req.body;

        const isUserExist = await userModel.findOne({
            $or:[
                {username},
                {email}
            ]
        })
        
        if(isUserExist){
            return res.status(409).json({
                message: "User Already Exists"
            })
        }

        const hashPassword = await bcrypt.hash(password, 10);

        const user = await userModel.create({
            username,
            email,
            password: hashPassword
        });

        const otp = generateOtp();
        const html = getOtpHtml(otp);

        const otpHash = await crypto.createHash('sha256').update(otp).digest('hex');

        await otpModel.create({
            email,
            user: user._id,
            otpHash
        });

        await sendEmail(email, "OTP Verification", `Your OTP code is: ${otp}`, html);

        return res.status(201).json({
            message: "User Registered Successfully",
            user:{
                id: user._id,
                username: user.username,
                email: user.email,
                verified: user.verified
            }
        })
    }
    catch(err){
        console.error("Server Error: ", err);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function login(req , res){
    const {email , password} = req.body;

    const user = await userModel.findOne({email});

    if(!user){
        return res.status(401).json({
            message: "Invalid Credentials"
        })
    };

    if(!user.verified){
        return res.status(401).json({
            message: "Please verify your email to login"
        })
    };

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if(!isPasswordValid){
        return res.status(400).json({
            message: "Unauthorized"
        })
    }

    const refreshToken = jwt.sign({
        id: user._id
    },config.JWT_SECRET,{
        expiresIn: "7d"
    });

    const refreshTokenHash = await crypto.createHash('sha256').update(refreshToken).digest('hex');

    const session = await sessionModel.create({
        userId: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers["user-agent"]
    })

    const accessToken = jwt.sign({
        id: user._id,
        sessionId: session._id
    },config.JWT_SECRET,{
        expiresIn: "15m"
    });

    res.cookie("refreshToken", refreshToken,{
        httpOnly: true,
        sameSite: "strict",
        secure: true,
        maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return res.status(200).json({
        message: "User Login Successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        },
        accessToken
    })
}

export async function rotate(req , res){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({
            message: "Cookie is Empty"
        })
    }

    const decoded = await jwt.verify(refreshToken, config.JWT_SECRET);

    const refreshTokenHash = await crypto.createHash('sha256').update(refreshToken).digest('hex');

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false
    });

    if(!session){
        return res.status(401).json({
            message: "cookie is empty"
        })
    }

    const accessToken = await jwt.sign({
        id: decoded.id
    },config.JWT_SECRET,{
        expiresIn: "15m"
    });

    const newrefreshToken = await jwt.sign({
        id: decoded.id
    }, config.JWT_SECRET,{
        expiresIn: "7d"
    });

    const newrefreshTokenHash = await crypto.createHash('sha256').update(refreshToken).digest('hex');

    session.refreshToken = newrefreshTokenHash
    await session.save()

    res.cookie("refreshToken", newrefreshToken,{
        httpOnly:true,
        sameSite: "strict",
        secure: true,
        maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return res.status(200).json({
        message: "Refresh Token Rotated"
    })

}

export async function logout(req , res){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({
            message: "Refresh Token is Empty"
        })
    }

    const refreshTokenHash = await crypto.createHash('sha256').update(refreshToken).digest('hex');

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false
    });

    if(!session){
        return res.status(401).json({
            message: "Invalid Credentials"
        })
    }

    session.revoked = true
    session.save();

    res.clearCookie("refreshToken",{
        httpOnly: true,
        sameSite: "strict",
        secure: true
    });

    return res.status(200).json({
        message: "User Loged Out Successfully"
    })
}

export async function getMe(req , res){
    try{
        const user = await userModel.findById(req.user.id);

        if(!user){
            return res.status(404).json({
                message: "User Not Found"
            })
        }

        return res.status(200).json({
            message: "User Fetched Successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        })
    }
    catch(err){
        return res.status(500).json({
            message: "Internal server error"
        })
    }
}

export async function logoutAll(req , res){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(400).json({
            message: "cookie is empty"
        })
    };

    const decoded = await jwt.verify(refreshToken, config.JWT_SECRET);

    await sessionModel.updateMany({
        userId: decoded.id,
        revoked: false
    },{
        revoked: true
    });

    res.clearCookie(refreshToken,{
        httpOnly: true,
        sameSite: "strict",
        secure: true,
    })

    return res.status(200).json({
        message: "User Loged Out from all devices"
    })
}

export async function verifyEmail(req , res){
    const {otp , email} = req.body;

    const otpHash = await crypto.createHash('sha256').update(otp).digest('hex');

    const otpDoc = await otpModel.findOne({
        email,
        otpHash
    })

    if(!otpDoc){
        return res.status(400).json({
            message: "Invalid OTP"
        })
    }

    const user = await userModel.findByIdAndUpdate(otpDoc.user, {
        verified: true
    }) 

    await otpModel.deleteMany({
        user: otpDoc.user
    })

    return res.status(200).json({
        message: "Email verified successfully",
        user: {
            username: user.username,
            email: user.email,
            verified: user.verified
        }
    })
}