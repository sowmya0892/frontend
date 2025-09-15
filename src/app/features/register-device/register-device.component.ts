import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegistryClient } from '../../core/api.clients';
import { firstValueFrom } from 'rxjs';

const DEVICE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{2,62}$/;

type MetaRow = { key: string; value: string };

@Component({
  selector: 'app-register-device',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './register-device.component.html',
  styleUrls: ['./register-device.component.css'],
})
export class RegisterDeviceComponent {
  // max lengths (align with backend)
  readonly DEVICE_ID_MAX = 63;
  readonly MODEL_MAX = 128;
  readonly OWNER_MAX = 128;
  readonly META_KEY_MAX = 64;
  readonly META_VAL_MAX = 256;
  readonly META_MAX_ROWS = 10;

  deviceId = signal('');
  model = signal('');
  owner = signal('');
  metadataRows = signal<MetaRow[]>([{ key: '', value: '' }]);

  checking = signal(false);
  available = signal<boolean | null>(null);

  saving = signal(false);
  error = signal<string | null>(null);
  success = signal(false);

  // validation
  validDeviceId = computed(() => {
    const id = this.deviceId().trim();
    return id.length >= 3 && id.length <= this.DEVICE_ID_MAX && DEVICE_ID_REGEX.test(id);
  });
  validModel = computed(() => this.model().trim().length > 0 && this.model().trim().length <= this.MODEL_MAX);
  validOwner = computed(() => this.owner().trim().length > 0 && this.owner().trim().length <= this.OWNER_MAX);

  metaIssues = computed(() => {
    const rows = this.metadataRows();
    const issues: string[] = [];
    if (rows.length > this.META_MAX_ROWS) issues.push(`No more than ${this.META_MAX_ROWS} metadata entries allowed`);

    const seen = new Set<string>();
    for (const r of rows) {
      const k = (r.key ?? '').trim();
      const v = (r.value ?? '').trim();
      if (!k && !v) continue; // ignore empty row
      if (!k) { issues.push('Metadata key cannot be empty'); continue; }
      if (k.length > this.META_KEY_MAX) issues.push(`Key "${k}" exceeds ${this.META_KEY_MAX} chars`);
      if (!/^[A-Za-z0-9._-]+$/.test(k)) issues.push(`Key "${k}" may only use letters, numbers, dot, underscore, hyphen`);
      if (v.length > this.META_VAL_MAX) issues.push(`Value for "${k}" exceeds ${this.META_VAL_MAX} chars`);
      const lower = k.toLowerCase();
      if (seen.has(lower)) issues.push(`Duplicate metadata key "${k}"`);
      seen.add(lower);
    }
    return issues;
  });

  canSave = computed(() =>
    this.validDeviceId() &&
    this.available() === true &&
    this.validModel() &&
    this.validOwner() &&
    this.metaIssues().length === 0 &&
    !this.saving()
  );

  constructor(private registry: RegistryClient) { }

  private statusFromError(e: any): number {
    if (typeof e?.status === 'number') return e.status;
    const m = /status=(\d{3})/.exec(String(e?.message ?? ''));
    return m ? Number(m[1]) : 0;
  }

  async checkAvailability() {
    const id = this.deviceId().trim();
    this.available.set(null);
    this.error.set(null);
    if (!this.validDeviceId()) return;

    this.checking.set(true);
    try {
      await firstValueFrom(this.registry.getDevice(id));
      this.available.set(false); // exists
    } catch (e: any) {
      const s = this.statusFromError(e);
      if (s === 404) {
        this.available.set(true); // free
      } else {
        this.available.set(null);
        this.error.set(e?.friendlyMessage ?? e?.message ?? 'Could not verify availability');
      }
    } finally {
      this.checking.set(false);
    }
  }

  async submit() {
    if (!this.canSave()) return;
    this.saving.set(true);
    this.error.set(null);
    this.success.set(false);

    // build metadata object
    const meta: Record<string, string> = {};
    for (const { key, value } of this.metadataRows()) {
      const k = (key ?? '').trim();
      if (!k) continue;
      meta[k] = (value ?? '').trim();
    }

    try {
      await firstValueFrom(this.registry.registerDevice({
        deviceId: this.deviceId().trim(),
        model: this.model().trim(),
        owner: this.owner().trim()
      }));
      this.success.set(true);
    } catch (e: any) {
      const pd = e?.error;
      if (pd?.errors) {
        const firstKey = Object.keys(pd.errors)[0];
        const firstMsg = pd.errors[firstKey]?.[0] || 'Validation failed';
        this.error.set(firstMsg);
      } else if (typeof pd === 'string') {
        this.error.set(pd);
      } else {
        this.error.set(e?.friendlyMessage ?? e?.message ?? 'Failed to register device');
      }
    } finally {
      this.saving.set(false);
    }
  }
}
