"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchoolId = exports.CurrentUser = exports.RequirePermissions = exports.PERMISSIONS_KEY = exports.NoSchool = exports.NO_SCHOOL = exports.Public = exports.IS_PUBLIC = void 0;
const common_1 = require("@nestjs/common");
exports.IS_PUBLIC = 'isPublic';
const Public = () => (0, common_1.SetMetadata)(exports.IS_PUBLIC, true);
exports.Public = Public;
exports.NO_SCHOOL = 'noSchool';
const NoSchool = () => (0, common_1.SetMetadata)(exports.NO_SCHOOL, true);
exports.NoSchool = NoSchool;
exports.PERMISSIONS_KEY = 'requiredPermissions';
const RequirePermissions = (...codes) => (0, common_1.SetMetadata)(exports.PERMISSIONS_KEY, codes);
exports.RequirePermissions = RequirePermissions;
exports.CurrentUser = (0, common_1.createParamDecorator)((_, ctx) => {
    const req = ctx.switchToHttp().getRequest();
    return req.user;
});
exports.SchoolId = (0, common_1.createParamDecorator)((_, ctx) => {
    const req = ctx.switchToHttp().getRequest();
    return req.schoolId;
});
//# sourceMappingURL=decorators.js.map