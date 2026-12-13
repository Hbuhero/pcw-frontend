import {inject} from '@angular/core';
import {CanActivateFn, Router, Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';
import {AuthService} from '../../services/auth.service';
import {ProfileService} from '../../services/profile.service';
import {WORKFLOW_PERMISSIONS} from '../../store/entities/workflow/workflow.model';

const data = (permission: string | string[]) => ({title: 'Workflows', navKey: 'workflows', permission});

const firstSection: CanActivateFn = async () => {
  const router = inject(Router);
  const auth = inject(AuthService);
  await inject(ProfileService).ensureLoaded();
  return router.createUrlTree(['/admin/workflows', auth.hasPermission('can_view_workflows') ? 'designs' : 'activity']);
};

/** /admin/workflows/** */
export const WORKFLOW_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./workflows.component').then(m => m.WorkflowsComponent),
    canActivate: [permissionGuard], data: data(WORKFLOW_PERMISSIONS),
    children: [
      {path: '', pathMatch: 'full', canActivate: [firstSection], children: []},
      {path: 'designs', canActivate: [permissionGuard], data: data('can_view_workflows'), title: 'Workflows · Portico',
        loadComponent: () => import('./workflow-list/workflow-list.component').then(m => m.WorkflowListComponent)},
      {path: 'activity', canActivate: [permissionGuard], data: data('can_view_workflow_executions'), title: 'Workflow activity · Portico',
        loadComponent: () => import('./workflow-activity/workflow-activity.component').then(m => m.WorkflowActivityComponent)},
    ],
  },
  {path: 'designs/:uid', canActivate: [permissionGuard], data: data('can_view_workflows'), title: 'Workflow · Portico',
    loadComponent: () => import('./workflow-list/workflow-detail/workflow-detail.component').then(m => m.WorkflowDetailComponent),
    canDeactivate: [(component: {canLeave: () => Promise<boolean>}) => component.canLeave()]},
];
