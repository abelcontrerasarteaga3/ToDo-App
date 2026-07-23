import { Component, OnInit } from '@angular/core';
import { SqliteService } from './core/services/sqlite.service';

@Component({
  selector: 'app-root',
  template: '<ion-app><ion-router-outlet></ion-router-outlet></ion-app>'
})
export class AppComponent implements OnInit {

  constructor(private sqlite: SqliteService) {}

  async ngOnInit() {
    try {
      await this.sqlite.init();
    } catch (e) {
      console.error('SQLite init error:', e);
    }
  }
}
