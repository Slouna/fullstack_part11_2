FROM node:24 AS init-stage

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

FROM init-stage AS test-stage

RUN npm run test

FROM test-stage AS build-stage




RUN npm run build

FROM nginx:1.29-alpine

COPY --from=build-stage /usr/src/app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf