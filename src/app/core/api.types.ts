export interface RegisterDeviceRequest {
  deviceId: string;
  model?: string;
  owner?: string;
}


export interface Device {
  deviceId: string;
  displayName?: string;
  registeredAt: string; // ISO
  active: boolean;
}


export interface IssueCertRequest {
  deviceId: string;
  csrPem: string; // -----BEGIN CERTIFICATE REQUEST----- ...
}

export interface IssueCertResponse {
  certificatePem: string;
  chainPem?: string;
  expiresAt: string; // ISO
}