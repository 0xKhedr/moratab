// import 'dotenv/config';
// import mongoose from 'mongoose';

// //- MongoDB Connection
// const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/';

// await mongoose.connect(MONGO_URI, {
//         dbName: 'moratab',
//         auth: { username:'admin', password: 'admin' }
// }).then(() => {
//     console.log(`MongoDB Connected on Port ${ mongoose.connection.port }`);
// }).catch((error) => {
//     console.error(error.message);
// });



// import {
//     Contract,
// } from './models/index.js';

// const contracts = await Contract.find();
// // console.log(contracts[0].date);
// // console.log(-3 % 3);
// const date = new Date();
// // date.setMonth(date.getMonth() + 1);
// date.setDate(date.getDate() - 4);
// // date.setMonth(date.getMonth() - 1);
// console.log(date)

const date = new Date('2025-3-2');
// date.setDate(date.getDate() + 1);
date.setDate(date.getDate() - 1);


console.log(date);
