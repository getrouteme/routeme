FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --production

COPY src/ src/

# Config and stats persist via volume mount
VOLUME /root/.byok

ENV BYOK_HOST=0.0.0.0
ENV BYOK_PORT=5766

EXPOSE 5766

ENTRYPOINT ["node", "src/cli.js"]
CMD ["start"]
