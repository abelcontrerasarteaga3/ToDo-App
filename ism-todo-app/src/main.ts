import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { AppModule } from './app/app.module';
import { Capacitor } from '@capacitor/core';
import { defineCustomElements } from 'jeep-sqlite/dist/esm/loader';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';

async function bootstrap() {
  if (Capacitor.getPlatform() === 'web') {
    defineCustomElements(window);
    await customElements.whenDefined('jeep-sqlite');
    const sqlite = new SQLiteConnection(CapacitorSQLite);
    await sqlite.initWebStore();
  }

  await platformBrowserDynamic().bootstrapModule(AppModule);
}

bootstrap().catch(err => console.error(err));
