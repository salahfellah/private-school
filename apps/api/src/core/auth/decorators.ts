import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AppRequest, RequestUser } from '../types';

export const IS_PUBLIC = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const NO_SCHOOL = 'noSchool';
/** Route works without an X-School-Id header (e.g. /auth/*). */
export const NoSchool = () => SetMetadata(NO_SCHOOL, true);

export const PERMISSIONS_KEY = 'requiredPermissions';
export const RequirePermissions = (...codes: string[]) => SetMetadata(PERMISSIONS_KEY, codes);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): RequestUser => {
    const req = ctx.switchToHttp().getRequest<AppRequest>();
    return req.user as RequestUser;
  },
);

export const SchoolId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest<AppRequest>();
  return req.schoolId as string;
});
