FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .
RUN npx quasar prepare

EXPOSE 9000

CMD ["npx", "quasar", "dev", "--hostname", "0.0.0.0", "--port", "9000"]
