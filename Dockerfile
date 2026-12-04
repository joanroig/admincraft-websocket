# Use the official Node.js image as a base
FROM node:26

# Set the working directory
WORKDIR /usr/src/app

# Copy package.json and package-lock.json
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci --omit=dev && apt-get update && apt-get install -y docker.io

# Copy the rest of the application code
COPY . .

# Expose the WebSocket port
EXPOSE 8080

# Report whether the bridge answers its liveness endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \n  CMD ["node", "healthcheck.js"]

# Define the command to run the application
CMD ["npm", "start"]
