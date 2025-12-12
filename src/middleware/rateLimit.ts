import rateLimit from 'express-rate-limit';

export const forgotLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // limit each IP to 5 requests per windowMs
    message: 'Too many password reset requests from this IP, please try again after an hour'
});
