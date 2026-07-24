import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular';
import { AuthService } from '../../core/services/auth.service';

function passwordMatch(g: AbstractControl): ValidationErrors | null {
  return g.get('password')?.value === g.get('confirm')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss']
})
export class RegisterPage {
  step = 1;
  showPassword = false;
  showConfirm  = false;

  departments = [
    'Operaciones', 'Logística', 'Comercial', 'Finanzas',
    'Recursos Humanos', 'TI', 'Marketing', 'Producción', 'Calidad', 'Otro'
  ];

  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private loading: LoadingController,
    private toast: ToastController
  ) {
    this.form = this.fb.group({
      name:       ['', [Validators.required, Validators.minLength(2)]],
      last_name:  ['', [Validators.required, Validators.minLength(2)]],
      email:      ['', [Validators.required, Validators.email]],
      phone:      ['', [Validators.pattern(/^\+?[\d\s\-]{7,15}$/)]],
      department: ['', Validators.required],
      position:   ['', Validators.required],
      passwords: this.fb.group({
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirm:  ['', Validators.required]
      }, { validators: passwordMatch })
    });
  }

  get pwGroup(): FormGroup { return this.form.get('passwords') as FormGroup; }

  touched(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && c?.touched);
  }

  // Validar campos del paso actual antes de avanzar
  nextStep() {
    const stepFields: Record<number, string[]> = {
      1: ['name', 'last_name', 'email'],
      2: ['department', 'position']
    };
    const fields = stepFields[this.step];
    fields.forEach(f => this.form.get(f)?.markAsTouched());
    const valid = fields.every(f => this.form.get(f)?.valid);
    if (valid) this.step++;
  }

  // Indicador de fortaleza de contraseña
  get strengthClass(): string {
    const pw: string = this.pwGroup.get('password')?.value ?? '';
    if (pw.length < 8) return 'weak';
    const strong = /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
    const medium = /[A-Z]/.test(pw) || /[0-9]/.test(pw);
    return strong ? 'strong' : medium ? 'medium' : 'weak';
  }

  get strengthLabel(): string {
    const labels: Record<string, string> = { weak: 'Débil', medium: 'Media', strong: 'Fuerte' };
    return labels[this.strengthClass];
  }

  async submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const loader = await this.loading.create({ message: 'Creando cuenta...' });
    await loader.present();
    const { name, last_name, email, phone, department, position, passwords } = this.form.value;

    const result = await this.auth.registerWithFallback(
      name, email, passwords.password,
      { last_name: last_name ?? '', phone: phone ?? '', department, position }
    );
    await loader.dismiss();

    if (result.success) {
      const t = await this.toast.create({ message: '¡Cuenta creada! Inicia sesión.', duration: 2500, color: 'success', position: 'top' });
      await t.present();
      this.router.navigate(['/login']);
    } else if ('offline' in result && result.offline) {
      const t = await this.toast.create({
        message: '📴 Sin conexión. Cuenta guardada localmente, se sincronizará al reconectar.',
        duration: 3500, color: 'warning', position: 'top'
      });
      await t.present();
      this.router.navigate(['/login']);
    } else {
      const msg = 'error' in result ? result.error : 'Error al registrar';
      const t = await this.toast.create({ message: msg, duration: 2500, color: 'danger', position: 'top' });
      await t.present();
    }
  }
}
