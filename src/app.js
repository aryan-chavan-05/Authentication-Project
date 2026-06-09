import express from 'express';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import authRoute from './routes/auth.routes.js';


const app = express();
app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());
app.use(helmet());
app.set("trust proxy", 1)

/**
 * Route Prefix - Authentication
 */

app.use('/api/auth', authRoute);

export default app;