import { Routes } from '@angular/router';
import { HelpScreen } from './help/help-screen';
import { HomeScreen } from './home/home-screen';
import { KnittingScreen } from './knitting/knitting-screen';
import { ProfileScreen } from './profile/profile-screen';
import { ProjectScreen } from './project/project-screen';
import { SamplesScreen } from './samples/samples-screen';
import { WizardScreen } from './wizard/wizard-screen';

export const routes: Routes = [
  { path: '', component: HomeScreen, data: { name: 'Moje projekty' } },
  { path: 'novy/:step', component: WizardScreen, data: { name: 'Nový projekt' } },
  { path: 'projekt/pletiem', component: KnittingScreen, data: { name: 'Pletiem' } },
  { path: 'projekt/zadanie', component: ProjectScreen, data: { tab: 'zadanie' } },
  { path: 'projekt/zadanie/:part', component: ProjectScreen, data: { tab: 'zadanie' } },
  { path: 'projekt/navod', component: ProjectScreen, data: { tab: 'navod' } },
  { path: 'vzorky', component: SamplesScreen, data: { name: 'Vzorky' } },
  { path: 'profil', component: ProfileScreen, data: { name: 'Profil' } },
  { path: 'pomoc', component: HelpScreen, data: { name: 'Pomoc' } },
  { path: '**', redirectTo: '' },
];
