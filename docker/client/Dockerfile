FROM node:24-alpine

WORKDIR /workspace/client

RUN apk add --no-cache libc6-compat

USER node

EXPOSE 3000

CMD ["npm", "run", "dev"]
