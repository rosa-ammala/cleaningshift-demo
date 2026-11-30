import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Päivänäkymä - Siivousvuorot',
    loadComponent: () => import('./pages/day/day-page').then((m) => m.DayPage),
  },
  { path: '**', redirectTo: '' },
];