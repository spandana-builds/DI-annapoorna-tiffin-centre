import mongoose from 'mongoose';import {allModels} from './models.js';
import {officeModels,ensureKitchens} from './officeModels.js';
export async function connectDb(config){if(!config.mongodbUri)throw Error('MONGODB_URI is required');await mongoose.connect(config.mongodbUri,{serverSelectionTimeoutMS:10000});await Promise.all([...allModels,...officeModels].map(m=>m.init()));await ensureKitchens();return mongoose.connection;}
export async function disconnectDb(){await mongoose.disconnect();}