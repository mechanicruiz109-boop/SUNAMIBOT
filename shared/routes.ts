import { z } from 'zod';
import { 
  insertBotSettingsSchema, 
  insertBotStateSchema, 
  insertOpenPositionSchema, 
  insertTradeHistorySchema, 
  insertGenesSchema,
  botSettings,
  botState,
  openPositions,
  tradeHistory,
  genes
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  settings: {
    get: {
      method: 'GET' as const,
      path: '/api/settings' as const,
      responses: {
        200: z.custom<typeof botSettings.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/settings' as const,
      input: insertBotSettingsSchema.partial(),
      responses: {
        200: z.custom<typeof botSettings.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  state: {
    get: {
      method: 'GET' as const,
      path: '/api/state' as const,
      responses: {
        200: z.custom<typeof botState.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/state' as const,
      input: insertBotStateSchema.partial(),
      responses: {
        200: z.custom<typeof botState.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  genes: {
    get: {
      method: 'GET' as const,
      path: '/api/genes' as const,
      responses: {
        200: z.custom<typeof genes.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/genes' as const,
      input: insertGenesSchema.partial(),
      responses: {
        200: z.custom<typeof genes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  positions: {
    list: {
      method: 'GET' as const,
      path: '/api/positions' as const,
      responses: {
        200: z.array(z.custom<typeof openPositions.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/positions' as const,
      input: insertOpenPositionSchema,
      responses: {
        201: z.custom<typeof openPositions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/positions/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  history: {
    list: {
      method: 'GET' as const,
      path: '/api/history' as const,
      responses: {
        200: z.array(z.custom<typeof tradeHistory.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/history' as const,
      input: insertTradeHistorySchema,
      responses: {
        201: z.custom<typeof tradeHistory.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type SettingsResponse = z.infer<typeof api.settings.get.responses[200]>;
export type StateResponse = z.infer<typeof api.state.get.responses[200]>;
export type GenesResponse = z.infer<typeof api.genes.get.responses[200]>;
export type PositionsResponse = z.infer<typeof api.positions.list.responses[200]>;
export type HistoryResponse = z.infer<typeof api.history.list.responses[200]>;
