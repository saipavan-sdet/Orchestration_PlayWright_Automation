import mysql from 'mysql2/promise';

export class DatabaseConfig {
  constructor() {
    this.connection = null;
  }

  async connect() {
    

    const ENV = (process.env.ENV || 'STAGE').toUpperCase();

let prefix =
  ENV === 'QA' ? 'QA' :
  ENV === 'STAGE' ? 'STAGE' :
  ENV === 'PROD' ? 'PROD' :
  null;

if (!prefix) throw new Error(` Invalid ENV: ${ENV}`);
    this.connection = await mysql.createConnection({
      host: process.env[`${prefix}_DB_HOST`],
      port: process.env[`${prefix}_DB_PORT`],
      user: process.env[`${prefix}_DB_USER`],
      password: process.env[`${prefix}_DB_PASSWORD`],
      database: process.env[`${prefix}_DB_DATABASE`],
    });

    console.log(`Connected to DB: ${process.env[`${prefix}_DB_HOST`]}`);
    console.log("DB ENV:", ENV);
    console.log("DB HOST:", process.env[`${prefix}_DB_HOST`]);
  }

  async executeQuery(query) {
    const [rows] = await this.connection.execute(query);
    return rows;
  }

  async closeConnection() {
    if (this.connection) {
      await this.connection.end();
      console.log(' Database connection closed');
    }
  }
}
