import { EnvInterface } from "../app/common/interfaces/global-interfaces";

export const environment: EnvInterface = {
  production: true,
  enableLogs: false,
  INDEXED_DB_VERSION: 1,
  ALLOW_PERMISSIONS: true,
  AUTH_SERVER_URL: 'https://gateway.attendance.example',
  OAUTH_CLIENT_ID: 'yUyRtC6gb6JZwt3KpRDU6qg3lr5z63mTEACfXvHd',
  SERVER_URL: 'https://gateway.attendance.example',
  SERVER_WS_URL: 'wss://gateway.attendance.example/graphql_subscription',
  MEDIA_URL: 'https://gateway.attendance.example/api/uploads',
  CLOUDFLARE_R2_URL: '',
  SESSION_TIMEOUT: 900000, // time out session in 15 minutes,
  MAPBOX_ACCESS_TOKEN: '',
  GOOGLE_CALLBACK_URL: 'https://attendance.example/home',
  OPEN_WEATHER_API: '',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: ''
};
