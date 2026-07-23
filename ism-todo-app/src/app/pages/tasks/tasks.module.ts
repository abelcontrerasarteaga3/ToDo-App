import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TasksPage } from './tasks.page';
import { TaskModalComponent } from './task-modal.component';

@NgModule({
  declarations: [TasksPage, TaskModalComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    RouterModule.forChild([{ path: '', component: TasksPage }])
  ]
})
export class TasksPageModule {}
