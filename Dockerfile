# Stage 1: Build the Angular app
FROM 172.17.17.84:8080/node:20 AS build-stage

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install --force


# Copy the rest of the application code
COPY . .

# Build the app for production
RUN npm run build-prod

# Stage 2: Serve the app with nginx
FROM 172.17.17.84:8080/nginx:alpine AS production-stage

# Copy the build output to nginx html folder
COPY --from=build-stage /app/dist-prod /usr/share/nginx/html

# Copy custom nginx configuration if needed
COPY nginx.conf /etc/nginx/nginx.conf

# Expose port 80
EXPOSE 80

# Start nginx server
CMD ["nginx", "-g", "daemon off;"]
