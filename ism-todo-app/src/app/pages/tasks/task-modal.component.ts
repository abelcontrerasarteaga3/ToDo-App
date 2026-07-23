import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ModalController } from '@ionic/angular';
import { Task } from '../../core/models/task.model';

@Component({
  selector: 'app-task-modal',
  template: `
<div class="modal-wrap">

  <div class="modal-header">
    <div class="modal-icon">
      <ion-icon [name]="task ? 'pencil' : 'add-circle'"></ion-icon>
    </div>
    <h2>{{ task ? 'Editar Tarea' : 'Nueva Tarea' }}</h2>
    <p>{{ task ? 'Modifica los datos de tu tarea' : 'Completa los datos para crear una tarea' }}</p>
    <button class="close-btn" (click)="dismiss()">
      <ion-icon name="close"></ion-icon>
    </button>
  </div>

  <form [formGroup]="form" (ngSubmit)="save()" class="modal-body">

    <div class="field-group">
      <label class="field-label">Título <span>*</span></label>
      <div class="input-wrap" [class.error]="form.get('title')?.invalid && form.get('title')?.touched">
        <ion-icon name="document-text-outline" class="input-icon"></ion-icon>
        <ion-input formControlName="title" placeholder="¿Qué necesitas hacer?" [autofocus]="false"></ion-input>
      </div>
      <span class="err-msg" *ngIf="form.get('title')?.invalid && form.get('title')?.touched">
        El título es requerido
      </span>
    </div>

    <div class="field-group">
      <label class="field-label">Descripción</label>
      <div class="input-wrap textarea-wrap">
        <ion-icon name="reader-outline" class="input-icon" style="align-self: flex-start; margin-top: 12px;"></ion-icon>
        <ion-textarea formControlName="description" placeholder="Agrega más detalles..." [rows]="3"
          auto-grow="true" [autofocus]="false"></ion-textarea>
      </div>
    </div>

    <div class="modal-actions">
      <button type="button" class="btn-cancel" (click)="dismiss()">Cancelar</button>
      <button type="submit" class="btn-save" [disabled]="form.invalid">
        <ion-icon [name]="task ? 'checkmark-circle' : 'add-circle'"></ion-icon>
        {{ task ? 'Guardar' : 'Crear Tarea' }}
      </button>
    </div>

  </form>
</div>
  `,
  styles: [`
    .modal-wrap {
      background: #fff;
      border-radius: 24px 24px 0 0;
      overflow: hidden;
    }

    .modal-header {
      background: linear-gradient(135deg, #1a5c2a 0%, #2d8a3e 100%);
      padding: 28px 20px 24px;
      text-align: center;
      position: relative;

      .modal-icon {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: rgba(255,255,255,0.2);
        border: 2px solid rgba(255,255,255,0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 12px;
        ion-icon { font-size: 26px; color: #fff; }
      }

      h2 { color: #fff; font-size: 20px; font-weight: 700; margin: 0 0 4px; }
      p  { color: rgba(255,255,255,0.7); font-size: 13px; margin: 0; }

      .close-btn {
        position: absolute;
        top: 16px;
        right: 16px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: rgba(255,255,255,0.2);
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        ion-icon { font-size: 18px; color: #fff; }
      }
    }

    .modal-body {
      padding: 24px 20px 32px;
      background: #f8fdf8;
    }

    .field-group {
      margin-bottom: 16px;

      .field-label {
        display: block;
        font-size: 11px;
        font-weight: 700;
        color: #555;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 6px;
        span { color: #e53935; }
      }

      .input-wrap {
        display: flex;
        align-items: center;
        background: #fff;
        border: 1.5px solid #c8e6c9;
        border-radius: 12px;
        padding: 2px 12px;
        box-shadow: 0 1px 4px rgba(26,92,42,0.06);
        transition: border-color 0.2s, box-shadow 0.2s;

        &:focus-within {
          border-color: #1a5c2a;
          box-shadow: 0 0 0 3px rgba(26,92,42,0.1);
        }
        &.error { border-color: #e53935; }
        &.textarea-wrap { align-items: flex-start; }

        .input-icon {
          font-size: 18px;
          color: #2d8a3e;
          margin-right: 8px;
          flex-shrink: 0;
        }

        ion-input, ion-textarea {
          --padding-top: 12px;
          --padding-bottom: 12px;
          --padding-start: 0;
          font-size: 15px;
          flex: 1;
        }
      }

      .err-msg {
        font-size: 11px;
        color: #e53935;
        margin-top: 4px;
        padding-left: 4px;
        display: block;
      }
    }

    .modal-actions {
      display: flex;
      gap: 12px;
      margin-top: 24px;

      .btn-cancel {
        flex: 1;
        height: 48px;
        border-radius: 12px;
        border: 1.5px solid #c8e6c9;
        background: #fff;
        color: #555;
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
      }

      .btn-save {
        flex: 2;
        height: 48px;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, #1a5c2a, #2d8a3e);
        color: #fff;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-shadow: 0 4px 12px rgba(26,92,42,0.3);
        transition: opacity 0.2s;

        ion-icon { font-size: 18px; }
        &:disabled { opacity: 0.5; cursor: not-allowed; }
      }
    }
  `]
})
export class TaskModalComponent implements OnInit {
  @Input() task?: Task;
  form!: FormGroup;

  constructor(private fb: FormBuilder, private modal: ModalController) {}

  ngOnInit() {
    this.form = this.fb.group({
      title:       [this.task?.title ?? '',       [Validators.required, Validators.minLength(1)]],
      description: [this.task?.description ?? '', []]
    });
    // Evitar que Ionic enfoque automáticamente el primer input
    setTimeout(() => { (document.activeElement as HTMLElement)?.blur(); }, 100);
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.modal.dismiss(this.form.value, 'save');
  }

  dismiss() { this.modal.dismiss(null, 'cancel'); }
}
