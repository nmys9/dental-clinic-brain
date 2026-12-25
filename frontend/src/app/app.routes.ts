import { Routes } from '@angular/router';
import { DoctorDetails } from './features/doctors/doctor-details';
import { DoctorForm } from './features/doctors/doctor-form';
import { DoctorList } from './features/doctors/doctor-list';
import { PatientDetails } from './features/patients/patient-details';
import { PatientForm } from './features/patients/patient-form';
import { PatientList } from './features/patients/patient-list';
import { TreatmentDetails } from './features/treatments/treatment-details';
import { TreatmentForm } from './features/treatments/treatment-form';
import { TreatmentList } from './features/treatments/treatment-list';

export const routes: Routes = [
  { path: 'patients', component: PatientList, title: 'Patients' },
  { path: 'patients/new', component: PatientForm, title: 'Add patient' },
  { path: 'patients/:id', component: PatientDetails, title: 'Patient' },
  { path: 'patients/:id/edit', component: PatientForm, title: 'Edit patient' },
  { path: 'doctors', component: DoctorList, title: 'Doctors' },
  { path: 'doctors/new', component: DoctorForm, title: 'Add doctor' },
  { path: 'doctors/:id', component: DoctorDetails, title: 'Doctor' },
  { path: 'doctors/:id/edit', component: DoctorForm, title: 'Edit doctor' },
  { path: 'treatments', component: TreatmentList, title: 'Treatments' },
  { path: 'treatments/new', component: TreatmentForm, title: 'Add treatment' },
  { path: 'treatments/:id', component: TreatmentDetails, title: 'Treatment' },
  { path: 'treatments/:id/edit', component: TreatmentForm, title: 'Edit treatment' },
  { path: '**', redirectTo: 'patients' },
];
