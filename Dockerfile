FROM node:18-slim

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

EXPOSE 8080
USER 1001
CMD ["node", "app.js"]