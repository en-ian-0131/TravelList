import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { setTraditionalChineseMessages } from '@travellist/shared';
import cookieParser from 'cookie-parser';

interface Options {
  swagger: boolean;
  trustProxyHops: number;
}

/** main.ts 與整合測試共用，確保測試的行為與實際執行相同。建立 app 時要設定 bodyParser: false。 */
export function configureApp(app: NestExpressApplication, options: Options): void {
  setTraditionalChineseMessages();
  // 經過 nginx 時，從 X-Forwarded-For 取得使用者真正的 IP，登入次數限制才不會把所有人算在一起
  app.set('trust proxy', options.trustProxyHops);
  app.setGlobalPrefix('api');
  // 只接受 JSON。不解析一般 HTML 表單格式，減少跨站請求（CSRF）的管道
  app.useBodyParser('json');
  app.use(cookieParser());

  if (options.swagger) {
    const config = new DocumentBuilder()
      .setTitle('Travel Wishlist API')
      .setDescription('先執行 register 或 login，瀏覽器會自動保存登入 cookie。')
      .build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));
  }
}
