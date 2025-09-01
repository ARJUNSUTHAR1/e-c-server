import { v2 as cloudinary } from "cloudinary";


cloudinary.config({
    cloud_name: process.env.cloud_name || "djdqykenf",
    api_key: process.env.cloud_api_key || 775699993146398,
    api_secret: process.env.cloud_api_secret || "Gl9xfJNvBd5ANnu_0Zc8COGS-4E",
});
console.log("Cloudinary Config:", {
    cloud_name: process.env.cloud_name,
    api_key: process.env.cloud_api_key,
    api_secret: process.env.cloud_api_secret,
});

export default cloudinary;
