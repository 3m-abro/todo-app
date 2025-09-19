import { PrismaClient } from '@prisma/client';
import logger from '../utils/logger';

declare global {
  var __prisma: PrismaClient | undefined;
}

// Enhanced Prisma client with connection pooling and caching
export const prisma = globalThis.__prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL || 'file:./dev.db',
      },
    },
  // Connection pooling configuration
  // Note: __internal is not available in current Prisma version
  // Connection pooling is handled by the database connection string
});

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma;
}

// Graceful shutdown handlers
const gracefulShutdown = async () => {
  logger.info('🔄 Gracefully shutting down database connection...');
  await prisma.$disconnect();
  logger.info('✅ Database connection closed');
};

process.on('beforeExit', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

export default prisma;
