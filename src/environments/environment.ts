import {EnvInterface} from "../app/common/interfaces/global-interfaces";

export const environment: EnvInterface = {
  production: false,
  enableLogs: true,
  INDEXED_DB_VERSION: 1,
  AUTH_SERVER_URL: 'http://localhost:8000',
  OAUTH_CLIENT_ID: 'yUyRtC6gb6JZwt3KpRDU6qg3lr5z63mTEACfXvHd',
  SERVER_URL: 'http://localhost:8000',
  SERVER_WS_URL: 'ws://localhost:8000/graphql_subscription',
  MEDIA_URL: 'http://localhost:8000/api/uploads',
  CLOUDFLARE_R2_URL: '',
  ALLOW_PERMISSIONS: true,
  SESSION_TIMEOUT: 900000, // time out session in 15 minutes,
  MAPBOX_ACCESS_TOKEN: '',
  OPEN_WEATHER_API: '',
  GOOGLE_CALLBACK_URL: 'http://localhost:4255/home',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: ''
};
