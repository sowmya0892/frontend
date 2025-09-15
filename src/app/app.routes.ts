import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent, title: 'Dashboard' },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/register-device/register-device.component').then(m => m.RegisterDeviceComponent),
    title: 'Register Device',
  },
  {
    path: 'issue',
    loadComponent: () =>
      import('./features/issue-cert/issue-cert.component').then(m => m.IssueCertComponent),
    title: 'Issue Certificate',
  },
  {
    path: 'result',
    loadComponent: () =>
      import('./features/issue-result/issue-result.component').then(m => m.IssueResultComponent),
    title: 'Result',
  },
];
