import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { IssuerApiService, SignResponse } from '../../core/issuer-api.service';

@Component({
  selector: 'app-issue-cert',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule],
  templateUrl: './issue-cert.component.html',
  styleUrls: ['./issue-cert.component.css'],
})
export class IssueCertComponent {
  private fb = inject(FormBuilder);
  private api = inject(IssuerApiService);

  submitting = signal(false);
  errorMsg = signal<string | null>(null);
  resp = signal<SignResponse | null>(null);

  form = this.fb.group({
    deviceId: ['', []],              // required when sending via registry
    csrPem: ['', [Validators.required]],
    validityDays: [180, []],
    dnsNamesCsv: ['']                // optional, comma-separated
  });

  // toggle where to send (registry recommended)
  via: 'registry' | 'issuer' = 'registry';

  onFileSelect(evt: Event) {
    const input = evt.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '').trim();
      this.form.patchValue({ csrPem: text });
    };
    reader.readAsText(file);
  }

  submit() {
    this.errorMsg.set(null);
    this.resp.set(null);
    if (this.form.invalid) {
      this.errorMsg.set('Please provide a valid CSR.');
      return;
    }
    const v = this.form.value;
    const dns = (v.dnsNamesCsv || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    this.submitting.set(true);
    this.api.sign(
       v.csrPem!,
       dns.length ? dns : undefined,
       v.validityDays || undefined,
       v.deviceId || undefined    
    ).subscribe({
      next: (r) => { this.resp.set(r); this.submitting.set(false); },
      error: (e) => {
        this.errorMsg.set(e?.error?.message || e?.message || 'Request failed');
        this.submitting.set(false);
      },
    });
  }

  copy(text: string) {
    navigator.clipboard.writeText(text);
  }

  download(name: string, pem: string) {
    const blob = new Blob([pem], { type: 'application/x-pem-file' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
