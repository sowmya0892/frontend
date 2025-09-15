import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface SignResponse {
  certificatePem: string;
  caCertificatePem: string;
  notBefore: string;
  notAfter: string;
  serialNumber: string;
}

@Injectable({ providedIn: 'root' })
export class IssuerApiService {
  private http = inject(HttpClient);
  private base = ''; // same-origin
  private useIssuerDirect = false; // true only for local dev (no mTLS)

  enroll(deviceId: string, csrPem: string, dnsNames?: string[], validityDays?: number): Observable<SignResponse> {
    const body: any = { csrPem, dnsNames, validityDays };
    return this.http.post<SignResponse>(`${this.base}/api/registry/devices/${encodeURIComponent(deviceId)}/enroll`, body);
  }

  // Optional: direct hit to Issuer (DEV ONLY when mTLS is disabled on Issuer)
  sign(csrPem: string, dnsNames?: string[], validityDays?: number, deviceId?: string): Observable<SignResponse> {
    const body: any = { csrPem, dnsNames, validityDays, deviceId };
    return this.http.post<SignResponse>(`${this.base}/api/issuer/sign`, body);
  }

  requestCert(opts: { via: 'registry'|'issuer', deviceId?: string, csrPem: string, dnsNames?: string[], validityDays?: number }) {
    if (opts.via === 'issuer' || this.useIssuerDirect) {
      return this.sign(opts.csrPem, opts.dnsNames, opts.validityDays, opts.deviceId);
    }
    if (!opts.deviceId) throw new Error('deviceId is required when requesting via registry');
    return this.enroll(opts.deviceId, opts.csrPem, opts.dnsNames, opts.validityDays);
  }
}
