import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoadingController, ToastController } from '@ionic/angular';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss']
})
export class LoginPage {
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private loading: LoadingController,
    private toast: ToastController
  ) {
    this.form = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  async submit() {
    if (this.form.invalid) return;
    const loader = await this.loading.create({ message: 'Ingresando...' });
    await loader.present();
    const { email, password } = this.form.value;

    const result = await this.auth.loginWithFallback(email, password);
    await loader.dismiss();

    if (result.success) {
      this.router.navigate(['/tasks']);
    } else if (result.offline) {
      // Backend no disponible → entró con usuario demo
      const t = await this.toast.create({
        message: '⚠️ Servidor no disponible. Entrando en modo sin conexión con usuario demo.',
        duration: 3500, color: 'warning', position: 'top'
      });
      t.present();
      this.router.navigate(['/tasks']);
    } else {
      this.showToast('Credenciales incorrectas');
    }
  }

  private async showToast(msg: string) {
    const t = await this.toast.create({ message: msg, duration: 2500, color: 'danger' });
    t.present();
  }
}
