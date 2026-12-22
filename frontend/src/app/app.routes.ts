import { Routes } from '@angular/router';
import { PatientDetails } from './features/patients/patient-details';
import { PatientForm } from './features/patients/patient-form';
import { PatientList } from './features/patients/patient-list';

export const routes: Routes = [
  { path: 'patients', component: PatientList, title: 'Patients' },
  { path: 'patients/new', component: PatientForm, title: 'Add patient' },
  { path: 'patients/:id', component: PatientDetails, title: 'Patient' },
  { path: 'patients/:id/edit', component: PatientForm, title: 'Edit patient' },
  { path: '**', redirectTo: 'patients' },
];
