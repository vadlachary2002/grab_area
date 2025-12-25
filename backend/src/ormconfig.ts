import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'grab_area_game',
  synchronize: false, // We use migrations
  logging: true,
  entities: [path.join(__dirname, 'modules/**/*.entity.ts')],
  migrations: [path.join(__dirname, 'database/migrations/*.ts')],
  subscribers: []
});
