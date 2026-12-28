import { Routes } from '@angular/router';
import { connectDevice } from './feedback/connect-device';
import { FeedbackScreen } from './feedback/feedback-screen';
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
  { path: 'pomoc/:topic', component: HelpScreen, data: { name: 'Pomoc' } },
  { path: 'pripomienky', component: FeedbackScreen, data: { name: 'Pripomienky' } },
  /* the link from the author, opened once on each device */
  { path: 'spojit/:script/:code', canActivate: [connectDevice], children: [] },
  { path: '**', redirectTo: '' },
];
