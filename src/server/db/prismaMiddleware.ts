// prisma/middleware/tenant.js
export function tenantMiddleware(tenantId: string) {
  return async (params: any, next: (params: any) => Promise<any>) => {
    if (params.model && params.action === 'findMany') {
      params.args.where = { ...params.args.where, tenantId };
    }
    return next(params);
  };
}
