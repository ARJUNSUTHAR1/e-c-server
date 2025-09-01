# Use an official Node.js runtime as a parent image
FROM node:18

# Set the working directory in the container
WORKDIR /app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install dependencies
RUN npm install

# If you are building your code for production, use:
# RUN npm ci --only=production

# Copy the rest of the application files to the container
COPY . .

# Set environment variables for MongoDB
# You can either hardcode it or use a .env file (not recommended for sensitive info)
ENV PORT=8000
ENV JWT_SECRET=mihir47mihir25
ENV MONGO_URL=mongodb+srv://mihirnebani:mihirnebani@cluster0.eq9t9.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0


ENV BASE_URL="https://www.treviaapparel.com/"

ENV HOST=smtp.gmail.com
ENV SERVICE=gmail
ENV EMAIL_PORT=587
ENV SECURE=true
ENV USER=treviaapparel@gmail.com
ENV PASS=aaloynkbbogjifpn
ENV SECRET="CMS-DASHBOARD-2024"
# cloudinary
ENV cloud_name=djdqykenf
ENV cloud_api_key=775699993146398
ENV cloud_api_secret=Gl9xfJNvBd5ANnu_0Zc8COGS-4E

# Expose the port that the app will run on
EXPOSE 8000

# Define the command to run your app
CMD ["npm","run","start"]