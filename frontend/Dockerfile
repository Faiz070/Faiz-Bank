FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM alpine:3.23
RUN apk add --no-cache nginx nginx-mod-http-brotli \
    && mkdir -p /run/nginx /var/lib/nginx/tmp /usr/share/nginx/html \
    && chown -R nginx:nginx /run/nginx /var/lib/nginx /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /src/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
