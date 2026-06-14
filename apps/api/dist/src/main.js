"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const helmet_1 = __importDefault(require("helmet"));
const app_module_1 = require("./app.module");
const all_exceptions_filter_1 = require("./core/http/all-exceptions.filter");
const transform_interceptor_1 = require("./core/http/transform.interceptor");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.use((0, helmet_1.default)());
    app.enableCors({
        origin: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(','),
        credentials: true,
    });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useGlobalFilters(new all_exceptions_filter_1.AllExceptionsFilter());
    app.useGlobalInterceptors(new transform_interceptor_1.TransformInterceptor());
    app.enableShutdownHooks();
    if (process.env.SWAGGER_ENABLED !== 'false') {
        const config = new swagger_1.DocumentBuilder()
            .setTitle('Scolaris ERP API')
            .setDescription('School ERP — students, finance, schedule, attendance')
            .setVersion('1.0')
            .addBearerAuth()
            .addGlobalParameters({
            name: 'X-School-Id',
            in: 'header',
            required: false,
            schema: { type: 'string' },
        })
            .build();
        const doc = swagger_1.SwaggerModule.createDocument(app, config);
        swagger_1.SwaggerModule.setup('api/docs', app, doc);
    }
    const port = Number(process.env.PORT || 3000);
    await app.listen(port);
    console.log(`Scolaris API ready on http://localhost:${port}/api/v1 (docs: /api/docs)`);
}
bootstrap();
//# sourceMappingURL=main.js.map