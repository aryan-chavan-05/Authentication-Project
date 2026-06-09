import nodemailer from 'nodemailer';
import config from '../config/env.js';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth:{
        type: 'OAuth2',
        user: config.GOOGLE_USER,
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        refreshToken: config.GOOGLE_REFRESH_TOKEN
    }
});

transporter.verify((err, success) => {
    if(err){
        console.log("Error while connecting to email server", err);
    }
    else{
        console.log("Connected to email server");
    }
});

async function sendEmail(to, subject, text, html){
    try{
        const info = await transporter.sendMail({
            from: `Aryan Enterprises <${config.GOOGLE_USER}>`,
            to,
            subject,
            text,
            html
        });

        console.log('Message sent: %s', info.messageId);
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }
    catch(err){
        console.error('Error sending email: ', err);
        throw err;
    }
};

export default sendEmail;


    