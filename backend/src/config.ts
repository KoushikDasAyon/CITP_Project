// All settings in one place. Values come from the .env file (see .env.example).
import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtExpiresInSeconds: 2 * 60 * 60, // a login token is valid for 2 hours
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
  publicUrl: process.env.PUBLIC_URL ?? 'http://localhost:3000',
  defaultPageSize: 20,
  maxPageSize: 50,
};
