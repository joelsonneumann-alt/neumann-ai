
import dotenv from 'dotenv';
import pg from 'pg';
import bcrypt from 'bcryptjs';

dotenv.config();

const { Pool } = pg;

const email = 'Joelsonneumann@gmail.com';
const fullName = 'Joelson Neumann';
const password = process.env.ADMIN_INITIAL_PASSWORD;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL não configurada.');
}

if (!password || password.length < 8) {
  throw new Error('Informe uma senha temporária com pelo menos 8 caracteres.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : undefined
});

try {
  const existing = await pool.query(
    'SELECT id FROM app_users WHERE LOWER(email) = LOWER($1)',
    [email]
  );

  if (existing.rowCount > 0) {
    throw new Error('Já existe um usuário cadastrado com esse e-mail.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `INSERT INTO app_users
      (full_name, email, password_hash, role, is_active, must_change_password)
     VALUES ($1, $2, $3, $4, TRUE, TRUE)
     RETURNING id, full_name, email, role`,
    [fullName, email, passwordHash, 'owner_admin']
  );

  console.log('Administrador cadastrado com sucesso:');
  console.log(result.rows[0]);
} catch (error) {
  console.error('Falha no cadastro:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
