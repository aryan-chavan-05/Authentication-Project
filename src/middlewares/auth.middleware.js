import jwt from 'jsonwebtoken';
import config from '../config/env.js';

export async function authMiddleware(req , res , next) {
    const authHeader = req.headers.authorization;

    if(!authHeader){
        return res.status(401).json({
            message: "Unauthorized"
        })
    }

     const token = authHeader.split(" ")[1];

    try{
        const decoded = await jwt.verify(token , config.JWT_SECRET);

        req.user = decoded;

        next();
    }
    catch(err){
        return res.status(401).json({
            message: "Invalid Token"
        })
    }
}