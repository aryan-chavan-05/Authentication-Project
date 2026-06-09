import {Router} from 'express';
import * as authController from '../controllers/auth.controller.js';
import * as ratelimitMiddleware from '../middlewares/ratelimit.middleware.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const route = Router();

route.post('/register', ratelimitMiddleware.registerLimiter, authController.register);

route.get('/login', ratelimitMiddleware.loginLimiter,authController.login);

route.get('/logout',authController.logout);

route.get('/get-me', authMiddleware ,authController.getMe);

route.get('/rotate-token', authController.rotate);

route.get('/logout-All',authController.logoutAll)

route.get('/verify',authController.verifyEmail);

export default route;