# Production Dockerfile for Northern Ghana Innovation Hackathon MIS
FROM node:20-alpine AS build

WORKDIR /app

# Install client dependencies and build React Vite application
COPY client/package*.json ./client/
RUN cd client && npm install

COPY client ./client
RUN cd client && npm run build

# Install server dependencies
COPY server/package*.json ./server/
RUN cd server && npm install --production

COPY server ./server

ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

CMD ["node", "server/index.js"]
