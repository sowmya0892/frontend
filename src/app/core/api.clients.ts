import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { RegisterDeviceRequest, Device, IssueCertRequest, IssueCertResponse } from './api.types';

@Injectable({ providedIn: 'root' })
export class RegistryClient {
  private http = inject(HttpClient);
  private base = environment.api.registryBaseUrl;

  registerDevice(payload: RegisterDeviceRequest) {
    return this.http.post<Device>(`${this.base}/devices`, payload);
  }

  getDevice(deviceId: string) {
    return this.http.get<Device>(`${this.base}/devices/${encodeURIComponent(deviceId)}`);
  }
}

@Injectable({ providedIn: 'root' })
export class IssuerClient {
  private http = inject(HttpClient);
  private base = environment.api.issuerBaseUrl;

  issueCert(payload: IssueCertRequest) {
    return this.http.post<IssueCertResponse>(`${this.base}/certificates/issue`, payload);
  }
}
