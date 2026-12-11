import {z} from 'zod';
const optionalPhone=z.preprocess(
 value=>value===''||value===null||value===undefined?undefined:value,
 z.string().trim().regex(/^\d{10,15}$/,'Enter a phone number with 10 to 15 digits').optional()
);
export const registerSchema=z.object({
 name:z.string().trim().min(2).max(100),
 officeName:z.string().trim().min(2).max(120),
 email:z.string().trim().email().max(255).transform(v=>v.toLowerCase()),
 password:z.string().min(8).max(72),
 phone:optionalPhone
});
export const loginSchema=z.object({
 email:z.string().trim().email().max(255).transform(v=>v.toLowerCase()),
 password:z.string().min(1).max(72)
});
