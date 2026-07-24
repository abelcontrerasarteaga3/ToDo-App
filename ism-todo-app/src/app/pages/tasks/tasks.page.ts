import { Component, OnInit, OnDestroy } from '@angular/core';
import { ModalController, ToastController, AlertController } from '@ionic/angular';
import { Network } from '@capacitor/network';
import { PluginListenerHandle } from '@capacitor/core';
import { TaskService } from '../../core/services/task.service';
import { AuthService } from '../../core/services/auth.service';
import { Task } from '../../core/models/task.model';
import { User } from '../../core/models/user.model';
import { TaskModalComponent } from './task-modal.component';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-tasks',
  templateUrl: './tasks.page.html',
  styleUrls: ['./tasks.page.scss']
})
export class TasksPage implements OnInit, OnDestroy {
  tasks: Task[] = [];
  isOnline = true;
  isSyncing = false;
  currentUser: User | null = null;
  filter: 'all' | 'pending' = 'all';

  private tasksSub!: Subscription;
  private networkListener!: PluginListenerHandle;

  constructor(
    private taskService: TaskService,
    private auth: AuthService,
    private modal: ModalController,
    private alert: AlertController,
    private toast: ToastController
  ) {}

  async ngOnInit() {
    this.auth.currentUser$.subscribe(u => this.currentUser = u);
    const status = await Network.getStatus();
    this.isOnline = status.connected;

    this.networkListener = await Network.addListener('networkStatusChange', s => {
      this.isOnline = s.connected;
      if (s.connected) this.showToast('Conexión restaurada. Sincronizando...', 'success');
    });

    this.tasksSub = this.taskService.tasks.subscribe(t => this.tasks = t);
    await this.taskService.loadTasks();
  }

  ngOnDestroy() {
    this.tasksSub?.unsubscribe();
    this.networkListener?.remove();
  }

  get filteredTasks(): Task[] {
    if (this.filter === 'pending') return this.tasks.filter(t => !t.synced);
    return this.tasks;
  }

  get completedCount(): number    { return this.tasks.filter(t => t.completed).length; }
  get notCompletedCount(): number  { return this.tasks.filter(t => !t.completed).length; }
  get pendingCount(): number       { return this.tasks.filter(t => !t.synced).length; }
  get progress(): number           { return this.tasks.length ? Math.round((this.completedCount / this.tasks.length) * 100) : 0; }

  async syncNow() {
    if (!this.isOnline) {
      this.showToast('Sin conexión a Internet. Las tareas se sincronizarán al reconectar.', 'warning');
      return;
    }
    this.isSyncing = true;
    const result = await this.taskService.syncPendingTasks();
    this.isSyncing = false;

    if (result.backendDown) {
      this.showToast(`⚠️ Servidor no disponible. ${result.failed} tarea${result.failed !== 1 ? 's' : ''} pendiente${result.failed !== 1 ? 's' : ''} de sincronizar.`, 'warning');
    } else if (result.failed > 0 && result.synced > 0) {
      this.showToast(`Sincronizadas ${result.synced}, fallaron ${result.failed}.`, 'warning');
    } else if (result.failed > 0) {
      this.showToast(`No se pudieron sincronizar ${result.failed} tarea${result.failed !== 1 ? 's' : ''}. Intenta más tarde.`, 'danger');
    } else if (result.synced > 0) {
      this.showToast(`✅ ${result.synced} tarea${result.synced !== 1 ? 's' : ''} sincronizada${result.synced !== 1 ? 's' : ''} correctamente.`, 'success');
    } else {
      this.showToast('Todo está sincronizado.', 'success');
    }
  }

  async openCreateModal() {
    const m = await this.modal.create({
      component: TaskModalComponent,
      breakpoints: [0, 1],
      initialBreakpoint: 1,
      cssClass: 'task-modal'
    });
    await m.present();
    const { data, role } = await m.onWillDismiss();
    if (role === 'save' && data) {
      await this.taskService.createTask(data.title, data.description ?? '');
      this.showToast('Tarea creada' + (this.isOnline ? '' : ' (pendiente sync)'), 'success');
    }
  }

  async openEditModal(task: Task) {
    const m = await this.modal.create({
      component: TaskModalComponent,
      componentProps: { task },
      breakpoints: [0, 1],
      initialBreakpoint: 1,
      cssClass: 'task-modal'
    });
    await m.present();
    const { data, role } = await m.onWillDismiss();
    if (role === 'save' && data) {
      await this.taskService.updateTask({ ...task, title: data.title, description: data.description ?? '' });
      this.showToast('Tarea actualizada', 'success');
    }
  }

  async toggleComplete(task: Task) {
    await this.taskService.updateTask({ ...task, completed: !task.completed });
  }

  async confirmDelete(task: Task) {
    const a = await this.alert.create({
      header: 'Eliminar tarea',
      message: `¿Eliminar "${task.title}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', role: 'destructive',
          handler: async () => {
            await this.taskService.deleteTask(task);
            this.showToast('Tarea eliminada', 'warning');
          }
        }
      ]
    });
    await a.present();
  }

  logout() { this.auth.logout(); }

  private async showToast(msg: string, color: string) {
    const t = await this.toast.create({ message: msg, duration: 2200, color, position: 'top' });
    t.present();
  }
}
